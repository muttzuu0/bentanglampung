<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexMataPencaharianRequest;
use App\Http\Resources\Operasional\MataPencaharianResource;
use App\Services\Operasional\MataPencaharianService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class MataPencaharianController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly MataPencaharianService $service
    ) {}

    public function index(IndexMataPencaharianRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => MataPencaharianResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', MataPencaharianResource::make($data));
    }
}
