<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexSumberAirRequest;
use App\Http\Resources\Operasional\SumberAirResource;
use App\Services\Operasional\SumberAirService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class SumberAirController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly SumberAirService $service
    ) {}

    public function index(IndexSumberAirRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => SumberAirResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', SumberAirResource::make($data));
    }
}
