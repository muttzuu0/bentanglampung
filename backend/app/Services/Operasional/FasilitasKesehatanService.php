<?php

namespace App\Services\Operasional;

use App\Models\Operasional\FasilitasKesehatan;
use App\Repositories\Operasional\FasilitasKesehatanRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class FasilitasKesehatanService
{
    public function __construct(
        private readonly FasilitasKesehatanRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): FasilitasKesehatan
    {
        return $this->repository->findById($id);
    }
}
