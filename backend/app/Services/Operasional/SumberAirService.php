<?php

namespace App\Services\Operasional;

use App\Models\Operasional\SumberAir;
use App\Repositories\Operasional\SumberAirRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SumberAirService
{
    public function __construct(
        private readonly SumberAirRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): SumberAir
    {
        return $this->repository->findById($id);
    }
}
