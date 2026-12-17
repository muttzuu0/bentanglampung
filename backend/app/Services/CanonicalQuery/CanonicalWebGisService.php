<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\DTO\CanonicalQueryRequest;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\DB;

class CanonicalWebGisService
{
    public function __construct(
        protected CanonicalDatasetRegistryService $registryService,
        protected CanonicalQueryService $queryService
    ) {}

    public function getLayer(
        string $datasetKey,
        string $indicatorKey,
        string $level = 'kabupaten',
        ?string $parentCode = null,
        string $temporalMode = 'latest',
        ?string $asOf = null,
        ?string $snapshotDate = null,
        array $dimensions = []
    ): array {

        $dataset = $this->registryService->getDataset($datasetKey);
        $indicatorDef = $this->registryService->getIndicator($datasetKey, $indicatorKey);
        $activeRunId = $this->registryService->getActivePublicationRunId();

        $targetTable = $dataset['canonical_target_table'];
        $geometryColumn = 'geometry';

        $level = strtolower(trim($level));
        if (!in_array($level, ['kabupaten', 'kecamatan', 'desa'], true)) {
            throw new CanonicalValidationException("Invalid WebGIS layer level '{$level}'. Must be kabupaten, kecamatan, or desa.");
        }

        $regions = $this->resolveRegionGeometries($level, $parentCode, $targetTable, $geometryColumn);

        $features = [];
        foreach ($regions as $r) {
            $queryRequest = new CanonicalQueryRequest(
                datasetKey: $datasetKey,
                indicatorKey: $indicatorKey,
                level: $level,
                kode: $r->kode,
                temporalMode: $temporalMode,
                asOf: $asOf,
                snapshotDate: $snapshotDate,
                dimensionFilters: $dimensions
            );

            $res = $this->queryService->query($queryRequest);
            $val = $res->data['value'] ?? null;
            $distribution = $res->data['distribution'] ?? null;

            $features[] = [
                'type' => 'Feature',
                'id' => $r->kode,
                'geometry' => $r->geom ? json_decode($r->geom, true) : null,
                'properties' => [
                    'kode' => $r->kode,
                    'nama' => $r->nama,
                    'latitude' => $r->latitude ? (float)$r->latitude : null,
                    'longitude' => $r->longitude ? (float)$r->longitude : null,
                    'value' => $val,
                    'distribution' => $distribution,
                    'unit' => $res->metadata['unit'] ?? ($indicatorDef['unit'] ?? ''),
                    'indicator_origin' => $res->metadata['indicator_origin'] ?? 'source',
                    'coverage' => $res->geography,
                    'selected_min_snapshot_date' => $res->temporal['selected_min_snapshot_date'] ?? null,
                    'selected_max_snapshot_date' => $res->temporal['selected_max_snapshot_date'] ?? null,
                    'observation_count' => $res->temporal['observation_count'] ?? 0,
                    'no_data' => ($val === null && $distribution === null),
                ],
            ];
        }

        return [
            'type' => 'FeatureCollection',
            'metadata' => [
                'dataset' => $datasetKey,
                'dataset_name' => $dataset['display_name'],
                'presentation_category' => $dataset['presentation_category'],
                'indicator' => $indicatorKey,
                'indicator_label' => $indicatorDef['label'],
                'origin' => $indicatorDef['indicator_origin'] ?? 'source',
                'unit' => $indicatorDef['unit'] ?? '',
                'temporal_mode' => $temporalMode,
                'as_of' => $asOf,
                'snapshot_date' => $snapshotDate,
                'dimensions' => $dimensions,
                'active_publication_run' => $activeRunId,
                'level' => $level,
                'parent_code' => $parentCode,
                'feature_count' => count($features),
            ],
            'features' => $features,
        ];
    }

    protected function resolveRegionGeometries(string $level, ?string $parentCode, string $targetTable, string $geometryColumn): array
    {
        return match ($level) {
            'kabupaten' => DB::table('gis_kabupaten_clean as k')
                ->selectRaw("
                    k.kode,
                    k.nama,
                    null as latitude,
                    null as longitude,
                    ST_AsGeoJSON(k.geometry) as geom
                ")
                ->orderBy('k.kode')
                ->get()
                ->toArray(),

            'kecamatan' => (function () use ($parentCode) {
                $query = DB::table('gis_kecamatan_clean as c')
                    ->selectRaw("
                        c.kode,
                        c.nama,
                        null as latitude,
                        null as longitude,
                        ST_AsGeoJSON(c.geometry) as geom
                    ")
                    ->orderBy('c.kode');

                if ($parentCode && strlen($parentCode) >= 4) {
                    $query->where('c.kabupaten_kode', $parentCode);
                }

                return $query->get()->toArray();
            })(),

            'desa' => (function () use ($parentCode) {
                $query = DB::table('gis_desa_clean as d')
                    ->selectRaw("
                        d.kode,
                        d.nama,
                        null as latitude,
                        null as longitude,
                        ST_AsGeoJSON(d.geometry) as geom
                    ")
                    ->orderBy('d.kode');

                if ($parentCode && strlen($parentCode) >= 6) {
                    $query->where('d.kecamatan_kode', $parentCode);
                } elseif ($parentCode && strlen($parentCode) >= 4) {
                    $query->where('d.kabupaten_kode', $parentCode);
                }

                return $query->get()->toArray();
            })(),

            default => throw new CanonicalValidationException("Unsupported region level: {$level}"),
        };
    }
}
