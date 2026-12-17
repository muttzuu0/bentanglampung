<?php

namespace App\Services\Ingestion\Sinks;

use App\Services\Ingestion\Contracts\StagingSinkInterface;
use Illuminate\Support\Str;

class DryRunStagingSink implements StagingSinkInterface
{

    public array $fileSummaries = [];

    public array $sampleErrors = [];

    public bool $captureRows = false;

    public array $capturedRows = [];

    protected ?string $currentFileId = null;
    protected ?string $currentDatasetKey = null;

    public function recordFileStart(string $datasetKey, array $fileMeta): string
    {
        $this->currentDatasetKey = $datasetKey;
        $this->currentFileId = (string) Str::uuid();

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

        $summary = &$this->fileSummaries[$key];
        $summary['raw_rows']++;

        if ($this->captureRows) {
            $this->capturedRows[] = [
                'raw' => $rawRowData,
                'parsed' => $parsedRowData,
            ];
        }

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

    }

    public function recordFileEnd(string $datasetKey, array $fileSummary): void
    {
        if (isset($this->fileSummaries[$datasetKey])) {
            $summary = &$this->fileSummaries[$datasetKey];
            $summary['status'] = $fileSummary['status'] ?? 'completed';
            $summary['finished_at'] = now()->toIso8601String();

            $conflictingKeys = $fileSummary['conflicting_natural_keys'] ?? [];
            $priorShift = (int)($fileSummary['prior_conflict_shift'] ?? 0);

            if ($priorShift > 0) {
                $summary['publication_counts']['PUBLISH_CANDIDATE'] -= $priorShift;
                $summary['publication_counts']['CONFLICT_REVIEW_REQUIRED'] += $priorShift;
                $summary['warning_rows'] += $priorShift;
            }

            $summary['true_conflict_groups'] = count($conflictingKeys);
            $summary['true_conflict_affected_rows'] = $summary['publication_counts']['CONFLICT_REVIEW_REQUIRED'];

            if ($this->captureRows && !empty($conflictingKeys)) {
                foreach ($this->capturedRows as &$r) {
                    if (isset($r['parsed']['natural_key_hash']) && in_array($r['parsed']['natural_key_hash'], $conflictingKeys, true)) {
                        if (($r['parsed']['validation_status'] ?? '') === 'ACCEPTED') {
                            $r['parsed']['publication_status'] = 'CONFLICT_REVIEW_REQUIRED';
                            $r['raw']['publication_status'] = 'CONFLICT_REVIEW_REQUIRED';
                            $r['raw']['duplicate_classification'] = 'NATURAL_KEY_CONFLICT';
                        }
                    }
                }
                unset($r);
            }
        }
    }
}
