<?php

namespace App\Services\MasterData;

use App\Repositories\MasterData\KecamatanRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KecamatanService
{
    public function __construct(
        private readonly KecamatanRepository $kecamatan,
    ) {}

    public function paginate(array $filters): LengthAwarePaginator
    {
        return $this->kecamatan->paginate($filters);
    }
}
