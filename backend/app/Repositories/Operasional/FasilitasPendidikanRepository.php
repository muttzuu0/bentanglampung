<?php

namespace App\Repositories\Operasional;

use App\Models\Operasional\FasilitasPendidikan;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class FasilitasPendidikanRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = FasilitasPendidikan::query()->with('desa.kecamatan');

        if ($this->hasValue($filters, 'desa_id')) {
            $query->where('desa_id', $filters['desa_id']);
        }
        if ($this->hasValue($filters, 'jenis')) {
            $query->where('jenis', $filters['jenis']);
        }

        return $query
            ->orderBy($filters['sort_by'] ?? 'id', $filters['sort_direction'] ?? 'asc')
            ->paginate(
                perPage: (int) ($filters['per_page'] ?? 15),
                page: (int) ($filters['page'] ?? 1)
            );
    }

    public function findById(int $id): FasilitasPendidikan
    {
        return FasilitasPendidikan::query()->with('desa.kecamatan')->findOrFail($id);
    }

    private function hasValue(array $filters, string $key): bool
    {
        return array_key_exists($key, $filters) && $filters[$key] !== null && $filters[$key] !== '';
    }
}
