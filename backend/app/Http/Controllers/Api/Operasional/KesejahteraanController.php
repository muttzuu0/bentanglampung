<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexKesejahteraanRequest;
use App\Http\Resources\Operasional\KesejahteraanResource;
use App\Services\Operasional\KesejahteraanService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class KesejahteraanController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly KesejahteraanService $service
    ) {}

    public function index(IndexKesejahteraanRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => KesejahteraanResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', KesejahteraanResource::make($data));
    }
}
