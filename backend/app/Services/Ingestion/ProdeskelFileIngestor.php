<?php

namespace App\Services\Ingestion;

use App\Models\System\DatasetRegistry;
use App\Services\Ingestion\Contracts\StagingSinkInterface;
use RuntimeException;

class ProdeskelFileIngestor
{
    protected ProdeskelNumberParser $numberParser;
    protected ProdeskelDateParser $dateParser;
    protected GeographyResolver $geoResolver;
    protected RowHashService $hashService;
    protected MasterXlsReconciler $masterReconciler;

    protected string $parserVersion = 'prodeskel-canonical-v1.1';

    protected array $expectedColumnCounts = [
        'kependudukan_penduduk_kk' => 12,
        'kependudukan_kesejahteraan' => 13,
        'kependudukan_mata_pencaharian' => 11,
        'kependudukan_tenaga_kerja' => 12,
        'sosial_budaya_partisipasi_politik' => 15,
        'sosial_budaya_adat_istiadat' => 24,
        'kesehatan_prasarana' => 9,
        'kesehatan_tenaga_medis' => 9,
        'kesehatan_sanitasi' => 10,
        'kesehatan_sumber_air' => 12,
        'pendidikan_tingkat_pendidikan' => 12,
        'pendidikan_sekolah' => 14,
        'ekonomi_tanaman_pangan' => 13,
        'ekonomi_perkebunan' => 16,
        'ekonomi_peternakan' => 14,
        'ekonomi_air_tawar' => 10,
        'ekonomi_tangkapan' => 12,
        'ekonomi_buah' => 10,
        'ekonomi_hasil_hutan' => 9,
        'ekonomi_bahan_galian' => 9,
        'ekonomi_apotik_hidup' => 10,
        'sosial_budaya_pariwisata' => 10,
        'infrastruktur_transportasi' => 12,
        'infrastruktur_irigasi' => 15,
        'infrastruktur_energi' => 14,
        'infrastruktur_air_bersih' => 15,
        'infrastruktur_bangunan_publik' => 23,
        'infrastruktur_sampah' => 16,
        'tata_guna_lahan_jenis' => 14,
        'tata_guna_lahan_hutan' => 12,
        'pemerintahan_lembaga_pemerintahan' => 17,
        'pemerintahan_pendidikan_aparat' => 12,
        'kelembagaan_lembaga_ekonomi' => 11,
        'kelembagaan_lembaga_keamanan' => 19,
        'kelembagaan_lembaga_kemasyarakatan' => 12,
        'keuangan_apbdesa' => 19,
        'kelembagaan_bpd' => 24,
        'kelembagaan_bumdes' => 12,
        'kelembagaan_karang_taruna' => 12,
        'kelembagaan_lkd_lkk' => 13,
        'kelembagaan_lkmd_lpm' => 14,
        'kelembagaan_pkk' => 13,
        'master_desa_kelurahan' => 12,
    ];

    protected array $dimensionColumnMap = [
        'kependudukan_mata_pencaharian' => ['sektor' => 7],
        'kependudukan_tenaga_kerja' => ['kelompok_usia' => 7],
        'sosial_budaya_partisipasi_politik' => ['pemilihan' => 7, 'tingkat_partisipasi' => 14],
        'kesehatan_prasarana' => ['jenis_prasarana' => 7],
        'kesehatan_tenaga_medis' => ['jenis_tenaga_medis' => 7],
        'kesehatan_sumber_air' => ['jenis_sumber_air' => 7],
        'pendidikan_tingkat_pendidikan' => ['tingkat_pendidikan' => 7],
        'pendidikan_sekolah' => ['jenis_sekolah' => 7],
        'ekonomi_tanaman_pangan' => ['komoditas' => 7],
        'ekonomi_perkebunan' => ['komoditas' => 7],
        'ekonomi_peternakan' => ['jenis_ternak' => 8],
        'ekonomi_air_tawar' => ['jenis_ikan' => 7],
        'ekonomi_tangkapan' => ['sarana' => 7],
        'ekonomi_buah' => ['komoditas' => 7],
        'ekonomi_hasil_hutan' => ['hasil_hutan' => 7],
        'ekonomi_bahan_galian' => ['bahan_galian' => 7],
        'ekonomi_apotik_hidup' => ['tanaman' => 7],
        'sosial_budaya_pariwisata' => ['jenis_wisata' => 7],
        'infrastruktur_transportasi' => ['kategori' => 7, 'jenis_prasarana' => 8],
        'kelembagaan_lembaga_ekonomi' => ['kategori' => 7, 'status_aktif' => 10],
        'kelembagaan_lembaga_kemasyarakatan' => ['jenis_lembaga' => 7],
    ];

