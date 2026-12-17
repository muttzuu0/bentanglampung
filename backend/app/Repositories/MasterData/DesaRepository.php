<?php

namespace App\Repositories\MasterData;

use App\Models\MasterData\Desa;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class DesaRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Desa::query()
            ->select($this->listColumns())
            ->with([
                'kecamatan:id,kabupaten_id,kode,nama,kode_bps,luas_km2,latitude,longitude,created_at,updated_at',
                'kecamatan.kabupaten:id,provinsi_id,kode,nama,kode_bps,ibukota,luas_km2,latitude,longitude,created_at,updated_at',
                'kecamatan.kabupaten.provinsi:id,kode,nama,kode_bps,latitude,longitude,created_at,updated_at',
            ]);

        if ($this->hasValue($filters, 'search')) {
            $search = '%'.$filters['search'].'%';

            $query->where(function ($query) use ($search): void {
                $query->where('nama', 'ilike', $search)
                    ->orWhere('kode', 'ilike', $search)
                    ->orWhere('kode_bps', 'ilike', $search)
                    ->orWhere('status_desa', 'ilike', $search)
                    ->orWhere('kode_pos', 'ilike', $search);
            });
        }

        foreach (['kecamatan_id', 'kode', 'kode_bps', 'status_desa', 'kode_pos', 'aktif'] as $column) {
            if ($this->hasValue($filters, $column)) {
                $query->where($column, $filters[$column]);
            }
        }

        return $query
            ->orderBy($filters['sort_by'] ?? 'nama', $filters['sort_direction'] ?? 'asc')
            ->paginate(
                perPage: (int) ($filters['per_page'] ?? 15),
                page: (int) ($filters['page'] ?? 1),
            );
    }

    private function listColumns(): array
    {
        return [
            'id',
            'kecamatan_id',
            'kode',
            'nama',
            'tipologi',
            'luas_ha',
            'kode_bps',
            'status_desa',
            'kode_pos',
            'latitude',
            'longitude',
            'aktif',
            'created_at',
            'updated_at',
        ];
    }

    private function hasValue(array $filters, string $key): bool
    {
        return array_key_exists($key, $filters) && $filters[$key] !== null && $filters[$key] !== '';
    }
}
