<?php

namespace App\Services\Operasional;

use App\Models\Operasional\StatistikPenduduk;
use App\Repositories\Operasional\StatistikPendudukRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class StatistikPendudukService
{
    public function __construct(
        private readonly StatistikPendudukRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): StatistikPenduduk
    {
        return $this->repository->findById($id);
    }
}
