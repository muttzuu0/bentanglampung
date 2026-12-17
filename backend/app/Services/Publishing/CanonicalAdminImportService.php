<?php

namespace App\Services\Publishing;

use App\Models\System\DataSubmission;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\System\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use OpenSpout\Reader\XLSX\Reader as XLSXReader;

class CanonicalAdminImportService
{

    private const SYSTEM_COLUMNS = [
        'id',
        'publication_run_id',
        'desa_id',
        'natural_key_hash',
        'parsed_payload_hash',
        'created_at',
        'updated_at',
    ];

    public function __construct(
        private readonly CanonicalDatasetRegistryService $canonicalRegistry,
        private readonly AuditLogService $auditLog,
    ) {}

    public function findCanonicalDataset(string $identifier): ?array
    {
        $needle = strtolower(trim($identifier));
        if ($needle === 'statistik_penduduk') {
            $needle = 'kependudukan_penduduk_kk';
        }

        foreach ($this->canonicalRegistry->getPublicDatasets() as $ds) {
            if (
                strtolower((string) $ds['dataset_key']) === $needle ||
                strtolower((string) $ds['canonical_target_table']) === $needle
            ) {
                return $ds;
            }
        }

        return null;
    }

    public function getEditableColumns(string $targetTable): array
    {
        $cols = DB::select(
            "SELECT column_name, data_type, is_nullable
             FROM information_schema.columns
             WHERE table_schema = 'operasional' AND table_name = ?
             ORDER BY ordinal_position",
            [$targetTable]
        );

        $result = [];
        foreach ($cols as $c) {
            if (in_array($c->column_name, self::SYSTEM_COLUMNS, true)) {
                continue;
            }
            $result[] = [
                'name' => (string) $c->column_name,
                'data_type' => (string) $c->data_type,
                'nullable' => $c->is_nullable === 'YES',
            ];
        }

        return $result;
    }

    public function buildTemplate(string $datasetKey, string $scope = 'full'): array
    {
        $ds = $this->findCanonicalDataset($datasetKey);
        if (!$ds) {
            throw new \InvalidArgumentException("Dataset kanonik '{$datasetKey}' tidak ditemukan.");
        }

        $scope = $scope === 'blank' ? 'blank' : 'full';
        $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
        $targetTable = (string) $ds['canonical_target_table'];
        $editableCols = $this->getEditableColumns($targetTable);
        $colNames = array_column($editableCols, 'name');

        $headers = array_merge(['kabupaten', 'kecamatan', 'desa'], $colNames);
        $defaultPeriod = !empty($ds['period_options']) ? (string) $ds['period_options'][0] : date('Y-m-d');
        $hasDimensions = !empty($ds['dimension_fields']);

        $allRows = [];

        if ($scope === 'blank') {
            $villages = DB::table('master_data.desa as d')
                ->join('master_data.kecamatan as kec', 'd.kecamatan_id', '=', 'kec.id')
                ->join('master_data.kabupaten as kab', 'kec.kabupaten_id', '=', 'kab.id')
                ->where('d.aktif', true)
                ->select('kab.nama as kabupaten', 'kec.nama as kecamatan', 'd.nama as desa', 'd.kode as desa_kode')
                ->orderBy('kab.nama')
                ->orderBy('kec.nama')
                ->orderBy('d.nama')
                ->get();

            foreach ($villages as $v) {
                $line = [];
                foreach ($headers as $col) {
                    if ($col === 'kabupaten') {
                        $line[] = $v->kabupaten;
                    } elseif ($col === 'kecamatan') {
                        $line[] = $v->kecamatan;
                    } elseif ($col === 'desa') {
                        $line[] = $v->desa;
                    } elseif ($col === 'desa_kode') {
                        $line[] = $v->desa_kode;
                    } elseif ($col === 'snapshot_date') {
                        $line[] = date('Y-m-d');
                    } else {
                        $line[] = '';
                    }
                }
                $allRows[] = $line;
            }
        } elseif (!$hasDimensions) {

            $selects = [
                'kab.nama as kabupaten',
                'kec.nama as kecamatan',
                'd.nama as desa',
                'd.kode as master_desa_kode',
            ];
            foreach ($colNames as $col) {
                $selects[] = "t.{$col}";
            }

            $rows = DB::table('master_data.desa as d')
                ->join('master_data.kecamatan as kec', 'd.kecamatan_id', '=', 'kec.id')
                ->join('master_data.kabupaten as kab', 'kec.kabupaten_id', '=', 'kab.id')
                ->leftJoin("operasional.{$targetTable} as t", function ($join) use ($activeRunId) {
                    $join->on('t.desa_id', '=', 'd.id')
                        ->where('t.publication_run_id', '=', $activeRunId);
                })
                ->where('d.aktif', true)
                ->select($selects)
                ->orderBy('kab.nama')
                ->orderBy('kec.nama')
                ->orderBy('d.nama')
                ->get();

            foreach ($rows as $row) {
                $line = [];
                foreach ($headers as $col) {
                    if ($col === 'desa_kode') {
                        $line[] = $row->desa_kode ?: $row->master_desa_kode;
                    } elseif ($col === 'snapshot_date') {
                        $line[] = $row->snapshot_date ?: $defaultPeriod;
                    } else {
                        $val = $row->{$col} ?? '';
                        $line[] = $val === null ? '' : $val;
                    }
                }
                $allRows[] = $line;
            }
        } else {

            $selects = [
                'kab.nama as kabupaten',
                'kec.nama as kecamatan',
                'd.nama as desa',
            ];
            foreach ($colNames as $col) {
                $selects[] = "t.{$col}";
            }

            $rows = DB::table("operasional.{$targetTable} as t")
                ->leftJoin('master_data.desa as d', 't.desa_id', '=', 'd.id')
                ->leftJoin('master_data.kecamatan as kec', 'd.kecamatan_id', '=', 'kec.id')
                ->leftJoin('master_data.kabupaten as kab', 'kec.kabupaten_id', '=', 'kab.id')
                ->where('t.publication_run_id', $activeRunId)
                ->select($selects)
                ->orderBy('kab.nama')
                ->orderBy('kec.nama')
                ->orderBy('d.nama')
                ->get();

            foreach ($rows as $row) {
                $line = [];
                foreach ($headers as $col) {
                    $val = $row->{$col} ?? '';
                    $line[] = $val === null ? '' : $val;
                }
                $allRows[] = $line;
            }

            if (empty($allRows)) {
                return $this->buildTemplate($datasetKey, 'blank');
            }
        }

        return [
            'dataset_key' => (string) $ds['dataset_key'],
            'display_name' => (string) $ds['display_name'],
            'scope' => $scope,
            'headers' => $headers,
            'rows' => $allRows,
            'sample_rows' => array_slice($allRows, 0, 3),
        ];
    }

