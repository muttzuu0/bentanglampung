<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\DataSubmission;
use App\Models\System\DataSubmissionRecord;
use App\Services\Publishing\Publishers\GenericDatasetPublisher;
use App\Services\Publishing\DatasetPublisherRegistry;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;
use App\Enums\DatasetReadiness;

class KesejahteraanPipelineTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Mock dataset publisher for testing without modifying real AppServiceProvider
        $this->app->singleton(DatasetPublisherRegistry::class, function ($app) {
            $registry = new DatasetPublisherRegistry();
            
            // Normally STATISTIK_PENDUDUK is ready
            $registry->register(new \App\Services\Publishing\Publishers\StatistikPendudukPublisher());
            
            // We need to bypass the registry's status check for testing since it's hardcoded to BLOCKED.
            // Wait, we can't easily mock the internal array without Reflection.
            // Instead, we will test the publisher logic directly.
            
            return $registry;
        });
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
        DB::table('master_data.desa')->insert(['id' => $desaId, 'kode' => '12345678', 'nama' => 'Desa Test', 'kecamatan_id' => $kecamatanId]);

        return $desaId;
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

    private function getPublisher()
    {
        return new GenericDatasetPublisher(
            'KESEJAHTERAAN',
            'operasional.kesejahteraan',
            ['desa_id', 'tanggal_update'],
            ['pra_sejahtera', 'sejahtera_1', 'sejahtera_2', 'sejahtera_3', 'sejahtera_3_plus', 'jumlah_kk', 'staging_raw_id']
        );
    }

    public function test_publisher_can_publish_new_submission()
    {
        $desaId = $this->createDesa();
        $stagingId = $this->createStaging();
        
        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'KESEJAHTERAAN',
            'periode' => '2027-01-01',
            'source_filename' => 'test.csv',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => User::factory()->create()->id,
            'submitted_at' => Carbon::now()
        ]);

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
                'staging_raw_id' => $stagingId
            ]
        ]);

        $publisher = $this->getPublisher();
        $publisher->publish($submission);

        $this->assertDatabaseHas('operasional.kesejahteraan', [
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 10,
            'sejahtera_1' => 20,
            'sejahtera_2' => 30,
            'sejahtera_3' => 40,
            'sejahtera_3_plus' => 50,
            'jumlah_kk' => 100,
        ]);
    }

    public function test_publisher_can_upsert_existing_data()
    {
        $desaId = $this->createDesa();
        $oldStagingId = $this->createStaging();
        $newStagingId = $this->createStaging();
        
        DB::table('operasional.kesejahteraan')->insert([
            'id' => Str::uuid()->toString(),
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 5,
            'sejahtera_1' => 5,
            'sejahtera_2' => 5,
            'sejahtera_3' => 5,
            'sejahtera_3_plus' => 5,
            'jumlah_kk' => 25,
            'staging_raw_id' => $oldStagingId,
            'created_at' => Carbon::now(),
            'updated_at' => Carbon::now()
        ]);

        $submission = DataSubmission::create([
            'id' => Str::uuid()->toString(),
            'dataset_identifier' => 'KESEJAHTERAAN',
            'periode' => '2027-01-01',
            'source_filename' => 'test2.csv',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => User::factory()->create()->id,
            'submitted_at' => Carbon::now()
        ]);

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
                'staging_raw_id' => $newStagingId
            ]
        ]);

        $publisher = $this->getPublisher();
        $publisher->publish($submission);

        $this->assertDatabaseHas('operasional.kesejahteraan', [
            'desa_id' => $desaId,
            'tanggal_update' => '2027-01-01',
            'pra_sejahtera' => 10, // Updated!
            'jumlah_kk' => 100,
        ]);
        
        // Ensure there is only 1 record
        $count = DB::table('operasional.kesejahteraan')
            ->where('desa_id', $desaId)
            ->where('tanggal_update', '2027-01-01')
            ->count();
        $this->assertEquals(1, $count);
    }
}
