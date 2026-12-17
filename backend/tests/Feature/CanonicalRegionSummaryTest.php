<?php

namespace Tests\Feature;

use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\CanonicalSummaryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CanonicalRegionSummaryTest extends TestCase
{
    protected CanonicalDatasetRegistryService $registryService;
    protected CanonicalQueryService $queryService;
    protected CanonicalSummaryService $summaryService;

    protected function setUp(): void
    {
        parent::setUp();

        $this->registryService = app(CanonicalDatasetRegistryService::class);
        $this->queryService = app(CanonicalQueryService::class);
        $this->summaryService = app(CanonicalSummaryService::class);
    }

    /**
     * Test kabupaten summary resolution by administrative code (1801).
     */
    public function test_kabupaten_summary_resolution_by_code(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/1801/summary');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'status',
            'active_publication_run_id',
            'geography' => [
                'id',
                'kode',
                'nama',
                'tipe',
                'level',
                'administrative_area_km2',
                'child_counts' => [
                    'kecamatan_count',
                    'desa_count',
                ],
            ],
            'metrics',
        ]);

        $data = $response->json();
        $this->assertEquals('success', $data['status']);
        $this->assertEquals('1801', $data['geography']['kode']);
        $this->assertStringContainsString('LAMPUNG SELATAN', strtoupper($data['geography']['nama']));
        $this->assertEquals('Kabupaten', $data['geography']['tipe']);
        $this->assertEquals(17, $data['geography']['child_counts']['kecamatan_count']);
        $this->assertEquals(260, $data['geography']['child_counts']['desa_count']);
        $this->assertGreaterThan(2000, $data['geography']['administrative_area_km2']);
    }

    /**
     * Test kabupaten summary resolution by legacy/slug alias (lampungselatan).
     */
    public function test_kabupaten_summary_resolution_by_slug(): void
    {
        $resCode = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/1801/summary');
        $resSlug = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/lampungselatan/summary');

        $resSlug->assertStatus(200);
        $dataCode = $resCode->json();
        $dataSlug = $resSlug->json();

        // Must resolve to exact same entity
        $this->assertEquals($dataCode['geography']['id'], $dataSlug['geography']['id']);
        $this->assertEquals($dataCode['geography']['kode'], $dataSlug['geography']['kode']);
        $this->assertEquals($dataCode['geography']['nama'], $dataSlug['geography']['nama']);
        $this->assertEquals($dataCode['metrics']['total_penduduk']['value'], $dataSlug['metrics']['total_penduduk']['value']);
    }

    /**
     * Test kabupaten summary resolution by UUID.
     */
    public function test_kabupaten_summary_resolution_by_uuid(): void
    {
        $kab = DB::table('master_data.kabupaten')->where('kode', '1801')->first();
        $this->assertNotNull($kab);

        $response = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/' . $kab->id . '/summary');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('1801', $data['geography']['kode']);
        $this->assertEquals($kab->id, $data['geography']['id']);
    }

    /**
     * Test Kota resolution (1871 / bandarlampung) ensuring tipe is 'Kota'.
     */
    public function test_kota_summary_resolution(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/1871/summary');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('1871', $data['geography']['kode']);
        $this->assertEquals('Kota', $data['geography']['tipe']);
        $this->assertStringContainsString('BANDAR LAMPUNG', strtoupper($data['geography']['nama']));
        $this->assertEquals(20, $data['geography']['child_counts']['kecamatan_count']);
        $this->assertEquals(126, $data['geography']['child_counts']['desa_count']);
    }

    /**
     * Test cross-consumer parity: Summary raw value vs CanonicalQueryService raw value.
     */
    public function test_cross_consumer_parity_raw_values(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/1801/summary');
        $response->assertStatus(200);
        $summaryVal = $response->json()['metrics']['total_penduduk']['value'];

        $queryReq = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'kabupaten',
            kode: '1801',
            temporalMode: 'latest'
        );
        $queryRes = $this->queryService->query($queryReq);
        $queryVal = $queryRes->data['value'];

        $this->assertEquals($queryVal, $summaryVal, 'Summary service and Query service must have exact zero raw parity delta');
    }

    /**
     * Test lower-level summary at kecamatan level.
     */
    public function test_lower_level_summary_kecamatan(): void
    {
        // 180601 = Kecamatan Wonosobo
        $response = $this->getJson('/api/v1/public/canonical/wilayah/kecamatan/180601/summary');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('kecamatan', $data['geography']['level']);
        $this->assertEquals('180601', $data['geography']['kode']);
        $this->assertEquals(16, $data['geography']['child_counts']['desa_count']);
    }

    /**
     * Test lower-level summary at desa level.
     */
    public function test_lower_level_summary_desa(): void
    {
        // 1806012039 = Pekon/Desa Kota Batu in Wonosobo
        $response = $this->getJson('/api/v1/public/canonical/wilayah/desa/1806012039/summary');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('desa', $data['geography']['level']);
        $this->assertEquals('1806012039', $data['geography']['kode']);
        $this->assertEquals(1, $data['geography']['child_counts']['desa_count']);
    }

    /**
     * Test fail-closed behavior on invalid identifier or level.
     */
    public function test_fail_closed_invalid_identifier(): void
    {
        $res1 = $this->getJson('/api/v1/public/canonical/wilayah/kabupaten/99999999/summary');
        $res1->assertStatus(422);

        $res2 = $this->getJson('/api/v1/public/canonical/wilayah/invalid_level/1801/summary');
        $res2->assertStatus(422);
    }
}
