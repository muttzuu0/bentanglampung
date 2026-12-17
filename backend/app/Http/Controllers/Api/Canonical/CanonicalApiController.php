<?php

namespace App\Http\Controllers\Api\Canonical;

use App\Http\Controllers\Controller;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\CanonicalQuery\CanonicalGeographyScopeService;
use App\Services\CanonicalQuery\CanonicalQueryService;
use App\Services\CanonicalQuery\CanonicalSummaryService;
use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalDataUnavailableException;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Services\CanonicalQuery\CanonicalWebGisService;
use App\Services\CanonicalQuery\CanonicalDashboardService;
use Throwable;

class CanonicalApiController extends Controller
{
    public function __construct(
        protected CanonicalDatasetRegistryService $registryService,
        protected CanonicalGeographyScopeService $geographyService,
        protected CanonicalQueryService $queryService,
        protected CanonicalSummaryService $summaryService,
        protected CanonicalWebGisService $webGisService,
        protected CanonicalDashboardService $dashboardService
    ) {}

    public function availability(Request $request): JsonResponse
    {
        try {
            $level = strtolower(trim((string) $request->input('level', 'provinsi')));
            $kode = (string) ($request->input('kode', '18') ?: '18');
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('availability', $activeRunId, [$level, $kode]);

            $payload = Cache::remember($cacheKey, 600, function () use ($level, $kode, $activeRunId): array {
                $scope = $this->geographyService->resolveScope($level, $kode !== '' ? $kode : null);
                $desaIds = $scope['desa_ids'] ?? [];
                $datasets = $this->registryService->getPublicDatasets();
                $isFullProvince = ($scope['level'] ?? '') === 'provinsi' && ($scope['kode'] ?? '') === '18';

                $availability = [];
                foreach ($datasets as $key => $ds) {
                    $table = $ds['canonical_target_table'];
                    if (empty($desaIds)) {
                        $availability[$key] = ['has_data' => false, 'row_count' => 0];
                        continue;
                    }
                    $q = DB::table("operasional.{$table}")
                        ->where('publication_run_id', $activeRunId);
                    if (!$isFullProvince) {
                        $q->whereIn('desa_id', $desaIds);
                    }
                    $count = $q->count();
                    $availability[$key] = [
                        'has_data' => $count > 0,
                        'row_count' => (int) $count,
                    ];
                }

                return [
                    'status' => 'success',
                    'active_publication_run_id' => $activeRunId,
                    'level' => $scope['level'],
                    'kode' => $scope['kode'],
                    'availability' => $availability,
                ];
            });

            return response()->json($payload, 200)->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json(['status' => 'error', 'message' => $e->getMessage()], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('availability', 'Gagal memeriksa ketersediaan dataset.', $e);
        }
    }

    public function datasets(): JsonResponse
    {
        try {
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('datasets', $activeRunId, []);

            $payload = Cache::remember($cacheKey, 600, function () use ($activeRunId): array {
                $datasets = $this->registryService->getPublicDatasets();
                $categories = $this->registryService->getPresentationCategories();

                return [
                    'status' => 'success',
                    'active_publication_run_id' => $activeRunId,
                    'total_datasets' => count($datasets),
                    'presentation_categories' => $categories,
                    'datasets' => array_values($datasets),
                ];
            });

            return response()->json($payload, 200)->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('datasets', 'Gagal memuat daftar dataset.', $e);
        }
    }

    public function data(Request $request, string $dataset_key): JsonResponse
    {
        try {
            $params = $request->all();
            $params['dataset_key'] = $dataset_key;

            $queryRequest = CanonicalQueryRequest::fromArray($params);
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('data', $activeRunId, [$dataset_key, $params]);

            $payload = Cache::remember($cacheKey, 600, function () use ($queryRequest): array {
                return $this->queryService->query($queryRequest)->toArray();
            });

            return response()->json($payload, 200)->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('data', 'Gagal mengeksekusi query dataset.', $e);
        }
    }

    public function timeseries(Request $request, string $dataset_key): JsonResponse
    {
        try {
            $params = $request->all();
            $params['dataset_key'] = $dataset_key;
            $params['temporal_mode'] = 'timeseries';

            $queryRequest = CanonicalQueryRequest::fromArray($params);
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('timeseries', $activeRunId, [$dataset_key, $params]);

            $payload = Cache::remember($cacheKey, 600, function () use ($queryRequest): array {
                return $this->queryService->query($queryRequest)->toArray();
            });

            return response()->json($payload, 200)->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('timeseries', 'Gagal memuat data deret waktu.', $e);
        }
    }

    public function summary(Request $request, string $level, string $kode): JsonResponse
    {
        try {
            $temporalMode = (string) $request->input('temporal_mode', 'latest');
            $asOf = $request->input('as_of');
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('summary', $activeRunId, [$level, $kode, $temporalMode, $asOf]);

            $payload = Cache::remember($cacheKey, 600, function () use ($level, $kode, $temporalMode, $asOf, $activeRunId): array {
                $summary = $this->summaryService->getSummary($level, $kode, $temporalMode, $asOf);

                return [
                    'status' => 'success',
                    'active_publication_run_id' => $activeRunId,
                    'geography' => $summary['geography'],
                    'metrics' => $summary['metrics'],
                ];
            });

            return response()->json($payload, 200)->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('summary', 'Gagal memuat ringkasan wilayah.', $e);
        }
    }

    public function fact(Request $request, string $dataset_key, string $fact_id): JsonResponse
    {
        if (!Str::isUuid($fact_id)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Format identifier fakta tidak valid.',
            ], 422);
        }

