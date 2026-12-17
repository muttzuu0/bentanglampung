<?php

namespace App\Services\Operasional;

use App\Models\Operasional\Sanitasi;
use App\Repositories\Operasional\SanitasiRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SanitasiService
{
    public function __construct(
        private readonly SanitasiRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): Sanitasi
    {
        return $this->repository->findById($id);
    }
}
