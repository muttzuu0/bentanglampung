<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalGeographyScopeService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use Illuminate\Support\Facades\DB;

class CanonicalTemporalTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
    }

    /**
     * Test 1: Logical series components are machine-derived from natural_key minus temporal field
     */
    public function test_logical_series_derived_from_natural_key(): void
    {
        $registryService = app(CanonicalDatasetRegistryService::class);
        
        // Flat dataset
        $flatSeries = $registryService->getLogicalSeriesComponents('kependudukan_penduduk_kk');
        $this->assertEquals(['desa_id'], $flatSeries);

        // Dimensional dataset 1
        $schoolSeries = $registryService->getLogicalSeriesComponents('pendidikan_sekolah');
        $this->assertEquals(['desa_id', 'jenis_sekolah'], $schoolSeries);

        // Dimensional dataset 2
        $transSeries = $registryService->getLogicalSeriesComponents('infrastruktur_transportasi');
        $this->assertEquals(['desa_id', 'kategori', 'jenis_prasarana'], $transSeries);

        // Dimensional dataset 3
        $econSeries = $registryService->getLogicalSeriesComponents('kelembagaan_lembaga_ekonomi');
        $this->assertEquals(['desa_id', 'kategori', 'status_aktif'], $econSeries);
    }

    /**
     * Test 2: Latest-before-aggregation temporal resolution:
     * Does not SUM across historical snapshots for the same logical series.
     */
    public function test_latest_mode_selects_latest_per_series_before_aggregation(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18',
            temporalMode: 'latest'
        );

        $res = $queryService->query($req);

        $this->assertNotNull($res->data['value']);
        $this->assertGreaterThan(0, $res->data['value']);
        $this->assertEquals('latest', $res->temporal['temporal_mode']);
        $this->assertNotNull($res->temporal['selected_min_snapshot_date']);
        $this->assertNotNull($res->temporal['selected_max_snapshot_date']);
        $this->assertGreaterThanOrEqual(1, count($res->temporal['distinct_snapshot_dates']));

        // Verify that observation_count is <= total villages (one observation per village in flat dataset)
        $this->assertLessThanOrEqual($res->geography['scope_village_count'], $res->temporal['observation_count']);
    }

    /**
     * Test 3: As-of mode filters to observations where snapshot_date <= as_of
     */
    public function test_as_of_mode_respects_boundary(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $asOfDate = '2024-12-31';
        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18',
            temporalMode: 'as_of',
            asOf: $asOfDate
        );

        $res = $queryService->query($req);

        if ($res->temporal['observation_count'] > 0) {
            $this->assertLessThanOrEqual($asOfDate, $res->temporal['selected_max_snapshot_date']);
            foreach ($res->temporal['distinct_snapshot_dates'] as $d) {
                $this->assertLessThanOrEqual($asOfDate, $d);
            }
        }
    }

    /**
     * Test 4: Exact mode requires snapshot_date and returns strictly that date
     */
    public function test_exact_mode_requires_date_and_strictly_matches(): void
    {
        $queryService = app(CanonicalQueryService::class);

        // Find an existing snapshot date
        $sampleDate = DB::table('operasional.sosial_penduduk_kk')
            ->where('publication_run_id', 'e00593ad-3d64-429b-85bc-1e9058db7c25')
            ->value('snapshot_date');

        $this->assertNotNull($sampleDate);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18',
            temporalMode: 'exact',
            snapshotDate: $sampleDate
        );

        $res = $queryService->query($req);

        $this->assertNotNull($res->data['value']);
        $this->assertEquals($sampleDate, $res->temporal['selected_min_snapshot_date']);
        $this->assertEquals($sampleDate, $res->temporal['selected_max_snapshot_date']);
        $this->assertEquals([$sampleDate], $res->temporal['distinct_snapshot_dates']);
    }

    /**
     * Test 5: Timeseries mode groups by snapshot_date and preserves historical points
     */
    public function test_timeseries_mode_groups_by_date_without_collapsing(): void
    {
        $queryService = app(CanonicalQueryService::class);

        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: 'provinsi',
            kode: '18',
            temporalMode: 'timeseries'
        );

        $res = $queryService->query($req);

        $this->assertArrayHasKey('points', $res->data);
        $points = $res->data['points'];
        $this->assertNotEmpty($points);

        foreach ($points as $p) {
            $this->assertArrayHasKey('snapshot_date', $p);
            $this->assertArrayHasKey('value', $p);
            $this->assertArrayHasKey('observation_count', $p);
            $this->assertArrayHasKey('observed_village_count', $p);
            $this->assertArrayHasKey('coverage_percentage', $p);
        }
    }
}