    public function import(UploadedFile $file, string $datasetKey, Request $request, string $mode = 'upsert'): array
    {
        $ds = $this->findCanonicalDataset($datasetKey);
        if (!$ds) {
            throw new \InvalidArgumentException("Dataset kanonik '{$datasetKey}' tidak ditemukan di katalog aktif.");
        }

        $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
        $targetTable = (string) $ds['canonical_target_table'];
        $fullTable = "operasional.{$targetTable}";

        if (!Schema::hasTable($fullTable)) {
            throw new \RuntimeException("Tabel fisik '{$fullTable}' tidak ditemukan.");
        }

        $rawRows = $this->readFileRows($file);
        if (count($rawRows) < 2) {
            throw new \InvalidArgumentException('File kosong atau hanya berisi header tanpa baris data.');
        }

        $editableCols = $this->getEditableColumns($targetTable);
        $colTypes = [];
        foreach ($editableCols as $c) {
            $colTypes[$c['name']] = $c['data_type'];
        }
        $editableColNames = array_keys($colTypes);

        $rawHeaders = array_map(fn ($h) => $this->normalizeHeader((string) $h), $rawRows[0]);
        $columnIndexMap = $this->mapHeadersToColumns($rawHeaders, $editableColNames, $ds);

        $desaKodeIdx = $this->findFirstHeaderIndex($rawHeaders, ['desa_kode', 'kode_desa', 'kd_desa', 'kode_wilayah', 'kode_bps', 'kode']);
        $kabIdx = $this->findFirstHeaderIndex($rawHeaders, ['kabupaten', 'nama_kabupaten', 'kab_kota']);
        $kecIdx = $this->findFirstHeaderIndex($rawHeaders, ['kecamatan', 'nama_kecamatan']);
        $desaNamaIdx = $this->findFirstHeaderIndex($rawHeaders, ['desa', 'nama_desa', 'kelurahan', 'desa_kelurahan']);
        $dateIdx = $this->findFirstHeaderIndex($rawHeaders, ['snapshot_date', 'tanggal', 'tanggal_update', 'periode', 'tahun']);

        if ($desaKodeIdx === null && $desaNamaIdx === null) {
            throw new \InvalidArgumentException(
                "Kolom identitas desa tidak ditemukan. Sertakan kolom 'desa_kode' (atau 'kode_desa') sesuai template dataset ini."
            );
        }

        $desaLookup = $this->loadDesaLookup();
        $uniqueCols = $this->resolveUniqueIndexColumns($targetTable);
        $defaultPeriod = !empty($ds['period_options']) ? (string) $ds['period_options'][0] : date('Y-m-d');
        $now = now();

        $upsertRows = [];
        $dedupedByKey = [];
        $unmatchedCount = 0;
        $skippedEmptyCount = 0;
        $sampleRecords = [];

        foreach (array_slice($rawRows, 1) as $row) {
            if (!is_array($row)) {
                continue;
            }
            $nonEmpty = array_filter($row, static fn ($v) => trim((string) $v) !== '');
            if (empty($nonEmpty)) {
                $skippedEmptyCount++;
                continue;
            }

            $resolvedDesa = $this->resolveDesa($row, $desaKodeIdx, $kabIdx, $kecIdx, $desaNamaIdx, $desaLookup);
            if (!$resolvedDesa) {
                $unmatchedCount++;
                continue;
            }

            $snapshotDate = $defaultPeriod;
            if ($dateIdx !== null && isset($row[$dateIdx]) && trim((string) $row[$dateIdx]) !== '') {
                $parsedDate = $this->parseDateValue((string) $row[$dateIdx]);
                if ($parsedDate !== null) {
                    $snapshotDate = $parsedDate;
                }
            }

            $record = [
                'id' => (string) Str::uuid(),
                'publication_run_id' => $activeRunId,
                'desa_id' => $resolvedDesa['id'],
                'desa_kode' => $resolvedDesa['kode'],
                'snapshot_date' => $snapshotDate,
                'created_at' => $now,
            ];

            $payloadForHash = [
                'desa_kode' => $resolvedDesa['kode'],
                'snapshot_date' => $snapshotDate,
            ];

            foreach ($editableCols as $colMeta) {
                $colName = $colMeta['name'];
                if (in_array($colName, ['desa_kode', 'snapshot_date'], true)) {
                    continue;
                }

                $rawVal = isset($columnIndexMap[$colName]) ? ($row[$columnIndexMap[$colName]] ?? null) : null;
                $castVal = $this->castValue($rawVal, $colMeta['data_type'], $colMeta['nullable']);
                $record[$colName] = $castVal;
                $payloadForHash[$colName] = $castVal;
            }

            $natKeyParts = [];
            foreach ($uniqueCols as $uCol) {
                $val = $record[$uCol] ?? '';
                $natKeyParts[$uCol] = is_string($val) ? trim($val) : (string) $val;
            }
            $natKeyHash = hash('sha256', json_encode($natKeyParts, JSON_UNESCAPED_UNICODE));
            $payloadHash = hash('sha256', json_encode($payloadForHash, JSON_UNESCAPED_UNICODE));

            $record['natural_key_hash'] = $natKeyHash;
            $record['parsed_payload_hash'] = $payloadHash;

            $dedupedByKey[$natKeyHash] = $record;
            if (count($sampleRecords) < 100) {
                $sampleRecords[] = [
                    'desa_id' => $resolvedDesa['id'],
                    'payload' => $payloadForHash,
                ];
            }
        }

        $upsertRows = array_values($dedupedByKey);
        if (empty($upsertRows)) {
            throw new \InvalidArgumentException(
                "Tidak ada baris valid yang cocok dengan master wilayah desa Provinsi Lampung ({$unmatchedCount} baris kode desa tidak ditemukan)."
            );
        }

        $mode = $mode === 'insert_only' ? 'insert_only' : 'upsert';
        $skippedExistingCount = 0;

        if ($mode === 'insert_only') {
            $incomingHashes = array_column($upsertRows, 'natural_key_hash');
            $existingHashes = [];
            foreach (array_chunk($incomingHashes, 500) as $hashChunk) {
                $found = DB::table($fullTable)
                    ->where('publication_run_id', $activeRunId)
                    ->whereIn('natural_key_hash', $hashChunk)
                    ->pluck('natural_key_hash')
                    ->all();
                foreach ($found as $h) {
                    $existingHashes[$h] = true;
                }
            }

            $filteredNew = [];
            foreach ($upsertRows as $r) {
                if (isset($existingHashes[$r['natural_key_hash']])) {
                    $skippedExistingCount++;
                    continue;
                }
                $filteredNew[] = $r;
            }
            $upsertRows = $filteredNew;

            if (empty($upsertRows)) {
                throw new \InvalidArgumentException(
                    "Semua {$skippedExistingCount} baris pada file sudah ada di dataset ini (mode Tambah Baru Saja tidak menimpa data lama). Gunakan mode 'Tambah & Perbarui' jika ingin memperbarui data yang sudah ada."
                );
            }
        }

        $updateCols = array_values(array_filter(
            array_keys($upsertRows[0]),
            static fn (string $c): bool => $c !== 'id' && !in_array($c, $uniqueCols, true)
        ));

        $submission = DB::transaction(function () use (
            $fullTable,
            $upsertRows,
            $uniqueCols,
            $updateCols,
            $activeRunId,
            $ds,
            $file,
            $request,
            $now,
            $sampleRecords,
            $unmatchedCount,
            $skippedExistingCount,
            $mode
        ) {
            foreach (array_chunk($upsertRows, 250) as $chunk) {
                if ($mode === 'insert_only') {
                    DB::table($fullTable)->insertOrIgnore($chunk);
                } else {
                    DB::table($fullTable)->upsert($chunk, $uniqueCols, $updateCols);
                }
            }

            $newTotalFactRows = DB::table($fullTable)
                ->where('publication_run_id', $activeRunId)
                ->count();

            DB::table('system.canonical_publication_datasets')
                ->where('publication_run_id', $activeRunId)
                ->where('dataset_key', $ds['dataset_key'])
                ->update([
                    'canonical_fact_rows' => $newTotalFactRows,
                    'updated_at' => $now,
                ]);

            $submissionId = (string) Str::uuid();
            $periode = (string) ($upsertRows[0]['snapshot_date'] ?? date('Y-m-d'));

            $sub = DataSubmission::create([
                'id' => $submissionId,
                'dataset_identifier' => strtoupper((string) $ds['dataset_key']),
                'periode' => $periode,
                'status' => 'APPROVED_AND_PUBLISHED',
                'source_filename' => $file->getClientOriginalName(),
                'submitted_by' => $request->user()?->id,
                'submitted_at' => $now,
                'approved_by' => $request->user()?->id,
                'approved_at' => $now,
                'validation_summary' => [
                    'total_rows' => count($upsertRows) + $unmatchedCount + $skippedExistingCount,
                    'valid_rows' => count($upsertRows),
                    'invalid_rows' => $unmatchedCount,
                    'skipped_existing' => $skippedExistingCount,
                    'mode' => $mode,
                ],
            ]);

            if (!empty($sampleRecords)) {
                $recInsert = [];
                foreach ($sampleRecords as $sr) {
                    $recInsert[] = [
                        'id' => (string) Str::uuid(),
                        'submission_id' => $submissionId,
                        'desa_id' => $sr['desa_id'],
                        'action' => $mode === 'insert_only' ? 'CREATE' : 'UPSERT',
                        'payload' => json_encode($sr['payload'], JSON_UNESCAPED_UNICODE),
                    ];
                }
                DB::table('system.data_submission_records')->insert($recInsert);
            }

            $this->auditLog->log(
                'dataset_imported_and_published',
                $request->user()?->id,
                $fullTable,
                (string) $ds['dataset_key'],
                null,
                [
                    'dataset_key' => $ds['dataset_key'],
                    'mode' => $mode,
                    'filename' => $file->getClientOriginalName(),
                    'rows_published' => count($upsertRows),
                    'rows_unmatched' => $unmatchedCount,
                    'rows_skipped_existing' => $skippedExistingCount,
                    'canonical_fact_rows' => $newTotalFactRows,
                ],
                $request
            );

            return [
                'submission' => $sub->fresh(),
                'canonical_fact_rows' => $newTotalFactRows,
            ];
        });

        CanonicalDatasetRegistryService::bumpCacheVersion();

        $notes = [];
        if ($skippedExistingCount > 0) {
            $notes[] = "{$skippedExistingCount} baris lama tidak ditimpa";
        }
        if ($unmatchedCount > 0) {
            $notes[] = "{$unmatchedCount} baris dilewati karena kode desa tidak cocok";
        }

        return [
            'status' => 'success',
            'mode' => $mode,
            'dataset_key' => $ds['dataset_key'],
            'display_name' => $ds['display_name'],
            'active_publication_run_id' => $activeRunId,
            'rows_published' => count($upsertRows),
            'rows_unmatched' => $unmatchedCount,
            'rows_skipped_existing' => $skippedExistingCount,
            'rows_skipped_empty' => $skippedEmptyCount,
            'canonical_fact_rows' => $submission['canonical_fact_rows'],
            'submission' => $submission['submission'],
            'message' => sprintf(
                'Dataset "%s" berhasil %s (%s baris dipublikasikan ke WebGIS & Peta Wilayah%s).',
                $ds['display_name'],
                $mode === 'insert_only' ? 'ditambahkan' : 'diperbarui',
                number_format(count($upsertRows), 0, ',', '.'),
                !empty($notes) ? '; ' . implode(', ', $notes) : ''
            ),
        ];
    }

