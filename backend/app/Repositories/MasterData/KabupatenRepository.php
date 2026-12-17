<?php

namespace App\Repositories\MasterData;

use App\Models\MasterData\Kabupaten;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KabupatenRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Kabupaten::query()
            ->select($this->listColumns())
            ->with([
                'provinsi:id,kode,nama,kode_bps,latitude,longitude,created_at,updated_at',
            ])
            ->withCount('kecamatan');

        if ($this->hasValue($filters, 'search')) {
            $search = '%'.$filters['search'].'%';

            $query->where(function ($query) use ($search): void {
                $query->where('nama', 'ilike', $search)
                    ->orWhere('kode', 'ilike', $search)
                    ->orWhere('kode_bps', 'ilike', $search)
                    ->orWhere('ibukota', 'ilike', $search);
            });
        }

        foreach (['provinsi_id', 'kode', 'kode_bps'] as $column) {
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
            'provinsi_id',
            'kode',
            'nama',
            'kode_bps',
            'ibukota',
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
