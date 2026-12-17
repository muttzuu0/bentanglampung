<?php

namespace App\Services\Ingestion;

class CsvIngestor
{
    public function parse(string $absolutePath, string $domain): array
    {
        $domain = strtolower($domain);
        $handle = @fopen($absolutePath, 'r');
        if ($handle === false) {
            throw new \RuntimeException('Tidak dapat membuka file.');
        }

        $rawRows = [];
        while (($row = fgetcsv($handle, 8000, ';', '"')) !== false) {
            $rawRows[] = $row;
            if (count($rawRows) >= 50000) break;
        }
        fclose($handle);

        if (count($rawRows) < 2) {
            return [];
        }

        $header = array_map(fn ($h) => strtolower(trim(preg_replace('/[^a-z0-9]/', '', (string) $h))), $rawRows[0]);
        $dataRows = array_slice($rawRows, 1);
        $isRawFormat = !in_array('kodedesa', $header, true) && !in_array('desa_id', $header, true);

        $desaMap = $this->loadDesaMap();

        $parsed = [];
        foreach ($dataRows as $row) {
            $row = is_array($row) ? $row : [];
            if (count($row) < 7) continue;

            $kab = trim((string)($row[1] ?? ''));
            $kec = trim((string)($row[2] ?? ''));
            $status = trim((string)($row[3] ?? ''));
            $bpsCode = trim((string)($row[4] ?? ''));
            $nama = trim((string)($row[5] ?? ''));

            $desaId = null;
            if ($bpsCode !== '' && isset($desaMap['bps'][$bpsCode])) {
                $desaId = $desaMap['bps'][$bpsCode];
            } else {
                $key = $this->normalize($kab) . '|' . $this->normalize($kec) . '|' . $this->normalize($nama);
                if (isset($desaMap['composite'][$key])) {
                    $desaId = $desaMap['composite'][$key];
                }
            }

            $year = $this->detectYear($row, $header);
            $tanggalUpdate = $this->detectDate($row, $header) ?? now()->toDateString();

            $payload = $this->buildPayload($domain, $row, $header, $year, $tanggalUpdate);

            $parsed[] = [
                'desa_id' => $desaId,
                'payload' => $payload,
                'tahun' => $year,
                'tanggal_update' => $tanggalUpdate,
            ];
        }

        return $parsed;
    }

    private function loadDesaMap(): array
    {
        $rows = \Illuminate\Support\Facades\DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as k', 'd.kecamatan_id', '=', 'k.id')
            ->join('master_data.kabupaten as kab', 'k.kabupaten_id', '=', 'kab.id')
            ->select('d.id', 'd.kode_bps', 'd.nama as desa', 'k.nama as kec', 'kab.nama as kab')
            ->get();

        $bps = [];
        $composite = [];
        foreach ($rows as $r) {
            if (!empty($r->kode_bps)) {
                $bps[$r->kode_bps] = $r->id;
            }
            $key = $this->normalize($r->kab) . '|' . $this->normalize($r->kec) . '|' . $this->normalize($r->desa);
            $composite[$key] = $r->id;
        }

        return ['bps' => $bps, 'composite' => $composite];
    }

    private function normalize(string $s): string
    {
        $s = strtolower($s);
        $s = preg_replace('/\b(desa|kelurahan|pekon|tiyuh|kampung|kab\.|kabupaten|kec\.|kecamatan|ds|kp|kel)\b/i', '', $s);
        $s = preg_replace('/[\W_]+/', '', $s);
        return $s;
    }

    private function detectYear(array $row, array $header): int
    {
        foreach ($header as $i => $h) {
            if (str_contains($h, 'tahun')) {
                $val = trim((string)($row[$i] ?? ''));
                if (preg_match('/(20\d{2})/', $val, $m)) {
                    $y = (int)$m[1];
                    if ($y >= 2000 && $y <= 2030) return $y;
                }
            }
        }
        foreach ($header as $i => $h) {
            if (str_contains($h, 'tanggal') || str_contains($h, 'waktu')) {
                $val = trim((string)($row[$i] ?? ''));
                if (preg_match('/(20\d{2})/', $val, $m)) {
                    $y = (int)$m[1];
                    if ($y >= 2000 && $y <= 2030) return $y;
                }
            }
        }
        return (int)date('Y');
    }

    private function detectDate(array $row, array $header): ?string
    {
        foreach ($header as $i => $h) {
            if (str_contains($h, 'tanggal') || str_contains($h, 'waktu')) {
                $val = trim((string)($row[$i] ?? ''));
                if ($val === '') continue;
                $ts = strtotime(str_replace('/', '-', $val));
                if ($ts) return date('Y-m-d', $ts);
            }
        }
        return null;
    }

