<?php

namespace App\Http\Controllers\Api\MasterData;

use App\Http\Controllers\Controller;
use App\Http\Requests\MasterData\ProvinsiIndexRequest;
use App\Http\Requests\MasterData\ProvinsiShowRequest;
use App\Http\Resources\MasterData\ProvinsiResource;
use App\Http\Resources\PaginatedResource;
use App\Services\MasterData\ProvinsiService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ProvinsiController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ProvinsiService $provinsi,
    ) {}

    public function index(ProvinsiIndexRequest $request): JsonResponse
    {
        $paginator = $this->provinsi->paginate($request->validated());

        return $this->successResponse(
            'Data provinsi berhasil diambil.',
            PaginatedResource::fromPaginator($paginator, ProvinsiResource::class),
        );
    }

    public function show(ProvinsiShowRequest $request, int $id): JsonResponse
    {
        $provinsi = $this->provinsi->findById($id);

        return $this->successResponse('Detail provinsi berhasil diambil.', [
            'provinsi' => ProvinsiResource::make($provinsi)->resolve($request),
        ]);
    }
}
