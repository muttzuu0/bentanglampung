<?php

namespace App\Services\Operasional;

use App\Models\Operasional\Produksi;
use App\Repositories\Operasional\ProduksiRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProduksiService
{
    public function __construct(
        private readonly ProduksiRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): Produksi
    {
        return $this->repository->findById($id);
    }
}
