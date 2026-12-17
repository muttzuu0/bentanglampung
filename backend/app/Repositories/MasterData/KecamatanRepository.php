<?php

namespace App\Repositories\MasterData;

use App\Models\MasterData\Kecamatan;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KecamatanRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Kecamatan::query()
            ->select($this->listColumns())
            ->with([
                'kabupaten:id,provinsi_id,kode,nama,kode_bps,ibukota,luas_km2,latitude,longitude,created_at,updated_at',
                'kabupaten.provinsi:id,kode,nama,kode_bps,latitude,longitude,created_at,updated_at',
            ])
            ->withCount('desa');

        if ($this->hasValue($filters, 'search')) {
            $search = '%'.$filters['search'].'%';

            $query->where(function ($query) use ($search): void {
                $query->where('nama', 'ilike', $search)
                    ->orWhere('kode', 'ilike', $search)
                    ->orWhere('kode_bps', 'ilike', $search);
            });
        }

        foreach (['kabupaten_id', 'kode', 'kode_bps'] as $column) {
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
            'kabupaten_id',
            'kode',
            'nama',
            'kode_bps',
            'luas_km2',
            'latitude',
            'longitude',
            'created_at',
            'updated_at',
        ];
    }

    private function hasValue(array $filters, string $key): bool
    {
        return array_key_exists($key, $filters) && $filters[$key] !== null && $filters[$key] !== '';
    }
}
