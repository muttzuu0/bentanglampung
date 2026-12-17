<?php

namespace App\Services\Operasional;

use App\Models\Operasional\MataPencaharian;
use App\Repositories\Operasional\MataPencaharianRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class MataPencaharianService
{
    public function __construct(
        private readonly MataPencaharianRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): MataPencaharian
    {
        return $this->repository->findById($id);
    }
}
