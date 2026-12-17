<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexTenagaMedisRequest;
use App\Http\Resources\Operasional\TenagaMedisResource;
use App\Services\Operasional\TenagaMedisService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class TenagaMedisController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly TenagaMedisService $service
    ) {}

    public function index(IndexTenagaMedisRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => TenagaMedisResource::collection($paginator->items()),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $data = $this->service->findById($id);

        return $this->successResponse('Data berhasil diambil.', TenagaMedisResource::make($data));
    }
}
