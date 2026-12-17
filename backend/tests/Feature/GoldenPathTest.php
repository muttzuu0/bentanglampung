<?php

namespace Tests\Feature;

use App\Models\MasterData\Desa;
use App\Models\System\DataSubmission;
use App\Models\System\DataSubmissionRecord;
use App\Models\System\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use Illuminate\Support\Str;

class GoldenPathTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->superAdmin = User::factory()->create();
        
        // Mock RbacService
        $this->mock(\App\Services\System\RbacService::class, function ($mock) {
            $mock->shouldReceive('userHasAnyPermission')
                 ->andReturnUsing(function ($user, $permissions) {
                     if ($user->id === $this->superAdmin->id && in_array('SUPER_ADMIN', $permissions)) {
                         return true;
                     }
                     return false;
                 });
        });
        
        // Ensure at least one desa
        $this->desa = Desa::first();
        if (!$this->desa) {
            $provinsi_id = Str::uuid();
            DB::table('master_data.provinsi')->insert(['id' => $provinsi_id, 'nama' => 'TEST PROV', 'kode' => '1', 'aktif' => true]);
            
            $kabupaten_id = Str::uuid();
            DB::table('master_data.kabupaten')->insert(['id' => $kabupaten_id, 'provinsi_id' => $provinsi_id, 'nama' => 'TEST KAB', 'kode' => '1']);
            
            $kecamatan_id = Str::uuid();
            DB::table('master_data.kecamatan')->insert(['id' => $kecamatan_id, 'kabupaten_id' => $kabupaten_id, 'nama' => 'TEST KEC', 'kode' => '1']);
            
            $desa_id = Str::uuid();
            DB::table('master_data.desa')->insert([
                'id' => $desa_id,
                'kecamatan_id' => $kecamatan_id,
                'nama' => 'TEST DESA',
                'kode' => 'TEST_KODE',
                'aktif' => true,
            ]);
            $this->desa = Desa::find($desa_id);
        }
        
        // Create dummy ETL Run and Staging Raw to satisfy FK
        $this->run_id = Str::uuid()->toString();
        DB::table('operasional.etl_run')->insert([
            'id' => $this->run_id,
            'started_at' => now(),
            'source_name' => 'test.csv',
            'status' => 'COMPLETED',
        ]);

        $this->staging_id = Str::uuid()->toString();
        DB::table('operasional.etl_staging_raw')->insert([
            'id' => $this->staging_id,
            'run_id' => $this->run_id,
            'source_file' => 'test.csv',
            'source_row' => 1,
            'raw_data' => '{}',
            'status' => 'MAPPED',
        ]);
        
        // Seed an initial operational state
        DB::table('operasional.statistik_penduduk')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $this->desa->id,
            'tanggal_update' => '2024-01-01',
            'jumlah_penduduk' => 1000,
            'laki_laki' => 500,
            'perempuan' => 500,
            'jumlah_kk' => 250,
            'kepadatan' => 100,
            'staging_raw_id' => $this->staging_id,
        ]);
    }

    protected function createPendingSubmission()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2024-01-01', // Same period to test UPSERT
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->superAdmin->id,
            'submitted_at' => now(),
            'source_filename' => 'test.csv',
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid()->toString(),
            'submission_id' => $submission->id,
            'desa_id' => $this->desa->id,
            'action' => 'UPSERT',
            'payload' => [
                'tanggal_update' => '2024-01-01',
                'jumlah_penduduk' => 1500, // Updated value
                'laki_laki' => 750,
                'perempuan' => 750,
                'jumlah_kk' => 300,
                'kepadatan' => 150,
                'staging_raw_id' => $this->staging_id,
            ],
        ]);

        return $submission;
    }

    public function test_pre_approval_operational_snapshot_unchanged()
    {
        $submission = $this->createPendingSubmission();

        // Ensure the DB remains at 1000 before approval
        $snapshot = DB::table('operasional.statistik_penduduk')
            ->where('desa_id', $this->desa->id)
            ->where('tanggal_update', '2024-01-01')
            ->first();

        $this->assertEquals(1000, $snapshot->jumlah_penduduk);
    }

    public function test_successful_approval_changes_operational_correctly()
    {
        $submission = $this->createPendingSubmission();

        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
        $response->assertStatus(200);

        // Verify DB updated to 1500
        $snapshot = DB::table('operasional.statistik_penduduk')
            ->where('desa_id', $this->desa->id)
            ->where('tanggal_update', '2024-01-01')
            ->first();

        $this->assertEquals(1500, $snapshot->jumlah_penduduk);
        $this->assertEquals('APPROVED_AND_PUBLISHED', $submission->fresh()->status);
    }

    public function test_rejection_leaves_operational_unchanged()
    {
        $submission = $this->createPendingSubmission();

        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/approvals/{$submission->id}/reject", [
            'rejection_reason' => 'Data tidak valid'
        ]);
        $response->assertStatus(200);

        // Ensure the DB remains at 1000
        $snapshot = DB::table('operasional.statistik_penduduk')
            ->where('desa_id', $this->desa->id)
            ->where('tanggal_update', '2024-01-01')
            ->first();

        $this->assertEquals(1000, $snapshot->jumlah_penduduk);
        $this->assertEquals('REJECTED', $submission->fresh()->status);
    }

    public function test_failed_publish_restores_original_operational_state()
    {
        // Mock a failure by inserting a bad payload that violates DB constraints
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2024-01-01',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->superAdmin->id,
            'submitted_at' => now(),
            'source_filename' => 'test.csv',
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid()->toString(),
            'submission_id' => $submission->id,
            'desa_id' => $this->desa->id,
            'action' => 'UPSERT',
            'payload' => [
                // missing 'tanggal_update' will trigger exception in publisher
                'jumlah_penduduk' => 9999, 
            ],
        ]);

        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
        $response->assertStatus(500);

        // Ensure the DB remains at 1000
        $snapshot = DB::table('operasional.statistik_penduduk')
            ->where('desa_id', $this->desa->id)
            ->where('tanggal_update', '2024-01-01')
            ->first();

        $this->assertEquals(1000, $snapshot->jumlah_penduduk);
        
        // Status remains READY_FOR_REVIEW because the transaction rolled back
        $this->assertEquals('READY_FOR_REVIEW', $submission->fresh()->status);
    }

    public function test_preview_returns_accurate_before_after()
    {
        $submission = $this->createPendingSubmission();

        $response = $this->actingAs($this->superAdmin)->getJson("/api/v1/admin/approvals/{$submission->id}/preview");
        $response->assertStatus(200);

        $response->assertJsonPath('preview.0.action', 'UPDATE');
        $response->assertJsonPath('preview.0.before.jumlah_penduduk', 1000);
        $response->assertJsonPath('preview.0.after.jumlah_penduduk', 1500);
    }
}