        try {
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $dataset = $this->registryService->getDataset($dataset_key);
            $targetTable = $dataset['canonical_target_table'];

            $fact = DB::table("operasional.{$targetTable}")
                ->where('id', $fact_id)
                ->where('publication_run_id', $activeRunId)
                ->first();

            if (!$fact) {
                return response()->json([
                    'status' => 'error',
                    'message' => "Fact '{$fact_id}' not found in dataset '{$dataset_key}' for active publication run.",
                ], 404);
            }

            $provenance = DB::table('system.canonical_fact_provenance')
                ->where('canonical_fact_id', $fact_id)
                ->where('publication_run_id', $activeRunId)
                ->select(
                    'id as provenance_id',
                    'staging_raw_row_id',
                    'staging_parsed_row_id',
                    'source_path',
                    'source_row_index',
                    'raw_content_hash',
                    'created_at'
                )
                ->get();

            return response()->json([
                'status' => 'success',
                'active_publication_run_id' => $activeRunId,
                'dataset_key' => $dataset_key,
                'fact' => $fact,
                'provenance_count' => $provenance->count(),
                'provenance' => $provenance->all(),
            ], 200);
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('fact', 'Gagal memuat detail fakta dataset.', $e);
        }
    }

    public function webgisLayer(Request $request): JsonResponse
    {
        try {
            $dataset = $request->query('dataset', $request->query('dataset_key', ''));
            $indicator = $request->query('indicator', $request->query('indicator_key', ''));
            $level = $request->query('level', 'kabupaten');
            $parentCode = $request->query('parent_code', $request->query('kode', null));
            $temporalMode = $request->query('temporal_mode', 'latest');
            $asOf = $request->query('as_of', null);
            $snapshotDate = $request->query('snapshot_date', null);

            $dimensions = $request->query('dimensions', []);
            if (is_string($dimensions)) {
                $decoded = json_decode($dimensions, true);
                if (is_array($decoded)) {
                    $dimensions = $decoded;
                }
            }

            if (empty($dataset)) {
                throw new CanonicalValidationException("Parameter 'dataset' (or 'dataset_key') is required.");
            }
            if (empty($indicator)) {
                throw new CanonicalValidationException("Parameter 'indicator' (or 'indicator_key') is required.");
            }

            $normalizedDims = is_array($dimensions) ? $dimensions : [];
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('webgis_layer', $activeRunId, [
                $dataset,
                $indicator,
                $level,
                $parentCode,
                $temporalMode,
                $asOf,
                $snapshotDate,
                $normalizedDims,
            ]);

            $featureCollection = Cache::remember($cacheKey, 600, function () use (
                $dataset,
                $indicator,
                $level,
                $parentCode,
                $temporalMode,
                $asOf,
                $snapshotDate,
                $normalizedDims
            ): array {
                return $this->webGisService->getLayer(
                    datasetKey: $dataset,
                    indicatorKey: $indicator,
                    level: $level,
                    parentCode: $parentCode,
                    temporalMode: $temporalMode,
                    asOf: $asOf,
                    snapshotDate: $snapshotDate,
                    dimensions: $normalizedDims
                );
            });

            return response()->json($featureCollection, 200)
                ->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('webgisLayer', 'Gagal membangun layer WebGIS.', $e);
        }
    }

    public function dashboard(Request $request): JsonResponse
    {
        try {
            $level = (string) $request->input('level', 'provinsi');
            $kode = (string) $request->input('kode', '18');
            $temporalMode = (string) $request->input('temporal_mode', 'latest');
            $asOf = $request->input('as_of');
            $activeRunId = $this->registryService->getActivePublicationRunId();
            $cacheKey = $this->buildCanonicalCacheKey('dashboard', $activeRunId, [$level, $kode, $temporalMode, $asOf]);

            $data = Cache::remember($cacheKey, 600, function () use ($level, $kode, $temporalMode, $asOf): array {
                return $this->dashboardService->getDashboard($level, $kode, $temporalMode, $asOf);
            });

            return response()->json($data, 200)
                ->header('Cache-Control', 'public, max-age=120');
        } catch (CanonicalValidationException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        } catch (CanonicalDataUnavailableException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 503);
        } catch (Throwable $e) {
            return $this->internalErrorResponse('dashboard', 'Gagal memuat data dashboard.', $e);
        }
    }

    protected function internalErrorResponse(string $context, string $publicMessage, Throwable $e): JsonResponse
    {
        Log::error("[CanonicalAPI] {$context} failed", [
            'error' => $e->getMessage(),
        ]);

        return response()->json([
            'status' => 'error',
            'message' => config('app.debug') ? "{$publicMessage} ({$e->getMessage()})" : $publicMessage,
        ], 500);
    }

    protected function buildCanonicalCacheKey(string $endpoint, string $activeRunId, array $parts): string
    {
        $ver = CanonicalDatasetRegistryService::getCacheVersion();
        return "canonical:api:v{$ver}:{$activeRunId}:{$endpoint}:" . md5(json_encode($parts));
    }

    protected function resolveActivePublicationRunId(): ?string
    {
        try {
            return $this->registryService->getActivePublicationRunId();
        } catch (\Throwable) {
            return null;
        }
    }
}