    public function createManualRow(string $datasetKey, string $desaKode, string $snapshotDate, array $values, string $mode, Request $request): array
    {
        $ds = $this->findCanonicalDataset($datasetKey);
        if (!$ds) {
            throw new \InvalidArgumentException("Dataset kanonik '{$datasetKey}' tidak ditemukan.");
        }

        $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
        $targetTable = (string) $ds['canonical_target_table'];
        $fullTable = "operasional.{$targetTable}";

        $digits = preg_replace('/\D+/', '', trim($desaKode));
        $desa = DB::table('master_data.desa')
            ->where('aktif', true)
            ->where(function ($q) use ($desaKode, $digits) {
                $q->where('kode', trim($desaKode))
                    ->orWhereRaw("REGEXP_REPLACE(kode, '[^0-9]', '', 'g') = ?", [$digits]);
            })
            ->first(['id', 'kode', 'nama']);

        if (!$desa) {
            throw new \InvalidArgumentException("Desa dengan kode '{$desaKode}' tidak ditemukan pada master wilayah.");
        }

        $parsedDate = $this->parseDateValue($snapshotDate) ?? date('Y-m-d');
        $editableCols = $this->getEditableColumns($targetTable);
        $uniqueCols = $this->resolveUniqueIndexColumns($targetTable);
        $now = now();

        $record = [
            'id' => (string) Str::uuid(),
            'publication_run_id' => $activeRunId,
            'desa_id' => (string) $desa->id,
            'desa_kode' => (string) $desa->kode,
            'snapshot_date' => $parsedDate,
            'created_at' => $now,
        ];

        $payloadForHash = [
            'desa_kode' => (string) $desa->kode,
            'snapshot_date' => $parsedDate,
        ];

        foreach ($editableCols as $colMeta) {
            $colName = $colMeta['name'];
            if (in_array($colName, ['desa_kode', 'snapshot_date'], true)) {
                continue;
            }
            $rawVal = $values[$colName] ?? null;
            $castVal = $this->castValue($rawVal, $colMeta['data_type'], $colMeta['nullable']);
            $record[$colName] = $castVal;
            $payloadForHash[$colName] = $castVal;
        }

        $natKeyParts = [];
        foreach ($uniqueCols as $uCol) {
            $val = $record[$uCol] ?? '';
            $natKeyParts[$uCol] = is_string($val) ? trim($val) : (string) $val;
        }
        $natKeyHash = hash('sha256', json_encode($natKeyParts, JSON_UNESCAPED_UNICODE));
        $record['natural_key_hash'] = $natKeyHash;
        $record['parsed_payload_hash'] = hash('sha256', json_encode($payloadForHash, JSON_UNESCAPED_UNICODE));

        if ($mode === 'insert_only') {
            $exists = DB::table($fullTable)
                ->where('publication_run_id', $activeRunId)
                ->where('natural_key_hash', $natKeyHash)
                ->exists();
            if ($exists) {
                throw new \InvalidArgumentException(
                    "Data untuk {$desa->nama} pada periode {$parsedDate} (dengan kombinasi dimensi yang sama) sudah ada. Ubah tanggal/dimensi atau pilih mode 'Tambah & Perbarui'."
                );
            }
        }

        $updateCols = array_values(array_filter(
            array_keys($record),
            static fn (string $c): bool => $c !== 'id' && !in_array($c, $uniqueCols, true)
        ));

        $newTotalFactRows = DB::transaction(function () use (
            $fullTable,
            $record,
            $uniqueCols,
            $updateCols,
            $activeRunId,
            $ds,
            $desa,
            $parsedDate,
            $payloadForHash,
            $mode,
            $now,
            $request
        ) {
            if ($mode === 'insert_only') {
                DB::table($fullTable)->insert($record);
            } else {
                DB::table($fullTable)->upsert([$record], $uniqueCols, $updateCols);
            }

            $count = DB::table($fullTable)->where('publication_run_id', $activeRunId)->count();

            DB::table('system.canonical_publication_datasets')
                ->where('publication_run_id', $activeRunId)
                ->where('dataset_key', $ds['dataset_key'])
                ->update([
                    'canonical_fact_rows' => $count,
                    'updated_at' => $now,
                ]);

            $submissionId = (string) Str::uuid();
            DataSubmission::create([
                'id' => $submissionId,
                'dataset_identifier' => strtoupper((string) $ds['dataset_key']),
                'periode' => $parsedDate,
                'status' => 'APPROVED_AND_PUBLISHED',
                'source_filename' => "Input Manual ({$desa->nama})",
                'submitted_by' => $request->user()?->id,
                'submitted_at' => $now,
                'approved_by' => $request->user()?->id,
                'approved_at' => $now,
                'validation_summary' => [
                    'total_rows' => 1,
                    'valid_rows' => 1,
                    'invalid_rows' => 0,
                    'mode' => $mode,
                ],
            ]);

            DB::table('system.data_submission_records')->insert([
                'id' => (string) Str::uuid(),
                'submission_id' => $submissionId,
                'desa_id' => (string) $desa->id,
                'action' => $mode === 'insert_only' ? 'CREATE' : 'UPSERT',
                'payload' => json_encode($payloadForHash, JSON_UNESCAPED_UNICODE),
            ]);

            $this->auditLog->log(
                'dataset_row_created',
                $request->user()?->id,
                $fullTable,
                (string) $ds['dataset_key'],
                null,
                ['desa' => $desa->nama, 'desa_kode' => $desa->kode, 'snapshot_date' => $parsedDate, 'mode' => $mode],
                $request
            );

            return $count;
        });

        CanonicalDatasetRegistryService::bumpCacheVersion();

        return [
            'status' => 'success',
            'dataset_key' => $ds['dataset_key'],
            'canonical_fact_rows' => $newTotalFactRows,
            'message' => "Data baru untuk {$desa->nama} pada dataset \"{$ds['display_name']}\" berhasil disimpan dan langsung tayang di WebGIS.",
        ];
    }