    private function buildPayload(string $domain, array $row, array $header, int $year, string $tanggalUpdate): array
    {
        $num = function ($raw) {
            if ($raw === null) return 0;
            $v = trim((string)$raw);
            if ($v === '') return 0;
            $v = str_replace(['.', 'Rp', 'Rp ', ' '], '', $v);
            $v = str_replace(',', '.', $v);
            $v = preg_replace('/[^0-9.\-]/', '', $v);
            if ($v === '' || $v === '-' || $v === '.') return 0;
            return is_numeric($v) ? (float)$v : 0;
        };

        $str = fn ($i) => isset($row[$i]) ? substr(trim((string)$row[$i]), 0, 255) : '';

        switch ($domain) {
            case 'statistik_penduduk':
                return [
                    'tahun' => $year,
                    'laki_laki' => isset($row[7]) ? (int)$num($row[7]) : 0,
                    'perempuan' => isset($row[8]) ? (int)$num($row[8]) : 0,
                    'jumlah_penduduk' => isset($row[9]) ? (int)$num($row[9]) : 0,
                    'jumlah_kk' => isset($row[10]) ? (int)$num($row[10]) : 0,
                    'kepadatan' => isset($row[11]) ? (float)$num($row[11]) : 0,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'kesejahteraan':
                return [
                    'tahun' => $year,
                    'pra_sejahtera' => isset($row[8]) ? (int)$num($row[8]) : 0,
                    'sejahtera_1' => isset($row[9]) ? (int)$num($row[9]) : 0,
                    'sejahtera_2' => isset($row[10]) ? (int)$num($row[10]) : 0,
                    'sejahtera_3' => isset($row[11]) ? (int)$num($row[11]) : 0,
                    'sejahtera_3_plus' => isset($row[12]) ? (int)$num($row[12]) : 0,
                    'jumlah_kk' => isset($row[7]) ? (int)$num($row[7]) : 0,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'apb_desa':
                return [
                    'tahun' => $year,
                    'pendapatan' => isset($row[16]) ? $num($row[16]) : 0,
                    'belanja' => isset($row[17]) ? $num($row[17]) : 0,
                    'pembiayaan' => isset($row[18]) ? $num($row[18]) : 0,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'tenaga_kerja':
            case 'mata_pencaharian':
                return [
                    'tahun' => $year,
                    'kategori' => $str(7),
                    'laki_laki' => isset($row[8]) ? (int)$num($row[8]) : 0,
                    'perempuan' => isset($row[9]) ? (int)$num($row[9]) : 0,
                    'total' => isset($row[10]) ? (int)$num($row[10]) : 0,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'tenaga_medis':
            case 'fasilitas_kesehatan':
            case 'fasilitas_pendidikan':
                return [
                    'tahun' => $year,
                    'jenis' => $str(7),
                    'jumlah' => isset($row[8]) ? (int)$num($row[8]) : 0,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'produksi':
                return [
                    'tahun' => $year,
                    'kategori' => $str(6),
                    'komoditas' => $str(7),
                    'jumlah' => isset($row[8]) ? $num($row[8]) : 0,
                    'satuan' => $str(9) ?: 'Ton',
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'kelembagaan':
                return [
                    'tahun' => $year,
                    'jenis_lembaga' => $str(6),
                    'nama_lembaga' => $str(7),
                    'status_aktif' => true,
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'infrastruktur':
                return [
                    'tahun' => $year,
                    'kategori' => $str(6),
                    'indikator' => $str(7),
                    'nilai' => isset($row[8]) ? $num($row[8]) : 0,
                    'satuan' => $str(9) ?: 'Unit',
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'sanitasi':
            case 'sumber_air':
                return [
                    'tahun' => $year,
                    'indikator' => $str(7),
                    'nilai' => isset($row[8]) ? $num($row[8]) : 0,
                    'satuan' => $str(9) ?: 'Unit',
                    'tanggal_update' => $tanggalUpdate,
                ];

            case 'pariwisata':
                return [
                    'tahun' => $year,
                    'obyek' => $str(7) ?: $str(6) ?: 'Objek Pariwisata',
                    'status_aktif' => true,
                    'tanggal_update' => $tanggalUpdate,
                ];

            default:
                return [
                    'tahun' => $year,
                    'tanggal_update' => $tanggalUpdate,
                ];
        }
    }
}
