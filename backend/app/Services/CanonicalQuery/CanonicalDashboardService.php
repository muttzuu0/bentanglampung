<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;

class CanonicalDashboardService
{
    public function __construct(
        protected CanonicalDatasetRegistryService $registryService,
        protected CanonicalGeographyScopeService $geographyScopeService,
        protected CanonicalQueryService $queryService,
        protected CanonicalSummaryService $summaryService
    ) {}

    public function getDashboard(
        string $level = 'provinsi',
        string $kode = '18',
        string $temporalMode = 'latest',
        ?string $asOf = null
    ): array {
        $level = strtolower(trim($level));
        $activeRunId = $this->registryService->getActivePublicationRunId();

        $summary = $this->summaryService->getSummary($level, $kode, $temporalMode, $asOf);
        $geography = $summary['geography'];
        $summaryMetrics = $summary['metrics'];

        $pubRow = DB::table('system.canonical_publication_runs')->where('id', $activeRunId)->first();
        $fingerprint = $pubRow->content_fingerprint ?? '';

        $cards = $this->assembleCards($geography, $summaryMetrics);

        $charts = $this->assembleCharts($level, $kode, $temporalMode, $asOf, $geography);

        $primaryMetric = $summaryMetrics['total_penduduk'] ?? null;
        $temporal = $primaryMetric['temporal'] ?? [
            'mode' => $temporalMode,
            'selected_min_snapshot_date' => null,
            'selected_max_snapshot_date' => null,
            'observation_count' => 0,
        ];

        $coverage = $primaryMetric['coverage'] ?? [
            'scope_village_count' => $geography['scope_village_count'] ?? 0,
            'observed_village_count' => 0,
            'coverage_percentage' => 0.0,
            'is_complete' => false,
        ];

        return [
            'status' => 'success',
            'metadata' => [
                'active_publication_run_id' => $activeRunId,
                'content_fingerprint' => $fingerprint,
                'generated_at' => now()->toIso8601String(),
            ],
            'geography' => $geography,
            'temporal' => $temporal,
            'coverage' => $coverage,
            'cards' => $cards,
            'charts' => $charts,
        ];
    }

    protected function assembleCards(array $geography, array $summaryMetrics): array
    {
        $childCounts = $geography['child_counts'] ?? [];

        return [
            'kabupaten_kota' => [
                'card_key' => 'kabupaten_kota',
                'label' => 'Kabupaten / Kota',
                'source_type' => 'master',
                'value' => $childCounts['kabupaten_count'] ?? 0,
                'unit' => 'wilayah',
                'origin' => 'master',
            ],
            'kecamatan' => [
                'card_key' => 'kecamatan',
                'label' => 'Kecamatan',
                'source_type' => 'master',
                'value' => $childCounts['kecamatan_count'] ?? 0,
                'unit' => 'wilayah',
                'origin' => 'master',
            ],
            'desa_kelurahan' => [
                'card_key' => 'desa_kelurahan',
                'label' => 'Desa & Kelurahan',
                'source_type' => 'master',
                'value' => $childCounts['desa_count'] ?? 0,
                'unit' => 'wilayah',
                'origin' => 'master',
            ],
            'luas_wilayah' => [
                'card_key' => 'luas_wilayah',
                'label' => 'Luas Wilayah',
                'source_type' => 'master',
                'value' => $geography['administrative_area_km2'] ?? 0.0,
                'unit' => 'km2',
                'origin' => 'master',
            ],
            'total_penduduk' => $summaryMetrics['total_penduduk'] ?? null,
            'total_kk' => $summaryMetrics['total_kk'] ?? null,
            'kepadatan_penduduk' => $summaryMetrics['kepadatan_penduduk'] ?? null,
            'total_sekolah' => $summaryMetrics['total_sekolah'] ?? null,
            'total_tenaga_medis' => $summaryMetrics['total_tenaga_medis'] ?? null,
            'total_prasarana_kesehatan' => $summaryMetrics['total_prasarana_kesehatan'] ?? null,
            'rasio_murid_guru' => $summaryMetrics['rasio_murid_guru'] ?? null,
            'total_prasarana_transportasi' => $summaryMetrics['total_prasarana_transportasi'] ?? null,
        ];
    }

