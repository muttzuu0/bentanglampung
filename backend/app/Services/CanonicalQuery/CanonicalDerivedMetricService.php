<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;

class CanonicalDerivedMetricService
{

    public const SUPPORTED_FORMULAS = [
        'rasio_murid_guru' => 'SUM(siswa) / NULLIF(SUM(pengajar), 0)',
        'tingkat_partisipasi' => '(SUM(jumlah_penggunaan_hak_pilih) / NULLIF(SUM(jumlah_pemilih), 0)) * 100.0',
        'kepadatan' => 'SUM(jumlah_penduduk) / NULLIF(area_km2, 0)',
        'irigasi_primer_rusak_persen' => '(SUM(primer_m * primer_rusak_persen / 100.0) / NULLIF(SUM(primer_m), 0)) * 100.0',
        'irigasi_skunder_rusak_persen' => '(SUM(skunder_m * skunder_rusak_persen / 100.0) / NULLIF(SUM(skunder_m), 0)) * 100.0',
        'irigasi_tersier_rusak_persen' => '(SUM(tersier_m * tersier_rusak_persen / 100.0) / NULLIF(SUM(tersier_m), 0)) * 100.0',
        'pintu_sadap_rusak_persen' => '(SUM(pintu_sadap * pintu_sadap_rusak_persen / 100.0) / NULLIF(SUM(pintu_sadap), 0)) * 100.0',
        'pintu_pembagi_air_rusak_persen' => '(SUM(pintu_pembagi_air * pintu_pembagi_air_rusak_persen / 100.0) / NULLIF(SUM(pintu_pembagi_air), 0)) * 100.0',
        'rasio_pemanfaat_per_unit' => 'SUM(pemanfaat_kk) / NULLIF(SUM(jumlah_unit), 0)',
        'rasio_tenaga_medis_penduduk' => '(SUM(tenaga_medis) / NULLIF(SUM(penduduk), 0)) * 1000.0',
        'rasio_gender_pendidikan' => 'SUM(laki_laki) / NULLIF(SUM(perempuan), 0)',
        'rasio_gender_tenagakerja' => 'SUM(laki_laki) / NULLIF(SUM(perempuan), 0)',
    ];

    public function compute(
        string $datasetKey,
        string $indicatorKey,
        array $rows,
        array $geographyScope,
        CanonicalQueryRequest $request,
        $queryService
    ): array {
        return match ("{$datasetKey}.{$indicatorKey}") {
            'pendidikan_sekolah.rasio_murid_guru' => $this->computeStudentTeacherRatio($rows),
            'sosial_budaya_partisipasi_politik.tingkat_partisipasi' => $this->computePoliticalParticipation($rows),
            'kependudukan_penduduk_kk.kepadatan' => $this->computePopulationDensity($rows, $geographyScope),
            'infrastruktur_irigasi.irigasi_primer_rusak_persen' => $this->computeIrrigationWeighted($rows, 'irigasi_primer_m', 'irigasi_primer_rusak_persen', 'irigasi_primer_rusak_persen'),
            'infrastruktur_irigasi.irigasi_skunder_rusak_persen' => $this->computeIrrigationWeighted($rows, 'irigasi_skunder_m', 'irigasi_skunder_rusak_persen', 'irigasi_skunder_rusak_persen'),
            'infrastruktur_irigasi.irigasi_tersier_rusak_persen' => $this->computeIrrigationWeighted($rows, 'irigasi_tersier_m', 'irigasi_tersier_rusak_persen', 'irigasi_tersier_rusak_persen'),
            'infrastruktur_irigasi.pintu_sadap_rusak_persen' => $this->computeIrrigationWeighted($rows, 'pintu_sadap', 'pintu_sadap_rusak_persen', 'pintu_sadap_rusak_persen'),
            'infrastruktur_irigasi.pintu_pembagi_air_rusak_persen' => $this->computeIrrigationWeighted($rows, 'pintu_pembagi_air', 'pintu_pembagi_air_rusak_persen', 'pintu_pembagi_air_rusak_persen'),
            'kesehatan_sumber_air.rasio_pemanfaat_per_unit' => $this->computeWaterBeneficiaryRatio($rows),
            'kesehatan_tenaga_medis.rasio_tenaga_medis_penduduk' => $this->computeMedicalPersonnelRatio($rows, $geographyScope, $request, $queryService),
            'pendidikan_tingkat_pendidikan.rasio_gender' => $this->computeGenderRatio($rows, 'pendidikan_tingkat_pendidikan.rasio_gender'),
            'kependudukan_tenaga_kerja.rasio_gender' => $this->computeGenderRatio($rows, 'kependudukan_tenaga_kerja.rasio_gender'),
            default => throw new CanonicalValidationException("Unknown derived metric '{$indicatorKey}' for dataset '{$datasetKey}'."),
        };
    }

