<?php

namespace App\Services\Operasional;

use App\Models\Operasional\TenagaKerja;
use App\Repositories\Operasional\TenagaKerjaRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class TenagaKerjaService
{
    public function __construct(
        private readonly TenagaKerjaRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): TenagaKerja
    {
        return $this->repository->findById($id);
    }
}