    public function updateRow(string $datasetKey, string $rowId, array $values, Request $request): array
    {
        $ds = $this->findCanonicalDataset($datasetKey);
        if (!$ds) {
            throw new \InvalidArgumentException("Dataset kanonik '{$datasetKey}' tidak ditemukan.");
        }

        $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
        $targetTable = (string) $ds['canonical_target_table'];
        $fullTable = "operasional.{$targetTable}";

        $existing = DB::table($fullTable)
            ->where('publication_run_id', $activeRunId)
            ->where('id', $rowId)
            ->first();

        if (!$existing) {
            throw new \InvalidArgumentException('Baris data tidak ditemukan pada publikasi aktif.');
        }

        $editableCols = $this->getEditableColumns($targetTable);
        $updates = [];
        $oldSnapshot = [];

        foreach ($editableCols as $colMeta) {
            $colName = $colMeta['name'];
            if (in_array($colName, ['desa_kode', 'snapshot_date'], true)) {
                continue;
            }
            if (!array_key_exists($colName, $values)) {
                continue;
            }

            $oldSnapshot[$colName] = $existing->{$colName} ?? null;
            $updates[$colName] = $this->castValue($values[$colName], $colMeta['data_type'], $colMeta['nullable']);
        }

        if (empty($updates)) {
            throw new \InvalidArgumentException('Tidak ada kolom yang diperbarui.');
        }

        $payloadForHash = array_merge(
            ['desa_kode' => $existing->desa_kode ?? null, 'snapshot_date' => $existing->snapshot_date ?? null],
            $updates
        );
        if (Schema::hasColumn($fullTable, 'parsed_payload_hash')) {
            $updates['parsed_payload_hash'] = hash('sha256', json_encode($payloadForHash, JSON_UNESCAPED_UNICODE));
        }

        DB::transaction(function () use ($fullTable, $activeRunId, $rowId, $updates, $oldSnapshot, $request) {
            DB::table($fullTable)
                ->where('publication_run_id', $activeRunId)
                ->where('id', $rowId)
                ->update($updates);

            $this->auditLog->log(
                'dataset_row_updated',
                $request->user()?->id,
                $fullTable,
                $rowId,
                $oldSnapshot,
                $updates,
                $request
            );
        });

        CanonicalDatasetRegistryService::bumpCacheVersion();

        return [
            'status' => 'success',
            'dataset_key' => $ds['dataset_key'],
            'row_id' => $rowId,
            'message' => 'Baris data berhasil diperbarui dan langsung tayang di WebGIS publik.',
        ];
    }

