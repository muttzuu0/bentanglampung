<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexFasilitasKesehatanRequest;
use App\Http\Resources\Operasional\FasilitasKesehatanResource;
use App\Services\Operasional\FasilitasKesehatanService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class FasilitasKesehatanController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly FasilitasKesehatanService $service
    ) {}

    public function index(IndexFasilitasKesehatanRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => FasilitasKesehatanResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', FasilitasKesehatanResource::make($data));
    }
}
