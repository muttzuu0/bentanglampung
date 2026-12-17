<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexApbDesaRequest;
use App\Http\Resources\Operasional\ApbDesaResource;
use App\Services\Operasional\ApbDesaService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ApbDesaController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ApbDesaService $service
    ) {}

    public function index(IndexApbDesaRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => ApbDesaResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', ApbDesaResource::make($data));
    }
}
