<?php

namespace App\Services\Operasional;

use App\Models\Operasional\TenagaMedis;
use App\Repositories\Operasional\TenagaMedisRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class TenagaMedisService
{
    public function __construct(
        private readonly TenagaMedisRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): TenagaMedis
    {
        return $this->repository->findById($id);
    }
}
