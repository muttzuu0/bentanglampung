<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalDataUnavailableException;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CanonicalQuerySecurityTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
    }

    /**
     * Test 1: Malicious or unverified dataset key throws 422 / CanonicalValidationException
     */
    public function test_arbitrary_dataset_key_rejected(): void
    {
        $this->expectException(CanonicalValidationException::class);

        $queryService = app(CanonicalQueryService::class);
        $req = new CanonicalQueryRequest(
            datasetKey: 'users; DROP TABLE users; --',
            level: 'provinsi'
        );

        $queryService->query($req);
    }

    /**
     * Test 2: Malicious or unknown indicator key throws 422 / CanonicalValidationException
     */
    public function test_arbitrary_indicator_key_rejected(): void
    {
        $this->expectException(CanonicalValidationException::class);

        $queryService = app(CanonicalQueryService::class);
        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: "non_existent_col' OR 1=1 --",
            level: 'provinsi'
        );

        $queryService->query($req);
    }

    /**
     * Test 3: Malicious or unwhitelisted dimension filter throws 422 / CanonicalValidationException
     */
    public function test_arbitrary_dimension_filter_rejected(): void
    {
        $this->expectException(CanonicalValidationException::class);

        $queryService = app(CanonicalQueryService::class);
        $req = new CanonicalQueryRequest(
            datasetKey: 'pendidikan_sekolah',
            level: 'provinsi',
            dimensionFilters: ['arbitrary_column' => 'value']
        );

        $queryService->query($req);
    }

    /**
     * Test 4: Active publication run isolation:
     * Facts from a hypothetical older or different publication run NEVER leak into results.
     */
    public function test_active_publication_run_isolation(): void
    {
        $activeRunId = app(CanonicalDatasetRegistryService::class)->getActivePublicationRunId();
        $fakeRunId = (string)Str::uuid();

        // Query baseline with active run
        $queryService = app(CanonicalQueryService::class);
        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18'
        );
        $resBaseline = $queryService->query($req);
        $baselineVal = $resBaseline->data['value'];

        // Temporarily insert a superseded publication run to satisfy FK
        DB::table('system.canonical_publication_runs')->insert([
            'id' => $fakeRunId,
            'source_ingestion_run_id' => 'c47e2762-e08a-4cce-8649-b9fb6e4f6204',
            'status' => 'superseded',
            'started_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Temporarily insert a fake row with fakeRunId
        $sampleDesa = DB::table('master_data.desa')->first();
        DB::table('operasional.sosial_penduduk_kk')->insert([
            'id' => (string)Str::uuid(),
            'publication_run_id' => $fakeRunId, // OLD/DIFFERENT RUN
            'desa_id' => $sampleDesa->id,
            'desa_kode' => $sampleDesa->kode,
            'snapshot_date' => '2099-01-01',
            'jumlah_penduduk' => 999999999, // Giant number that would alter sum if leaked
            'natural_key_hash' => 'fake_hash',
            'parsed_payload_hash' => 'fake_hash',
            'created_at' => now(),
        ]);

        try {
            // Query again
            $resAfter = $queryService->query($req);
            $this->assertEquals($baselineVal, $resAfter->data['value'], "Old publication run must NEVER leak into active query results");
        } finally {
            // Clean up fake row and run
            DB::table('operasional.sosial_penduduk_kk')->where('publication_run_id', $fakeRunId)->delete();
            DB::table('system.canonical_publication_runs')->where('id', $fakeRunId)->delete();
        }
    }

    /**
     * Test 5: If active_publication_run_id is null, throws CanonicalDataUnavailableException (HTTP 503)
     */
    public function test_missing_active_run_throws_data_unavailable(): void
    {
        // Temporarily set active run to null
        $activeRunId = DB::table('system.canonical_publication_state')->where('id', 1)->value('active_publication_run_id');
        DB::table('system.canonical_publication_state')->where('id', 1)->update(['active_publication_run_id' => null]);

        try {
            $regService = new CanonicalDatasetRegistryService();
            $this->expectException(CanonicalDataUnavailableException::class);
            $regService->getActivePublicationRunId();
        } finally {
            DB::table('system.canonical_publication_state')->where('id', 1)->update(['active_publication_run_id' => $activeRunId]);
        }
    }

    /**
     * Test 6: Fact endpoint isolation and provenance payload safety
     */
    public function test_fact_endpoint_isolation(): void
    {
        $activeRunId = app(CanonicalDatasetRegistryService::class)->getActivePublicationRunId();
        $sampleFact = DB::table('operasional.sosial_penduduk_kk')
            ->where('publication_run_id', $activeRunId)
            ->first();

        $this->assertNotNull($sampleFact);

        // HTTP GET request to fact endpoint
        $response = $this->getJson("/api/v1/public/canonical/fact/kependudukan_penduduk_kk/{$sampleFact->id}");
        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'active_publication_run_id' => $activeRunId,
        ]);

        // Query non-existent or fake UUID -> 404
        $fakeUuid = (string)Str::uuid();
        $response404 = $this->getJson("/api/v1/public/canonical/fact/kependudukan_penduduk_kk/{$fakeUuid}");
        $response404->assertStatus(404);
    }
}
