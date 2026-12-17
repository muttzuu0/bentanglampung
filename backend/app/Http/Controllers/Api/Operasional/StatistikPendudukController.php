<?php

namespace App\Http\Controllers\Api\Operasional;

use App\Http\Controllers\Controller;
use App\Http\Requests\Operasional\IndexStatistikPendudukRequest;
use App\Http\Resources\Operasional\StatistikPendudukResource;
use App\Services\Operasional\StatistikPendudukService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;

class StatistikPendudukController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly StatistikPendudukService $service
    ) {}

    public function index(IndexStatistikPendudukRequest $request): JsonResponse
    {
        $paginator = $this->service->paginate($request->validated());

        return $this->successResponse('Data berhasil diambil.', [
            'data' => StatistikPendudukResource::collection($paginator->items()),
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

        return $this->successResponse('Data berhasil diambil.', StatistikPendudukResource::make($data));
    }
}