    public function deleteRow(string $datasetKey, string $rowId, Request $request): array
    {
        $ds = $this->findCanonicalDataset($datasetKey);
        if (!$ds) {
            throw new \InvalidArgumentException("Dataset kanonik '{$datasetKey}' tidak ditemukan.");
        }

        $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
        $targetTable = (string) $ds['canonical_target_table'];
        $fullTable = "operasional.{$targetTable}";

        $existing = DB::table($fullTable)
            ->where('publication_run_id', $activeRunId)
            ->where('id', $rowId)
            ->first();

        if (!$existing) {
            throw new \InvalidArgumentException('Baris data tidak ditemukan pada publikasi aktif.');
        }

        $newTotal = DB::transaction(function () use ($fullTable, $activeRunId, $rowId, $ds, $existing, $request) {
            DB::table($fullTable)
                ->where('publication_run_id', $activeRunId)
                ->where('id', $rowId)
                ->delete();

            $count = DB::table($fullTable)->where('publication_run_id', $activeRunId)->count();

            DB::table('system.canonical_publication_datasets')
                ->where('publication_run_id', $activeRunId)
                ->where('dataset_key', $ds['dataset_key'])
                ->update([
                    'canonical_fact_rows' => $count,
                    'updated_at' => now(),
                ]);

            $this->auditLog->log(
                'dataset_row_deleted',
                $request->user()?->id,
                $fullTable,
                $rowId,
                ['desa_kode' => $existing->desa_kode ?? null, 'snapshot_date' => $existing->snapshot_date ?? null],
                null,
                $request
            );

            return $count;
        });

        CanonicalDatasetRegistryService::bumpCacheVersion();

        return [
            'status' => 'success',
            'canonical_fact_rows' => $newTotal,
            'message' => 'Baris data berhasil dihapus dan jumlah fakta disinkronkan.',
        ];
    }

