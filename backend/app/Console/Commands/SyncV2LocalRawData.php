<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Carbon\Carbon;

class SyncV2LocalRawData extends Command
{
    protected $signature = 'etl:sync-v2-local-raw';
    protected $description = 'Migrasi ETL V2 dari CSV ke operasional_v2';

    protected $mapping = [
        'Kesejahteraan.csv' => 'operasional.v2_sosial_kesejahteraan',
        'Mata Pencaharian.csv' => 'operasional.v2_sosial_mata_pencaharian',
        'Penduduk dan KK.csv' => 'operasional.v2_sosial_penduduk_kk',
        'Tenaga Kerja.csv' => 'operasional.v2_sosial_tenaga_kerja',
        'Tingkat Pendidikan.csv' => 'operasional.v2_sosial_tingkat_pendidikan',
        'Sanitasi.csv' => 'operasional.v2_kesehatan_sanitasi',
        'Sumber Air Bersih.csv' => 'operasional.v2_kesehatan_sumber_air',
        'Tenaga Medis.csv' => 'operasional.v2_kesehatan_tenaga_medis',
        'Adat Istiadat.csv' => 'operasional.v2_sosial_adat_istiadat',
        'Pariwisata.csv' => 'operasional.v2_pariwisata',
        'Partisipasi Politik.csv' => 'operasional.v2_sosial_partisipasi_politik',
        'Air Bersih.csv' => 'operasional.v2_infrastruktur_air_bersih',
        'Kantor Desa_Kelurahan.csv' => 'operasional.v2_infrastruktur_kantor',
        'Kesehatan.csv' => 'operasional.v2_kesehatan_prasarana',
        'Pendidikan.csv' => 'operasional.v2_pendidikan_sekolah',
        'Saluran Irigasi.csv' => 'operasional.v2_infrastruktur_irigasi',
        'Sampah.csv' => 'operasional.v2_infrastruktur_sampah',
        'Sumber Energi.csv' => 'operasional.v2_infrastruktur_energi',
        'Transportasi.csv' => 'operasional.v2_infrastruktur_transportasi',
        'Apotik Hidup.csv' => 'operasional.v2_produksi_apotik_hidup',
        'Bahan Galian.csv' => 'operasional.v2_produksi_bahan_galian',
        'Buah Buahan.csv' => 'operasional.v2_produksi_buah',
        'Budi Daya Air Tawar.csv' => 'operasional.v2_produksi_air_tawar',
        'Hasil Hutan.csv' => 'operasional.v2_produksi_hasil_hutan',
        'Hasil Tangkapan.csv' => 'operasional.v2_produksi_tangkapan',
        'Perkebunan.csv' => 'operasional.v2_produksi_perkebunan',
        'Peternakan.csv' => 'operasional.v2_produksi_peternakan',
        'Tanaman Pangan.csv' => 'operasional.v2_produksi_tanaman_pangan',
        'Jenis Lahan.csv' => 'operasional.v2_lahan_jenis',
        'Kepemilikan Hutan.csv' => 'operasional.v2_lahan_hutan',
        'APBdesa.csv' => 'operasional.v2_infrastruktur_apbdesa',
        'Lembaga Pemerintahan.csv' => 'operasional.v2_pemdes_lembaga_pemerintahan',
        'Lembaga Kemasyarakatan.csv' => 'operasional.v2_pemdes_lembaga_kemasyarakatan',
        'Lembaga Ekonomi.csv' => 'operasional.v2_pemdes_lembaga_ekonomi',
        'Lembaga Keamanan.csv' => 'operasional.v2_pemdes_lembaga_keamanan',
        'Pendidikan Aparat.csv' => 'operasional.v2_pemdes_pendidikan_aparat',
    ];

    public function handle()
    {
        $this->info("Memulai Sinkronisasi ETL V2...");
        $baseDir = base_path('../datalampung/raw');

        $runId = (string) Str::uuid();

        $allFiles = $this->getAllFiles($baseDir);

        foreach ($allFiles as $file) {
            $fileName = basename($file);
            if (!isset($this->mapping[$fileName])) {
                continue;
            }
            $tableName = $this->mapping[$fileName];
            $this->processFile($file, $tableName, $runId);
        }

        $this->info("ETL V2 Selesai!");
    }

