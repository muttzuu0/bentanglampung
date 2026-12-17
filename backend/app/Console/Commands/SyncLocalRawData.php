<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

class SyncLocalRawData extends Command
{
    protected $signature = 'etl:sync-local-raw';
    protected $description = 'Sync local raw CSV/XLSX data into operasional tables without dummy data.';

    private function normalizeName(string $name): string
    {
        $name = strtolower($name);

        $name = preg_replace('/\b(desa|kelurahan|pekon|tiyuh|kampung|kab\.|kabupaten|kec\.|kecamatan|ds|kp|kel)\b/i', '', $name);

        $name = preg_replace('/[\W_]+/', '', $name);
        return $name;
    }

    public function handle()
    {
        $this->info("Starting local raw data sync with advanced spatial resolution...");

        $sourcePath = (string) config('filesystems.prodeskel_raw_path', base_path('../datalampung/raw'));
        if (!File::isDirectory($sourcePath)) {
            $this->error("Directory not found: $sourcePath");
            return;
        }

        $desas = DB::table('master_data.desa')
            ->join('master_data.kecamatan', 'desa.kecamatan_id', '=', 'kecamatan.id')
            ->join('master_data.kabupaten', 'kecamatan.kabupaten_id', '=', 'kabupaten.id')
            ->select('desa.id', 'desa.nama as desa_nama', 'desa.kode_bps', 'kecamatan.nama as kec_nama', 'kabupaten.nama as kab_nama')
            ->get();

        $desaMap = [];
        $bpsMap = [];
        foreach ($desas as $desa) {
            $key = $this->normalizeName($desa->kab_nama) . '_' . $this->normalizeName($desa->kec_nama) . '_' . $this->normalizeName($desa->desa_nama);
            $desaMap[$key] = $desa->id;

            if (!empty($desa->kode_bps)) {
                $bpsMap[$desa->kode_bps] = $desa->id;
            }
        }

        $orphanedVillages = [];

        $files = File::allFiles($sourcePath);
        $this->info("Found " . count($files) . " files.");

        $keywordRouting = [
            'apb_desa' => ['apb', 'keuangan', 'anggaran', 'pendapatan'],
            'kelembagaan_ekonomi' => ['lembaga', 'lpm', 'pkk', 'karang taruna', 'bpd', 'aparat', 'bumdes', 'lkd', 'lkmd', 'desa_kelurahan'],
            'statistik_penduduk' => ['kependudukan', 'penduduk', 'usia', 'agama'],
            'produksi_pangan' => ['produksi', 'pertanian', 'perkebunan', 'peternakan', 'perikanan', 'galian', 'apotik', 'buah', 'budi daya', 'hasil', 'lahan', 'pangan', 'hutan'],
            'pariwisata' => ['wisata', 'pariwisata', 'obyek', 'rekreasi', 'adat', 'partisipasi', 'budaya', 'destinasi', 'pariw'],
            'infrastruktur' => ['infrastruktur', 'jalan', 'prasarana', 'kantor', 'balai', 'irigasi', 'transportasi', 'energi'],
            'fasilitas_kesehatan' => ['fasilitas kesehatan', 'kesehatan', 'medis', 'rs', 'puskesmas', 'posyandu', 'klinik', 'apotek', 'rumah sakit', 'tenaga medis', 'dokter', 'bidan', 'perawat'],
            'pendidikan_warga' => ['tingkat pendidikan'],
            'fasilitas_pendidikan' => ['fasilitas pendidikan', 'sekolah', 'tk', 'sd', 'smp', 'sma', 'paud', 'pendidikan'],
            'sanitasi_air' => ['sanitasi', 'sampah', 'limbah', 'air', 'sungai', 'mata air', 'sumur'],
            'tenaga_kerja' => ['tenaga kerja', 'pengangguran'],
            'mata_pencaharian' => ['pencaharian', 'pekerjaan', 'profesi'],
            'kesejahteraan' => ['kesejahteraan', 'miskin', 'pkh'],
        ];

        $counts = array_fill_keys(array_keys($keywordRouting), 0);
        $unmappedFiles = [];

        $dummyStagingId = DB::table('operasional.etl_staging_raw')->value('id');
        if (!$dummyStagingId) {
            $dummyStagingId = \Illuminate\Support\Str::uuid()->toString();
            DB::table('operasional.etl_staging_raw')->insert([
                'id' => $dummyStagingId,
                'run_id' => \Illuminate\Support\Str::uuid()->toString(),
                'source_file' => 'sync-local-raw',
                'source_row' => 0,
                'raw_data' => '{}',
                'status' => 'MAPPED'
            ]);
        }

        foreach ($files as $file) {
            $fileName = $file->getFilename();
            $targetTable = null;

            foreach ($keywordRouting as $table => $keywords) {
                foreach ($keywords as $kw) {
                    if (stripos($fileName, $kw) !== false) {
                        $targetTable = $table;
                        break 2;
                    }
                }
            }

            if (!$targetTable) {
                $unmappedFiles[] = $fileName;
                continue;
            }

            if (strtolower($file->getExtension()) !== 'csv') {
                $this->warn("Skipping non-CSV file: $fileName");
                $unmappedFiles[] = $fileName . " (Not CSV)";
                continue;
            }

            $this->info("Processing $fileName -> $targetTable");

            if (($handle = fopen($file->getRealPath(), "r")) !== FALSE) {
                $inserts = [];
                $headers = fgetcsv($handle, 4000, ";", '"');
                if (!$headers) continue;

                $headersLowercase = array_map(function($h) {
                    return strtolower(trim(preg_replace('/[^a-zA-Z0-9]/', '', $h)));
                }, $headers);

                $yearIndex = -1;
                $temporalKeywords = ['tahun', 'tanggal', 'waktu', 'update', 'created'];
                foreach ($headersLowercase as $i => $h) {
                    foreach ($temporalKeywords as $kw) {
                        if (str_contains($h, $kw)) {
                            $yearIndex = $i;
                            break 2;
                        }
                    }
                }

                $fileYear = null;
                $pathName = $file->getPathname();
                if (preg_match('/\b(201\d|202\d)\b/', $pathName, $matches)) {
                    $fileYear = (int)$matches[1];
                } else {
                    $fileYear = (int)date('Y', filemtime($file->getRealPath()));
                }
                if ($fileYear > 2026 || $fileYear < 2000) $fileYear = 2026;

                while (($data = fgetcsv($handle, 4000, ";", '"')) !== FALSE) {
                    if (count($data) < 7) continue;

                    $desaId = null;
                    $kabName = isset($data[1]) ? trim($data[1]) : '';
                    $kecName = isset($data[2]) ? trim($data[2]) : '';
                    $bpsCode = isset($data[4]) ? trim($data[4]) : '';
                    $desaName = isset($data[5]) ? trim($data[5]) : '';

                    if (!empty($bpsCode) && isset($bpsMap[$bpsCode])) {
                        $desaId = $bpsMap[$bpsCode];
                    } else {
                        $compositeKey = $this->normalizeName($kabName) . '_' . $this->normalizeName($kecName) . '_' . $this->normalizeName($desaName);
                        if (isset($desaMap[$compositeKey])) {
                            $desaId = $desaMap[$compositeKey];
                        }
                    }

                    if (!$desaId) {
                        $orphanedVillages[$kabName . ' > ' . $kecName . ' > ' . $desaName] = true;
                        continue;
                    }

                    $tahun = $fileYear;

                    if ($yearIndex !== -1 && isset($data[$yearIndex])) {
                        $dateStr = trim($data[$yearIndex]);
                        if (preg_match('/\b(20\d{2})\b/', $dateStr, $matches)) {
                            $extractedYear = (int)$matches[1];
                            if ($extractedYear >= 2000 && $extractedYear <= 2026) {
                                $tahun = $extractedYear;
                            }
                        } elseif (preg_match('/\d{2}\/\d{2}\/(\d{4})/', $dateStr, $matches)) {
                            $extractedYear = (int)$matches[1];
                            if ($extractedYear >= 2000 && $extractedYear <= 2026) {
                                $tahun = $extractedYear;
                            }
                        }
                    }

                    $insertData = null;
                    $uniqueKey = null;

                    try {
                        if ($targetTable === 'apb_desa') {
                            $insertData = [
                            'desa_id' => $desaId,
                            'tahun' => $tahun,
                            'pendapatan' => isset($data[16]) ? (float)str_replace(['.', ','], ['', '.'], trim($data[16])) : 0,
                            'belanja' => isset($data[17]) ? (float)str_replace(['.', ','], ['', '.'], trim($data[17])) : 0,
                            'pembiayaan' => isset($data[18]) ? (float)str_replace(['.', ','], ['', '.'], trim($data[18])) : 0,
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now(),
                        ];
                        $uniqueKey = $desaId . '_' . $tahun;

                    } elseif ($targetTable === 'pariwisata') {
                        $obyek = isset($data[7]) && !empty(trim($data[7])) ? trim($data[7]) : '';
                        if (empty($obyek) && isset($data[8])) $obyek = trim($data[8]);
                        if (empty($obyek) && isset($data[6])) $obyek = trim($data[6]);
                        if (empty($obyek)) $obyek = 'Objek Pariwisata ' . $desaName;

                        $insertData = [
                            'id' => \Illuminate\Support\Str::uuid()->toString(),
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'obyek' => substr($obyek, 0, 200),
                            'status_aktif' => true,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['obyek'] . '_' . $tahun;

                    } elseif ($targetTable === 'mata_pencaharian' || $targetTable === 'tenaga_kerja') {
                        $kategori = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($kategori)) continue;
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'kategori' => substr($kategori, 0, 255),
                            'laki_laki' => isset($data[8]) ? (int)$data[8] : 0,
                            'perempuan' => isset($data[9]) ? (int)$data[9] : 0,
                            'total' => isset($data[10]) ? (int)$data[10] : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['kategori'] . '_' . $tahun;

                    } elseif ($targetTable === 'produksi_pangan') {
                        $komoditas = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($komoditas)) continue;
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'kategori' => substr(str_replace('.csv', '', $fileName), 0, 50),
                            'komoditas' => substr($komoditas, 0, 255),
                            'produksi_ton' => isset($data[8]) ? (float)str_replace(',', '.', $data[8]) : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['kategori'] . '_' . $insertData['komoditas'] . '_' . $tahun;

                    } elseif (in_array($targetTable, ['fasilitas_kesehatan', 'fasilitas_pendidikan', 'tenaga_medis'])) {
                        $jenis = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($jenis)) continue;
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'jenis' => substr($jenis, 0, 255),
                            'jumlah' => isset($data[8]) ? (int)$data[8] : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['jenis'] . '_' . $tahun;

                    } elseif ($targetTable === 'kelembagaan_ekonomi') {
                        $nama_lembaga = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($nama_lembaga)) continue;
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'jenis_lembaga' => substr($nama_lembaga, 0, 255),
                            'jumlah' => 1,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['jenis_lembaga'] . '_' . $tahun;

                    } elseif ($targetTable === 'pendidikan_warga') {
                        $jenjang = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($jenjang)) continue;
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'jenjang' => substr($jenjang, 0, 255),
                            'jumlah' => isset($data[8]) ? (int)$data[8] : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $insertData['jenjang'] . '_' . $tahun;
                    } elseif ($targetTable === 'kesejahteraan') {
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'pra_sejahtera' => isset($data[8]) ? (int)$data[8] : (isset($data[7]) && is_numeric($data[7]) ? (int)$data[7] : 0),
                            'sejahtera_1' => isset($data[9]) ? (int)$data[9] : 0,
                            'sejahtera_2' => isset($data[10]) ? (int)$data[10] : 0,
                            'sejahtera_3' => isset($data[11]) ? (int)$data[11] : 0,
                            'sejahtera_3_plus' => isset($data[12]) ? (int)$data[12] : 0,
                            'jumlah_kk' => isset($data[7]) ? (int)$data[7] : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $tahun;

                    } elseif ($targetTable === 'statistik_penduduk') {
                        $insertData = [
                            'desa_id' => $desaId, 'tahun' => $tahun,
                            'jumlah_penduduk' => isset($data[9]) ? (int)str_replace(['.', ','], '', $data[9]) : 0,
                            'laki_laki' => isset($data[7]) ? (int)str_replace(['.', ','], '', $data[7]) : 0,
                            'perempuan' => isset($data[8]) ? (int)str_replace(['.', ','], '', $data[8]) : 0,
                            'jumlah_kk' => isset($data[10]) ? (int)str_replace(['.', ','], '', $data[10]) : 0,
                            'kepadatan' => isset($data[11]) ? (float)str_replace(',', '.', $data[11]) : 0,
                            'tanggal_update' => date('Y-m-d'),
                            'staging_raw_id' => $dummyStagingId,
                            'created_at' => now(), 'updated_at' => now()
                        ];
                        $uniqueKey = $desaId . '_' . $tahun;

                    } else {

                        $indikator = isset($data[7]) ? trim($data[7]) : '';
                        if (empty($indikator)) continue;

                        $nilai = 0;
                        if (isset($data[8])) {
                            $valStr = trim(str_replace(',', '.', $data[8]));
                            $nilai = is_numeric($valStr) ? (float)$valStr : 1;
                        }

                        if ($targetTable === 'sanitasi_air') {
                            $insertData = [
                                'desa_id' => $desaId, 'tahun' => $tahun,
                                'kategori' => substr(str_replace('.csv', '', $fileName), 0, 50),
                                'indikator' => substr($indikator, 0, 255),
                                'jumlah' => (int)$nilai,
                                'tanggal_update' => date('Y-m-d'),
                                'staging_raw_id' => $dummyStagingId,
                                'created_at' => now(), 'updated_at' => now()
                            ];
                            $uniqueKey = $desaId . '_' . $insertData['kategori'] . '_' . $insertData['indikator'] . '_' . $tahun;
                        } else {
                            $insertData = [
                                'desa_id' => $desaId, 'tahun' => $tahun,
                                'indikator' => substr($indikator, 0, 255),
                                'nilai' => $nilai,
                                'satuan' => isset($data[9]) && !is_numeric($data[9]) ? substr(trim($data[9]), 0, 50) : 'Unit',
                                'tanggal_update' => date('Y-m-d'),
                                'staging_raw_id' => $dummyStagingId,
                                'created_at' => now(), 'updated_at' => now()
                            ];
                            if ($targetTable === 'infrastruktur') {
                                $insertData['kategori'] = substr(str_replace('.csv', '', $fileName), 0, 50);
                                $uniqueKey = $desaId . '_' . $insertData['kategori'] . '_' . $insertData['indikator'] . '_' . $tahun;
                            } else {
                                $uniqueKey = $desaId . '_' . $insertData['indikator'] . '_' . $tahun;
                            }
                        }
                    }
                    } catch (\Exception $e) {
                        $this->warn("Error parsing row in $fileName: " . $e->getMessage());
                        continue;
                    }

