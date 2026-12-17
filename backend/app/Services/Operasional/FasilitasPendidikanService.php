<?php

namespace App\Services\Operasional;

use App\Models\Operasional\FasilitasPendidikan;
use App\Repositories\Operasional\FasilitasPendidikanRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class FasilitasPendidikanService
{
    public function __construct(
        private readonly FasilitasPendidikanRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): FasilitasPendidikan
    {
        return $this->repository->findById($id);
    }
}
