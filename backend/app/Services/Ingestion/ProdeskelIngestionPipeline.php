<?php

namespace App\Services\Ingestion;

use App\Models\System\DatasetRegistry;
use App\Services\Ingestion\Sinks\DatabaseStagingSink;
use App\Services\Ingestion\Sinks\DryRunStagingSink;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class ProdeskelIngestionPipeline
{
    protected DefinitionParityService $parityService;
    protected ProdeskelFileIngestor $fileIngestor;

    protected string $parserVersion = 'prodeskel-canonical-v1.1';

    public function __construct(
        DefinitionParityService $parityService,
        ProdeskelFileIngestor $fileIngestor
    ) {
        $this->parityService = $parityService;
        $this->fileIngestor = $fileIngestor;
    }

    public function run(bool $isDryRun = false, ?string $targetDatasetKey = null, ?string $baseRawPath = null): array
    {
        $configuredRawPath = config('filesystems.prodeskel_raw_path');
        $fallbackRawPath = is_string($configuredRawPath) && $configuredRawPath !== ''
            ? $configuredRawPath
            : base_path('../datalampung/raw');
        $rawPath = $baseRawPath ?: realpath($fallbackRawPath);
        if (!$rawPath || !is_dir($rawPath)) {
            throw new RuntimeException("Raw data repository directory not found at: {$rawPath}");
        }

        $definitionHashes = $this->parityService->verifyParityAndGetHashes();

        $query = DatasetRegistry::query()->orderBy('id');
        if ($targetDatasetKey) {
            $query->where('dataset_key', $targetDatasetKey);
        }
        $registries = $query->get();

        if ($registries->isEmpty()) {
            throw new RuntimeException("No dataset found matching filter '{$targetDatasetKey}'");
        }

        $runId = (string) Str::uuid();
        $startedAt = now();

        if ($isDryRun) {
            $sink = new DryRunStagingSink();
        } else {

            DB::table('staging.ingestion_runs')->insert([
                'id' => $runId,
                'started_at' => $startedAt,
                'status' => 'running',
                'parser_version' => $this->parserVersion,
                'source_file_count' => $registries->count(),
                'source_row_count' => 0,
                'accepted_row_count' => 0,
                'rejected_row_count' => 0,
                'warning_row_count' => 0,
                'pending_row_count' => 0,
                'master_row_count' => 0,
                'created_at' => $startedAt,
                'updated_at' => $startedAt,
            ]);
            $sink = new DatabaseStagingSink($runId);
        }

        $manifest = [];
        $fileResults = [];
        $anyFatalSourceHash = false;
        $failedFiles = [];

        foreach ($registries as $reg) {
            $key = $reg->dataset_key;
            $defHash = $definitionHashes[$key] ?? '';

            if (!$isDryRun) {

                DB::beginTransaction();
                try {
                    $res = $this->fileIngestor->ingestFile($reg, $rawPath, $sink, $defHash);
                    if (($res['status'] ?? '') === 'FAILED_SOURCE_HASH') {
                        $anyFatalSourceHash = true;
                        $failedFiles[] = $key;
                        DB::commit();
                    } else {
                        DB::commit();
                    }
                    $fileResults[$key] = $res;
                } catch (Throwable $e) {
                    DB::rollBack();
                    $failedFiles[] = $key;
                    $fileResults[$key] = [
                        'dataset_key' => $key,
                        'status' => 'FAILED',
                        'error' => $e->getMessage(),
                    ];
                }
            } else {
                try {
                    $res = $this->fileIngestor->ingestFile($reg, $rawPath, $sink, $defHash);
                    if (($res['status'] ?? '') === 'FAILED_SOURCE_HASH') {
                        $anyFatalSourceHash = true;
                        $failedFiles[] = $key;
                    }
                    $fileResults[$key] = $res;
                } catch (Throwable $e) {
                    $failedFiles[] = $key;
                    $fileResults[$key] = [
                        'dataset_key' => $key,
                        'status' => 'FAILED',
                        'error' => $e->getMessage(),
                    ];
                }
            }
        }

        $finishedAt = now();

        $summaries = $sink->fileSummaries;
        $totalRaw = 0;
        $totalAccepted = 0;
        $totalRejected = 0;
        $totalWarning = 0;
        $totalPending = 0;
        $totalMaster = 0;
        $totalConflictGroups = 0;
        $totalConflictAffectedRows = 0;
        $totalPublicationCounts = [
            'PUBLISH_CANDIDATE' => 0,
            'CONFLICT_REVIEW_REQUIRED' => 0,
            'NOT_ELIGIBLE' => 0,
            'PENDING_CODEBOOK' => 0,
            'MASTER_REFERENCE' => 0,
        ];

        foreach ($summaries as $s) {
            $totalRaw += $s['raw_rows'];
            $totalAccepted += $s['accepted_rows'];
            $totalRejected += $s['rejected_rows'];
            $totalWarning += $s['warning_rows'];
            $totalPending += $s['pending_rows'];
            $totalMaster += $s['master_rows'];
            $totalConflictGroups += ($s['true_conflict_groups'] ?? 0);
            $totalConflictAffectedRows += ($s['true_conflict_affected_rows'] ?? 0);

            foreach (($s['publication_counts'] ?? []) as $pubKey => $cnt) {
                $totalPublicationCounts[$pubKey] = ($totalPublicationCounts[$pubKey] ?? 0) + $cnt;
            }

            $manifest[] = [
                'dataset_key' => $s['dataset_key'],
                'source_path' => $s['source_path'],
                'sha256' => $s['expected_sha256'],
                'file_rows' => $s['raw_rows'],
                'expected_columns' => $s['expected_columns'],
                'parser_version' => $this->parserVersion,
                'status' => $s['status'],
                'accepted' => $s['accepted_rows'],
                'rejected' => $s['rejected_rows'],
                'pending' => $s['pending_rows'],
                'master' => $s['master_rows'],
                'warnings' => $s['warning_rows'],
                'duplicates' => $s['duplicate_counts'],
                'true_conflict_groups' => $s['true_conflict_groups'] ?? 0,
                'true_conflict_affected_rows' => $s['true_conflict_affected_rows'] ?? 0,
                'publication_counts' => $s['publication_counts'] ?? [],
            ];
        }

        $finalStatus = 'completed';
        if ($anyFatalSourceHash || !empty($failedFiles)) {
            $finalStatus = 'failed';
        } elseif ($isDryRun) {
            $finalStatus = 'validated';
        }

        if (!$isDryRun) {
            DB::table('staging.ingestion_runs')
                ->where('id', $runId)
                ->update([
                    'finished_at' => $finishedAt,
                    'status' => $finalStatus,
                    'source_file_count' => count($manifest),
                    'source_row_count' => $totalRaw,
                    'accepted_row_count' => $totalAccepted,
                    'rejected_row_count' => $totalRejected,
                    'warning_row_count' => $totalWarning,
                    'pending_row_count' => $totalPending,
                    'master_row_count' => $totalMaster,
                    'source_manifest' => json_encode($manifest, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
                    'updated_at' => $finishedAt,
                ]);
        }

        return [
            'run_id' => $runId,
            'is_dry_run' => $isDryRun,
            'parser_version' => $this->parserVersion,
            'started_at' => $startedAt->toIso8601String(),
            'finished_at' => $finishedAt->toIso8601String(),
            'status' => $finalStatus,
            'source_file_count' => count($manifest),
            'source_row_count' => $totalRaw,
            'accepted_row_count' => $totalAccepted,
            'rejected_row_count' => $totalRejected,
            'warning_row_count' => $totalWarning,
            'pending_row_count' => $totalPending,
            'master_row_count' => $totalMaster,
            'true_conflict_groups' => $totalConflictGroups,
            'true_conflict_affected_rows' => $totalConflictAffectedRows,
            'publication_matrix' => $totalPublicationCounts,
            'conservation_check' => [
                'total_read' => $totalRaw,
                'sum_terminal' => $totalAccepted + $totalRejected + $totalPending + $totalMaster,
                'is_conserved' => ($totalRaw === ($totalAccepted + $totalRejected + $totalPending + $totalMaster)),
            ],
            'manifest' => $manifest,
            'sample_errors' => $sink->sampleErrors,
            'failed_files' => $failedFiles,
        ];
    }
}
