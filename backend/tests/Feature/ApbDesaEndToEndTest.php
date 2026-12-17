<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\DataSubmission;
use App\Models\System\DataSubmissionRecord;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Services\Publishing\DatasetPublisherRegistry;
use App\Services\Publishing\Publishers\GenericDatasetPublisher;

class ApbDesaEndToEndTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
                parent::setUp();
        
        $this->mock(\App\Services\System\RbacService::class, function ($mock) {
            $mock->shouldReceive('userHasAnyPermission')
                 ->andReturnUsing(function ($user, $permissions) {
                     return true; // Bypass RBAC for E2E since we are testing publisher/flow
                 });
        });
        
        $this->app->singleton(DatasetPublisherRegistry::class, function ($app) {
            $registry = new DatasetPublisherRegistry();
            $registry->register(new \App\Services\Publishing\Publishers\StatistikPendudukPublisher());
            $registry->register(new GenericDatasetPublisher(
                'APB_DESA',
                'operasional.apb_desa',
                ['desa_id', 'tahun'],
                ['pendapatan', 'belanja', 'pembiayaan', 'staging_raw_id']
            ));
            return $registry;
        });
    }

    private function createAdmin()
    {
        return User::factory()->create(['email' => 'admin_APB_DESA@test.com']);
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
        DB::table('master_data.provinsi')->insert(['id' => $provinsiId, 'kode' => '18', 'nama' => 'LAMPUNG']);
        
        $kabupatenId = Str::uuid()->toString();
        DB::table('master_data.kabupaten')->insert(['id' => $kabupatenId, 'provinsi_id' => $provinsiId, 'kode' => '1801', 'nama' => 'LAMPUNG BARAT']);
        
        $kecamatanId = Str::uuid()->toString();
        DB::table('master_data.kecamatan')->insert(['id' => $kecamatanId, 'kabupaten_id' => $kabupatenId, 'kode' => '180101', 'nama' => 'BALIK BUKIT']);
        
        $desaId = Str::uuid()->toString();
        DB::table('master_data.desa')->insert(['id' => $desaId, 'kecamatan_id' => $kecamatanId, 'kode' => '1801012001', 'nama' => 'PADANG CAHYA']);
        
        return $desaId;
    }

    public function test_approval_publishes_correctly_and_creates_audit_log()
    {
        $admin = $this->createAdmin();
        $desaId = $this->createDesa();
        
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'APB_DESA',
            'submitted_by' => $admin->id,
            'status' => 'READY_FOR_REVIEW',
            'submitted_at' => Carbon::now()
        ]);

        $stagingId = $this->createStaging();

        DataSubmissionRecord::create([
            'id' => Str::uuid()->toString(),
            'submission_id' => $submission->id,
            'desa_id' => $desaId,
            'action' => 'UPSERT',
            'payload' => array_merge([
                'tahun' => 2026,
                'pendapatan' => 100,
                'belanja' => 100,
                'pembiayaan' => 100
            ], ['staging_raw_id' => $stagingId])
        ]);

        $this->actingAs($admin)->postJson("/api/v1/admin/approvals/{$submission->id}/approve", [
            'notes' => 'Approved via E2E test'
        ])->assertStatus(200);

        $submission->refresh();
        $this->assertEquals('APPROVED_AND_PUBLISHED', $submission->status);

        $this->assertDatabaseHas('system.audit_logs', [
            'user_id' => $admin->id,
            'event' => 'APPROVE_SUBMISSION',
            'target_type' => 'DataSubmission',
            'target_id' => $submission->id
        ]);

        $this->assertDatabaseHas('operasional.apb_desa', array_merge([
            'tahun' => 2026,
            'pendapatan' => 100,
            'belanja' => 100,
            'pembiayaan' => 100
        ], ['desa_id' => $desaId]));
    }
}