    protected function assembleCharts(
        string $level,
        string $kode,
        string $temporalMode,
        ?string $asOf,
        array $geography
    ): array {
        $charts = [];

        if ($level === 'provinsi') {
            $charts['demografi_regional'] = $this->buildRegionalDemographyChart($temporalMode, $asOf);
        }

        $charts['gender_composition'] = $this->buildGenderCompositionChart($level, $kode, $temporalMode, $asOf);

        $charts['pendidikan_jenjang'] = $this->buildEducationLevelChart($level, $kode, $temporalMode, $asOf);

        $charts['kesehatan_tenaga'] = $this->buildHealthPersonnelChart($level, $kode, $temporalMode, $asOf);

        $charts['demografi_timeseries'] = $this->buildDemographicTimeseriesChart($level, $kode);

        return $charts;
    }

    protected function buildRegionalDemographyChart(string $temporalMode, ?string $asOf): array
    {
        $kabs = DB::table('master_data.kabupaten')
            ->where('kode', 'like', '18%')
            ->orderBy('kode')
            ->select('id', 'kode', 'nama')
            ->get();

        $childAggregations = $this->queryService->queryChildAggregation(
            'kependudukan_penduduk_kk',
            'jumlah_penduduk',
            'provinsi',
            '18',
            'kabupaten',
            $temporalMode,
            $asOf
        );

        $desaCountPerKab = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as c', 'd.kecamatan_id', '=', 'c.id')
            ->join('master_data.kabupaten as k', 'c.kabupaten_id', '=', 'k.id')
            ->where('k.kode', 'like', '18%')
            ->groupBy('k.kode')
            ->selectRaw("k.kode, count(d.id) as total_desa")
            ->pluck('total_desa', 'k.kode')
            ->all();

        $items = [];
        foreach ($kabs as $kab) {
            $agg = $childAggregations[$kab->kode] ?? null;
            $namaClean = trim(preg_replace('/^(kabupaten|kota)\s+/i', '', $kab->nama));
            $tipe = (in_array($kab->kode, ['1871', '1872'], true) || stripos($kab->nama, 'kota') !== false) ? 'Kota' : 'Kabupaten';
            $scopeVillages = (int)($desaCountPerKab[$kab->kode] ?? 0);
            $observedVillages = $agg['observed_villages'] ?? 0;
            $coveragePct = $scopeVillages > 0 ? round(($observedVillages / $scopeVillages) * 100.0, 2) : 0.0;

            $items[] = [
                'kode' => $kab->kode,
                'nama' => $kab->nama,
                'short_name' => $namaClean,
                'tipe' => $tipe,
                'value' => $agg['value'] ?? null,
                'unit' => 'jiwa',
                'coverage' => [
                    'level' => 'kabupaten',
                    'kode' => $kab->kode,
                    'nama' => $kab->nama,
                    'scope_village_count' => $scopeVillages,
                    'observed_village_count' => $observedVillages,
                    'coverage_percentage' => $coveragePct,
                    'is_complete_coverage' => ($observedVillages >= $scopeVillages && $scopeVillages > 0),
                ],
                'temporal' => [
                    'temporal_mode' => $temporalMode,
                    'as_of_boundary' => $asOf,
                    'exact_snapshot_date' => null,
                    'selected_min_snapshot_date' => $agg['min_snapshot_date'] ?? null,
                    'selected_max_snapshot_date' => $agg['max_snapshot_date'] ?? null,
                    'observation_count' => $agg['observation_count'] ?? 0,
                ],
            ];
        }

        return [
            'chart_key' => 'demografi_regional',
            'title' => 'Perbandingan Populasi per Kabupaten / Kota',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicator_key' => 'jumlah_penduduk',
            'unit' => 'jiwa',
            'origin' => 'source',
            'aggregation' => 'sum',
            'items' => $items,
        ];
    }

    protected function buildGenderCompositionChart(string $level, string $kode, string $temporalMode, ?string $asOf): array
    {
        $reqL = new CanonicalQueryRequest('kependudukan_penduduk_kk', 'laki_laki', $level, $kode, $temporalMode, $asOf);
        $resL = $this->queryService->query($reqL);
        $valL = $resL->data['value'] ?? 0;

        $reqP = new CanonicalQueryRequest('kependudukan_penduduk_kk', 'perempuan', $level, $kode, $temporalMode, $asOf);
        $resP = $this->queryService->query($reqP);
        $valP = $resP->data['value'] ?? 0;

        $total = $valL + $valP;
        $pctL = $total > 0 ? round(($valL / $total) * 100, 2) : 0;
        $pctP = $total > 0 ? round(($valP / $total) * 100, 2) : 0;

        return [
            'chart_key' => 'gender_composition',
            'title' => 'Komposisi Penduduk Berdasarkan Jenis Kelamin',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicators' => ['laki_laki', 'perempuan'],
            'unit' => 'jiwa',
            'origin' => 'source',
            'items' => [
                [
                    'label' => 'Laki-Laki',
                    'indicator_key' => 'laki_laki',
                    'value' => $valL,
                    'unit' => 'jiwa',
                    'percentage' => $pctL,
                ],
                [
                    'label' => 'Perempuan',
                    'indicator_key' => 'perempuan',
                    'value' => $valP,
                    'unit' => 'jiwa',
                    'percentage' => $pctP,
                ],
            ],
            'total' => $total,
        ];
    }

