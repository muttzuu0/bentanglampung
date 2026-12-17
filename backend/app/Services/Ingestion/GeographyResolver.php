<?php

namespace App\Services\Ingestion;

use Illuminate\Support\Facades\DB;

class GeographyResolver
{

    protected array $validDesaCodes = [];

    protected array $compositeDesaMap = [];

    protected bool $initialized = false;

    public function initialize(): void
    {
        if ($this->initialized) {
            return;
        }

        $codes = DB::table('master_data.desa')->pluck('kode')->toArray();
        foreach ($codes as $code) {
            $this->validDesaCodes[trim((string)$code)] = true;
        }

        $compositeRows = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as k', 'd.kecamatan_id', '=', 'k.id')
            ->join('master_data.kabupaten as b', 'k.kabupaten_id', '=', 'b.id')
            ->select('d.kode as desa_kode', 'd.nama as desa_nama', 'k.nama as kec_nama', 'b.nama as kab_nama')
            ->get();

        foreach ($compositeRows as $row) {
            $key = $this->normalizeCompositeKey($row->kab_nama, $row->kec_nama, $row->desa_nama);
            if (!isset($this->compositeDesaMap[$key])) {
                $this->compositeDesaMap[$key] = [];
            }
            $this->compositeDesaMap[$key][] = (string)$row->desa_kode;
        }

        $this->initialized = true;
    }

    public function resolveByKodePum(?string $rawKodePum): array
    {
        $this->initialize();

        if ($rawKodePum === null) {
            return [
                'status' => 'UNMATCHED_GEOGRAPHY',
                'resolved_desa_kode' => null,
                'error_code' => 'MISSING_REQUIRED_FIELD'
            ];
        }

        $code = trim((string)$rawKodePum);
        if ($code === '') {
            return [
                'status' => 'UNMATCHED_GEOGRAPHY',
                'resolved_desa_kode' => null,
                'error_code' => 'MISSING_REQUIRED_FIELD'
            ];
        }

        $digitsOnly = preg_replace('/[^0-9]/', '', $code);
        if (strlen($digitsOnly) <= 6 && strlen($code) <= 6) {
            return [
                'status' => 'INVALID_GEOGRAPHY_CODE',
                'resolved_desa_kode' => null,
                'error_code' => 'INVALID_GEOGRAPHY_CODE'
            ];
        }

        if (isset($this->validDesaCodes[$code])) {
            return [
                'status' => 'RESOLVED',
                'resolved_desa_kode' => $code,
                'error_code' => null
            ];
        }

        return [
            'status' => 'UNMATCHED_GEOGRAPHY',
            'resolved_desa_kode' => null,
            'error_code' => 'UNMATCHED_GEOGRAPHY'
        ];
    }

    public function resolveByComposite(?string $kabupaten, ?string $kecamatan, ?string $desa): array
    {
        $this->initialize();

        if (!$kabupaten || !$kecamatan || !$desa) {
            return [
                'status' => 'UNMATCHED_GEOGRAPHY',
                'resolved_desa_kode' => null,
                'error_code' => 'MISSING_REQUIRED_FIELD'
            ];
        }

        $key = $this->normalizeCompositeKey($kabupaten, $kecamatan, $desa);

        if (!isset($this->compositeDesaMap[$key])) {
            return [
                'status' => 'UNMATCHED_GEOGRAPHY',
                'resolved_desa_kode' => null,
                'error_code' => 'UNMATCHED_GEOGRAPHY'
            ];
        }

        $matches = $this->compositeDesaMap[$key];
        $count = count($matches);

        if ($count === 1) {
            return [
                'status' => 'RESOLVED',
                'resolved_desa_kode' => $matches[0],
                'error_code' => null
            ];
        }

        return [
            'status' => 'AMBIGUOUS_GEOGRAPHY',
            'resolved_desa_kode' => null,
            'error_code' => 'AMBIGUOUS_GEOGRAPHY'
        ];
    }

    public function normalizeText(string $str): string
    {
        $normalized = mb_strtoupper(trim($str), 'UTF-8');

        $normalized = str_replace(['.', ',', "'", '"', '`', '-', '/'], ' ', $normalized);

        $normalized = preg_replace('/\s+/', ' ', $normalized);
        $normalized = trim($normalized);

        $prefixes = ['KABUPATEN ', 'KAB ', 'KOTA ', 'KECAMATAN ', 'KEC ', 'DESA ', 'KELURAHAN ', 'KEL '];
        $changed = true;
        while ($changed) {
            $changed = false;
            foreach ($prefixes as $p) {
                if (str_starts_with($normalized, $p)) {
                    $normalized = trim(substr($normalized, strlen($p)));
                    $changed = true;
                    break;
                }
            }
        }

        return $normalized;
    }

    public function normalizeCompositeKey(string $kab, string $kec, string $desa): string
    {
        return $this->normalizeText($kab) . '|' . $this->normalizeText($kec) . '|' . $this->normalizeText($desa);
    }
}
