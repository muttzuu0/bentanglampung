<?php

namespace Tests\Feature;

use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CanonicalAllDatasetsTest extends TestCase
{
    protected CanonicalDatasetRegistryService $registryService;
    protected CanonicalQueryService $queryService;
    protected string $activeRunId;
    protected array $activeDatasets;

    protected function setUp(): void
    {
        parent::setUp();

        $this->registryService = app(CanonicalDatasetRegistryService::class);
        $this->queryService = app(CanonicalQueryService::class);
        $this->activeRunId = $this->registryService->getActivePublicationRunId();
        $this->activeDatasets = $this->registryService->getPublicDatasets();
    }

    /**
     * Test that active publication datasets set matches registry exactly with 35 datasets.
     */
    public function test_exact_35_active_publication_dataset_membership(): void
    {
        $pubDatasets = DB::table('system.canonical_publication_datasets')
            ->where('publication_run_id', $this->activeRunId)
            ->where('status', 'validated')
            ->pluck('dataset_key')
            ->toArray();

        $this->assertCount(35, $pubDatasets);
        $this->assertCount(35, $this->activeDatasets);

        $serviceKeys = array_keys($this->activeDatasets);
        sort($pubDatasets);
        sort($serviceKeys);

        $missing = array_diff($pubDatasets, $serviceKeys);
        $extra = array_diff($serviceKeys, $pubDatasets);

        $this->assertEmpty($missing, 'CanonicalQueryService must not be missing active publication datasets: ' . json_encode($missing));
        $this->assertEmpty($extra, 'CanonicalQueryService must not contain extra unvalidated datasets: ' . json_encode($extra));
        $this->assertEquals($pubDatasets, $serviceKeys);
    }

    /**
     * Test query execution across all 35 active publication datasets.
     */
    public function test_all_35_active_datasets_query_execution(): void
    {
        $this->assertCount(35, $this->activeDatasets);

        foreach ($this->activeDatasets as $datasetKey => $meta) {
            $this->assertNotEmpty($meta['indicators'], "Dataset {$datasetKey} has no indicator definitions");
            $firstIndicator = $meta['indicators'][0];
            $indKey = $firstIndicator['indicator_key'];

            $req = new CanonicalQueryRequest(
                datasetKey: $datasetKey,
                indicatorKey: $indKey,
                level: 'provinsi',
                kode: '18',
                temporalMode: 'latest'
            );

            $res = $this->queryService->query($req);

            $this->assertEquals('success', $res->data['aggregation_method'] !== null ? 'success' : 'fail');
            $this->assertEquals($this->activeRunId, $res->metadata['active_publication_run_id']);
            $this->assertArrayHasKey('observation_count', $res->temporal);
            $this->assertGreaterThanOrEqual(0, $res->temporal['observation_count']);

            // Assert physical table exists and has facts in active publication
            $targetTable = $meta['canonical_target_table'];
            $factCount = DB::table("operasional.{$targetTable}")
                ->where('publication_run_id', $this->activeRunId)
                ->count();
            $this->assertGreaterThan(0, $factCount, "Target table operasional.{$targetTable} has no facts in active run");
        }
    }

    /**
     * Test fail-closed: Stale / unvalidated / pending datasets must reject query with 422.
     */
    public function test_stale_dataset_query_fails_closed(): void
    {
        $staleDatasets = [
            'infrastruktur_apbdesa',
            'kependudukan_agama',
            'kelembagaan_posyandu',
            'kesehatan_gizi_buruk',
            'pendidikan_keagamaan',
        ];

        foreach ($staleDatasets as $staleKey) {
            $caught = false;
            try {
                $req = new CanonicalQueryRequest(
                    datasetKey: $staleKey,
                    indicatorKey: 'any_indicator',
                    level: 'provinsi',
                    kode: '18'
                );
                $this->queryService->query($req);
            } catch (CanonicalValidationException $e) {
                $caught = true;
                $this->assertStringContainsString('is not a verified active public canonical dataset', $e->getMessage());
            }
            $this->assertTrue($caught, "Query on stale dataset {$staleKey} did not throw CanonicalValidationException");

            // Also test via shadow HTTP endpoint returns 422
            $res = $this->getJson("/api/v1/public/canonical/data/{$staleKey}?indicator=any&level=provinsi&kode=18");
            $res->assertStatus(422);
        }
    }

    /**
     * Test shadow API endpoint GET /api/v1/public/canonical/datasets parity.
     */
    public function test_datasets_api_endpoint_parity(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/datasets');
        $response->assertStatus(200);

        $json = $response->json();
        $this->assertEquals('success', $json['status']);
        $this->assertEquals($this->activeRunId, $json['active_publication_run_id']);
        $this->assertEquals(35, $json['total_datasets']);

        $returnedKeys = array_column($json['datasets'], 'dataset_key');
        sort($returnedKeys);

        $expectedKeys = array_keys($this->activeDatasets);
        sort($expectedKeys);

        $this->assertEquals($expectedKeys, $returnedKeys);
    }
}
