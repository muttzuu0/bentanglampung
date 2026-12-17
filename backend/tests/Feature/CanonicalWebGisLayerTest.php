<?php

namespace Tests\Feature;

use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CanonicalWebGisLayerTest extends TestCase
{
    protected CanonicalDatasetRegistryService $registryService;
    protected CanonicalQueryService $queryService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->registryService = app(CanonicalDatasetRegistryService::class);
        $this->queryService = app(CanonicalQueryService::class);
    }

    /**
     * Test kabupaten level layer returns all 15 kabupaten with authoritative geometry and canonical statistics.
     */
    public function test_webgis_layer_kabupaten_level(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=jumlah_penduduk&level=kabupaten');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'type',
            'metadata' => [
                'dataset',
                'indicator',
                'indicator_label',
                'origin',
                'unit',
                'temporal_mode',
                'active_publication_run',
                'level',
                'feature_count',
            ],
            'features' => [
                '*' => [
                    'type',
                    'id',
                    'geometry' => ['type', 'coordinates'],
                    'properties' => [
                        'kode',
                        'nama',
                        'value',
                        'unit',
                        'indicator_origin',
                        'coverage',
                        'no_data',
                    ],
                ],
            ],
        ]);

        $data = $response->json();
        $this->assertEquals('FeatureCollection', $data['type']);
        $this->assertEquals('kabupaten', $data['metadata']['level']);
        $this->assertEquals(15, $data['metadata']['feature_count']);
        $this->assertCount(15, $data['features']);

        // Verify value parity with direct CanonicalQueryService query
        $firstFeature = $data['features'][0];
        $kode = $firstFeature['properties']['kode'];

        $directReq = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'kabupaten',
            kode: $kode,
            temporalMode: 'latest'
        );
        $directRes = $this->queryService->query($directReq);

        $this->assertEquals($directRes->data['value'], $firstFeature['properties']['value'], 'WebGIS adapter value must match direct canonical query value exactly');
        $this->assertEquals($directRes->metadata['unit'], $firstFeature['properties']['unit']);
    }

    /**
     * Test kecamatan level layer with parent_code (Tanggamus = 1806).
     */
    public function test_webgis_layer_kecamatan_level_with_parent(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=jumlah_penduduk&level=kecamatan&parent_code=1806');

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals(20, $data['metadata']['feature_count']);
        $this->assertCount(20, $data['features']);

        // Value parity on first kecamatan
        $firstFeature = $data['features'][0];
        $kode = $firstFeature['properties']['kode'];

        $directReq = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'kecamatan',
            kode: $kode,
            temporalMode: 'latest'
        );
        $directRes = $this->queryService->query($directReq);
        $this->assertEquals($directRes->data['value'], $firstFeature['properties']['value']);
    }

    /**
     * Test desa level layer with kecamatan parent_code (Wonosobo = 180601).
     */
    public function test_webgis_layer_desa_level_with_parent(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=jumlah_penduduk&level=desa&parent_code=180601');

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals(16, $data['metadata']['feature_count']);
        $this->assertCount(16, $data['features']);

        $firstFeature = $data['features'][0];
        $this->assertNotNull($firstFeature['geometry']);
        $this->assertFalse($firstFeature['properties']['no_data']);
    }

    /**
     * Test derived indicator (kepadatan).
     */
    public function test_webgis_layer_derived_metric(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=kepadatan&level=kabupaten');

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals('derived', $data['metadata']['origin']);

        $firstFeature = $data['features'][0];
        $this->assertEquals('derived', $firstFeature['properties']['indicator_origin']);
        $this->assertNotNull($firstFeature['properties']['value']);
        $this->assertStringContainsString('jiwa/km2', $firstFeature['properties']['unit']);
    }

    /**
     * Test dimensional dataset with dimension filter (pendidikan_sekolah, jenis_sekolah=SD).
     */
    public function test_webgis_layer_dimension_filter(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=pendidikan_sekolah&indicator=jumlah_sekolah&level=kabupaten&dimensions[jenis_sekolah]=SD');

        $response->assertStatus(200);
        $data = $response->json();
        $this->assertEquals(['jenis_sekolah' => 'SD'], $data['metadata']['dimensions']);

        $firstFeature = $data['features'][0];
        $this->assertNotNull($firstFeature['properties']['value']);
    }

    /**
     * Test fail-closed behavior on invalid dataset or indicator.
     */
    public function test_webgis_layer_fail_closed_validation(): void
    {
        // Stale / invalid dataset
        $res1 = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=invalid_dataset_key&indicator=foo&level=kabupaten');
        $res1->assertStatus(422);

        // Invalid indicator in valid dataset
        $res2 = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=non_existent_ind&level=kabupaten');
        $res2->assertStatus(422);

        // Invalid level
        $res3 = $this->getJson('/api/v1/public/canonical/webgis/layer?dataset=kependudukan_penduduk_kk&indicator=jumlah_penduduk&level=benua');
        $res3->assertStatus(422);
    }
}