    private function readFileRows(UploadedFile $file): array
    {
        $ext = strtolower((string) $file->getClientOriginalExtension());
        $path = $file->getRealPath();
        if (!$path || !is_readable($path)) {
            throw new \RuntimeException('File unggahan tidak dapat dibaca oleh server.');
        }

        if ($ext === 'xlsx') {
            $reader = new XLSXReader();
            $reader->open($path);
            $rows = [];
            try {
                foreach ($reader->getSheetIterator() as $sheet) {
                    foreach ($sheet->getRowIterator() as $row) {
                        $rows[] = array_map(static function ($val) {
                            if ($val instanceof \DateTimeInterface) {
                                return $val->format('Y-m-d');
                            }
                            return $val;
                        }, $row->toArray());
                        if (count($rows) >= 50000) {
                            break;
                        }
                    }
                    break;
                }
            } finally {
                $reader->close();
            }
            return $rows;
        }

        $handle = @fopen($path, 'r');
        if ($handle === false) {
            throw new \RuntimeException('Tidak dapat membuka file CSV.');
        }

        $firstLine = fgets($handle);
        if ($firstLine === false) {
            fclose($handle);
            return [];
        }
        $firstLine = preg_replace('/^\xEF\xBB\xBF/', '', $firstLine);
        $semiCount = substr_count($firstLine, ';');
        $commaCount = substr_count($firstLine, ',');
        $tabCount = substr_count($firstLine, "\t");

        $delimiter = ',';
        if ($semiCount > $commaCount && $semiCount >= $tabCount) {
            $delimiter = ';';
        } elseif ($tabCount > $commaCount && $tabCount > $semiCount) {
            $delimiter = "\t";
        }

        rewind($handle);
        $rows = [];
        $lineIdx = 0;
        while (($row = fgetcsv($handle, 16000, $delimiter, '"')) !== false) {
            if ($lineIdx === 0 && isset($row[0])) {
                $row[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $row[0]);
            }
            $rows[] = $row;
            $lineIdx++;
            if ($lineIdx >= 50000) {
                break;
            }
        }
        fclose($handle);

        return $rows;
    }

