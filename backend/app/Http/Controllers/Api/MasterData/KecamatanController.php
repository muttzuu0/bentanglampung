<?php

namespace App\Http\Controllers\Api\MasterData;

use App\Http\Controllers\Controller;
use App\Http\Requests\MasterData\KecamatanIndexRequest;
use App\Http\Resources\MasterData\KecamatanResource;
use App\Http\Resources\PaginatedResource;
use App\Services\MasterData\KecamatanService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class KecamatanController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly KecamatanService $kecamatan,
    ) {}

    public function index(KecamatanIndexRequest $request): JsonResponse
    {
        $paginator = $this->kecamatan->paginate($request->validated());

        return $this->successResponse(
            'Data kecamatan berhasil diambil.',
            PaginatedResource::fromPaginator($paginator, KecamatanResource::class),
        );
    }
}
