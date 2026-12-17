<?php

namespace App\Services\MasterData;

use App\Repositories\MasterData\KabupatenRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KabupatenService
{
    public function __construct(
        private readonly KabupatenRepository $kabupaten,
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->kabupaten->paginate($filters);
    }
}