    private function getAllFiles($dir) {
        $result = [];
        $files = scandir($dir);
        foreach ($files as $file) {
            if ($file === '.' || $file === '..') continue;
            $path = $dir . DIRECTORY_SEPARATOR . $file;
            if (is_dir($path)) {
                $result = array_merge($result, $this->getAllFiles($path));
            } elseif (pathinfo($path, PATHINFO_EXTENSION) === 'csv') {
                $result[] = $path;
            }
        }
        return $result;
    }

    private function parseNumber($val, $type = 'int') {
        $val = trim($val);
        if ($val === '' || strtolower($val) === 'null') return null;

        $val = str_replace('.', '', $val);
        $val = str_replace(',', '.', $val);

        if ($type === 'float') {
            return (float) $val;
        }
        return (int) $val;
    }

    private function parseDate($dateStr) {
        $dateStr = trim($dateStr);
        if (!$dateStr) return null;
        try {
            return Carbon::createFromFormat('d/m/Y', $dateStr)->format('Y-m-d');
        } catch (\Exception $e) {
            return null;
        }
    }

    private function processFile($filePath, $tableName, $runId) {
        $fileName = basename($filePath);
        $this->info("Processing: $fileName -> $tableName");

        $handle = fopen($filePath, 'r');
        if (!$handle) {
            $this->error("Gagal membaca $filePath");
            return;
        }

        $rowIndex = 1;
        $batch = [];

        $rawCount = 0;
        $validCount = 0;
        $invalidCount = 0;

        DB::table($tableName)->truncate();

        $desaMap = [];
        if ($fileName === 'Saluran Irigasi.csv') {
            $desas = DB::table('master_data.desa')->get();
            foreach ($desas as $desa) {

                $desaMap[strtoupper(trim($desa->nama))] = $desa->kode;
            }
        }

        while (($data = fgetcsv($handle, 10000, ";")) !== FALSE) {
            $rawCount++;

            if ($data[0] === 'Provinsi' || $data[0] === 'PROVINSI' || strpos($data[0], 'LAMPUNG') === false) {
                $rowIndex++;
                continue;
            }

            if ($fileName === 'Saluran Irigasi.csv') {
                $desaName = strtoupper(trim($data[3] ?? ''));
                $desaId = $desaMap[$desaName] ?? null;
                $tanggal = isset($data[4]) ? $this->parseDate($data[4]) : null;
            } else {

                $desaId = isset($data[4]) ? trim($data[4]) : null;
                $tanggal = isset($data[6]) ? $this->parseDate($data[6]) : null;
            }

            if (!$desaId || !is_numeric($desaId)) {
                $invalidCount++;
                $rowIndex++;
                continue;
            }

            $row = [
                'desa_id' => $desaId,
                'tanggal' => $tanggal,
                'source_file' => $fileName,
                'source_row_index' => $rowIndex,
                'ingestion_run_id' => $runId,
                'created_at' => now(),
                'updated_at' => now(),
            ];

            try {
                $row = array_merge($row, $this->mapRow($fileName, $data));
                $batch[] = $row;
                $validCount++;
            } catch (\Exception $e) {
                $invalidCount++;
            }

            if (count($batch) >= 500) {
                DB::table($tableName)->insert($batch);
                $batch = [];
            }
            $rowIndex++;
        }

        if (count($batch) > 0) {
            DB::table($tableName)->insert($batch);
        }

        fclose($handle);

        $this->info("[$fileName] Raw: $rawCount | Valid: $validCount | Invalid/MissingGeog: $invalidCount");
    }

