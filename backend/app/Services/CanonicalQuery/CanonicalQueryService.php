<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\DTO\CanonicalQueryResponse;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;

class CanonicalQueryService
{
    public function __construct(
        protected CanonicalDatasetRegistryService $registryService,
        protected CanonicalGeographyScopeService $geographyService,
        protected CanonicalTemporalService $temporalService,
        protected CanonicalAggregationService $aggregationService,
        protected CanonicalDerivedMetricService $derivedMetricService
    ) {}

    public function query(CanonicalQueryRequest $request): CanonicalQueryResponse
    {
        $activeRunId = $this->registryService->getActivePublicationRunId();
        $dataset = $this->registryService->getDataset($request->datasetKey);
        $targetTable = $dataset['canonical_target_table'];
        $allowedDimensions = $dataset['dimension_fields'];
        $logicalSeriesCols = $dataset['logical_series_components'];

        foreach ($request->dimensionFilters as $dimKey => $val) {
            if (!in_array($dimKey, $allowedDimensions, true)) {
                throw new CanonicalValidationException("Dimension '{$dimKey}' is not valid for dataset '{$request->datasetKey}'. Allowed: " . implode(', ', $allowedDimensions));
            }
        }

        $indicatorKey = $request->indicatorKey;
        if (empty($indicatorKey)) {
            $sourceIndicators = array_values(array_filter(
                $dataset['indicators'] ?? [],
                static fn (array $ind): bool => ($ind['indicator_origin'] ?? 'source') === 'source'
            ));
            $firstInd = $sourceIndicators[0] ?? ($dataset['indicators'][0] ?? null);
            if (!$firstInd) {
                throw new CanonicalValidationException("Dataset '{$request->datasetKey}' has no indicators defined.");
            }
            $indicatorKey = $firstInd['indicator_key'];
        }

        $indicatorDef = $this->registryService->getIndicator($request->datasetKey, $indicatorKey);
        $isDerived = (($indicatorDef['indicator_origin'] ?? '') === 'derived');

        $geoScope = $this->geographyService->resolveScope($request->level, $request->kode);
        $desaIds = $geoScope['desa_ids'];

        if (empty($desaIds)) {
            return $this->buildEmptyResponse($dataset, $indicatorDef, $geoScope, $request, $activeRunId);
        }

        $baseQuery = DB::table("operasional.{$targetTable}")
            ->where('publication_run_id', $activeRunId)
            ->whereIn('desa_id', $desaIds);

        $resolvedQuery = $this->temporalService->applyTemporalResolution(
            $baseQuery,
            $request,
            $logicalSeriesCols,
            $targetTable
        );

        if ($request->temporalMode === 'timeseries') {
            return $this->handleTimeseriesQuery(
                $resolvedQuery,
                $dataset,
                $indicatorDef,
                $geoScope,
                $request,
                $activeRunId,
                $allowedDimensions,
                $isDerived
            );
        }

        $rows = $resolvedQuery->get()->all();

        $observedVillages = [];
        foreach ($rows as $r) {
            $dId = is_object($r) ? ($r->desa_id ?? null) : ($r['desa_id'] ?? null);
            if ($dId) {
                $observedVillages[$dId] = true;
            }
        }
        $observedVillageCount = count($observedVillages);
        $scopeVillageCount = $geoScope['scope_village_count'];
        $coveragePct = $scopeVillageCount > 0 ? round(($observedVillageCount / $scopeVillageCount) * 100.0, 2) : 0.0;

        $geographyMeta = [
            'level' => $geoScope['level'],
            'kode' => $geoScope['kode'],
            'nama' => $geoScope['nama'],
            'hierarchy' => $geoScope['hierarchy'],
            'scope_village_count' => $scopeVillageCount,
            'observed_village_count' => $observedVillageCount,
            'coverage_percentage' => $coveragePct,
            'is_complete_coverage' => ($observedVillageCount === $scopeVillageCount),
            'administrative_area_km2' => $geoScope['administrative_area_km2'],
        ];

        $temporalMeta = $this->temporalService->extractTemporalMetadata($rows, $request);

        $derivedMeta = null;
        if ($isDerived) {
            $derivedResult = $this->derivedMetricService->compute(
                $request->datasetKey,
                $indicatorKey,
                $rows,
                $geoScope,
                $request,
                $this
            );
            $dataPayload = [
                'value' => $derivedResult['value'],
                'aggregation_method' => 'derived_recompute',
            ];
            $derivedMeta = $derivedResult['metadata'];
        } else {
            $dataPayload = $this->aggregationService->aggregate(
                $rows,
                $indicatorDef,
                $request,
                $allowedDimensions
            );
        }

        $provenanceSummary = null;
        if ($request->includeProvenance) {
            $provenanceSummary = $this->resolveProvenanceSummary($request->datasetKey, $rows, $activeRunId);
        }

        $metadata = [
            'dataset_key' => $dataset['dataset_key'],
            'dataset_name' => $dataset['display_name'],
            'presentation_category' => $dataset['presentation_category'],
            'indicator_key' => $indicatorDef['indicator_key'],
            'indicator_label' => $indicatorDef['label'],
            'indicator_origin' => $indicatorDef['indicator_origin'] ?? 'source',
            'unit' => $indicatorDef['unit'] ?? '',
            'data_type' => $indicatorDef['data_type'] ?? 'integer',
            'active_publication_run_id' => $activeRunId,
            'grain' => $dataset['grain'],
        ];

        return new CanonicalQueryResponse(
            metadata: $metadata,
            geography: $geographyMeta,
            temporal: $temporalMeta,
            data: $dataPayload,
            derivedMetadata: $derivedMeta,
            provenanceSummary: $provenanceSummary
        );
    }