    public function __construct(
        ProdeskelNumberParser $numberParser,
        ProdeskelDateParser $dateParser,
        GeographyResolver $geoResolver,
        RowHashService $hashService,
        MasterXlsReconciler $masterReconciler
    ) {
        $this->numberParser = $numberParser;
        $this->dateParser = $dateParser;
        $this->geoResolver = $geoResolver;
        $this->hashService = $hashService;
        $this->masterReconciler = $masterReconciler;
    }

    public function ingestFile(
        DatasetRegistry $registry,
        string $baseRawPath,
        StagingSinkInterface $sink,
        string $definitionHash
    ): array {
        $key = $registry->dataset_key;
        $relPath = str_replace('\\', '/', $registry->source_path ?: $registry->source_file);
        $fullPath = $baseRawPath . '/' . $relPath;

        if (!file_exists($fullPath)) {
            throw new RuntimeException("Source file not found for dataset '{$key}' at '{$fullPath}'");
        }

        $fileSize = filesize($fullPath);
        $actualSha256 = hash_file('sha256', $fullPath);
        $expectedSha256 = $registry->source_hash;

        $expectedCols = $this->expectedColumnCounts[$key] ?? 0;

        $fileMeta = [
            'dataset_key' => $key,
            'source_path' => $relPath,
            'source_file' => basename($relPath),
            'expected_sha256' => $expectedSha256,
            'actual_sha256' => $actualSha256,
            'definition_hash' => $definitionHash,
            'file_size' => $fileSize,
            'expected_columns' => $expectedCols,
            'definition_status' => $registry->definition_status,
            'parser_version' => $this->parserVersion,
        ];

        if (strtolower($actualSha256) !== strtolower($expectedSha256)) {
            $sink->recordFileStart($key, $fileMeta);
            $sink->recordFileEnd($key, [
                'status' => 'failed_source_hash',
                'error' => 'SOURCE_HASH_MISMATCH',
            ]);
            return [
                'dataset_key' => $key,
                'status' => 'FAILED_SOURCE_HASH',
                'error' => 'SOURCE_HASH_MISMATCH',
                'expected_sha256' => $expectedSha256,
                'actual_sha256' => $actualSha256,
            ];
        }

        $sink->recordFileStart($key, $fileMeta);

        if (str_ends_with(strtolower($relPath), '.xls')) {
            return $this->ingestMasterXls($registry, $fullPath, $sink, $fileMeta);
        }

        return $this->ingestProdeskelCsv($registry, $fullPath, $sink, $fileMeta);
    }

