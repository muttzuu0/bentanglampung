<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\CanonicalSummaryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use Illuminate\Support\Facades\DB;

class CanonicalAggregationTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
    }

    /**
     * Test 1: Additive measure computes exact integer sum
     */
    public function test_additive_measure_sums_correctly(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertEquals(6954270, $res->data['value']);
        $this->assertEquals('sum', $res->data['aggregation_method']);
    }

    /**
     * Test 2: Qualitative attribute preserves string value and does not coerce to number
     */
    public function test_qualitative_attribute_handling(): void
    {
        $queryService = app(CanonicalQueryService::class);

        // Regional level: returns distribution
        $reqReg = new CanonicalQueryRequest(
            datasetKey: 'kelembagaan_lembaga_keamanan',
            indicatorKey: 'pos_kamling_status',
            level: 'kabupaten',
            kode: '1806'
        );

        $resReg = $queryService->query($reqReg);
        $this->assertNull($resReg->data['value']);
        $this->assertTrue($resReg->data['is_distribution']);
        $this->assertArrayHasKey('distribution', $resReg->data);

        // Detail / Desa level: returns exact string value
        $sampleDesaKode = DB::table('operasional.pemdes_lembaga_keamanan')
            ->where('publication_run_id', 'e00593ad-3d64-429b-85bc-1e9058db7c25')
            ->value('desa_kode');

        $reqDesa = new CanonicalQueryRequest(
            datasetKey: 'kelembagaan_lembaga_keamanan',
            indicatorKey: 'pos_kamling_status',
            level: 'desa',
            kode: $sampleDesaKode
        );

        $resDesa = $queryService->query($reqDesa);
        $this->assertNotNull($resDesa->data['value']);
        $this->assertIsString($resDesa->data['value']);
        $this->assertContains($resDesa->data['value'], ['Ada', 'Tidak Ada']);
    }

    /**
     * Test 3: Dimension filtering and grouping
     */
    public function test_dimension_filtering_and_grouping(): void
    {
        $queryService = app(CanonicalQueryService::class);

        // Filter by dimension jenis_sekolah = 'SD'
        $reqFilter = new CanonicalQueryRequest(
            datasetKey: 'pendidikan_sekolah',
            indicatorKey: 'jumlah_sekolah',
            level: 'provinsi',
            kode: '18',
            dimensionFilters: ['jenis_sekolah' => 'SD']
        );

        $resFilter = $queryService->query($reqFilter);
        $this->assertNotNull($resFilter->data['value']);
        $sdTotal = $resFilter->data['value'];

        // Group by dimensions
        $reqGroup = new CanonicalQueryRequest(
            datasetKey: 'pendidikan_sekolah',
            indicatorKey: 'jumlah_sekolah',
            level: 'provinsi',
            kode: '18',
            groupByDimensions: true
        );

        $resGroup = $queryService->query($reqGroup);
        $this->assertTrue($resGroup->data['is_grouped']);
        $this->assertArrayHasKey('breakdown', $resGroup->data);
        $this->assertNotEmpty($resGroup->data['breakdown']);

        // Check SD exists in breakdown and matches
        $foundSd = false;
        foreach ($resGroup->data['breakdown'] as $b) {
            if (($b['dimensions']['jenis_sekolah'] ?? '') === 'SD') {
                $this->assertEquals($sdTotal, $b['value']);
                $foundSd = true;
                break;
            }
        }
        $this->assertTrue($foundSd, "SD breakdown must exist in grouped results");
    }

    /**
     * Test 4: Derived metric student-teacher ratio (rasio_murid_guru)
     */
    public function test_derived_student_teacher_ratio(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'pendidikan_sekolah',
            indicatorKey: 'rasio_murid_guru',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertNotNull($res->data['value']);
        $this->assertEquals(18.17, $res->data['value']);
        $this->assertTrue($res->derivedMetadata['derived']);
        $this->assertFalse($res->derivedMetadata['denominator_zero']);
    }

    /**
     * Test 5: Derived metric population density (kepadatan) with geodesic area and coverage metadata
     */
    public function test_derived_population_density(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'kepadatan',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertNotNull($res->data['value']);
        $this->assertEquals(207.13, $res->data['value']);
        $this->assertGreaterThan(0, $res->geography['administrative_area_km2']);
        $this->assertGreaterThan(0, $res->geography['scope_village_count']);
        $this->assertGreaterThan(0, $res->geography['observed_village_count']);
        $this->assertGreaterThan(0, $res->geography['coverage_percentage']);
    }

    /**
     * Test 6: Derived metric political participation (tingkat_partisipasi)
     */
    public function test_derived_political_participation(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'sosial_budaya_partisipasi_politik',
            indicatorKey: 'tingkat_partisipasi',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertNotNull($res->data['value']);
        $this->assertGreaterThan(0, $res->data['value']);
        $this->assertLessThanOrEqual(100, $res->data['value']);
    }

    /**
     * Test 7: Derived metric weighted irrigation percentages (irigasi_primer_rusak_persen)
     */
    public function test_derived_irrigation_weighted_percentage(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'infrastruktur_irigasi',
            indicatorKey: 'irigasi_primer_rusak_persen',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertNotNull($res->data['value']);
        $this->assertGreaterThanOrEqual(0, $res->data['value']);
        $this->assertLessThanOrEqual(100, $res->data['value']);
    }

    /**
     * Test 8: Cross-dataset derived metric medical personnel per 1000 population
     */
    public function test_derived_medical_personnel_ratio(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kesehatan_tenaga_medis',
            indicatorKey: 'rasio_tenaga_medis_penduduk',
            level: 'provinsi',
            kode: '18'
        );

        $res = $queryService->query($req);
        $this->assertNotNull($res->data['value']);
        $this->assertGreaterThan(0, $res->data['value']);
        $this->assertArrayHasKey('dependencies', $res->derivedMetadata);
        $this->assertContains('kependudukan_penduduk_kk.jumlah_penduduk', $res->derivedMetadata['dependencies']);
    }

    /**
     * Test 9: Regional summary service returns unit-compatible verified metrics
     */
    public function test_canonical_summary_service(): void
    {
        $summaryService = app(CanonicalSummaryService::class);

        $summary = $summaryService->getSummary('provinsi', '18');

        $this->assertArrayHasKey('geography', $summary);
        $this->assertArrayHasKey('metrics', $summary);
        $this->assertEquals(11, count($summary['metrics']));

        // Assert all metrics have independent temporal metadata
        foreach ($summary['metrics'] as $key => $m) {
            $this->assertArrayHasKey('unit', $m);
            $this->assertArrayHasKey('temporal', $m);
            $this->assertArrayHasKey('coverage', $m);
        }

        $this->assertEquals(6954270, $summary['metrics']['total_penduduk']['value']);
        $this->assertEquals(18.17, $summary['metrics']['rasio_murid_guru']['value']);
    }
}
