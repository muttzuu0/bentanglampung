<?php

namespace App\Services\Ingestion\Sinks;

use App\Services\Ingestion\Contracts\StagingSinkInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DatabaseStagingSink implements StagingSinkInterface
{
    protected string $runId;
    protected ?string $currentFileId = null;
    protected ?string $currentDatasetKey = null;

    public array $fileSummaries = [];

    public array $sampleErrors = [];

    protected array $rawRowBuffer = [];
    protected array $parsedRowBuffer = [];
    protected int $batchSize = 500;

    public function __construct(string $runId)
    {
        $this->runId = $runId;
    }

    public function recordFileStart(string $datasetKey, array $fileMeta): string
    {
        $this->currentDatasetKey = $datasetKey;
        $this->currentFileId = (string) Str::uuid();

        DB::table('staging.ingestion_files')->insert([
            'id' => $this->currentFileId,
            'ingestion_run_id' => $this->runId,
            'dataset_key' => $datasetKey,
            'source_path' => $fileMeta['source_path'] ?? '',
            'source_file' => $fileMeta['source_file'] ?? '',
            'expected_sha256' => $fileMeta['expected_sha256'] ?? '',
            'actual_sha256' => $fileMeta['actual_sha256'] ?? null,
            'definition_hash' => $fileMeta['definition_hash'] ?? null,
            'file_size' => $fileMeta['file_size'] ?? 0,
            'row_count' => 0,
            'column_count' => $fileMeta['expected_columns'] ?? 0,
            'definition_status' => $fileMeta['definition_status'] ?? 'verified',
            'parser_version' => $fileMeta['parser_version'] ?? 'prodeskel-canonical-v1',
            'status' => 'running',
            'accepted_rows' => 0,
            'rejected_rows' => 0,
            'warning_rows' => 0,
            'pending_rows' => 0,
            'master_rows' => 0,
            'started_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->fileSummaries[$datasetKey] = [
            'file_id' => $this->currentFileId,
            'dataset_key' => $datasetKey,
            'source_path' => $fileMeta['source_path'] ?? '',
            'source_file' => $fileMeta['source_file'] ?? '',
            'expected_sha256' => $fileMeta['expected_sha256'] ?? '',
            'actual_sha256' => $fileMeta['actual_sha256'] ?? '',
            'file_size' => $fileMeta['file_size'] ?? 0,
            'expected_columns' => $fileMeta['expected_columns'] ?? 0,
            'raw_rows' => 0,
            'accepted_rows' => 0,
            'rejected_rows' => 0,
            'pending_rows' => 0,
            'master_rows' => 0,
            'warning_rows' => 0,
            'error_counts' => [],
            'duplicate_counts' => [
                'EXACT_RAW_DUPLICATE' => 0,
                'SAME_KEY_SAME_VALUE' => 0,
                'NATURAL_KEY_CONFLICT' => 0,
            ],
            'publication_counts' => [
                'PUBLISH_CANDIDATE' => 0,
                'CONFLICT_REVIEW_REQUIRED' => 0,
                'NOT_ELIGIBLE' => 0,
                'PENDING_CODEBOOK' => 0,
                'MASTER_REFERENCE' => 0,
            ],
            'true_conflict_groups' => 0,
            'true_conflict_affected_rows' => 0,
            'status' => 'running',
        ];

        return $this->currentFileId;
    }

    public function stageRow(array $rawRowData, ?array $parsedRowData): void
    {
        $key = $this->currentDatasetKey;
        if (!$key || !isset($this->fileSummaries[$key])) {
            return;
        }

        $rawRowId = (string) Str::uuid();

        $rawRecord = [
            'id' => $rawRowId,
            'ingestion_run_id' => $this->runId,
            'ingestion_file_id' => $this->currentFileId,
            'dataset_key' => $key,
            'source_path' => $rawRowData['source_path'],
            'source_file' => $rawRowData['source_file'],
            'source_row_index' => $rawRowData['source_row_index'],
            'source_sheet_name' => $rawRowData['source_sheet_name'] ?? null,
            'source_sheet_row_index' => $rawRowData['source_sheet_row_index'] ?? null,
            'raw_content_hash' => $rawRowData['raw_content_hash'],
            'source_row_identity' => $rawRowData['source_row_identity'],
            'raw_values' => json_encode($rawRowData['raw_values'], JSON_UNESCAPED_UNICODE),
            'raw_row_text' => $rawRowData['raw_row_text'] ?? null,
            'parsed_date' => $rawRowData['parsed_date'] ?? null,
            'geography_resolution_status' => $rawRowData['geography_resolution_status'],
            'resolved_desa_kode' => $rawRowData['resolved_desa_kode'] ?? null,
            'validation_status' => $rawRowData['validation_status'],
            'publication_status' => $rawRowData['publication_status'] ?? 'NOT_ELIGIBLE',
            'duplicate_classification' => $rawRowData['duplicate_classification'] ?? null,
            'validation_errors' => !empty($rawRowData['validation_errors']) ? json_encode($rawRowData['validation_errors'], JSON_UNESCAPED_UNICODE) : null,
            'validation_warnings' => !empty($rawRowData['validation_warnings']) ? json_encode($rawRowData['validation_warnings'], JSON_UNESCAPED_UNICODE) : null,
            'created_at' => now(),
        ];

        $this->rawRowBuffer[] = $rawRecord;

        if ($parsedRowData !== null) {
            $parsedRecord = [
                'id' => (string) Str::uuid(),
                'raw_row_id' => $rawRowId,
                'ingestion_run_id' => $this->runId,
                'ingestion_file_id' => $this->currentFileId,
                'dataset_key' => $key,
                'desa_kode' => $parsedRowData['desa_kode'] ?? null,
                'snapshot_date' => $parsedRowData['snapshot_date'] ?? null,
                'natural_key_hash' => $parsedRowData['natural_key_hash'] ?? null,
                'parsed_payload_hash' => $parsedRowData['parsed_payload_hash'] ?? null,
                'dimensions' => !empty($parsedRowData['dimensions']) ? json_encode($parsedRowData['dimensions'], JSON_UNESCAPED_UNICODE) : null,
                'measures' => !empty($parsedRowData['measures']) ? json_encode($parsedRowData['measures'], JSON_UNESCAPED_UNICODE) : null,
                'attributes' => !empty($parsedRowData['attributes']) ? json_encode($parsedRowData['attributes'], JSON_UNESCAPED_UNICODE) : null,
                'pending_fields' => !empty($parsedRowData['pending_fields']) ? json_encode($parsedRowData['pending_fields'], JSON_UNESCAPED_UNICODE) : null,
                'metadata' => !empty($parsedRowData['metadata']) ? json_encode($parsedRowData['metadata'], JSON_UNESCAPED_UNICODE) : null,
                'parser_version' => $parsedRowData['parser_version'] ?? 'prodeskel-canonical-v1.1',
                'validation_status' => $parsedRowData['validation_status'] ?? 'ACCEPTED',
                'publication_status' => $parsedRowData['publication_status'] ?? 'NOT_ELIGIBLE',
                'created_at' => now(),
            ];
            $this->parsedRowBuffer[] = $parsedRecord;
        }

        if (count($this->rawRowBuffer) >= $this->batchSize) {
            $this->flush();
        }

        $summary = &$this->fileSummaries[$key];
        $summary['raw_rows']++;

        $status = $rawRowData['validation_status'] ?? 'REJECTED';
        if ($status === 'ACCEPTED') {
            $summary['accepted_rows']++;
        } elseif ($status === 'REJECTED') {
            $summary['rejected_rows']++;
        } elseif ($status === 'PENDING_CODEBOOK') {
            $summary['pending_rows']++;
        } elseif ($status === 'MASTER_REFERENCE') {
            $summary['master_rows']++;
        }

        if (!empty($rawRowData['validation_warnings'])) {
            $summary['warning_rows']++;
        }

        $dup = $rawRowData['duplicate_classification'] ?? null;
        if ($dup && isset($summary['duplicate_counts'][$dup])) {
            $summary['duplicate_counts'][$dup]++;
        }

        $pubStatus = $rawRowData['publication_status'] ?? 'NOT_ELIGIBLE';
        if (isset($summary['publication_counts'][$pubStatus])) {
            $summary['publication_counts'][$pubStatus]++;
        }

        if (!empty($rawRowData['validation_errors'])) {
            foreach ($rawRowData['validation_errors'] as $err) {
                $code = is_array($err) ? ($err['code'] ?? 'UNKNOWN') : (string)$err;
                $summary['error_counts'][$code] = ($summary['error_counts'][$code] ?? 0) + 1;

                if (!isset($this->sampleErrors[$code])) {
                    $this->sampleErrors[$code] = [];
                }
                if (count($this->sampleErrors[$code]) < 5) {
                    $this->sampleErrors[$code][] = [
                        'dataset_key' => $key,
                        'source_path' => $rawRowData['source_path'] ?? '',
                        'source_row_index' => $rawRowData['source_row_index'] ?? 0,
                        'error_code' => $code,
                        'error_detail' => is_array($err) ? ($err['message'] ?? $code) : $code,
                        'raw_values_preview' => array_slice($rawRowData['raw_values'] ?? [], 0, 8),
                    ];
                }
            }
        }
    }

    public function flush(): void
    {
        if (!empty($this->rawRowBuffer)) {
            DB::table('staging.raw_rows')->insert($this->rawRowBuffer);
            $this->rawRowBuffer = [];
        }

        if (!empty($this->parsedRowBuffer)) {
            DB::table('staging.parsed_rows')->insert($this->parsedRowBuffer);
            $this->parsedRowBuffer = [];
        }
    }

    public function recordFileEnd(string $datasetKey, array $fileSummary): void
    {
        $this->flush();

        if (isset($this->fileSummaries[$datasetKey])) {
            $summary = &$this->fileSummaries[$datasetKey];
            $summary['status'] = $fileSummary['status'] ?? 'completed';
            $summary['finished_at'] = now()->toIso8601String();

            $conflictingKeys = $fileSummary['conflicting_natural_keys'] ?? [];
            $priorShift = (int)($fileSummary['prior_conflict_shift'] ?? 0);

            if (!empty($conflictingKeys)) {

                DB::table('staging.parsed_rows')
                    ->where('ingestion_run_id', $this->runId)
                    ->where('dataset_key', $datasetKey)
                    ->whereIn('natural_key_hash', $conflictingKeys)
                    ->where('validation_status', 'ACCEPTED')
                    ->update([
                        'publication_status' => 'CONFLICT_REVIEW_REQUIRED',
                    ]);

                $rawRowIds = DB::table('staging.parsed_rows')
                    ->where('ingestion_run_id', $this->runId)
                    ->where('dataset_key', $datasetKey)
                    ->whereIn('natural_key_hash', $conflictingKeys)
                    ->where('validation_status', 'ACCEPTED')
                    ->pluck('raw_row_id')
                    ->toArray();

                if (!empty($rawRowIds)) {
                    DB::table('staging.raw_rows')
                        ->where('ingestion_run_id', $this->runId)
                        ->whereIn('id', $rawRowIds)
                        ->update([
                            'publication_status' => 'CONFLICT_REVIEW_REQUIRED',
                            'duplicate_classification' => 'NATURAL_KEY_CONFLICT',
                        ]);
                }

                if ($priorShift > 0) {
                    $summary['publication_counts']['PUBLISH_CANDIDATE'] -= $priorShift;
                    $summary['publication_counts']['CONFLICT_REVIEW_REQUIRED'] += $priorShift;
                    $summary['warning_rows'] += $priorShift;
                }
            }

            $summary['true_conflict_groups'] = count($conflictingKeys);
            $summary['true_conflict_affected_rows'] = $summary['publication_counts']['CONFLICT_REVIEW_REQUIRED'];

            DB::table('staging.ingestion_files')
                ->where('id', $this->currentFileId)
                ->update([
                    'row_count' => $summary['raw_rows'],
                    'status' => $summary['status'],
                    'accepted_rows' => $summary['accepted_rows'],
                    'rejected_rows' => $summary['rejected_rows'],
                    'warning_rows' => $summary['warning_rows'],
                    'pending_rows' => $summary['pending_rows'],
                    'master_rows' => $summary['master_rows'],
                    'error_summary' => json_encode($summary['error_counts'], JSON_UNESCAPED_UNICODE),
                    'finished_at' => now(),
                    'updated_at' => now(),
                ]);
        }
    }
}
