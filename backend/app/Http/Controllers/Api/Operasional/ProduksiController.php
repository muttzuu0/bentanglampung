<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexProduksiRequest;
use App\Http\Resources\Operasional\ProduksiResource;
use App\Services\Operasional\ProduksiService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class ProduksiController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly ProduksiService $service
    ) {}

    public function index(IndexProduksiRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => ProduksiResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', ProduksiResource::make($data));
    }
}
