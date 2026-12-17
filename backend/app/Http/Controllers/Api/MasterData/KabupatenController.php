<?php

namespace App\Http\Controllers\Api\MasterData;

use App\Http\Controllers\Controller;
use App\Http\Requests\MasterData\KabupatenIndexRequest;
use App\Http\Resources\MasterData\KabupatenResource;
use App\Http\Resources\PaginatedResource;
use App\Services\MasterData\KabupatenService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class KabupatenController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly KabupatenService $kabupaten,
    ) {}

    public function index(KabupatenIndexRequest $request): JsonResponse
    {
        $paginator = $this->kabupaten->paginate($request->validated());

        return $this->successResponse(
            'Data kabupaten berhasil diambil.',
            PaginatedResource::fromPaginator($paginator, KabupatenResource::class),
        );
    }
}
