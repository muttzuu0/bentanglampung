<?php

namespace App\Services\Operasional;

use App\Models\Operasional\Infrastruktur;
use App\Repositories\Operasional\InfrastrukturRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class InfrastrukturService
{
    public function __construct(
        private readonly InfrastrukturRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): Infrastruktur
    {
        return $this->repository->findById($id);
    }
}