    protected function handleTimeseriesQuery(
        $query,
        array $dataset,
        array $indicatorDef,
        array $geoScope,
        CanonicalQueryRequest $request,
        string $activeRunId,
        array $allowedDimensions,
        bool $isDerived
    ): CanonicalQueryResponse {
        $allRows = $query->orderBy('snapshot_date', 'asc')->get()->all();

        $dateGroups = [];
        foreach ($allRows as $r) {
            $d = is_object($r) ? ($r->snapshot_date ?? '') : ($r['snapshot_date'] ?? '');
            $dateStr = substr((string)$d, 0, 10);
            if (!isset($dateGroups[$dateStr])) {
                $dateGroups[$dateStr] = [];
            }
            $dateGroups[$dateStr][] = $r;
        }

        $points = [];
        $col = $indicatorDef['canonical_field'] ?? $indicatorDef['indicator_key'];

        foreach ($dateGroups as $dateStr => $rowsForDate) {
            $obsVillages = [];
            foreach ($rowsForDate as $r) {
                $v = is_object($r) ? ($r->desa_id ?? null) : ($r['desa_id'] ?? null);
                if ($v) $obsVillages[$v] = true;
            }

            if ($isDerived) {
                $derivedRes = $this->derivedMetricService->compute(
                    $request->datasetKey,
                    $indicatorDef['indicator_key'],
                    $rowsForDate,
                    $geoScope,
                    $request,
                    $this
                );
                $val = $derivedRes['value'];
            } else {
                $agg = $this->aggregationService->aggregate($rowsForDate, $indicatorDef, $request, $allowedDimensions);
                $val = $agg['value'] ?? null;
            }

            $obsCount = count($obsVillages);
            $scopeCount = $geoScope['scope_village_count'];

            $points[] = [
                'snapshot_date' => $dateStr,
                'value' => $val,
                'observation_count' => count($rowsForDate),
                'observed_village_count' => $obsCount,
                'scope_village_count' => $scopeCount,
                'coverage_percentage' => $scopeCount > 0 ? round(($obsCount / $scopeCount) * 100.0, 2) : 0.0,
            ];
        }

        $metadata = [
            'dataset_key' => $dataset['dataset_key'],
            'dataset_name' => $dataset['display_name'],
            'presentation_category' => $dataset['presentation_category'],
            'indicator_key' => $indicatorDef['indicator_key'],
            'indicator_label' => $indicatorDef['label'],
            'indicator_origin' => $indicatorDef['indicator_origin'] ?? 'source',
            'unit' => $indicatorDef['unit'] ?? '',
            'active_publication_run_id' => $activeRunId,
            'temporal_mode' => 'timeseries',
        ];

        $geographyMeta = [
            'level' => $geoScope['level'],
            'kode' => $geoScope['kode'],
            'nama' => $geoScope['nama'],
            'hierarchy' => $geoScope['hierarchy'],
            'scope_village_count' => $geoScope['scope_village_count'],
            'administrative_area_km2' => $geoScope['administrative_area_km2'],
        ];

        $dates = array_keys($dateGroups);
        $temporalMeta = [
            'temporal_mode' => 'timeseries',
            'selected_min_snapshot_date' => !empty($dates) ? $dates[0] : null,
            'selected_max_snapshot_date' => !empty($dates) ? end($dates) : null,
            'distinct_snapshot_dates' => $dates,
            'point_count' => count($points),
        ];

        return new CanonicalQueryResponse(
            metadata: $metadata,
            geography: $geographyMeta,
            temporal: $temporalMeta,
            data: [
                'points' => $points,
            ]
        );
    }

    protected function resolveProvenanceSummary(string $datasetKey, array $rows, string $activeRunId): array
    {
        $factCount = count($rows);
        if ($factCount === 0) {
            return ['fact_count' => 0, 'source_file_count' => 0];
        }

        if ($factCount <= 10) {
            $factIds = array_map(fn($r) => is_object($r) ? $r->id : $r['id'], $rows);
            $provRecords = DB::table('system.canonical_fact_provenance')
                ->where('publication_run_id', $activeRunId)
                ->where('dataset_key', $datasetKey)
                ->whereIn('canonical_fact_id', $factIds)
                ->select('canonical_fact_id', 'source_path', 'source_row_index', 'raw_content_hash')
                ->limit(50)
                ->get();

            return [
                'fact_count' => $factCount,
                'source_file_count' => $provRecords->pluck('source_path')->unique()->count(),
                'provenance_records' => $provRecords->all(),
            ];
        }

        $distinctFiles = DB::table('system.canonical_fact_provenance')
            ->where('publication_run_id', $activeRunId)
            ->where('dataset_key', $datasetKey)
            ->distinct()
            ->pluck('source_path');

        return [
            'fact_count' => $factCount,
            'source_file_count' => $distinctFiles->count(),
            'source_files' => $distinctFiles->all(),
            'notice' => 'Full provenance records are bounded; query individual fact for complete lineage.',
        ];
    }

