<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexTenagaKerjaRequest;
use App\Http\Resources\Operasional\TenagaKerjaResource;
use App\Services\Operasional\TenagaKerjaService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class TenagaKerjaController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly TenagaKerjaService $service
    ) {}

    public function index(IndexTenagaKerjaRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => TenagaKerjaResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', TenagaKerjaResource::make($data));
    }
}
