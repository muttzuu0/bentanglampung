<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexFasilitasPendidikanRequest;
use App\Http\Resources\Operasional\FasilitasPendidikanResource;
use App\Services\Operasional\FasilitasPendidikanService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class FasilitasPendidikanController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly FasilitasPendidikanService $service
    ) {}

    public function index(IndexFasilitasPendidikanRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => FasilitasPendidikanResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', FasilitasPendidikanResource::make($data));
    }
}
