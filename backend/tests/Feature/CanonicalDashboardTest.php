<?php

namespace Tests\Feature;

use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\CanonicalSummaryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CanonicalDashboardTest extends TestCase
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
     * Test public dashboard at provinsi level (default).
     */
    public function test_dashboard_provinsi_level_structure_and_contracts(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/dashboard');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'status',
            'metadata' => [
                'active_publication_run_id',
                'content_fingerprint',
                'generated_at',
            ],
            'geography' => [
                'level',
                'kode',
                'nama',
                'administrative_area_km2',
                'child_counts' => [
                    'kabupaten_count',
                    'kecamatan_count',
                    'desa_count',
                ],
            ],
            'temporal',
            'coverage',
            'cards' => [
                'kabupaten_kota',
                'kecamatan',
                'desa_kelurahan',
                'luas_wilayah',
                'total_penduduk',
                'total_kk',
                'kepadatan_penduduk',
                'total_sekolah',
                'total_tenaga_medis',
                'total_prasarana_kesehatan',
                'rasio_murid_guru',
                'total_prasarana_transportasi',
            ],
            'charts' => [
                'demografi_regional',
                'gender_composition',
                'pendidikan_jenjang',
                'kesehatan_tenaga',
                'demografi_timeseries',
            ],
        ]);

        $data = $response->json();
        $this->assertEquals('success', $data['status']);
        $this->assertEquals('18', $data['geography']['kode']);
        $this->assertEquals('provinsi', $data['geography']['level']);
        $this->assertEquals(15, $data['geography']['child_counts']['kabupaten_count']);
        $this->assertEquals(229, $data['geography']['child_counts']['kecamatan_count']);
        $this->assertEquals(2630, $data['geography']['child_counts']['desa_count']);

        // Check cards values
        $this->assertGreaterThan(0, $data['cards']['total_penduduk']['value']);
        $this->assertEquals('jiwa', $data['cards']['total_penduduk']['unit']);
        $this->assertGreaterThan(0, $data['cards']['total_kk']['value']);
        $this->assertEquals('kk', $data['cards']['total_kk']['unit']);
        $this->assertGreaterThan(0, $data['cards']['kepadatan_penduduk']['value']);
        $this->assertEquals('jiwa/km2', $data['cards']['kepadatan_penduduk']['unit']);
    }

    /**
     * Test cross-consumer raw parity between Dashboard adapter and CanonicalQueryService.
     */
    public function test_cross_consumer_raw_parity_provinsi(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/dashboard');
        $response->assertStatus(200);
        $dashVal = $response->json()['cards']['total_penduduk']['value'];

        $queryReq = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18',
            temporalMode: 'latest'
        );
        $queryRes = $this->queryService->query($queryReq);
        $queryVal = $queryRes->data['value'];

        $summaryRes = $this->summaryService->getSummary('provinsi', '18', 'latest');
        $summaryVal = $summaryRes['metrics']['total_penduduk']['value'];

        $this->assertEquals($queryVal, $dashVal, 'Dashboard and CanonicalQuery raw values must match exactly (delta = 0)');
        $this->assertEquals($summaryVal, $dashVal, 'Dashboard and CanonicalSummary raw values must match exactly (delta = 0)');
    }

    /**
     * Test dashboard query for kabupaten level (1801 Lampung Selatan).
     */
    public function test_dashboard_kabupaten_level_parity(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/dashboard?level=kabupaten&kode=1801');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('1801', $data['geography']['kode']);
        $this->assertEquals(706337, $data['cards']['total_penduduk']['value']);
        $this->assertEquals(214394, $data['cards']['total_kk']['value']);
        $this->assertEquals(316.83, $data['cards']['kepadatan_penduduk']['value']);
        $this->assertEquals(1656, $data['cards']['total_sekolah']['value']);
        $this->assertEquals(762, $data['cards']['total_tenaga_medis']['value']);
    }

    /**
     * Test dashboard query for kota level (1871 Kota Bandar Lampung).
     */
    public function test_dashboard_kota_level_parity(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/dashboard?level=kabupaten&kode=1871');
        $response->assertStatus(200);

        $data = $response->json();
        $this->assertEquals('1871', $data['geography']['kode']);
        $this->assertEquals('Kota', $data['geography']['tipe']);
        $this->assertEquals(745387, $data['cards']['total_penduduk']['value']);
        $this->assertEquals(3996.27, $data['cards']['kepadatan_penduduk']['value']);
    }

    /**
     * Test charts metadata and items contracts.
     */
    public function test_dashboard_charts_contracts(): void
    {
        $response = $this->getJson('/api/v1/public/canonical/dashboard');
        $response->assertStatus(200);
        $charts = $response->json()['charts'];

        // 1. Regional demographic comparison
        $this->assertEquals('demografi_regional', $charts['demografi_regional']['chart_key']);
        $this->assertCount(15, $charts['demografi_regional']['items']);
        $this->assertEquals('jiwa', $charts['demografi_regional']['unit']);

        // 2. Gender composition
        $this->assertEquals('gender_composition', $charts['gender_composition']['chart_key']);
        $this->assertCount(2, $charts['gender_composition']['items']);
        $this->assertEquals('Laki-Laki', $charts['gender_composition']['items'][0]['label']);
        $this->assertEquals('Perempuan', $charts['gender_composition']['items'][1]['label']);

        // 3. Education levels
        $this->assertEquals('pendidikan_jenjang', $charts['pendidikan_jenjang']['chart_key']);
        $this->assertEquals('unit', $charts['pendidikan_jenjang']['unit']);
        $this->assertNotEmpty($charts['pendidikan_jenjang']['items']);

        // 4. Health personnel
        $this->assertEquals('kesehatan_tenaga', $charts['kesehatan_tenaga']['chart_key']);
        $this->assertEquals('orang', $charts['kesehatan_tenaga']['unit']);
        $this->assertNotEmpty($charts['kesehatan_tenaga']['items']);

        // 5. Timeseries
        $this->assertEquals('demografi_timeseries', $charts['demografi_timeseries']['chart_key']);
        $this->assertNotEmpty($charts['demografi_timeseries']['points']);
        $firstPt = $charts['demografi_timeseries']['points'][0];
        $this->assertArrayHasKey('snapshot_date', $firstPt);
        $this->assertArrayHasKey('value', $firstPt);
        $this->assertArrayHasKey('coverage_percentage', $firstPt);
    }

    /**
     * Test fail-closed validation on invalid parameters.
     */
    public function test_dashboard_fail_closed_validation(): void
    {
        $res1 = $this->getJson('/api/v1/public/canonical/dashboard?level=benua');
        $res1->assertStatus(422);

        $res2 = $this->getJson('/api/v1/public/canonical/dashboard?level=kabupaten&kode=999999');
        $res2->assertStatus(422);
    }
}
