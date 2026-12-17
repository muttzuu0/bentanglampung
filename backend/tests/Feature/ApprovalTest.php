<?php

namespace Tests\Feature;

use App\Models\System\DataSubmission;
use App\Models\System\DataSubmissionRecord;
use App\Models\System\User;
use App\Models\MasterData\Desa;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use Illuminate\Support\Str;

class ApprovalTest extends TestCase
{
    // Important: The user requested PostgreSQL integration tests. We should use the actual DB if possible.
    // If not using RefreshDatabase because it might drop important seed data, we use DatabaseTransactions.
    use \Illuminate\Foundation\Testing\DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Ensure a super admin user
        $this->superAdmin = User::factory()->create();
        $this->operator = User::factory()->create();
        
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
            $provinsi_id = \Illuminate\Support\Str::uuid();
            DB::table('master_data.provinsi')->insert(['id' => $provinsi_id, 'nama' => 'TEST PROV', 'kode' => '1']);
            
            $kabupaten_id = \Illuminate\Support\Str::uuid();
            DB::table('master_data.kabupaten')->insert(['id' => $kabupaten_id, 'provinsi_id' => $provinsi_id, 'nama' => 'TEST KAB', 'kode' => '1']);
            
            $kecamatan_id = \Illuminate\Support\Str::uuid();
            DB::table('master_data.kecamatan')->insert(['id' => $kecamatan_id, 'kabupaten_id' => $kabupaten_id, 'nama' => 'TEST KEC', 'kode' => '1']);
            
            $desa_id = \Illuminate\Support\Str::uuid();
            DB::table('master_data.desa')->insert([
                'id' => $desa_id,
                'kecamatan_id' => $kecamatan_id,
                'nama' => 'TEST DESA',
                'kode' => 'TEST_KODE',
                'aktif' => true,
            ]);
            $this->desa = Desa::find($desa_id);
        }
    }

    public function test_operator_cannot_access_approval_queue()
    {
        $response = $this->actingAs($this->operator)
                         ->getJson('/api/v1/admin/approvals');
                         
        $response->assertStatus(403);
    }

    public function test_super_admin_can_access_approval_queue()
    {
        $response = $this->actingAs($this->superAdmin)
                         ->getJson('/api/v1/admin/approvals');
                         
        $response->assertStatus(200);
    }

    public function test_preview_returns_correct_stats()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2026-08-12',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid(),
            'submission_id' => $submission->id,
            'desa_id' => $this->desa->id,
            'action' => 'INSERT',
            'payload' => [
                'tanggal_update' => '2026-08-12',
                'jumlah_penduduk' => 100,
                'staging_raw_id' => Str::uuid()
            ]
        ]);

        $response = $this->actingAs($this->superAdmin)
                         ->getJson("/api/v1/admin/approvals/{$submission->id}/preview");
                         
        $response->assertStatus(200)
                 ->assertJsonCount(1, 'preview')
                 ->assertJsonPath('preview.0.action', 'INSERT')
                 ->assertJsonPath('submission.dataset', 'STATISTIK_PENDUDUK');
    }

    public function test_unknown_dataset_fails_preview()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'UNKNOWN_DATASET',
            'periode' => '2026-08-12',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($this->superAdmin)
                         ->getJson("/api/v1/admin/approvals/{$submission->id}/preview");
                         
        $response->assertStatus(501);
    }

    public function test_approve_publishes_to_operational_table_and_updates_status()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2026-08-12',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);

        $run_id = Str::uuid();
        DB::table('operasional.etl_run')->insert([
            'id' => $run_id,
            'started_at' => now(),
            'source_name' => 'test.csv',
            'status' => 'COMPLETED',
        ]);

        $staging_id = Str::uuid();
        DB::table('operasional.etl_staging_raw')->insert([
            'id' => $staging_id,
            'run_id' => $run_id,
            'source_file' => 'test.csv',
            'source_row' => 1,
            'raw_data' => '{}',
            'status' => 'MAPPED',
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid(),
            'submission_id' => $submission->id,
            'desa_id' => $this->desa->id,
            'action' => 'INSERT',
            'payload' => [
                'tanggal_update' => '2026-08-12',
                'jumlah_penduduk' => 100,
                'laki_laki' => 50,
                'perempuan' => 50,
                'staging_raw_id' => $staging_id
            ]
        ]);

        $this->withoutExceptionHandling();
        $response = $this->actingAs($this->superAdmin)
                         ->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
                         
        $response->assertStatus(200);
        
        $submission->refresh();
        $this->assertEquals('APPROVED_AND_PUBLISHED', $submission->status);
        $this->assertEquals($this->superAdmin->id, $submission->approved_by);

        // Verify data exists in operasional
        $this->assertDatabaseHas('operasional.statistik_penduduk', [
            'desa_id' => $this->desa->id,
            'tanggal_update' => '2026-08-12',
            'jumlah_penduduk' => 100
        ]);

        // Verify audit log
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'APPROVE_SUBMISSION',
            'target_id' => $submission->id
        ]);
    }

    public function test_approve_fails_on_invalid_payload_and_rolls_back()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2026-08-12',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid(),
            'submission_id' => $submission->id,
            'desa_id' => $this->desa->id,
            'action' => 'INSERT',
            'payload' => [
                // Missing tanggal_update
                'jumlah_penduduk' => 100,
                'staging_raw_id' => Str::uuid()
            ]
        ]);

        $response = $this->actingAs($this->superAdmin)
                         ->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
                         
        $response->assertStatus(500);
        
        $submission->refresh();
        $this->assertEquals('READY_FOR_REVIEW', $submission->status); // Status should remain unchanged due to rollback

        $this->assertDatabaseMissing('operasional.statistik_penduduk', [
            'desa_id' => $this->desa->id,
            'jumlah_penduduk' => 100
        ]);
    }
    
    public function test_reject_updates_status_and_requires_reason()
    {
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2026-08-12',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);

        // Fail without reason
        $response = $this->actingAs($this->superAdmin)
                         ->postJson("/api/v1/admin/approvals/{$submission->id}/reject");
        $response->assertStatus(422);

        $this->withoutExceptionHandling();
        $response = $this->actingAs($this->superAdmin)
                         ->postJson("/api/v1/admin/approvals/{$submission->id}/reject", [
                             'rejection_reason' => 'Data tidak lengkap'
                         ]);
                         
        $response->assertStatus(200);
        
        $submission->refresh();
        $this->assertEquals('REJECTED', $submission->status);
        $this->assertEquals('Data tidak lengkap', $submission->rejection_reason);
        $this->assertEquals($this->superAdmin->id, $submission->rejected_by);
    }
    
    public function test_concurrency_lock_prevents_double_approval()
    {
        // This is tricky to test purely in PHPUnit synchronously without actual threads,
        // but we can test that calling approve on an already approved submission fails.
        
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'periode' => '2026-08-12',
            'status' => 'APPROVED_AND_PUBLISHED', // Already approved state
            'submitted_by' => $this->operator->id,
            'submitted_at' => now(),
        ]);
        
        $response = $this->actingAs($this->superAdmin)
                         ->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
                         
        $response->assertStatus(409); // Conflict
    }
}