    protected function computeStudentTeacherRatio(array $rows): array
    {
        $sumSiswa = 0.0;
        $sumPengajar = 0.0;
        $hasData = false;

        foreach ($rows as $r) {
            $s = is_object($r) ? ($r->siswa ?? null) : ($r['siswa'] ?? null);
            $p = is_object($r) ? ($r->pengajar ?? null) : ($r['pengajar'] ?? null);
            if ($s !== null) { $sumSiswa += (float)$s; $hasData = true; }
            if ($p !== null) { $sumPengajar += (float)$p; $hasData = true; }
        }

        if (!$hasData || $sumPengajar <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'rasio_murid_guru',
                    'dependencies' => ['siswa', 'pengajar'],
                    'denominator_zero' => $sumPengajar == 0,
                    'numerator' => $sumSiswa,
                    'denominator' => $sumPengajar,
                ],
            ];
        }

        $val = round($sumSiswa / $sumPengajar, 2);
        return [
            'value' => $val,
            'metadata' => [
                'derived' => true,
                'formula_key' => 'rasio_murid_guru',
                'dependencies' => ['siswa', 'pengajar'],
                'denominator_zero' => false,
                'numerator' => $sumSiswa,
                'denominator' => $sumPengajar,
            ],
        ];
    }

    protected function computePoliticalParticipation(array $rows): array
    {
        $sumPengguna = 0.0;
        $sumPemilih = 0.0;
        $hasData = false;

        foreach ($rows as $r) {
            $g = is_object($r) ? ($r->jumlah_penggunaan_hak_pilih ?? null) : ($r['jumlah_penggunaan_hak_pilih'] ?? null);
            $p = is_object($r) ? ($r->jumlah_pemilih ?? null) : ($r['jumlah_pemilih'] ?? null);
            if ($g !== null) { $sumPengguna += (float)$g; $hasData = true; }
            if ($p !== null) { $sumPemilih += (float)$p; $hasData = true; }
        }

        if (!$hasData || $sumPemilih <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'tingkat_partisipasi',
                    'dependencies' => ['jumlah_penggunaan_hak_pilih', 'jumlah_pemilih'],
                    'denominator_zero' => $sumPemilih == 0,
                    'numerator' => $sumPengguna,
                    'denominator' => $sumPemilih,
                ],
            ];
        }

        $val = round(($sumPengguna / $sumPemilih) * 100.0, 2);
        return [
            'value' => $val,
            'metadata' => [
                'derived' => true,
                'formula_key' => 'tingkat_partisipasi',
                'dependencies' => ['jumlah_penggunaan_hak_pilih', 'jumlah_pemilih'],
                'denominator_zero' => false,
                'numerator' => $sumPengguna,
                'denominator' => $sumPemilih,
            ],
        ];
    }

    protected function computePopulationDensity(array $rows, array $geographyScope): array
    {
        $sumPenduduk = 0.0;
        $observedVillages = [];

        foreach ($rows as $r) {
            $p = is_object($r) ? ($r->jumlah_penduduk ?? null) : ($r['jumlah_penduduk'] ?? null);
            $dId = is_object($r) ? ($r->desa_id ?? null) : ($r['desa_id'] ?? null);
            if ($p !== null) {
                $sumPenduduk += (float)$p;
                if ($dId) $observedVillages[$dId] = true;
            }
        }

        $areaKm2 = (float)($geographyScope['administrative_area_km2'] ?? 0.0);
        $scopeVillages = (int)($geographyScope['scope_village_count'] ?? 1);
        $observedCount = count($observedVillages);
        $coveragePct = $scopeVillages > 0 ? round(($observedCount / $scopeVillages) * 100.0, 2) : 0.0;

        if ($areaKm2 <= 0 || empty($observedVillages)) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'kepadatan',
                    'dependencies' => ['jumlah_penduduk', 'master_data.desa.luas_wilayah_km2'],
                    'denominator_zero' => $areaKm2 <= 0,
                    'numerator' => $sumPenduduk,
                    'denominator' => $areaKm2,
                    'scope_village_count' => $scopeVillages,
                    'observed_village_count' => $observedCount,
                    'coverage_percentage' => $coveragePct,
                    'is_complete_coverage' => ($observedCount === $scopeVillages),
                ],
            ];
        }

        $density = round($sumPenduduk / $areaKm2, 2);
        return [
            'value' => $density,
            'metadata' => [
                'derived' => true,
                'formula_key' => 'kepadatan',
                'dependencies' => ['jumlah_penduduk', 'master_data.desa.luas_wilayah_km2'],
                'denominator_zero' => false,
                'numerator' => $sumPenduduk,
                'denominator' => $areaKm2,
                'scope_village_count' => $scopeVillages,
                'observed_village_count' => $observedCount,
                'coverage_percentage' => $coveragePct,
                'is_complete_coverage' => ($observedCount === $scopeVillages),
            ],
        ];
    }

    protected function computeIrrigationWeighted(array $rows, string $lengthCol, string $pctCol, string $formulaKey): array
    {
        $weightedSum = 0.0;
        $totalLength = 0.0;
        $hasData = false;

        foreach ($rows as $r) {
            $l = is_object($r) ? ($r->{$lengthCol} ?? null) : ($r[$lengthCol] ?? null);
            $p = is_object($r) ? ($r->{$pctCol} ?? null) : ($r[$pctCol] ?? null);

            if ($l !== null && $p !== null) {

                $pctVal = (float)str_replace(',', '.', (string)$p);
                $lenVal = (float)$l;
                $weightedSum += ($lenVal * $pctVal / 100.0);
                $totalLength += $lenVal;
                $hasData = true;
            }
        }

        if (!$hasData || $totalLength <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => $formulaKey,
                    'dependencies' => [$lengthCol, $pctCol],
                    'denominator_zero' => $totalLength <= 0,
                    'weighted_numerator' => $weightedSum,
                    'total_base_units' => $totalLength,
                ],
            ];
        }

        $resultPct = round(($weightedSum / $totalLength) * 100.0, 2);
        return [
            'value' => $resultPct,
            'metadata' => [
                'derived' => true,
                'formula_key' => $formulaKey,
                'dependencies' => [$lengthCol, $pctCol],
                'denominator_zero' => false,
                'weighted_numerator' => $weightedSum,
                'total_base_units' => $totalLength,
            ],
        ];
    }

    protected function computeWaterBeneficiaryRatio(array $rows): array
    {
        $sumKk = 0.0;
        $sumUnit = 0.0;
        $hasData = false;

        foreach ($rows as $r) {
            $kk = is_object($r) ? ($r->pemanfaat_kk ?? null) : ($r['pemanfaat_kk'] ?? null);
            $unit = is_object($r) ? ($r->jumlah_unit ?? null) : ($r['jumlah_unit'] ?? null);
            if ($kk !== null) { $sumKk += (float)$kk; $hasData = true; }
            if ($unit !== null) { $sumUnit += (float)$unit; $hasData = true; }
        }

        if (!$hasData || $sumUnit <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'rasio_pemanfaat_per_unit',
                    'dependencies' => ['pemanfaat_kk', 'jumlah_unit'],
                    'denominator_zero' => $sumUnit <= 0,
                    'numerator' => $sumKk,
                    'denominator' => $sumUnit,
                ],
            ];
        }

        return [
            'value' => round($sumKk / $sumUnit, 2),
            'metadata' => [
                'derived' => true,
                'formula_key' => 'rasio_pemanfaat_per_unit',
                'dependencies' => ['pemanfaat_kk', 'jumlah_unit'],
                'denominator_zero' => false,
                'numerator' => $sumKk,
                'denominator' => $sumUnit,
            ],
        ];
    }

    protected function computeGenderRatio(array $rows, string $formulaKey): array
    {
        $sumLaki = 0.0;
        $sumPerempuan = 0.0;
        $hasData = false;

        foreach ($rows as $r) {
            $l = is_object($r) ? ($r->laki_laki ?? null) : ($r['laki_laki'] ?? null);
            $p = is_object($r) ? ($r->perempuan ?? null) : ($r['perempuan'] ?? null);
            if ($l !== null) { $sumLaki += (float)$l; $hasData = true; }
            if ($p !== null) { $sumPerempuan += (float)$p; $hasData = true; }
        }

        if (!$hasData || $sumPerempuan <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => $formulaKey,
                    'dependencies' => ['laki_laki', 'perempuan'],
                    'denominator_zero' => $sumPerempuan <= 0,
                    'numerator' => $sumLaki,
                    'denominator' => $sumPerempuan,
                ],
            ];
        }

        return [
            'value' => round($sumLaki / $sumPerempuan, 4),
            'metadata' => [
                'derived' => true,
                'formula_key' => $formulaKey,
                'dependencies' => ['laki_laki', 'perempuan'],
                'denominator_zero' => false,
                'numerator' => $sumLaki,
                'denominator' => $sumPerempuan,
            ],
        ];
    }

    protected function computeMedicalPersonnelRatio(
        array $medRows,
        array $geographyScope,
        CanonicalQueryRequest $request,
        $queryService
    ): array {
        $sumMedis = 0.0;
        foreach ($medRows as $r) {
            $j = is_object($r) ? ($r->jumlah ?? null) : ($r['jumlah'] ?? null);
            if ($j !== null) {
                $sumMedis += (float)$j;
            }
        }

        $popRequest = new CanonicalQueryRequest(
            datasetKey: 'kependudukan_penduduk_kk',
            indicatorKey: 'jumlah_penduduk',
            level: $request->level,
            kode: $request->kode,
            temporalMode: $request->temporalMode,
            asOf: $request->asOf,
            snapshotDate: $request->snapshotDate
        );

        $popResult = $queryService->query($popRequest);
        $sumPenduduk = (float)($popResult->data['value'] ?? 0.0);
        $popTemporal = $popResult->temporal;

        if ($request->temporalMode === 'exact' && $sumPenduduk <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'rasio_tenaga_medis_penduduk',
                    'dependencies' => [
                        'kesehatan_tenaga_medis.jumlah',
                        'kependudukan_penduduk_kk.jumlah_penduduk',
                    ],
                    'dependency_temporal_ranges' => [
                        'kesehatan_tenaga_medis' => [
                            'min' => $request->snapshotDate,
                            'max' => $request->snapshotDate,
                        ],
                        'kependudukan_penduduk_kk' => null,
                    ],
                    'denominator_zero' => true,
                    'error' => 'Dependency kependudukan_penduduk_kk has no exact observation for date ' . $request->snapshotDate,
                ],
            ];
        }

        if ($sumPenduduk <= 0) {
            return [
                'value' => null,
                'metadata' => [
                    'derived' => true,
                    'formula_key' => 'rasio_tenaga_medis_penduduk',
                    'dependencies' => [
                        'kesehatan_tenaga_medis.jumlah',
                        'kependudukan_penduduk_kk.jumlah_penduduk',
                    ],
                    'dependency_temporal_ranges' => [
                        'kesehatan_tenaga_medis' => [
                            'min' => $request->asOf ?: null,
                            'max' => $request->asOf ?: null,
                        ],
                        'kependudukan_penduduk_kk' => [
                            'min' => $popTemporal['selected_min_snapshot_date'],
                            'max' => $popTemporal['selected_max_snapshot_date'],
                        ],
                    ],
                    'denominator_zero' => true,
                    'numerator' => $sumMedis,
                    'denominator' => $sumPenduduk,
                ],
            ];
        }

        $ratio = round(($sumMedis / $sumPenduduk) * 1000.0, 2);
        return [
            'value' => $ratio,
            'metadata' => [
                'derived' => true,
                'formula_key' => 'rasio_tenaga_medis_penduduk',
                'dependencies' => [
                    'kesehatan_tenaga_medis.jumlah',
                    'kependudukan_penduduk_kk.jumlah_penduduk',
                ],
                'dependency_temporal_ranges' => [
                    'kesehatan_tenaga_medis' => [
                        'mode' => $request->temporalMode,
                    ],
                    'kependudukan_penduduk_kk' => [
                        'min' => $popTemporal['selected_min_snapshot_date'],
                        'max' => $popTemporal['selected_max_snapshot_date'],
                    ],
                ],
                'denominator_zero' => false,
                'numerator' => $sumMedis,
                'denominator' => $sumPenduduk,
            ],
        ];
    }
}
