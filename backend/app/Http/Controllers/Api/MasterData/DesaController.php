<?php

namespace App\Http\Controllers\Api\MasterData;

use App\Http\Controllers\Controller;
use App\Http\Requests\MasterData\DesaIndexRequest;
use App\Http\Resources\MasterData\DesaResource;
use App\Http\Resources\PaginatedResource;
use App\Services\MasterData\DesaService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class DesaController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly DesaService $desa,
    ) {}

    public function index(DesaIndexRequest $request): JsonResponse
    {
        $paginator = $this->desa->paginate($request->validated());

        return $this->successResponse(
            'Data desa berhasil diambil.',
            PaginatedResource::fromPaginator($paginator, DesaResource::class),
        );
    }
}
