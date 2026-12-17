<?php

namespace App\Repositories\MasterData;

use App\Models\MasterData\Provinsi;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProvinsiRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Provinsi::query()
            ->select($this->listColumns())
            ->withCount('kabupaten');

        if ($this->hasValue($filters, 'search')) {
            $search = '%'.$filters['search'].'%';

            $query->where(function ($query) use ($search): void {
                $query->where('nama', 'ilike', $search)
                    ->orWhere('kode', 'ilike', $search)
                    ->orWhere('kode_bps', 'ilike', $search);
            });
        }

        foreach (['kode', 'kode_bps'] as $column) {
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

    public function findById(int $id): Provinsi
    {
        return Provinsi::query()
            ->select($this->listColumns())
            ->with([
                'kabupaten' => fn ($query) => $query
                    ->select([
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
                    ])
                    ->orderBy('nama'),
            ])
            ->withCount('kabupaten')
            ->findOrFail($id);
    }

    private function listColumns(): array
    {
        return [
            'id',
            'kode',
            'nama',
            'kode_bps',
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