    protected function buildEmptyResponse(
        array $dataset,
        array $indicatorDef,
        array $geoScope,
        CanonicalQueryRequest $request,
        string $activeRunId
    ): CanonicalQueryResponse {
        return new CanonicalQueryResponse(
            metadata: [
                'dataset_key' => $dataset['dataset_key'],
                'dataset_name' => $dataset['display_name'],
                'presentation_category' => $dataset['presentation_category'],
                'indicator_key' => $indicatorDef['indicator_key'],
                'indicator_label' => $indicatorDef['label'],
                'indicator_origin' => $indicatorDef['indicator_origin'] ?? 'source',
                'unit' => $indicatorDef['unit'] ?? '',
                'active_publication_run_id' => $activeRunId,
            ],
            geography: [
                'level' => $geoScope['level'],
                'kode' => $geoScope['kode'],
                'nama' => $geoScope['nama'],
                'scope_village_count' => 0,
                'observed_village_count' => 0,
                'coverage_percentage' => 0.0,
                'is_complete_coverage' => false,
                'administrative_area_km2' => 0.0,
            ],
            temporal: [
                'temporal_mode' => $request->temporalMode,
                'as_of_boundary' => $request->asOf,
                'exact_snapshot_date' => $request->snapshotDate,
                'selected_min_snapshot_date' => null,
                'selected_max_snapshot_date' => null,
                'distinct_snapshot_dates' => [],
                'observation_count' => 0,
            ],
            data: [
                'value' => null,
                'is_empty' => true,
            ]
        );
    }

    public function queryChildAggregation(
        string $datasetKey,
        string $indicatorKey,
        string $parentLevel = 'provinsi',
        string $parentKode = '18',
        string $childLevel = 'kabupaten',
        string $temporalMode = 'latest',
        ?string $asOf = null
    ): array {
        $activeRunId = $this->registryService->getActivePublicationRunId();
        $dataset = $this->registryService->getDataset($datasetKey);
        $targetTable = $dataset['canonical_target_table'];
        $logicalSeriesCols = $dataset['logical_series_components'];

        $indicatorDef = $this->registryService->getIndicator($datasetKey, $indicatorKey);
        $canonicalField = $indicatorDef['canonical_field'] ?? $indicatorKey;
        $aggregation = $indicatorDef['aggregation'] ?? 'sum';

        $parentScope = $this->geographyService->resolveScope($parentLevel, $parentKode);
        $desaIds = $parentScope['desa_ids'];

        if (empty($desaIds)) {
            return [];
        }

        $baseQuery = DB::table("operasional.{$targetTable}")
            ->where('publication_run_id', $activeRunId)
            ->whereIn('desa_id', $desaIds);

        $fakeReq = new CanonicalQueryRequest(
            datasetKey: $datasetKey,
            indicatorKey: $indicatorKey,
            level: $parentLevel,
            kode: $parentKode,
            temporalMode: $temporalMode,
            asOf: $asOf
        );

        $resolvedQuery = $this->temporalService->applyTemporalResolution(
            $baseQuery,
            $fakeReq,
            $logicalSeriesCols,
            $targetTable
        );

        $aggSql = match ($aggregation) {
            'avg', 'average' => "ROUND(AVG(CAST(\"{$canonicalField}\" AS numeric)), 2)",
            default => "SUM(CAST(\"{$canonicalField}\" AS numeric))",
        };

        $rows = DB::table(DB::raw("({$resolvedQuery->toSql()}) as latest_obs"))
            ->mergeBindings($resolvedQuery)
            ->where('_rn', 1)
            ->groupBy(DB::raw("SUBSTRING(desa_kode, 1, 4)"))
            ->selectRaw("
                SUBSTRING(desa_kode, 1, 4) as child_kode,
                {$aggSql} as total_val,
                COUNT(DISTINCT desa_id) as observed_villages,
                MIN(snapshot_date) as min_date,
                MAX(snapshot_date) as max_date,
                COUNT(*) as obs_count
            ")
            ->get();

        $result = [];
        foreach ($rows as $row) {
            $val = is_numeric($row->total_val) ? (float)$row->total_val : null;
            if ($val !== null && floor($val) == $val) {
                $val = (int)$val;
            }
            $result[$row->child_kode] = [
                'value' => $val,
                'observed_villages' => (int)$row->observed_villages,
                'min_snapshot_date' => $row->min_date,
                'max_snapshot_date' => $row->max_date,
                'observation_count' => (int)$row->obs_count,
            ];
        }

        return $result;
    }
}