    private function mapRow($fileName, $data) {

        $mapped = [];
        switch ($fileName) {
            case 'Kesejahteraan.csv':
                $mapped['pra_sejahtera'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['sejahtera_1'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['sejahtera_2'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['sejahtera_3'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['sejahtera_3_plus'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['jumlah'] = $this->parseNumber($data[12] ?? null, 'int');
                break;
            case 'Mata Pencaharian.csv':
                $mapped['mata_pencaharian'] = trim($data[7] ?? '');
                $mapped['laki_laki'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['perempuan'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['jumlah'] = $this->parseNumber($data[10] ?? null, 'int');
                break;
            case 'Penduduk dan KK.csv':
                $mapped['laki_laki'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['perempuan'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['jumlah_penduduk'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['jumlah_kk'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['kepadatan'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'Tenaga Kerja.csv':
                $mapped['kategori'] = trim($data[7] ?? '');
                $mapped['laki_laki'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['perempuan'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['jumlah'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['rasio'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'Tingkat Pendidikan.csv':
                $mapped['tingkat_pendidikan'] = trim($data[7] ?? '');
                $mapped['laki_laki'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['perempuan'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['jumlah'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['rasio'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'Sanitasi.csv':
                $mapped['sumur_resapan_air'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['mck_umum'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['jamban_keluarga'] = $this->parseNumber($data[9] ?? null, 'int');
                break;
            case 'Sumber Air Bersih.csv':
                $mapped['jenis_sumber_air_bersih'] = trim($data[7] ?? '');
                $mapped['jumlah_unit'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['pemanfaat_kk'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['kondisi'] = trim($data[10] ?? '');
                $mapped['rasio'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'Tenaga Medis.csv':
                $mapped['tenaga_medis'] = trim($data[7] ?? '');
                $mapped['jumlah'] = $this->parseNumber($data[8] ?? null, 'int');
                break;
            case 'Adat Istiadat.csv':
                $mapped['pemangku_adat'] = trim($data[7] ?? '');
                $mapped['kepengurusan_adat'] = trim($data[8] ?? '');
                $mapped['rumah_adat'] = trim($data[9] ?? '');
                $mapped['barang_pusaka'] = trim($data[10] ?? '');
                $mapped['naskah'] = trim($data[11] ?? '');
                $mapped['lainnya'] = trim($data[12] ?? '');
                $mapped['musyawarah_adat'] = trim($data[13] ?? '');
                $mapped['sangsi_adat'] = trim($data[14] ?? '');
                $mapped['upacara_perkawinan'] = trim($data[15] ?? '');
                break;
            case 'Pariwisata.csv':
                $mapped['jenis_pariwisata'] = trim($data[7] ?? '');
                $mapped['luas_m2'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['pemanfaatan'] = trim($data[9] ?? '');
                break;
            case 'Partisipasi Politik.csv':
                $mapped['jenis_pemilu'] = trim($data[7] ?? '');
                $mapped['pemilih_perempuan'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['pemilih_laki_laki'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['jumlah_pemilih'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['penggunaan_hak_pilih_perempuan'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['penggunaan_hak_pilih_laki_laki'] = $this->parseNumber($data[12] ?? null, 'int');
                $mapped['jumlah_penggunaan_hak_pilih'] = $this->parseNumber($data[13] ?? null, 'int');
                $mapped['tingkat_partisipasi'] = $this->parseNumber($data[14] ?? null, 'float');
                break;
            case 'Air Bersih.csv':
                $mapped['sumur_pompa'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['sumur_gali'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['hidran_umum'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['pah'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['tangki_air_bersih'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['embung'] = $this->parseNumber($data[12] ?? null, 'int');
                $mapped['mata_air'] = $this->parseNumber($data[13] ?? null, 'int');
                $mapped['pengolahan_air'] = $this->parseNumber($data[14] ?? null, 'int');
                break;
            case 'Kantor Desa_Kelurahan.csv':
                $mapped['kantor'] = trim($data[7] ?? '');
                $mapped['kondisi'] = trim($data[8] ?? '');
                $mapped['balai_desa'] = trim($data[9] ?? '');
                $mapped['rudin_kades'] = trim($data[10] ?? '');
                $mapped['rudin_perangkat'] = trim($data[11] ?? '');
                $mapped['listrik'] = trim($data[12] ?? '');
                $mapped['air_bersih'] = trim($data[13] ?? '');
                $mapped['telepon'] = trim($data[14] ?? '');
                $mapped['ruang_kerja'] = $this->parseNumber($data[15] ?? null, 'int');
                $mapped['mesin_tik'] = $this->parseNumber($data[16] ?? null, 'int');
                $mapped['meja'] = $this->parseNumber($data[17] ?? null, 'int');
                $mapped['kursi'] = $this->parseNumber($data[18] ?? null, 'int');
                $mapped['lemari_arsip'] = $this->parseNumber($data[19] ?? null, 'int');
                $mapped['komputer'] = $this->parseNumber($data[20] ?? null, 'int');
                $mapped['mesin_fax'] = $this->parseNumber($data[21] ?? null, 'int');
                $mapped['kendaraan_dinas'] = $this->parseNumber($data[22] ?? null, 'int');
                break;
            case 'Kesehatan.csv':
                $mapped['prasarana'] = trim($data[7] ?? '');
                $mapped['jumlah'] = $this->parseNumber($data[8] ?? null, 'int');
                break;
            case 'Pendidikan.csv':
                $mapped['jenis_sekolah'] = trim($data[7] ?? '');
                $mapped['jumlah_sekolah'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['sekolah_negeri'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['sekolah_swasta'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['sekolah_milik_desa'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['pengajar'] = $this->parseNumber($data[12] ?? null, 'int');
                $mapped['siswa'] = $this->parseNumber($data[13] ?? null, 'int');
                break;
            case 'Saluran Irigasi.csv':
                $mapped['irigasi_primer_m'] = $this->parseNumber($data[5] ?? null, 'float');
                $mapped['irigasi_primer_rusak_persen'] = $this->parseNumber($data[6] ?? null, 'float');
                $mapped['irigasi_skunder_m'] = $this->parseNumber($data[7] ?? null, 'float');
                $mapped['irigasi_skunder_rusak_persen'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['irigasi_tersier_m'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['irigasi_tersier_rusak_persen'] = $this->parseNumber($data[10] ?? null, 'float');
                $mapped['pintu_sadap'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['pintu_sadap_rusak_persen'] = $this->parseNumber($data[12] ?? null, 'float');
                $mapped['pintu_pembagi_air'] = $this->parseNumber($data[13] ?? null, 'int');
                $mapped['pintu_pembagi_air_rusak_persen'] = $this->parseNumber($data[14] ?? null, 'float');
                break;
            case 'Sampah.csv':
                $mapped['tps'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['tpa'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['incinerator'] = trim($data[9] ?? '');
                $mapped['gerobak'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['tong_sampah'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['truk_sampah'] = $this->parseNumber($data[12] ?? null, 'int');
                $mapped['satgas_kebersihan'] = $this->parseNumber($data[13] ?? null, 'int');
                $mapped['anggota_satgas'] = $this->parseNumber($data[14] ?? null, 'int');
                $mapped['pengelolaan_sampah'] = trim($data[15] ?? '');
                break;
            case 'Sumber Energi.csv':
                $mapped['pln_kk'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['diesel_umum_kk'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['genset_pribadi_kk'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['lampu_minyak_kk'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['kayu_bakar_kk'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['batubara_kk'] = $this->parseNumber($data[12] ?? null, 'int');
                $mapped['tanpa_lampu_kk'] = $this->parseNumber($data[13] ?? null, 'int');
                break;
            case 'Transportasi.csv':
                $mapped['kategori'] = trim($data[7] ?? '');
                $mapped['jenis_prasarana'] = trim($data[8] ?? '');
                $mapped['baik_km'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['rusak_km'] = $this->parseNumber($data[10] ?? null, 'float');
                $mapped['jumlah_km'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'Apotik Hidup.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['luas_panen_ha'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['produksi_ton'] = $this->parseNumber($data[9] ?? null, 'float');
                break;
            case 'Bahan Galian.csv':
                $mapped['bahan_galian'] = trim($data[7] ?? '');
                $mapped['produksi'] = trim($data[8] ?? '');
                break;
            case 'Buah Buahan.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['luas_panen_ha'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['produksi_ton'] = $this->parseNumber($data[9] ?? null, 'float');
                break;
            case 'Budi Daya Air Tawar.csv':
                $mapped['alat_produksi'] = trim($data[7] ?? '');
                $mapped['jumlah'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['produksi_ton'] = $this->parseNumber($data[9] ?? null, 'float');
                break;
            case 'Hasil Hutan.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['produksi_ton'] = $this->parseNumber($data[8] ?? null, 'float');
                break;
            case 'Hasil Tangkapan.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['produksi_ton'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['nilai_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[9] ?? '');
                $mapped['biaya_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[10] ?? '');
                $mapped['saldo_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[11] ?? '');

                $mapped['nilai_produksi_rp'] = is_numeric($mapped['nilai_produksi_rp']) ? $mapped['nilai_produksi_rp'] : null;
                $mapped['biaya_produksi_rp'] = is_numeric($mapped['biaya_produksi_rp']) ? $mapped['biaya_produksi_rp'] : null;
                $mapped['saldo_produksi_rp'] = is_numeric($mapped['saldo_produksi_rp']) ? $mapped['saldo_produksi_rp'] : null;
                break;
            case 'Perkebunan.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['luas_swasta_ha'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['produksi_swasta_ton'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['luas_rakyat_ha'] = $this->parseNumber($data[10] ?? null, 'float');
                $mapped['produksi_rakyat_ton'] = $this->parseNumber($data[11] ?? null, 'float');
                $mapped['luas_perkebunan_ha'] = $this->parseNumber($data[12] ?? null, 'float');

                $mapped['nilai_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[13] ?? '');
                $mapped['biaya_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[14] ?? '');
                $mapped['saldo_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[15] ?? '');

                $mapped['nilai_produksi_rp'] = is_numeric($mapped['nilai_produksi_rp']) ? $mapped['nilai_produksi_rp'] : null;
                $mapped['biaya_produksi_rp'] = is_numeric($mapped['biaya_produksi_rp']) ? $mapped['biaya_produksi_rp'] : null;
                $mapped['saldo_produksi_rp'] = is_numeric($mapped['saldo_produksi_rp']) ? $mapped['saldo_produksi_rp'] : null;
                break;
            case 'Peternakan.csv':
                $mapped['jumlah_ternak'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['komoditas'] = trim($data[8] ?? '');
                $mapped['hasil_produksi'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['satuan'] = trim($data[10] ?? '');

                $mapped['nilai_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[11] ?? '');
                $mapped['biaya_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[12] ?? '');
                $mapped['saldo_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[13] ?? '');

                $mapped['nilai_produksi_rp'] = is_numeric($mapped['nilai_produksi_rp']) ? $mapped['nilai_produksi_rp'] : null;
                $mapped['biaya_produksi_rp'] = is_numeric($mapped['biaya_produksi_rp']) ? $mapped['biaya_produksi_rp'] : null;
                $mapped['saldo_produksi_rp'] = is_numeric($mapped['saldo_produksi_rp']) ? $mapped['saldo_produksi_rp'] : null;
                break;
            case 'Tanaman Pangan.csv':
                $mapped['komoditas'] = trim($data[7] ?? '');
                $mapped['luas_panen'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['produksi_ton'] = $this->parseNumber($data[9] ?? null, 'float');

                $mapped['nilai_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[10] ?? '');
                $mapped['biaya_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[11] ?? '');
                $mapped['saldo_produksi_rp'] = str_replace(['.', ','], ['', '.'], $data[12] ?? '');

                $mapped['nilai_produksi_rp'] = is_numeric($mapped['nilai_produksi_rp']) ? $mapped['nilai_produksi_rp'] : null;
                $mapped['biaya_produksi_rp'] = is_numeric($mapped['biaya_produksi_rp']) ? $mapped['biaya_produksi_rp'] : null;
                $mapped['saldo_produksi_rp'] = is_numeric($mapped['saldo_produksi_rp']) ? $mapped['saldo_produksi_rp'] : null;
                break;
            case 'Jenis Lahan.csv':
                $mapped['tanah_sawah_ha'] = $this->parseNumber($data[7] ?? null, 'float');
                $mapped['tanah_kering_ha'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['tanah_basah_ha'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['tanah_perkebunan_ha'] = $this->parseNumber($data[10] ?? null, 'float');
                $mapped['fasilitas_umum_ha'] = $this->parseNumber($data[11] ?? null, 'float');
                $mapped['tanah_hutan_ha'] = $this->parseNumber($data[12] ?? null, 'float');
                $mapped['total_luas_ha'] = $this->parseNumber($data[13] ?? null, 'float');
                break;
            case 'Kepemilikan Hutan.csv':
                $mapped['milik_negara_ha'] = $this->parseNumber($data[7] ?? null, 'float');
                $mapped['milik_adat_ha'] = $this->parseNumber($data[8] ?? null, 'float');
                $mapped['perhutani_ha'] = $this->parseNumber($data[9] ?? null, 'float');
                $mapped['milik_masyarakat_ha'] = $this->parseNumber($data[10] ?? null, 'float');
                $mapped['luas_hutan_ha'] = $this->parseNumber($data[11] ?? null, 'float');
                break;
            case 'APBdesa.csv':
                $mapped['pendapatan_asli'] = $this->parseMoney($data[7] ?? null);
                $mapped['dana_transfer'] = $this->parseMoney($data[10] ?? null);
                $mapped['belanja_pegawai'] = $this->parseMoney($data[16] ?? null);
                $mapped['belanja_modal'] = $this->parseMoney($data[17] ?? null);
                $mapped['total_pendapatan'] = $this->parseMoney($data[16] ?? null);
                $mapped['total_belanja'] = $this->parseMoney($data[17] ?? null);
                break;
            case 'Lembaga Pemerintahan.csv':
                $mapped['jumlah_aparat'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['jumlah_perangkat'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['anggota_bpd'] = $this->parseNumber($data[13] ?? null, 'int');
                $mapped['pendidikan_kades'] = $this->educationLevel($data[10] ?? null);
                $mapped['pendidikan_sekdes'] = $this->educationLevel($data[11] ?? null);
                break;
            case 'Lembaga Kemasyarakatan.csv':
                $mapped['jenis_lembaga'] = trim($data[7] ?? '');
                $mapped['jumlah'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['anggota'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['aktif'] = $this->parseNumber($data[11] ?? null, 'int');
                break;
            case 'Lembaga Ekonomi.csv':
                $mapped['jenis_lembaga'] = trim($data[7] ?? '');
                $mapped['jumlah'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['anggota'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['status_aktif'] = $this->parseNumber($data[10] ?? null, 'int');
                break;
            case 'Lembaga Keamanan.csv':
                $mapped['anggota_hansip'] = $this->parseNumber($data[7] ?? null, 'int');
                $mapped['anggota_satgas'] = $this->parseNumber($data[8] ?? null, 'int');
                $mapped['pos_kamling'] = $this->parseNumber($data[9] ?? null, 'int');
                $mapped['kejadian_kriminal'] = $this->parseNumber($data[10] ?? null, 'int');
                $mapped['bencana_alam'] = $this->parseNumber($data[11] ?? null, 'int');
                $mapped['linmas'] = $this->parseNumber($data[16] ?? null, 'int');
                break;
            case 'Pendidikan Aparat.csv':
                $mapped['kepala_desa'] = $this->educationLevel($data[7] ?? null);
                $mapped['sekretaris_desa'] = $this->educationLevel($data[8] ?? null);
                $mapped['kaur_pemerintahan'] = $this->educationLevel($data[9] ?? null);
                $mapped['kaur_pembangunan'] = $this->educationLevel($data[10] ?? null);
                $mapped['kaur_keuangan'] = $this->educationLevel($data[11] ?? null);
                break;
            default:
                throw new \Exception("Unknown file mapping");
        }

        return $mapped;
    }

    private function parseMoney($value): ?float
    {
        $value = trim((string) $value);
        if ($value === '' || strtolower($value) === 'null') return null;
        return (float) str_replace(',', '.', str_replace('.', '', $value));
    }

    private function educationLevel($value): ?int
    {
        $value = strtoupper(trim((string) $value));
        if ($value === '') return null;
        return match (true) {
            str_contains($value, 'S-3') || str_contains($value, 'DOKTOR') => 8,
            str_contains($value, 'S-2') || str_contains($value, 'MAGISTER') => 7,
            str_contains($value, 'S-1') || str_contains($value, 'SARJANA') => 6,
            str_contains($value, 'DIPL') => 5,
            str_contains($value, 'SLTA') || str_contains($value, 'SMA') || str_contains($value, 'SMK') => 4,
            str_contains($value, 'SLTP') || str_contains($value, 'SMP') => 3,
            str_contains($value, 'SD') => 2,
            default => 1,
        };
    }
}
