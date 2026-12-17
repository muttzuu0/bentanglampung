<?php

namespace Tests\Feature;

use App\Models\System\User;
use App\Models\System\DataSubmission;
use App\Models\System\DataSubmissionRecord;
use App\Services\Publishing\Publishers\GenericDatasetPublisher;
use App\Services\Publishing\DatasetPublisherRegistry;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Process;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Tests\TestCase;

class KesejahteraanEndToEndTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->mock(\App\Services\System\RbacService::class, function ($mock) {
            $mock->shouldReceive('userHasAnyPermission')
                 ->andReturnUsing(function ($user, $permissions) {
                     // Check if SUPER_ADMIN requested
                     if (in_array('SUPER_ADMIN', $permissions) && $user->email === 'admin@test.com') {
                         return true;
                     }
                     if (in_array('OPERATOR', $permissions) && $user->email === 'operator@test.com') {
                         return true;
                     }
                     return false;
                 });
        });

        $this->app->singleton(DatasetPublisherRegistry::class, function ($app) {
            $registry = new DatasetPublisherRegistry();
            $registry->register(new \App\Services\Publishing\Publishers\StatistikPendudukPublisher());
            // Normally KESEJAHTERAAN is blocked in Registry, but we bypass for testing
            $registry->register(new GenericDatasetPublisher(
                'KESEJAHTERAAN',
                'operasional.kesejahteraan',
                ['desa_id', 'tanggal_update'],
                ['pra_sejahtera', 'sejahtera_1', 'sejahtera_2', 'sejahtera_3', 'sejahtera_3_plus', 'jumlah_kk', 'staging_raw_id']
            ));
            return $registry;
        });
    }

    private function createOperator()
    {
        $user = User::where('email', 'operator@test.com')->first();
        if ($user) return $user;
        return User::factory()->create(['email' => 'operator@test.com']);
    }

    private function createAdmin()
    {
        $user = User::where('email', 'admin@test.com')->first();
        if ($user) return $user;
        return User::factory()->create(['email' => 'admin@test.com']);
    }

    private function createStaging()
    {
        $runId = Str::uuid()->toString();
        DB::table('operasional.etl_run')->insert([
            'id' => $runId,
            'started_at' => Carbon::now(),
            'status' => 'COMPLETED',
            'source_name' => 'test'
        ]);
        
        $id = Str::uuid()->toString();
        DB::table('operasional.etl_staging_raw')->insert([
            'id' => $id,
            'run_id' => $runId,
            'source_file' => 'test.csv',
            'source_row' => 1,
            'raw_data' => '{}',
            'status' => 'MAPPED'
        ]);
        return $id;
    }

    private function createDesa()
    {
        $provinsiId = Str::uuid()->toString();
        DB::table('master_data.provinsi')->insert(['id' => $provinsiId, 'kode' => '11', 'nama' => 'Prov']);

        $kabupatenId = Str::uuid()->toString();
        DB::table('master_data.kabupaten')->insert(['id' => $kabupatenId, 'kode' => '22', 'nama' => 'Kab', 'provinsi_id' => $provinsiId]);

        $kecamatanId = Str::uuid()->toString();
        DB::table('master_data.kecamatan')->insert(['id' => $kecamatanId, 'kode' => '33', 'nama' => 'Kec', 'kabupaten_id' => $kabupatenId]);

        $desaId = Str::uuid()->toString();
        DB::table('master_data.desa')->insert(['id' => $desaId, 'kode' => '1234567890', 'nama' => 'Desa Test', 'kecamatan_id' => $kecamatanId]);

        return $desaId;
    }

    // A. Unauthorized upload
    public function test_unauthorized_upload()
    {
        Storage::fake('local');
        $file = UploadedFile::fake()->create('kesejahteraan.csv', 100);

        $this->postJson('/api/v1/operator/etl/import', [
            'domain' => 'kesejahteraan',
            'file' => $file,
        ])->assertStatus(401);
    }

    // B. Authorized operator upload
    public function test_authorized_operator_upload()
    {
        Storage::fake('local');
        Process::fake();

        $operator = $this->createOperator();
        $file = UploadedFile::fake()->create('kesejahteraan.csv', 100);

        $this->actingAs($operator)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'kesejahteraan',
            'file' => $file,
        ])->assertStatus(200);
    }

    // C. submitted_by comes from authenticated session
    // D. frontend cannot spoof submitted_by
    public function test_submitted_by_comes_from_authenticated_session_and_cannot_be_spoofed()
    {
        Storage::fake('local');
        Process::fake();

        $operator = $this->createOperator();
        $file = UploadedFile::fake()->create('kesejahteraan_spoof.csv', 100);

        $this->actingAs($operator)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'kesejahteraan',
            'file' => $file,
            'submitted_by' => 999, // Attempt to spoof
        ])->assertStatus(200);

        Process::assertRan(function ($process) use ($operator) {
            $cmd = implode(' ', (array) $process->command);
            return str_contains($cmd, '--submitted-by ' . $operator->id) &&
                   !str_contains($cmd, '--submitted-by 999');
        });
    }

    // M. operator cannot approve
    // N. super admin can review
    public function test_rbac_for_approval()
    {
        $desaId = $this->createDesa();
        
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'KESEJAHTERAAN',
            'periode' => '2027-01-01',
            'source_filename' => 'test.csv',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->createOperator()->id,
            'submitted_at' => Carbon::now()
        ]);

        $operator = $this->createOperator();
        
        $this->actingAs($operator)->postJson("/api/v1/admin/approvals/{$submission->id}/approve", [
            'notes' => 'LGTM'
        ])->assertStatus(403);

        $admin = $this->createAdmin();
        $this->actingAs($admin)->postJson("/api/v1/admin/approvals/{$submission->id}/approve", [
            'notes' => 'Approved'
        ])->assertStatus(200);
    }

    // O. approval publishes correctly
    // T. successful approval creates audit log
    public function test_approval_publishes_correctly_and_creates_audit_log()
    {
        $desaId = $this->createDesa();
        $operator = $this->createOperator();
        $admin = $this->createAdmin();
        
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'KESEJAHTERAAN',
            'periode' => '2027-01-01',
            'source_filename' => 'test.csv',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $operator->id,
            'submitted_at' => Carbon::now()
        ]);

        $stagingId = $this->createStaging();

        DataSubmissionRecord::create([
            'id' => Str::uuid()->toString(),
            'submission_id' => $submission->id,
            'desa_id' => $desaId,
            'action' => 'UPSERT',
            'payload' => [
                'tanggal_update' => '2027-01-01',
                'pra_sejahtera' => 10,
                'sejahtera_1' => 20,
                'sejahtera_2' => 30,
                'sejahtera_3' => 40,
                'sejahtera_3_plus' => 50,
                'jumlah_kk' => 100,
                'staging_raw_id' => $stagingId,
            ]
        ]);

        $this->actingAs($admin)->postJson("/api/v1/admin/approvals/{$submission->id}/approve", [
            'notes' => 'Approved'
        ])->assertStatus(200);

        // O
        $this->assertDatabaseHas('operasional.kesejahteraan', [
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 10,
        ]);

        $submission->refresh();
        $this->assertEquals('APPROVED_AND_PUBLISHED', $submission->status);

        // T
        $this->assertDatabaseHas('system.audit_logs', [
            'user_id' => $admin->id,
            'event' => 'APPROVE_SUBMISSION',
            'target_type' => 'DataSubmission',
            'target_id' => $submission->id
        ]);
    }

    // S. rejection does not modify operational data
    public function test_rejection_does_not_modify_operational_data()
    {
        $desaId = $this->createDesa();
        $operator = $this->createOperator();
        $admin = $this->createAdmin();
        
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'KESEJAHTERAAN',
            'periode' => '2027-01-01',
            'source_filename' => 'test.csv',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $operator->id,
            'submitted_at' => Carbon::now()
        ]);

        DataSubmissionRecord::create([
            'id' => Str::uuid()->toString(),
            'submission_id' => $submission->id,
            'desa_id' => $desaId,
            'action' => 'UPSERT',
            'payload' => [
                'tanggal_update' => '2027-01-01',
                'pra_sejahtera' => 999,
                'staging_raw_id' => Str::uuid()->toString(),
            ]
        ]);

        $this->actingAs($admin)->postJson("/api/v1/admin/approvals/{$submission->id}/reject", [
            'rejection_reason' => 'Rejected'
        ])->assertStatus(200);

        $this->assertDatabaseMissing('operasional.kesejahteraan', [
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 999,
        ]);

        $submission->refresh();
        $this->assertEquals('REJECTED', $submission->status);
    }
}
