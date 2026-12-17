<?php

namespace App\Services\MasterData;

use App\Models\MasterData\Provinsi;
use App\Repositories\MasterData\ProvinsiRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProvinsiService
{
    public function __construct(
        private readonly ProvinsiRepository $provinsi,
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->provinsi->paginate($filters);
    }

    public function findById(int $id): Provinsi
    {
        return $this->provinsi->findById($id);
    }
}
