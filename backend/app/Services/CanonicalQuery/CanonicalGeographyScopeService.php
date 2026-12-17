<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CanonicalGeographyScopeService
{
    protected array $scopeCache = [];

    public function resolveScope(string $level, ?string $kode = null): array
    {
        $level = strtolower(trim($level));
        $kode = $kode ? trim($kode) : null;

        if ($level === 'auto' && $kode) {
            $cacheKey = "auto:{$kode}";
            if (isset($this->scopeCache[$cacheKey])) {
                return $this->scopeCache[$cacheKey];
            }
            return $this->scopeCache[$cacheKey] = $this->autoResolve($kode);
        }

        if (!in_array($level, ['provinsi', 'kabupaten', 'kecamatan', 'desa'], true)) {
            throw new CanonicalValidationException("Invalid geography level '{$level}'. Must be 'provinsi', 'kabupaten', 'kecamatan', 'desa', or 'auto'.");
        }

        $cacheKey = "{$level}:" . ($kode ?: 'default');
        if (isset($this->scopeCache[$cacheKey])) {
            return $this->scopeCache[$cacheKey];
        }

        $res = match ($level) {
            'provinsi' => $this->resolveProvinsi($kode ?: '18'),
            'kabupaten' => $this->resolveKabupaten($kode),
            'kecamatan' => $this->resolveKecamatan($kode),
            'desa' => $this->resolveDesa($kode),
        };

        return $this->scopeCache[$cacheKey] = $res;
    }

    public function autoResolve(string $identifier): array
    {
        $clean = trim($identifier);

        if (preg_match('/^\d+$/', $clean)) {
            $len = strlen($clean);
            if ($len === 2) {
                return $this->resolveProvinsi($clean);
            }
            if ($len === 4) {
                return $this->resolveKabupaten($clean);
            }
            if ($len === 6) {
                return $this->resolveKecamatan($clean);
            }
            if ($len === 10) {
                return $this->resolveDesa($clean);
            }
        }

        if (Str::isUuid($clean)) {
            $kabExists = DB::table('master_data.kabupaten')->where('id', $clean)->exists();
            if ($kabExists) return $this->resolveKabupaten($clean);

            $kecExists = DB::table('master_data.kecamatan')->where('id', $clean)->exists();
            if ($kecExists) return $this->resolveKecamatan($clean);

            $desaExists = DB::table('master_data.desa')->where('id', $clean)->exists();
            if ($desaExists) return $this->resolveDesa($clean);

            $provExists = DB::table('master_data.provinsi')->where('id', $clean)->exists();
            if ($provExists) return $this->resolveProvinsi($clean);
        }

        $norm = strtolower($clean);
        if ($norm === 'lampung' || $norm === 'provinsi-lampung' || $norm === 'provinsilampung') {
            return $this->resolveProvinsi('18');
        }

        try {
            return $this->resolveKabupaten($clean);
        } catch (\Throwable) {}

        try {
            return $this->resolveKecamatan($clean);
        } catch (\Throwable) {}

        try {
            return $this->resolveDesa($clean);
        } catch (\Throwable) {}

        throw new CanonicalValidationException("Geography with identifier '{$identifier}' not found in master_data.");
    }

    protected function resolveProvinsi(string $kode): array
    {
        $isUuid = Str::isUuid($kode);
        $query = DB::table('master_data.provinsi');

        if ($isUuid) {
            $query->where('id', $kode);
        } elseif (preg_match('/^\d+$/', $kode)) {
            $query->where('kode', $kode);
        } else {
            $normalized = strtolower(preg_replace('/^provinsi\s+/i', '', trim($kode)));
            $normalized = preg_replace('/[\s-]/', '', $normalized);
            $query->whereRaw("LOWER(REGEXP_REPLACE(REGEXP_REPLACE(nama, '^provinsi\\s+', '', 'i'), '[\\s-]', '', 'g')) = ?", [$normalized]);
        }

        $prov = $query->first();

        if (!$prov) {
            throw new CanonicalValidationException("Provinsi with code '{$kode}' not found in master_data.");
        }

        $villages = DB::table('master_data.desa')
            ->select('id', 'kode')
            ->orderBy('kode')
            ->get();

        $areaRow = DB::table('master_data.provinsi')
            ->where('id', $prov->id)
            ->whereNotNull('geometry')
            ->selectRaw('ROUND((ST_Area(geometry::geography) / 1000000.0)::numeric, 4) as area_km2')
            ->first();

        $areaKm2 = $areaRow ? (float)$areaRow->area_km2 : 0.0;

        $kabCount = DB::table('master_data.kabupaten')->where('provinsi_id', $prov->id)->count();
        $kecCount = DB::table('master_data.kecamatan')
            ->join('master_data.kabupaten as k', 'master_data.kecamatan.kabupaten_id', '=', 'k.id')
            ->where('k.provinsi_id', $prov->id)
            ->count();
        $desaCount = $villages->count();

        return [
            'level' => 'provinsi',
            'kode' => $prov->kode,
            'nama' => $prov->nama,
            'tipe' => 'Provinsi',
            'desa_ids' => $villages->pluck('id')->all(),
            'desa_kodes' => $villages->pluck('kode')->all(),
            'scope_village_count' => $desaCount,
            'child_counts' => [
                'kabupaten_count' => $kabCount,
                'kecamatan_count' => $kecCount,
                'desa_count' => $desaCount,
            ],
            'administrative_area_km2' => $areaKm2,
            'hierarchy' => [
                'provinsi_kode' => $prov->kode,
                'provinsi_nama' => $prov->nama,
                'kabupaten_kode' => null,
                'kabupaten_nama' => null,
                'kecamatan_kode' => null,
                'kecamatan_nama' => null,
                'desa_kode' => null,
                'desa_nama' => null,
            ],
        ];
    }

    protected function resolveKabupaten(?string $kode): array
    {
        if (empty($kode)) {
            throw new CanonicalValidationException("Kabupaten code is required for level 'kabupaten'.");
        }

        $isUuid = Str::isUuid($kode);
        $query = DB::table('master_data.kabupaten as k')
            ->join('master_data.provinsi as p', 'k.provinsi_id', '=', 'p.id');

        if ($isUuid) {
            $query->where('k.id', $kode);
        } elseif (preg_match('/^\d+$/', $kode)) {
            $query->where('k.kode', $kode);
        } else {
            $normalized = strtolower(preg_replace('/^(kabupaten|kota)\s+/i', '', trim($kode)));
            $normalized = preg_replace('/[\s-]/', '', $normalized);
            if ($normalized === 'tulungbawang') {
                $normalized = 'tulangbawang';
            } elseif ($normalized === 'tulungbawangbarat') {
                $normalized = 'tulangbawangbarat';
            }
            $query->whereRaw("LOWER(REGEXP_REPLACE(REGEXP_REPLACE(k.nama, '^(kabupaten|kota)\\s+', '', 'i'), '[\\s-]', '', 'g')) = ?", [$normalized]);
        }

        $kab = $query->select('k.id', 'k.kode', 'k.nama', 'p.kode as prov_kode', 'p.nama as prov_nama')->first();

        if (!$kab) {
            throw new CanonicalValidationException("Kabupaten with identifier '{$kode}' not found in master_data.");
        }

        $villages = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as c', 'd.kecamatan_id', '=', 'c.id')
            ->where('c.kabupaten_id', $kab->id)
            ->select('d.id', 'd.kode')
            ->orderBy('d.kode')
            ->get();

        $areaRow = DB::table('master_data.kabupaten')
            ->where('id', $kab->id)
            ->whereNotNull('geometry')
            ->selectRaw('ROUND((ST_Area(geometry::geography) / 1000000.0)::numeric, 4) as area_km2')
            ->first();

        $areaKm2 = $areaRow ? (float)$areaRow->area_km2 : 0.0;

        $kecCount = DB::table('master_data.kecamatan')->where('kabupaten_id', $kab->id)->count();
        $desaCount = $villages->count();
        $tipe = stripos($kab->nama, 'Kota') === 0 ? 'Kota' : 'Kabupaten';

        return [
            'level' => 'kabupaten',
            'kode' => $kab->kode,
            'id' => $kab->id,
            'nama' => $kab->nama,
            'tipe' => $tipe,
            'desa_ids' => $villages->pluck('id')->all(),
            'desa_kodes' => $villages->pluck('kode')->all(),
            'scope_village_count' => $desaCount,
            'child_counts' => [
                'kecamatan_count' => $kecCount,
                'desa_count' => $desaCount,
            ],
            'administrative_area_km2' => $areaKm2,
            'hierarchy' => [
                'provinsi_kode' => $kab->prov_kode,
                'provinsi_nama' => $kab->prov_nama,
                'kabupaten_kode' => $kab->kode,
                'kabupaten_nama' => $kab->nama,
                'kecamatan_kode' => null,
                'kecamatan_nama' => null,
                'desa_kode' => null,
                'desa_nama' => null,
            ],
        ];
    }

    protected function resolveKecamatan(?string $kode): array
    {
        if (empty($kode)) {
            throw new CanonicalValidationException("Kecamatan code is required for level 'kecamatan'.");
        }

        $isUuid = Str::isUuid($kode);
        $query = DB::table('master_data.kecamatan as c')
            ->join('master_data.kabupaten as k', 'c.kabupaten_id', '=', 'k.id')
            ->join('master_data.provinsi as p', 'k.provinsi_id', '=', 'p.id');

        if ($isUuid) {
            $query->where('c.id', $kode);
        } elseif (preg_match('/^\d+$/', $kode)) {
            $query->where('c.kode', $kode);
        } else {
            $normalized = strtolower(preg_replace('/^kecamatan\s+/i', '', trim($kode)));
            $normalized = preg_replace('/[\s-]/', '', $normalized);
            $query->whereRaw("LOWER(REGEXP_REPLACE(REGEXP_REPLACE(c.nama, '^kecamatan\\s+', '', 'i'), '[\\s-]', '', 'g')) = ?", [$normalized]);
        }

        $kec = $query->select('c.id', 'c.kode', 'c.nama', 'k.kode as kab_kode', 'k.nama as kab_nama', 'p.kode as prov_kode', 'p.nama as prov_nama')
            ->first();

        if (!$kec) {
            throw new CanonicalValidationException("Kecamatan with code '{$kode}' not found in master_data.");
        }

        $villages = DB::table('master_data.desa as d')
            ->where('d.kecamatan_id', $kec->id)
            ->select('d.id', 'd.kode')
            ->orderBy('d.kode')
            ->get();

        $areaRow = DB::table('master_data.kecamatan')
            ->where('id', $kec->id)
            ->whereNotNull('geometry')
            ->selectRaw('ROUND((ST_Area(geometry::geography) / 1000000.0)::numeric, 4) as area_km2')
            ->first();

        $areaKm2 = $areaRow ? (float)$areaRow->area_km2 : 0.0;
        $desaCount = $villages->count();

        return [
            'level' => 'kecamatan',
            'kode' => $kec->kode,
            'id' => $kec->id,
            'nama' => $kec->nama,
            'tipe' => 'Kecamatan',
            'desa_ids' => $villages->pluck('id')->all(),
            'desa_kodes' => $villages->pluck('kode')->all(),
            'scope_village_count' => $desaCount,
            'child_counts' => [
                'desa_count' => $desaCount,
            ],
            'administrative_area_km2' => $areaKm2,
            'hierarchy' => [
                'provinsi_kode' => $kec->prov_kode,
                'provinsi_nama' => $kec->prov_nama,
                'kabupaten_kode' => $kec->kab_kode,
                'kabupaten_nama' => $kec->kab_nama,
                'kecamatan_kode' => $kec->kode,
                'kecamatan_nama' => $kec->nama,
                'desa_kode' => null,
                'desa_nama' => null,
            ],
        ];
    }

    protected function resolveDesa(?string $kode): array
    {
        if (empty($kode)) {
            throw new CanonicalValidationException("Desa code is required for level 'desa'.");
        }

        $isUuid = Str::isUuid($kode);
        $query = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as c', 'd.kecamatan_id', '=', 'c.id')
            ->join('master_data.kabupaten as k', 'c.kabupaten_id', '=', 'k.id')
            ->join('master_data.provinsi as p', 'k.provinsi_id', '=', 'p.id');

        if ($isUuid) {
            $query->where('d.id', $kode);
        } elseif (preg_match('/^\d+$/', $kode)) {
            $query->where('d.kode', $kode);
        } else {
            $normalized = strtolower(preg_replace('/^(desa|kelurahan)\s+/i', '', trim($kode)));
            $normalized = preg_replace('/[\s-]/', '', $normalized);
            $query->whereRaw("LOWER(REGEXP_REPLACE(REGEXP_REPLACE(d.nama, '^(desa|kelurahan)\\s+', '', 'i'), '[\\s-]', '', 'g')) = ?", [$normalized]);
        }

        $desa = $query->select('d.id', 'd.kode', 'd.nama', 'd.status_desa', 'c.kode as kec_kode', 'c.nama as kec_nama', 'k.kode as kab_kode', 'k.nama as kab_nama', 'p.kode as prov_kode', 'p.nama as prov_nama')
            ->first();

        if (!$desa) {
            throw new CanonicalValidationException("Desa with code '{$kode}' not found in master_data.");
        }

        $areaRow = DB::table('master_data.desa')
            ->where('id', $desa->id)
            ->whereNotNull('geometry')
            ->selectRaw('ROUND((ST_Area(geometry::geography) / 1000000.0)::numeric, 4) as area_km2')
            ->first();

        $areaKm2 = $areaRow ? (float)$areaRow->area_km2 : 0.0;

        return [
            'level' => 'desa',
            'kode' => $desa->kode,
            'id' => $desa->id,
            'nama' => $desa->nama,
            'tipe' => $desa->status_desa ?: 'Desa',
            'desa_ids' => [$desa->id],
            'desa_kodes' => [$desa->kode],
            'scope_village_count' => 1,
            'child_counts' => [
                'desa_count' => 1,
            ],
            'administrative_area_km2' => $areaKm2,
            'hierarchy' => [
                'provinsi_kode' => $desa->prov_kode,
                'provinsi_nama' => $desa->prov_nama,
                'kabupaten_kode' => $desa->kab_kode,
                'kabupaten_nama' => $desa->kab_nama,
                'kecamatan_kode' => $desa->kec_kode,
                'kecamatan_nama' => $desa->kec_nama,
                'desa_kode' => $desa->kode,
                'desa_nama' => $desa->nama,
            ],
        ];
    }
}
