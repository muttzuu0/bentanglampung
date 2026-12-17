<?php

namespace App\Services\Publication;

use App\Models\System\DatasetRegistry;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class CanonicalPublicationService
{

    public const DEFAULT_INGESTION_RUN_ID = 'c47e2762-e08a-4cce-8649-b9fb6e4f6204';

    public const EXPECTED_PUBLICATION_MATRIX = [
        'PUBLISH_CANDIDATE' => 186863,
        'CONFLICT_REVIEW_REQUIRED' => 66,
        'NOT_ELIGIBLE' => 2861,
        'PENDING_CODEBOOK' => 11131,
        'MASTER_REFERENCE' => 2651,
        'TOTAL' => 203572,
    ];

    public function publish(?string $ingestionRunId = null, bool $isDryRun = false, ?string $targetDataset = null): array
    {
        ini_set('memory_limit', '1024M');

        $runId = $ingestionRunId ?: self::DEFAULT_INGESTION_RUN_ID;

        $stagingRun = DB::table('staging.ingestion_runs')->where('id', $runId)->first();
        if (!$stagingRun) {
            throw new RuntimeException("Staging ingestion run '{$runId}' not found in staging.ingestion_runs.");
        }
        if ($stagingRun->status !== 'completed') {
            throw new RuntimeException("Staging ingestion run '{$runId}' has status '{$stagingRun->status}'; must be 'completed'.");
        }
        if ($stagingRun->parser_version !== 'prodeskel-canonical-v1.1') {
            throw new RuntimeException("Staging ingestion run '{$runId}' has parser version '{$stagingRun->parser_version}'; must be 'prodeskel-canonical-v1.1'.");
        }

        $statusCounts = DB::table('staging.raw_rows')
            ->where('ingestion_run_id', $runId)
            ->select('publication_status', DB::raw('count(*) as cnt'))
            ->groupBy('publication_status')
            ->pluck('cnt', 'publication_status')
            ->toArray();

        $totalRaw = array_sum($statusCounts);
        if ($totalRaw !== self::EXPECTED_PUBLICATION_MATRIX['TOTAL']) {
            throw new RuntimeException("Staging run total row count mismatch: found {$totalRaw}, expected " . self::EXPECTED_PUBLICATION_MATRIX['TOTAL']);
        }
        if (($statusCounts['PUBLISH_CANDIDATE'] ?? 0) !== self::EXPECTED_PUBLICATION_MATRIX['PUBLISH_CANDIDATE']) {
            throw new RuntimeException("Staging run candidate count mismatch: found " . ($statusCounts['PUBLISH_CANDIDATE'] ?? 0) . ", expected " . self::EXPECTED_PUBLICATION_MATRIX['PUBLISH_CANDIDATE']);
        }

        $datasetQuery = DatasetRegistry::where('is_public', true)
            ->where('definition_status', 'verified')
            ->where('semantic_confidence', 'HIGH')
            ->where('public_readiness', 'ready')
            ->orderBy('dataset_key');

        if ($targetDataset) {
            $datasetQuery->where('dataset_key', $targetDataset);
        }

        $registries = $datasetQuery->get();
        if ($registries->isEmpty()) {
            throw new RuntimeException("No public canonical datasets found to publish.");
        }

        $publicationRunId = (string) Str::uuid();
        $startedAt = Carbon::now('Asia/Jakarta');

        if (!$isDryRun) {
            DB::table('system.canonical_publication_runs')->insert([
                'id' => $publicationRunId,
                'source_ingestion_run_id' => $runId,
                'status' => 'publishing',
                'started_at' => $startedAt,
                'candidate_staging_rows' => 0,
                'canonical_fact_rows' => 0,
                'duplicate_rows_collapsed' => 0,
                'provenance_link_rows' => 0,
                'dataset_count' => $registries->count(),
                'created_at' => $startedAt,
                'updated_at' => $startedAt,
            ]);
        }

        $datasetResults = [];
        $totalCandidates = 0;
        $totalFacts = 0;
        $totalDuplicatesCollapsed = 0;
        $totalProvenance = 0;
        $totalConflictExcluded = 0;
        $totalRejectedExcluded = 0;
        $totalPendingExcluded = 0;
        $datasetHashes = [];
        $failedDatasets = [];

        foreach ($registries as $reg) {
            $key = $reg->dataset_key;
            $targetTable = $reg->canonical_target_table ?: ($key === 'sosial_budaya_pariwisata' ? 'sosial_pariwisata' : $reg->target_table);

            try {
                $res = $this->publishDataset(
                    $runId,
                    $publicationRunId,
                    $reg,
                    $targetTable,
                    $isDryRun
                );

                $datasetResults[$key] = $res;
                $totalCandidates += $res['candidate_rows'];
                $totalFacts += $res['canonical_fact_rows'];
                $totalDuplicatesCollapsed += $res['duplicate_rows_collapsed'];
                $totalProvenance += $res['provenance_links'];
                $totalConflictExcluded += $res['conflict_rows_excluded'];
                $totalRejectedExcluded += $res['rejected_rows_excluded'];
                $totalPendingExcluded += $res['pending_rows_excluded'];
                $datasetHashes[$key] = $res['content_hash'];

            } catch (Throwable $e) {
                $failedDatasets[$key] = $e->getMessage();
                $datasetResults[$key] = [
                    'dataset_key' => $key,
                    'target_table' => $targetTable,
                    'status' => 'failed',
                    'error' => $e->getMessage(),
                ];
            }
        }

        $finishedAt = Carbon::now('Asia/Jakarta');
        $allPassed = empty($failedDatasets) && count($datasetResults) === $registries->count();

        ksort($datasetHashes);
        $globalFingerprint = hash('sha256', json_encode($datasetHashes));

        $finalStatus = $allPassed ? ($isDryRun ? 'validated' : 'active') : 'failed';

        if (!$isDryRun) {
            if ($allPassed && !$targetDataset) {
                DB::transaction(function () use ($publicationRunId, $finalStatus, $finishedAt, $totalCandidates, $totalFacts, $totalDuplicatesCollapsed, $totalProvenance, $registries, $globalFingerprint) {

                    DB::table('system.canonical_publication_runs')
                        ->where('id', $publicationRunId)
                        ->update([
                            'status' => 'active',
                            'finished_at' => $finishedAt,
                            'candidate_staging_rows' => $totalCandidates,
                            'canonical_fact_rows' => $totalFacts,
                            'duplicate_rows_collapsed' => $totalDuplicatesCollapsed,
                            'provenance_link_rows' => $totalProvenance,
                            'dataset_count' => $registries->count(),
                            'content_fingerprint' => $globalFingerprint,
                            'updated_at' => $finishedAt,
                        ]);

                    DB::table('system.canonical_publication_runs')
                        ->where('status', 'active')
                        ->where('id', '!=', $publicationRunId)
                        ->update(['status' => 'superseded', 'updated_at' => $finishedAt]);

                    DB::table('system.canonical_publication_state')
                        ->updateOrInsert(
                            ['id' => 1],
                            [
                                'active_publication_run_id' => $publicationRunId,
                                'published_at' => $finishedAt,
                                'activated_at' => $finishedAt,
                                'updated_at' => $finishedAt,
                            ]
                        );
                });
                \App\Services\CanonicalQuery\CanonicalDatasetRegistryService::bumpCacheVersion();
            } else {
                DB::table('system.canonical_publication_runs')
                    ->where('id', $publicationRunId)
                    ->update([
                        'status' => 'failed',
                        'finished_at' => $finishedAt,
                        'candidate_staging_rows' => $totalCandidates,
                        'canonical_fact_rows' => $totalFacts,
                        'duplicate_rows_collapsed' => $totalDuplicatesCollapsed,
                        'provenance_link_rows' => $totalProvenance,
                        'error_summary' => json_encode($failedDatasets, JSON_UNESCAPED_UNICODE),
                        'updated_at' => $finishedAt,
                    ]);
            }
        }

        return [
            'publication_run_id' => $publicationRunId,
            'source_ingestion_run_id' => $runId,
            'is_dry_run' => $isDryRun,
            'status' => $finalStatus,
            'started_at' => $startedAt->toIso8601String(),
            'finished_at' => $finishedAt->toIso8601String(),
            'dataset_count' => count($datasetResults),
            'candidate_staging_rows' => $totalCandidates,
            'canonical_fact_rows' => $totalFacts,
            'duplicate_rows_collapsed' => $totalDuplicatesCollapsed,
            'provenance_link_rows' => $totalProvenance,
            'conflict_rows_excluded' => $totalConflictExcluded,
            'rejected_rows_excluded' => $totalRejectedExcluded,
            'pending_rows_excluded' => $totalPendingExcluded,
            'global_content_fingerprint' => $globalFingerprint,
            'reconciliation_check' => [
                'candidate_equals_facts_plus_duplicates' => ($totalCandidates === ($totalFacts + $totalDuplicatesCollapsed)),
                'provenance_equals_candidates' => ($totalProvenance === $totalCandidates),
                'candidate_delta' => $totalCandidates - ($totalFacts + $totalDuplicatesCollapsed),
            ],
            'datasets' => $datasetResults,
            'failed_datasets' => $failedDatasets,
        ];
    }

    protected function publishDataset(
        string $ingestionRunId,
        string $publicationRunId,
        DatasetRegistry $registry,
        string $targetTable,
        bool $isDryRun
    ): array {
        $datasetKey = $registry->dataset_key;
        $dimensionFields = $registry->dimension_fields ?: [];

        $conflictExcluded = DB::table('staging.parsed_rows')
            ->where('ingestion_run_id', $ingestionRunId)
            ->where('dataset_key', $datasetKey)
            ->where('publication_status', 'CONFLICT_REVIEW_REQUIRED')
            ->count();

        $rejectedExcluded = DB::table('staging.raw_rows')
            ->where('ingestion_run_id', $ingestionRunId)
            ->where('dataset_key', $datasetKey)
            ->where('validation_status', 'REJECTED')
            ->count();

        $pendingExcluded = DB::table('staging.raw_rows')
            ->where('ingestion_run_id', $ingestionRunId)
            ->where('validation_status', 'PENDING_CODEBOOK')
            ->count();

        $rows = DB::table('staging.parsed_rows as p')
            ->join('staging.raw_rows as r', 'p.raw_row_id', '=', 'r.id')
            ->join('master_data.desa as d', 'p.desa_kode', '=', 'd.kode')
            ->where('p.ingestion_run_id', $ingestionRunId)
            ->where('p.dataset_key', $datasetKey)
            ->where('p.publication_status', 'PUBLISH_CANDIDATE')
            ->select(
                'p.id as staging_parsed_row_id',
                'p.raw_row_id',
                'p.desa_kode',
                'd.id as desa_id',
                'p.snapshot_date',
                'p.dimensions',
                'p.measures',
                'p.attributes',
                'p.natural_key_hash',
                'p.parsed_payload_hash',
                'r.source_path',
                'r.source_row_index',
                'r.raw_content_hash'
            )
            ->orderBy('r.source_row_index', 'asc')
            ->get();

        $candidateCount = $rows->count();

        $factGroups = [];
        foreach ($rows as $r) {
            $factKey = $r->natural_key_hash . ':' . $r->parsed_payload_hash;
            if (!isset($factGroups[$factKey])) {
                $factGroups[$factKey] = [
                    'fact_row' => $r,
                    'staged_items' => [],
                ];
            }
            $factGroups[$factKey]['staged_items'][] = $r;
        }

        $factCount = count($factGroups);
        $duplicatesCollapsed = $candidateCount - $factCount;
        $provenanceCount = $candidateCount;

        $rowHashes = [];
        foreach ($factGroups as $group) {
            $r = $group['fact_row'];
            $dims = json_decode($r->dimensions, true) ?: [];
            $measures = json_decode($r->measures, true) ?: [];
            $attrs = json_decode($r->attributes, true) ?: [];
            ksort($dims);
            ksort($measures);
            ksort($attrs);
            $token = "{$r->desa_kode}|{$r->snapshot_date}|" . json_encode($dims) . '|' . json_encode($measures) . '|' . json_encode($attrs);
            $rowHashes[] = hash('sha256', $token);
        }
        sort($rowHashes);
        $datasetContentHash = hash('sha256', implode('', $rowHashes));
        unset($rowHashes);

        if (!$isDryRun) {
            DB::transaction(function () use (
                $ingestionRunId,
                $publicationRunId,
                $datasetKey,
                $targetTable,
                $factGroups,
                $candidateCount,
                $factCount,
                $duplicatesCollapsed,
                $provenanceCount,
                $conflictExcluded,
                $rejectedExcluded,
                $pendingExcluded,
                $datasetContentHash,
                $dimensionFields
            ) {
                $now = now();
                $factBatch = [];
                $factIndexBatch = [];
                $provenanceBatch = [];
                $batchSize = 500;

                foreach ($factGroups as $group) {
                    $r = $group['fact_row'];
                    $canonicalFactId = (string) Str::uuid();
                    $factIndexId = (string) Str::uuid();

                    $dims = json_decode($r->dimensions, true) ?: [];
                    $measures = json_decode($r->measures, true) ?: [];
                    $attrs = json_decode($r->attributes, true) ?: [];

                    $canonicalRecord = [
                        'id' => $canonicalFactId,
                        'publication_run_id' => $publicationRunId,
                        'desa_id' => $r->desa_id,
                        'desa_kode' => $r->desa_kode,
                        'snapshot_date' => $r->snapshot_date,
                        'natural_key_hash' => $r->natural_key_hash,
                        'parsed_payload_hash' => $r->parsed_payload_hash,
                        'created_at' => $now,
                    ];

                    foreach ($dimensionFields as $dim) {
                        $canonicalRecord[$dim] = $dims[$dim] ?? '';
                    }

                    foreach ($measures as $mField => $mVal) {

                        if (!in_array($mField, $dimensionFields, true)) {
                            $canonicalRecord[$mField] = $mVal;
                        }
                    }

                    foreach ($attrs as $aField => $aVal) {
                        if (!in_array($aField, $dimensionFields, true) && !isset($canonicalRecord[$aField])) {
                            $canonicalRecord[$aField] = $aVal;
                        }
                    }

                    $factBatch[] = $canonicalRecord;

                    $factIndexBatch[] = [
                        'id' => $factIndexId,
                        'publication_run_id' => $publicationRunId,
                        'dataset_key' => $datasetKey,
                        'target_table' => $targetTable,
                        'canonical_fact_id' => $canonicalFactId,
                        'natural_key_hash' => $r->natural_key_hash,
                        'parsed_payload_hash' => $r->parsed_payload_hash,
                        'created_at' => $now,
                    ];

                    foreach ($group['staged_items'] as $item) {
                        $provenanceBatch[] = [
                            'id' => (string) Str::uuid(),
                            'publication_run_id' => $publicationRunId,
                            'fact_index_id' => $factIndexId,
                            'dataset_key' => $datasetKey,
                            'target_table' => $targetTable,
                            'canonical_fact_id' => $canonicalFactId,
                            'staging_raw_row_id' => $item->raw_row_id,
                            'staging_parsed_row_id' => $item->staging_parsed_row_id,
                            'source_ingestion_run_id' => $ingestionRunId,
                            'source_path' => $item->source_path,
                            'source_row_index' => $item->source_row_index,
                            'raw_content_hash' => $item->raw_content_hash,
                            'created_at' => $now,
                        ];
                    }

                    if (count($factBatch) >= $batchSize) {
                        DB::table("operasional.{$targetTable}")->insert($factBatch);
                        DB::table('system.canonical_fact_index')->insert($factIndexBatch);
                        DB::table('system.canonical_fact_provenance')->insert($provenanceBatch);
                        $factBatch = [];
                        $factIndexBatch = [];
                        $provenanceBatch = [];
                    }
                }

                if (!empty($factBatch)) {
                    DB::table("operasional.{$targetTable}")->insert($factBatch);
                    DB::table('system.canonical_fact_index')->insert($factIndexBatch);
                    DB::table('system.canonical_fact_provenance')->insert($provenanceBatch);
                }

                DB::table('system.canonical_publication_datasets')->insert([
                    'id' => (string) Str::uuid(),
                    'publication_run_id' => $publicationRunId,
                    'dataset_key' => $datasetKey,
                    'target_table' => $targetTable,
                    'candidate_rows' => $candidateCount,
                    'canonical_fact_rows' => $factCount,
                    'duplicate_rows_collapsed' => $duplicatesCollapsed,
                    'provenance_links' => $provenanceCount,
                    'conflict_rows_excluded' => $conflictExcluded,
                    'rejected_rows_excluded' => $rejectedExcluded,
                    'pending_rows_excluded' => $pendingExcluded,
                    'status' => 'validated',
                    'content_hash' => $datasetContentHash,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            });
        }

        return [
            'dataset_key' => $datasetKey,
            'target_table' => $targetTable,
            'candidate_rows' => $candidateCount,
            'canonical_fact_rows' => $factCount,
            'duplicate_rows_collapsed' => $duplicatesCollapsed,
            'provenance_links' => $provenanceCount,
            'conflict_rows_excluded' => $conflictExcluded,
            'rejected_rows_excluded' => $rejectedExcluded,
            'pending_rows_excluded' => $pendingExcluded,
            'status' => 'validated',
            'content_hash' => $datasetContentHash,
        ];
    }

    protected function getRunIdFromStaging(string $stagingParsedRowId): string
    {
        return self::DEFAULT_INGESTION_RUN_ID;
    }
}
