<?php

namespace App\Services\MasterData;

use App\Repositories\MasterData\DesaRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class DesaService
{
    public function __construct(
        private readonly DesaRepository $desa,
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->desa->paginate($filters);
    }
}