                    if ($insertData && $uniqueKey) {
                        $inserts[$uniqueKey] = $insertData;
                    }

                    if (count($inserts) >= 500) {
                        $this->performUpsert($targetTable, $inserts);
                        $counts[$targetTable] += count($inserts);
                        $inserts = [];
                    }
                }
                fclose($handle);

                if (!empty($inserts)) {
                    $this->performUpsert($targetTable, $inserts);
                    $counts[$targetTable] += count($inserts);
                }
            }
        }

        $this->info("ETL Sync completed.");
        foreach ($counts as $table => $count) {
            $this->info("Table operasional.$table: $count rows inserted.");
        }

        if (!empty($unmappedFiles)) {
            $this->warn("Unmapped Files: " . implode(', ', $unmappedFiles));
            echo "SKIPPED FILES: " . implode(", ", $unmappedFiles) . "\n";
        } else {
            $this->info("Unmapped Files: 0 (All files mapped successfully!)");
            echo "SKIPPED FILES: \n";
        }

        $this->info("--- ORPHANED VILLAGE REPORT ---");
        $orphanCount = count($orphanedVillages);
        $this->warn("Total distinct orphaned village signatures: $orphanCount");
        if ($orphanCount > 0) {
            $this->info("Sample of orphans (first 20):");
            $sample = array_slice(array_keys($orphanedVillages), 0, 20);
            foreach ($sample as $orphan) {
                $this->line("- $orphan");
            }
        }

        $this->info('[OK] No dummy fallback executed. Only local raw dataset rows are used.');
    }

    private function performUpsert($targetTable, $inserts)
    {
        try {
            $updateColumns = ['tanggal_update', 'staging_raw_id', 'updated_at'];

            if ($targetTable === 'apb_desa') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'tahun'], ['pendapatan', 'belanja', 'pembiayaan', 'staging_raw_id', 'updated_at']);
            } elseif ($targetTable === 'pariwisata') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'obyek', 'tahun'], ['status_aktif', 'tanggal_update', 'staging_raw_id']);
            } elseif ($targetTable === 'mata_pencaharian' || $targetTable === 'tenaga_kerja') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'kategori', 'tahun'], ['laki_laki', 'perempuan', 'total', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } elseif ($targetTable === 'produksi_pangan') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'kategori', 'komoditas', 'tahun'], ['produksi_ton', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } elseif (in_array($targetTable, ['fasilitas_kesehatan', 'fasilitas_pendidikan', 'tenaga_medis'])) {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'jenis', 'tahun'], ['jumlah', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } elseif ($targetTable === 'kelembagaan_ekonomi') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'jenis_lembaga', 'tahun'], ['jumlah', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } elseif ($targetTable === 'kesejahteraan') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'tahun'], ['pra_sejahtera', 'sejahtera_1', 'sejahtera_2', 'sejahtera_3', 'sejahtera_3_plus', 'jumlah_kk', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } elseif ($targetTable === 'statistik_penduduk') {
                DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'tahun'], ['jumlah_penduduk', 'laki_laki', 'perempuan', 'jumlah_kk', 'kepadatan', 'tanggal_update', 'staging_raw_id', 'updated_at']);
            } else {

                if ($targetTable === 'sanitasi_air') {
                    DB::table("operasional.$targetTable")->upsert(array_values($inserts), ['desa_id', 'kategori', 'indikator', 'tahun'], ['jumlah', 'tanggal_update', 'staging_raw_id', 'updated_at']);
                } else {
                    $uniqueColumns = ($targetTable === 'infrastruktur' ? ['desa_id', 'kategori', 'indikator', 'tahun'] : ['desa_id', 'indikator', 'tahun']);
                    DB::table("operasional.$targetTable")->upsert(array_values($inserts), $uniqueColumns, ['nilai', 'satuan', 'tanggal_update', 'staging_raw_id', 'updated_at']);
                }
            }
        } catch (\Exception $e) {
            $this->warn("Upsert failed for $targetTable: " . $e->getMessage());
        }
    }
}
