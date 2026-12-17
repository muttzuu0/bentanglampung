<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexInfrastrukturRequest;
use App\Http\Resources\Operasional\InfrastrukturResource;
use App\Services\Operasional\InfrastrukturService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class InfrastrukturController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly InfrastrukturService $service
    ) {}

    public function index(IndexInfrastrukturRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => InfrastrukturResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', InfrastrukturResource::make($data));
    }
}
