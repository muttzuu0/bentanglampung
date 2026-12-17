<?php

namespace App\Repositories\Operasional;

use App\Models\Operasional\Produksi;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProduksiRepository
{

    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Produksi::query()->with('desa.kecamatan');

        if ($this->hasValue($filters, 'desa_id')) {
            $query->where('desa_id', $filters['desa_id']);
        }
        if ($this->hasValue($filters, 'tahun')) {
            $query->where('tahun', $filters['tahun']);
        }
        if ($this->hasValue($filters, 'kategori')) {
            $query->where('kategori', $filters['kategori']);
        }
        if ($this->hasValue($filters, 'tanggal_update')) {
            $query->where('tanggal_update', $filters['tanggal_update']);
        }
        if ($this->hasValue($filters, 'komoditas')) {
            $query->where('komoditas', $filters['komoditas']);
        }
        if ($this->hasValue($filters, 'has_jumlah')) {
            if (filter_var($filters['has_jumlah'], FILTER_VALIDATE_BOOLEAN)) {
                $query->whereNotNull('jumlah');
            } else {
                $query->whereNull('jumlah');
            }
        }

        return $query
            ->orderBy($filters['sort_by'] ?? 'id', $filters['sort_direction'] ?? 'asc')
            ->paginate(
                perPage: (int) ($filters['per_page'] ?? 15),
                page: (int) ($filters['page'] ?? 1)
            );
    }

    public function findById(int $id): Produksi
    {
        return Produksi::query()->with('desa.kecamatan')->findOrFail($id);
    }

    private function hasValue(array $filters, string $key): bool
    {
        return array_key_exists($key, $filters) && $filters[$key] !== null && $filters[$key] !== '';
    }
}
