<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;

class CanonicalSummaryService
{

    public const VERIFIED_SUMMARY_METRICS = [
        'total_penduduk' => [
            'label' => 'Total Penduduk',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicator_key' => 'jumlah_penduduk',
            'unit' => 'jiwa',
            'category' => 'SOSIAL',
        ],
        'total_kk' => [
            'label' => 'Total Kepala Keluarga',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicator_key' => 'jumlah_kk',
            'unit' => 'kk',
            'category' => 'SOSIAL',
        ],
        'kepadatan_penduduk' => [
            'label' => 'Kepadatan Penduduk',
            'dataset_key' => 'kependudukan_penduduk_kk',
            'indicator_key' => 'kepadatan',
            'unit' => 'jiwa/km2',
            'category' => 'SOSIAL',
        ],
        'total_sekolah' => [
            'label' => 'Total Sekolah',
            'dataset_key' => 'pendidikan_sekolah',
            'indicator_key' => 'jumlah_sekolah',
            'unit' => 'unit',
            'category' => 'PENDIDIKAN',
        ],
        'total_siswa' => [
            'label' => 'Total Siswa',
            'dataset_key' => 'pendidikan_sekolah',
            'indicator_key' => 'siswa',
            'unit' => 'orang',
            'category' => 'PENDIDIKAN',
        ],
        'total_pengajar' => [
            'label' => 'Total Guru / Pengajar',
            'dataset_key' => 'pendidikan_sekolah',
            'indicator_key' => 'pengajar',
            'unit' => 'orang',
            'category' => 'PENDIDIKAN',
        ],
        'rasio_murid_guru' => [
            'label' => 'Rasio Murid per Guru',
            'dataset_key' => 'pendidikan_sekolah',
            'indicator_key' => 'rasio_murid_guru',
            'unit' => 'murid/guru',
            'category' => 'PENDIDIKAN',
        ],
        'total_tenaga_medis' => [
            'label' => 'Total Tenaga Medis',
            'dataset_key' => 'kesehatan_tenaga_medis',
            'indicator_key' => 'jumlah',
            'unit' => 'orang',
            'category' => 'KESEHATAN',
        ],
        'total_prasarana_kesehatan' => [
            'label' => 'Total Prasarana Kesehatan',
            'dataset_key' => 'kesehatan_prasarana',
            'indicator_key' => 'jumlah',
            'unit' => 'unit',
            'category' => 'KESEHATAN',
        ],
        'total_lembaga_kemasyarakatan' => [
            'label' => 'Total Lembaga Kemasyarakatan',
            'dataset_key' => 'kelembagaan_lembaga_kemasyarakatan',
            'indicator_key' => 'jumlah',
            'unit' => 'lembaga',
            'category' => 'PEMDES',
        ],
        'total_prasarana_transportasi' => [
            'label' => 'Total Panjang Prasarana Transportasi',
            'dataset_key' => 'infrastruktur_transportasi',
            'indicator_key' => 'jumlah_km',
            'unit' => 'km',
            'category' => 'PRASARANA',
        ],
    ];

    public function __construct(
        protected CanonicalQueryService $queryService,
        protected CanonicalGeographyScopeService $geographyService
    ) {}

    public function getSummary(string $level, ?string $kode = null, string $temporalMode = 'latest', ?string $asOf = null): array
    {
        $geoScope = $this->geographyService->resolveScope($level, $kode);
        $metrics = [];

        foreach (self::VERIFIED_SUMMARY_METRICS as $summaryKey => $def) {
            $req = new CanonicalQueryRequest(
                datasetKey: $def['dataset_key'],
                indicatorKey: $def['indicator_key'],
                level: $level,
                kode: $kode,
                temporalMode: $temporalMode,
                asOf: $asOf
            );

            try {
                $res = $this->queryService->query($req);
                $metrics[$summaryKey] = [
                    'summary_key' => $summaryKey,
                    'label' => $def['label'],
                    'category' => $def['category'],
                    'dataset_key' => $def['dataset_key'],
                    'indicator_key' => $def['indicator_key'],
                    'unit' => $def['unit'],
                    'value' => $res->data['value'] ?? null,
                    'temporal' => [
                        'mode' => $res->temporal['temporal_mode'],
                        'selected_min_snapshot_date' => $res->temporal['selected_min_snapshot_date'],
                        'selected_max_snapshot_date' => $res->temporal['selected_max_snapshot_date'],
                        'observation_count' => $res->temporal['observation_count'],
                    ],
                    'coverage' => [
                        'scope_village_count' => $res->geography['scope_village_count'],
                        'observed_village_count' => $res->geography['observed_village_count'],
                        'coverage_percentage' => $res->geography['coverage_percentage'],
                        'is_complete' => $res->geography['is_complete_coverage'],
                    ],
                ];
            } catch (\Throwable $e) {
                $metrics[$summaryKey] = [
                    'summary_key' => $summaryKey,
                    'label' => $def['label'],
                    'category' => $def['category'],
                    'dataset_key' => $def['dataset_key'],
                    'indicator_key' => $def['indicator_key'],
                    'unit' => $def['unit'],
                    'value' => null,
                    'error' => $e->getMessage(),
                ];
            }
        }

        return [
            'geography' => [
                'level' => $geoScope['level'],
                'kode' => $geoScope['kode'],
                'id' => $geoScope['id'] ?? null,
                'nama' => $geoScope['nama'],
                'tipe' => $geoScope['tipe'] ?? null,
                'hierarchy' => $geoScope['hierarchy'],
                'scope_village_count' => $geoScope['scope_village_count'],
                'child_counts' => $geoScope['child_counts'] ?? [],
                'administrative_area_km2' => $geoScope['administrative_area_km2'],
            ],
            'metrics' => $metrics,
        ];
    }
}