    private function resolveUniqueIndexColumns(string $targetTable): array
    {
        $indexes = DB::select(
            "SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'operasional' AND tablename = ?",
            [$targetTable]
        );

        foreach ($indexes as $idx) {
            $def = (string) $idx->indexdef;
            if (str_contains($def, 'UNIQUE') && str_contains($def, 'publication_run_id')) {
                if (preg_match('/\(([^)]+)\)/', $def, $m)) {
                    return array_values(array_map(
                        static fn (string $col): string => trim($col, " \t\n\r\0\x0B\""),
                        explode(',', $m[1])
                    ));
                }
            }
        }

        return ['publication_run_id', 'natural_key_hash'];
    }

    private function normalizeHeader(string $header): string
    {
        $h = strtolower(trim($header));
        $h = preg_replace('/[^a-z0-9]+/', '_', $h);
        return trim((string) $h, '_');
    }

    private function mapHeadersToColumns(array $rawHeaders, array $editableColNames, array $ds): array
    {
        $labelToCol = [];
        foreach ($ds['indicators'] ?? [] as $ind) {
            $key = (string) ($ind['indicator_key'] ?? '');
            $label = $this->normalizeHeader((string) ($ind['indicator_label'] ?? ''));
            if ($key !== '' && $label !== '') {
                $labelToCol[$label] = $key;
            }
        }

        $map = [];
        foreach ($rawHeaders as $idx => $h) {
            if ($h === '') {
                continue;
            }
            if (in_array($h, $editableColNames, true)) {
                $map[$h] = $idx;
                continue;
            }
            if (isset($labelToCol[$h]) && in_array($labelToCol[$h], $editableColNames, true)) {
                $map[$labelToCol[$h]] = $idx;
            }
        }

        return $map;
    }

    private function findFirstHeaderIndex(array $rawHeaders, array $candidates): ?int
    {
        foreach ($candidates as $cand) {
            $pos = array_search($cand, $rawHeaders, true);
            if ($pos !== false) {
                return (int) $pos;
            }
        }
        return null;
    }