    protected function ingestMasterXls(
        DatasetRegistry $registry,
        string $fullPath,
        StagingSinkInterface $sink,
        array $fileMeta
    ): array {
        $xlsData = $this->masterReconciler->readMasterXls($fullPath);
        $reconciliation = $this->masterReconciler->reconcile($xlsData);

        $seenRawHashes = [];

        foreach ($xlsData['rows'] as $r) {
            $sheetRowIdx = $r['sheet_row_index'];
            $vals = $r['values'];

            $rawContentHash = $this->hashService->computeRawContentHash($registry->dataset_key, $vals);
            $sourceIdentity = $this->hashService->computeSourceRowIdentity($fileMeta['actual_sha256'], $sheetRowIdx);

            $duplicate = isset($seenRawHashes[$rawContentHash]) ? 'EXACT_RAW_DUPLICATE' : 'UNIQUE';
            $seenRawHashes[$rawContentHash] = true;

            $kab = $vals[1] ?? '';
            $kec = $vals[2] ?? '';
            $desa = $vals[4] ?? '';

            $geo = $this->geoResolver->resolveByComposite($kab, $kec, $desa);

            $rawRowData = [
                'dataset_key' => $registry->dataset_key,
                'source_path' => $fileMeta['source_path'],
                'source_file' => $fileMeta['source_file'],
                'source_row_index' => $sheetRowIdx,
                'source_sheet_name' => $xlsData['sheet_name'],
                'source_sheet_row_index' => $sheetRowIdx,
                'raw_content_hash' => $rawContentHash,
                'source_row_identity' => $sourceIdentity,
                'raw_values' => $vals,
                'raw_row_text' => null,
                'parsed_date' => null,
                'geography_resolution_status' => $geo['status'],
                'resolved_desa_kode' => $geo['resolved_desa_kode'],
                'validation_status' => 'MASTER_REFERENCE',
                'publication_status' => 'MASTER_REFERENCE',
                'duplicate_classification' => $duplicate,
                'validation_errors' => [],
                'validation_warnings' => [],
            ];

            $parsedRowData = [
                'desa_kode' => $geo['resolved_desa_kode'],
                'snapshot_date' => null,
                'natural_key_hash' => null,
                'parsed_payload_hash' => null,
                'dimensions' => [],
                'measures' => [],
                'attributes' => [
                    'provinsi' => $vals[0] ?? null,
                    'kabupaten' => $vals[1] ?? null,
                    'kecamatan' => $vals[2] ?? null,
                    'status' => $vals[3] ?? null,
                    'desa' => $vals[4] ?? null,
                    'terluar' => $vals[5] ?? null,
                    'tipologi' => $vals[6] ?? null,
                    'luas_ha' => $vals[7] ?? null,
                    'bujur' => $vals[8] ?? null,
                    'lintang' => $vals[9] ?? null,
                    'ketinggian_dpl' => $vals[10] ?? null,
                    'lokasi' => $vals[11] ?? null,
                ],
                'pending_fields' => null,
                'metadata' => [
                    'source_sheet' => $xlsData['sheet_name'],
                    'sheet_row' => $sheetRowIdx,
                ],
                'parser_version' => $this->parserVersion,
                'validation_status' => 'MASTER_REFERENCE',
                'publication_status' => 'MASTER_REFERENCE',
            ];

            $sink->stageRow($rawRowData, $parsedRowData);
        }

        $sink->recordFileEnd($registry->dataset_key, ['status' => 'completed']);

        return [
            'dataset_key' => $registry->dataset_key,
            'status' => 'COMPLETED',
            'reconciliation' => $reconciliation,
        ];
    }

