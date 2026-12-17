<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexSanitasiRequest;
use App\Http\Resources\Operasional\SanitasiResource;
use App\Services\Operasional\SanitasiService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class SanitasiController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly SanitasiService $service
    ) {}

    public function index(IndexSanitasiRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => SanitasiResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', SanitasiResource::make($data));
    }
}