    private function loadDesaLookup(): array
    {
        $rows = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as k', 'd.kecamatan_id', '=', 'k.id')
            ->join('master_data.kabupaten as kab', 'k.kabupaten_id', '=', 'kab.id')
            ->select('d.id', 'd.kode', 'd.kode_bps', 'd.nama as desa', 'k.nama as kec', 'kab.nama as kab')
            ->get();

        $byKode = [];
        $byName = [];

        foreach ($rows as $r) {
            $entry = ['id' => (string) $r->id, 'kode' => (string) $r->kode];
            $digits = preg_replace('/\D+/', '', (string) $r->kode);
            if ($digits !== '') {
                $byKode[$digits] = $entry;
            }
            if (!empty($r->kode_bps)) {
                $bpsDigits = preg_replace('/\D+/', '', (string) $r->kode_bps);
                if ($bpsDigits !== '') {
                    $byKode[$bpsDigits] = $entry;
                }
            }
            $composite = $this->normalizeName((string) $r->kab) . '|' . $this->normalizeName((string) $r->kec) . '|' . $this->normalizeName((string) $r->desa);
            $byName[$composite] = $entry;
        }

        return ['by_kode' => $byKode, 'by_name' => $byName];
    }

    private function resolveDesa(array $row, ?int $desaKodeIdx, ?int $kabIdx, ?int $kecIdx, ?int $desaNamaIdx, array $lookup): ?array
    {
        if ($desaKodeIdx !== null && isset($row[$desaKodeIdx])) {
            $digits = preg_replace('/\D+/', '', trim((string) $row[$desaKodeIdx]));
            if ($digits !== '' && isset($lookup['by_kode'][$digits])) {
                return $lookup['by_kode'][$digits];
            }
        }

        if ($kabIdx !== null && $kecIdx !== null && $desaNamaIdx !== null) {
            $key = $this->normalizeName((string) ($row[$kabIdx] ?? ''))
                . '|' . $this->normalizeName((string) ($row[$kecIdx] ?? ''))
                . '|' . $this->normalizeName((string) ($row[$desaNamaIdx] ?? ''));
            if (isset($lookup['by_name'][$key])) {
                return $lookup['by_name'][$key];
            }
        }

        return null;
    }

    private function normalizeName(string $name): string
    {
        $n = strtolower(trim($name));
        $n = preg_replace('/^(kabupaten|kab\.?|kota|kecamatan|kec\.?|desa|kelurahan|kel\.?|pekon|tiyuh|kampung)\s+/i', '', $n);
        return preg_replace('/[^a-z0-9]+/', '', (string) $n);
    }

    private function parseDateValue(string $raw): ?string
    {
        $raw = trim($raw);
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $raw, $m)) {
            return "{$m[1]}-{$m[2]}-{$m[3]}";
        }
        if (preg_match('/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/', $raw, $m)) {
            return "{$m[3]}-{$m[2]}-{$m[1]}";
        }
        if (preg_match('/^(\d{4})$/', $raw, $m)) {
            return "{$m[1]}-01-01";
        }
        return null;
    }

    private function castValue(mixed $raw, string $dataType, bool $nullable): mixed
    {
        $str = $raw === null ? '' : trim((string) $raw);
        if ($str === '') {
            if ($nullable) {
                return null;
            }
            return in_array($dataType, ['integer', 'bigint', 'smallint', 'numeric', 'double precision', 'real'], true) ? 0 : '';
        }

        if (in_array($dataType, ['integer', 'bigint', 'smallint'], true)) {
            $cleaned = $this->parseIndonesianNumber($str);
            return $cleaned === null ? ($nullable ? null : 0) : (int) round($cleaned);
        }

        if (in_array($dataType, ['numeric', 'double precision', 'real'], true)) {
            $cleaned = $this->parseIndonesianNumber($str);
            return $cleaned === null ? ($nullable ? null : 0.0) : $cleaned;
        }

        if ($dataType === 'boolean') {
            $lower = strtolower($str);
            return in_array($lower, ['1', 'true', 'ya', 'yes', 'ada', 'aktif'], true);
        }

        if ($dataType === 'date') {
            return $this->parseDateValue($str) ?? ($nullable ? null : date('Y-m-d'));
        }

        return $str;
    }

    private function parseIndonesianNumber(string $str): ?float
    {
        $s = str_replace(['Rp', 'rp', ' '], '', $str);
        if ($s === '' || $s === '-' || $s === '—') {
            return null;
        }

        if (str_contains($s, ',') && str_contains($s, '.')) {
            if (strrpos($s, ',') > strrpos($s, '.')) {
                $s = str_replace('.', '', $s);
                $s = str_replace(',', '.', $s);
            } else {
                $s = str_replace(',', '', $s);
            }
        } elseif (str_contains($s, ',')) {
            $s = str_replace(',', '.', $s);
        } elseif (preg_match('/^\d{1,3}(\.\d{3})+$/', $s)) {
            $s = str_replace('.', '', $s);
        }

        return is_numeric($s) ? (float) $s : null;
    }
}
