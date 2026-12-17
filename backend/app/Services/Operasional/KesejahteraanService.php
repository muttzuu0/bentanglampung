<?php

namespace App\Services\Operasional;

use App\Models\Operasional\Kesejahteraan;
use App\Repositories\Operasional\KesejahteraanRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KesejahteraanService
{
    public function __construct(
        private readonly KesejahteraanRepository $repository
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->repository->paginate($filters);
    }

    public function findById(int $id): Kesejahteraan
    {
        return $this->repository->findById($id);
    }
}