    protected function ingestProdeskelCsv(
        DatasetRegistry $registry,
        string $fullPath,
        StagingSinkInterface $sink,
        array $fileMeta
    ): array {
        $fp = fopen($fullPath, 'r');
        if (!$fp) {
            throw new RuntimeException("Cannot open CSV file at {$fullPath}");
        }

        $datasetKey = $registry->dataset_key;
        $expectedCols = $fileMeta['expected_columns'];
        $isPending = ($registry->structure_type === 'pending_semantics');
        $geoStrategy = $registry->geography_strategy;

        $sourceIndicators = collect($registry->indicator_definitions ?? [])
            ->where('indicator_origin', 'source')
            ->keyBy('source_column_index')
            ->toArray();

        $attributes = collect($registry->attribute_definitions ?? [])
            ->keyBy('source_column_index')
            ->toArray();

        $dimensionFields = $registry->dimension_fields ?? [];

        $sourceRowIndex = 0;
        $seenRawHashes = [];
        $seenNaturalKeys = [];
        $conflictingNaturalKeys = [];

        while (($row = fgetcsv($fp, 0, ';')) !== false) {
            $sourceRowIndex++;

            $actualCols = count($row);
            $errors = [];
            $warnings = [];

            if ($actualCols !== $expectedCols) {
                $errors[] = [
                    'code' => 'COLUMN_COUNT_MISMATCH',
                    'message' => "Expected {$expectedCols} columns, found {$actualCols}",
                    'expected' => $expectedCols,
                    'actual' => $actualCols,
                ];
            }

            $rawContentHash = $this->hashService->computeRawContentHash($datasetKey, $row);
            $sourceRowIdentity = $this->hashService->computeSourceRowIdentity($fileMeta['actual_sha256'], $sourceRowIndex);

            $duplicateClass = 'UNIQUE';
            if (isset($seenRawHashes[$rawContentHash])) {
                $duplicateClass = 'EXACT_RAW_DUPLICATE';
            }
            $seenRawHashes[$rawContentHash] = true;

            $geoStatus = 'UNMATCHED_GEOGRAPHY';
            $resolvedDesaKode = null;

            if ($geoStrategy === 'exact_normalized_composite') {
                $kab = $row[1] ?? null;
                $kec = $row[2] ?? null;
                $desa = $row[3] ?? null;
                $geoRes = $this->geoResolver->resolveByComposite($kab, $kec, $desa);
            } else {

                $pum = $row[4] ?? null;
                $geoRes = $this->geoResolver->resolveByKodePum($pum);
            }

            $geoStatus = $geoRes['status'];
            $resolvedDesaKode = $geoRes['resolved_desa_kode'];
            if ($geoRes['error_code']) {
                $errors[] = [
                    'code' => $geoRes['error_code'],
                    'message' => "Geography resolution error: {$geoRes['error_code']}",
                ];
            }

            $dateColIdx = ($datasetKey === 'infrastruktur_irigasi') ? 4 : 6;
            $rawDate = $row[$dateColIdx] ?? null;
            $dateRes = $this->dateParser->parse($rawDate);
            $parsedDate = $dateRes['parsed_date'];
            if ($dateRes['error_code']) {
                $errors[] = [
                    'code' => $dateRes['error_code'],
                    'message' => "Date parsing error: {$dateRes['error_code']} for value '{$rawDate}'",
                ];
            }

            if ($isPending) {
                $pendingFields = [];
                for ($c = 7; $c < $actualCols; $c++) {
                    $pendingFields["col_{$c}"] = $row[$c];
                }

                $validationStatus = empty($errors) ? 'PENDING_CODEBOOK' : 'REJECTED';
                $publicationStatus = empty($errors) ? 'PENDING_CODEBOOK' : 'NOT_ELIGIBLE';

                $rawRowData = [
                    'dataset_key' => $datasetKey,
                    'source_path' => $fileMeta['source_path'],
                    'source_file' => $fileMeta['source_file'],
                    'source_row_index' => $sourceRowIndex,
                    'source_sheet_name' => null,
                    'source_sheet_row_index' => null,
                    'raw_content_hash' => $rawContentHash,
                    'source_row_identity' => $sourceRowIdentity,
                    'raw_values' => $row,
                    'raw_row_text' => implode(';', $row),
                    'parsed_date' => $parsedDate,
                    'geography_resolution_status' => $geoStatus,
                    'resolved_desa_kode' => $resolvedDesaKode,
                    'validation_status' => $validationStatus,
                    'publication_status' => $publicationStatus,
                    'duplicate_classification' => $duplicateClass,
                    'validation_errors' => $errors,
                    'validation_warnings' => $warnings,
                ];

                $parsedRowData = [
                    'desa_kode' => $resolvedDesaKode,
                    'snapshot_date' => $parsedDate,
                    'natural_key_hash' => null,
                    'parsed_payload_hash' => null,
                    'dimensions' => [],
                    'measures' => [],
                    'attributes' => [],
                    'pending_fields' => $pendingFields,
                    'metadata' => [
                        'structure_type' => 'pending_semantics',
                    ],
                    'parser_version' => $this->parserVersion,
                    'validation_status' => $validationStatus,
                    'publication_status' => $publicationStatus,
                ];

                $sink->stageRow($rawRowData, $parsedRowData);
                continue;
            }

            $measures = [];
            $dimensions = [];
            $rowAttributes = [];
            $naturalKeyDims = [];

            foreach ($sourceIndicators as $cIdx => $indDef) {
                $rawVal = $row[$cIdx] ?? null;
                $numRes = $this->numberParser->parse($rawVal, $indDef['data_type'] ?? 'integer', $indDef['canonical_field'] ?? $indDef['indicator_key']);
                if ($numRes['error']) {
                    $errors[] = [
                        'code' => $numRes['error'],
                        'field' => $indDef['canonical_field'] ?? $indDef['indicator_key'],
                        'raw_value' => $rawVal,
                        'message' => "Numeric parse failure for field '{$indDef['indicator_key']}' with value '{$rawVal}'",
                    ];
                }
                $measures[$indDef['canonical_field'] ?? $indDef['indicator_key']] = $numRes['value'];
            }

            foreach ($attributes as $cIdx => $attrDef) {
                $rawVal = $row[$cIdx] ?? null;
                $field = $attrDef['canonical_field'] ?? "attr_{$cIdx}";
                $rowAttributes[$field] = $rawVal !== null ? trim((string)$rawVal) : null;
            }

            if (!empty($dimensionFields)) {
                $datasetDimMap = $this->dimensionColumnMap[$datasetKey] ?? [];
                foreach ($dimensionFields as $dimField) {
                    if (isset($datasetDimMap[$dimField])) {
                        $colIdx = $datasetDimMap[$dimField];
                        $val = isset($row[$colIdx]) ? trim((string)$row[$colIdx]) : null;
                        $dimensions[$dimField] = $val;
                        $naturalKeyDims[$dimField] = $val;
                    } elseif (isset($rowAttributes[$dimField])) {
                        $dimensions[$dimField] = $rowAttributes[$dimField];
                        $naturalKeyDims[$dimField] = $rowAttributes[$dimField];
                    } else {
                        throw new RuntimeException("Dimension '{$dimField}' in dataset '{$datasetKey}' could not be resolved from column mapping");
                    }
                }
            }

            $naturalKeyHash = $this->hashService->computeNaturalKeyHash(
                $datasetKey,
                $resolvedDesaKode,
                $parsedDate,
                $naturalKeyDims
            );

            $parsedPayloadHash = $this->hashService->computeParsedPayloadHash(
                $resolvedDesaKode,
                $parsedDate,
                $dimensions,
                $measures,
                $rowAttributes
            );

            $validationStatus = empty($errors) ? 'ACCEPTED' : 'REJECTED';

            if ($validationStatus === 'ACCEPTED' && $naturalKeyHash !== null) {
                if (isset($seenNaturalKeys[$naturalKeyHash])) {
                    $info = &$seenNaturalKeys[$naturalKeyHash];
                    if ($info['is_conflict']) {

                        $duplicateClass = 'NATURAL_KEY_CONFLICT';
                        $warnings[] = [
                            'code' => 'NATURAL_KEY_CONFLICT',
                            'message' => "Natural key collision with conflicting payload values in group",
                        ];
                        $info['count']++;
                    } elseif ($info['payload_hash'] === $parsedPayloadHash) {
                        $duplicateClass = 'SAME_KEY_SAME_VALUE';
                        $info['count']++;
                    } else {

                        $duplicateClass = 'NATURAL_KEY_CONFLICT';
                        $warnings[] = [
                            'code' => 'NATURAL_KEY_CONFLICT',
                            'message' => "Natural key collision with conflicting payload values in group",
                        ];
                        $info['is_conflict'] = true;

                        $conflictingNaturalKeys[$naturalKeyHash] = $info['count'];
                        $info['count']++;
                    }
                    unset($info);
                } else {
                    $seenNaturalKeys[$naturalKeyHash] = [
                        'payload_hash' => $parsedPayloadHash,
                        'count' => 1,
                        'is_conflict' => false,
                    ];
                }
            }

            $publicationStatus = 'NOT_ELIGIBLE';
            if ($validationStatus === 'ACCEPTED') {
                if ($duplicateClass === 'NATURAL_KEY_CONFLICT') {
                    $publicationStatus = 'CONFLICT_REVIEW_REQUIRED';
                } else {
                    $publicationStatus = 'PUBLISH_CANDIDATE';
                }
            }

            $rawRowData = [
                'dataset_key' => $datasetKey,
                'source_path' => $fileMeta['source_path'],
                'source_file' => $fileMeta['source_file'],
                'source_row_index' => $sourceRowIndex,
                'source_sheet_name' => null,
                'source_sheet_row_index' => null,
                'raw_content_hash' => $rawContentHash,
                'source_row_identity' => $sourceRowIdentity,
                'raw_values' => $row,
                'raw_row_text' => implode(';', $row),
                'parsed_date' => $parsedDate,
                'geography_resolution_status' => $geoStatus,
                'resolved_desa_kode' => $resolvedDesaKode,
                'validation_status' => $validationStatus,
                'publication_status' => $publicationStatus,
                'duplicate_classification' => $duplicateClass,
                'validation_errors' => $errors,
                'validation_warnings' => $warnings,
            ];

            $parsedRowData = [
                'desa_kode' => $resolvedDesaKode,
                'snapshot_date' => $parsedDate,
                'natural_key_hash' => $naturalKeyHash,
                'parsed_payload_hash' => $parsedPayloadHash,
                'dimensions' => $dimensions,
                'measures' => $measures,
                'attributes' => $rowAttributes,
                'pending_fields' => null,
                'metadata' => [
                    'structure_type' => $registry->structure_type ?? 'flat',
                ],
                'parser_version' => $this->parserVersion,
                'validation_status' => $validationStatus,
                'publication_status' => $publicationStatus,
            ];

            $sink->stageRow($rawRowData, $parsedRowData);
        }

        fclose($fp);

        $sink->recordFileEnd($datasetKey, [
            'status' => 'completed',
            'conflicting_natural_keys' => array_keys($conflictingNaturalKeys),
            'prior_conflict_shift' => array_sum($conflictingNaturalKeys),
        ]);

        return [
            'dataset_key' => $datasetKey,
            'status' => 'COMPLETED',
            'total_rows_read' => $sourceRowIndex,
        ];
    }
}