    protected function buildEducationLevelChart(string $level, string $kode, string $temporalMode, ?string $asOf): array
    {

        $categories = [
            'SD' => 'SD / Sederajat',
            'SMP' => 'SMP / Sederajat',
            'SMA' => 'SMA / Sederajat',
            'SMK' => 'SMK',
            'Perguruan Tinggi' => 'Perguruan Tinggi',
        ];

        $items = [];
        foreach ($categories as $dimVal => $label) {
            $req = new CanonicalQueryRequest(
                datasetKey: 'pendidikan_sekolah',
                indicatorKey: 'jumlah_sekolah',
                level: $level,
                kode: $kode,
                temporalMode: $temporalMode,
                asOf: $asOf,
                dimensionFilters: ['jenis_sekolah' => $dimVal]
            );
            $res = $this->queryService->query($req);

            $items[] = [
                'dimension_key' => 'jenis_sekolah',
                'dimension_value' => $dimVal,
                'label' => $label,
                'value' => $res->data['value'] ?? 0,
                'unit' => 'unit',
            ];
        }

        return [
            'chart_key' => 'pendidikan_jenjang',
            'title' => 'Distribusi Fasilitas Pendidikan per Jenjang',
            'dataset_key' => 'pendidikan_sekolah',
            'indicator_key' => 'jumlah_sekolah',
            'dimension_key' => 'jenis_sekolah',
            'unit' => 'unit',
            'origin' => 'source',
            'items' => $items,
        ];
    }

    protected function buildHealthPersonnelChart(string $level, string $kode, string $temporalMode, ?string $asOf): array
    {

        $professions = [
            'Jumlah dokter umum' => 'Dokter Umum',
            'Jumlah dokter spesialis lainnya' => 'Dokter Spesialis',
            'Jumlah dokter gigi' => 'Dokter Gigi',
            'Bidan' => 'Bidan',
            'Perawat' => 'Perawat',
            'Jumlah paramedis' => 'Paramedis Lainnya',
        ];

        $items = [];
        foreach ($professions as $dimVal => $label) {
            $req = new CanonicalQueryRequest(
                datasetKey: 'kesehatan_tenaga_medis',
                indicatorKey: 'jumlah',
                level: $level,
                kode: $kode,
                temporalMode: $temporalMode,
                asOf: $asOf,
                dimensionFilters: ['jenis_tenaga_medis' => $dimVal]
            );
            $res = $this->queryService->query($req);

            $items[] = [
                'dimension_key' => 'jenis_tenaga_medis',
                'dimension_value' => $dimVal,
                'label' => $label,
                'value' => $res->data['value'] ?? 0,
                'unit' => 'orang',
            ];
        }

        return [
            'chart_key' => 'kesehatan_tenaga',
            'title' => 'Distribusi Tenaga Kesehatan per Profesi',
            'dataset_key' => 'kesehatan_tenaga_medis',
            'indicator_key' => 'jumlah',
            'dimension_key' => 'jenis_tenaga_medis',
            'unit' => 'orang',
            'origin' => 'source',
            'items' => $items,
        ];
    }

    protected function buildDemographicTimeseriesChart(string $level, string $kode): array
    {
        $req = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: $level,
            kode: $kode,
            temporalMode: 'timeseries'
        );
        $res = $this->queryService->query($req);
        $rawPoints = $res->data['points'] ?? [];

        $annualMap = [];
        foreach ($rawPoints as $pt) {
            $date = $pt['snapshot_date'];
            $year = substr($date, 0, 4);

            if (!isset($annualMap[$year]) || strcmp($date, $annualMap[$year]['snapshot_date']) > 0) {
                $annualMap[$year] = $pt;
            }
        }
        ksort($annualMap);
        $points = array_values($annualMap);

        return [
            'chart_key' => 'demografi_timeseries',
            'title' => 'Tren Pertumbuhan Penduduk (Snapshot Tahunan)',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicator_key' => 'jumlah_penduduk',
            'unit' => 'jiwa',
            'temporal_mode' => 'timeseries',
            'points' => $points,
        ];
    }
}
