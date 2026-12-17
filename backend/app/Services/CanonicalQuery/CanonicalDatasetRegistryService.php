<?php

namespace App\Services\CanonicalQuery;

use App\Services\CanonicalQuery\Exceptions\CanonicalDataUnavailableException;
use App\Services\CanonicalQuery\Exceptions\CanonicalValidationException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CanonicalDatasetRegistryService
{
    public const CACHE_VERSION_KEY = 'canonical:cache_version';

    protected ?string $cachedActiveRunId = null;
    protected ?array $cachedDatasets = null;

    public static function getCacheVersion(): string
    {
        return (string) Cache::get(self::CACHE_VERSION_KEY, '1');
    }

    public static function bumpCacheVersion(): void
    {
        Cache::put(self::CACHE_VERSION_KEY, (string) microtime(true), 86400 * 30);
    }

    public function getActivePublicationRunId(): string
    {
        if ($this->cachedActiveRunId !== null) {
            return $this->cachedActiveRunId;
        }

        $state = DB::table('system.canonical_publication_state')->where('id', 1)->first();
        if (!$state || empty($state->active_publication_run_id)) {
            throw new CanonicalDataUnavailableException("No active canonical publication found in system.canonical_publication_state.");
        }

        $activeRun = DB::table('system.canonical_publication_runs')
            ->where('id', $state->active_publication_run_id)
            ->where('status', 'active')
            ->first();

        if (!$activeRun) {
            throw new CanonicalDataUnavailableException("Active publication run '{$state->active_publication_run_id}' is not active or does not exist.");
        }

        $this->cachedActiveRunId = (string)$state->active_publication_run_id;
        return $this->cachedActiveRunId;
    }

    public function getPublicDatasets(): array
    {
        if ($this->cachedDatasets !== null) {
            return $this->cachedDatasets;
        }

        $activeRunId = $this->getActivePublicationRunId();
        $cacheKey = 'canonical:public_datasets:' . self::getCacheVersion() . ':' . $activeRunId;

        $this->cachedDatasets = Cache::remember($cacheKey, 600, function () use ($activeRunId): array {
            return $this->loadPublicDatasetsFromDatabase($activeRunId);
        });

        return $this->cachedDatasets;
    }

    protected function loadPublicDatasetsFromDatabase(string $activeRunId): array
    {
        $registries = DB::table('system.dataset_registries as r')
            ->join('system.canonical_publication_datasets as p', function ($join) use ($activeRunId) {
                $join->on('r.dataset_key', '=', 'p.dataset_key')
                     ->where('p.publication_run_id', '=', $activeRunId)
                     ->where('p.status', '=', 'validated');
            })
            ->where('r.is_public', true)
            ->where('r.definition_status', 'verified')
            ->where('r.semantic_confidence', 'HIGH')
            ->where('r.public_readiness', 'ready')
            ->whereNotNull('r.canonical_target_table')
            ->select(
                'r.dataset_key',
                'r.display_name',
                'r.canonical_domain',
                'r.presentation_category',
                'r.presentation_order',
                'r.dataset_type',
                'r.structure_type',
                'r.temporal_type',
                'r.temporal_field',
                'r.grain',
                'r.natural_key',
                'r.dimension_fields',
                'r.indicator_definitions',
                'r.attribute_definitions',
                'r.canonical_target_table',
                'p.canonical_fact_rows',
                'p.candidate_rows',
                'p.duplicate_rows_collapsed',
                'p.provenance_links',
                'p.content_hash'
            )
            ->orderBy('r.presentation_category')
            ->orderBy('r.presentation_order')
            ->orderBy('r.dataset_key')
            ->get();

        $datasets = [];
        foreach ($registries as $reg) {
            $targetTable = $reg->canonical_target_table ?: ($reg->dataset_key === 'sosial_budaya_pariwisata' ? 'sosial_pariwisata' : $reg->dataset_key);

            if (!Schema::hasTable("operasional.{$targetTable}")) {
                continue;
            }

            $naturalKey = is_array($reg->natural_key) ? $reg->natural_key : (json_decode($reg->natural_key, true) ?: []);
            $temporalField = $reg->temporal_field ?: 'tanggal';
            $temporalComponents = array_unique([$temporalField, 'tanggal', 'snapshot_date']);
            $logicalSeries = [];
            foreach ($naturalKey as $k) {
                if (!in_array($k, $temporalComponents, true)) {
                    $logicalSeries[] = $k;
                }
            }

            $dimFields = is_array($reg->dimension_fields) ? $reg->dimension_fields : (json_decode($reg->dimension_fields, true) ?: []);
            $indDefs = is_array($reg->indicator_definitions) ? $reg->indicator_definitions : (json_decode($reg->indicator_definitions, true) ?: []);
            $attrDefs = is_array($reg->attribute_definitions) ? $reg->attribute_definitions : (json_decode($reg->attribute_definitions, true) ?: []);

            $nonFilterableDimsByDataset = [
                'sosial_budaya_partisipasi_politik' => ['tingkat_partisipasi'],
                'kelembagaan_lembaga_ekonomi' => ['status_aktif'],
            ];
            $excludedDims = $nonFilterableDimsByDataset[$reg->dataset_key] ?? [];
            $filterableDimFields = array_values(array_filter(
                $dimFields,
                static fn (string $df): bool => !in_array($df, $excludedDims, true)
            ));

            $dimLabels = [];
            foreach (config('canonical_datasets.datasets', []) as $cfgDs) {
                if (($cfgDs['dataset_key'] ?? '') === $reg->dataset_key) {
                    foreach ($cfgDs['dimension_definitions'] ?? [] as $dimDef) {
                        if (!empty($dimDef['canonical_field']) && !empty($dimDef['label'])) {
                            $dimLabels[$dimDef['canonical_field']] = $dimDef['label'];
                        }
                    }
                    break;
                }
            }

            $periodOptions = [];
            if ($temporalField && Schema::hasColumn("operasional.{$targetTable}", $temporalField)) {
                $periodOptions = DB::table("operasional.{$targetTable}")
                    ->where('publication_run_id', $activeRunId)
                    ->whereNotNull($temporalField)
                    ->distinct()
                    ->orderByDesc($temporalField)
                    ->pluck($temporalField)
                    ->map(static fn ($value): string => substr((string) $value, 0, 10))
                    ->unique()
                    ->values()
                    ->take(100)
                    ->all();
            }

            $dimOptions = [];
            if (!empty($filterableDimFields)) {
                foreach ($filterableDimFields as $df) {
                    if (Schema::hasColumn("operasional.{$targetTable}", $df)) {
                        $dimOptions[$df] = DB::table("operasional.{$targetTable}")
                            ->where('publication_run_id', $activeRunId)
                            ->whereNotNull($df)
                            ->where($df, '!=', '')
                            ->distinct()
                            ->orderBy($df)
                            ->pluck($df)
                            ->toArray();
                    }
                }
            }

            $datasets[$reg->dataset_key] = [
                'dataset_key' => $reg->dataset_key,
                'display_name' => $reg->display_name,
                'canonical_domain' => $reg->canonical_domain,
                'presentation_category' => $reg->presentation_category,
                'presentation_order' => $reg->presentation_order,
                'structure_type' => $reg->structure_type,
                'temporal_type' => $reg->temporal_type,
                'temporal_field' => $temporalField,
                'period_options' => $periodOptions,
                'grain' => $reg->grain,
                'canonical_target_table' => $targetTable,
                'natural_key' => $naturalKey,
                'logical_series_components' => $logicalSeries,
                'dimension_fields' => $dimFields,
                'filterable_dimension_fields' => $filterableDimFields,
                'dimension_labels' => $dimLabels,
                'dimension_options' => $dimOptions,
                'indicators' => array_map(static function (array $indicator): array {
                    $indKey = (string) ($indicator['indicator_key'] ?? '');
                    $origin = $indicator['indicator_origin'] ?? 'source';
                    $roles = $indicator['visualization_roles'] ?? ['map', 'summary', 'chart', 'table', 'detail', 'export'];
                    $cleanLabel = preg_replace('/\s*\(Observasi Prodeskel\)\s*$/i', '', (string) ($indicator['indicator_label'] ?? ($indicator['label'] ?? $indKey)));
                    return array_merge($indicator, [
                        'indicator_label' => $cleanLabel,
                        'aggregation_semantics' => $indicator['aggregation_semantics'] ?? ($indicator['aggregation'] ?? 'none'),
                        'supported_region_levels' => $indicator['supported_region_levels'] ?? ['desa', 'kecamatan', 'kabupaten', 'provinsi'],
                        'source' => $indicator['source'] ?? ($indicator['evidence_source'] ?? null),
                        'visualization_roles' => $roles,
                        'is_raw_source' => ($origin === 'source'),
                        'is_map_indicator' => ($origin === 'source'),
                    ]);
                }, $indDefs),
                'attributes' => array_map(static function (array $attr): array {
                    $field = (string) ($attr['canonical_field'] ?? ($attr['attribute_key'] ?? ''));
                    $label = (string) ($attr['label'] ?? ($attr['attribute_label'] ?? ucwords(str_replace('_', ' ', $field))));
                    $dataType = (string) ($attr['data_type'] ?? 'string');
                    return array_merge($attr, [
                        'attribute_key' => $attr['attribute_key'] ?? $field,
                        'attribute_label' => $label,
                        'attribute_type' => $dataType,
                        'canonical_field' => $field,
                        'data_type' => $dataType,
                        'unit' => $attr['unit'] ?? ($dataType === 'string' ? null : 'unit'),
                    ]);
                }, $attrDefs),
                'canonical_fact_rows' => (int)$reg->canonical_fact_rows,
                'candidate_rows' => (int)$reg->candidate_rows,
                'duplicate_rows_collapsed' => (int)$reg->duplicate_rows_collapsed,
            ];
        }

        $this->cachedDatasets = $datasets;
        return $this->cachedDatasets;
    }

    public function getDataset(string $datasetKey): array
    {
        $datasets = $this->getPublicDatasets();
        if (!isset($datasets[$datasetKey])) {
            throw new CanonicalValidationException("Dataset '{$datasetKey}' is not a verified active public canonical dataset.");
        }
        return $datasets[$datasetKey];
    }

    public function getIndicator(string $datasetKey, string $indicatorKey): array
    {
        $dataset = $this->getDataset($datasetKey);
        foreach ($dataset['indicators'] as $ind) {
            if ($ind['indicator_key'] === $indicatorKey) {
                return $ind;
            }
        }

        foreach ($dataset['attributes'] as $attr) {
            if (($attr['canonical_field'] ?? '') === $indicatorKey) {
                $dataType = (string) ($attr['data_type'] ?? 'string');
                $isNumericAttr = in_array($dataType, ['integer', 'bigint', 'float', 'decimal', 'numeric'], true);
                return [
                    'indicator_key' => $attr['canonical_field'],
                    'label' => $attr['label'] ?? ($attr['attribute_label'] ?? ucwords(str_replace('_', ' ', $indicatorKey))),
                    'role' => $attr['role'] ?? 'qualitative_attribute',
                    'data_type' => $dataType,
                    'unit' => $attr['unit'] ?? ($isNumericAttr ? 'unit' : 'kategori'),
                    'aggregation' => $isNumericAttr ? 'sum' : 'none',
                    'indicator_origin' => 'source',
                    'canonical_field' => $attr['canonical_field'],
                    'description' => $attr['description'] ?? '',
                ];
            }
        }

        throw new CanonicalValidationException("Indicator '{$indicatorKey}' not found in verified metadata for dataset '{$datasetKey}'.");
    }

    public function getDimensions(string $datasetKey): array
    {
        $dataset = $this->getDataset($datasetKey);
        return $dataset['dimension_fields'];
    }

    public function getLogicalSeriesComponents(string $datasetKey): array
    {
        $dataset = $this->getDataset($datasetKey);
        return $dataset['logical_series_components'];
    }

    public function getPresentationCategories(): array
    {
        return [
            'SOSIAL' => 'Sosial dan Kependudukan',
            'KESEHATAN' => 'Kesehatan Masyarakat',
            'PENDIDIKAN' => 'Pendidikan',
            'EKONOMI' => 'Ekonomi dan Produksi',
            'PRASARANA' => 'Prasarana dan Sarana',
            'PEMDES' => 'Pemerintahan Desa',
        ];
    }
}
