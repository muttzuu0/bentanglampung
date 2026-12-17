<?php

namespace App\Services\Operasional;

use App\Models\Operasional\ApbDesa;
use App\Repositories\Operasional\ApbDesaRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ApbDesaService
{
    public function __construct(
        private readonly ApbDesaRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): ApbDesa
    {
        return $this->repository->findById($id);
    }
}
