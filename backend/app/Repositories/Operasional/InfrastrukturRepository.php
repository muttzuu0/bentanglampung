<?php

namespace App\Repositories\Operasional;

use App\Models\Operasional\Infrastruktur;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class InfrastrukturRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Infrastruktur::query()->with('desa.kecamatan');

        if ($this->hasValue($filters, 'desa_id')) {
            $query->where('desa_id', $filters['desa_id']);
        }
        if ($this->hasValue($filters, 'kategori')) {
            $query->where('kategori', $filters['kategori']);
        }
        if ($this->hasValue($filters, 'indikator')) {
            $query->where('indikator', $filters['indikator']);
        }

        return $query
            ->orderBy($filters['sort_by'] ?? 'id', $filters['sort_direction'] ?? 'asc')
            ->paginate(
                perPage: (int) ($filters['per_page'] ?? 15),
                page: (int) ($filters['page'] ?? 1)
            );
    }

    public function findById(int $id): Infrastruktur
    {
        return Infrastruktur::query()->with('desa.kecamatan')->findOrFail($id);
    }

    private function hasValue(array $filters, string $key): bool
    {
        return array_key_exists($key, $filters) && $filters[$key] !== null && $filters[$key] !== '';
    }
}
