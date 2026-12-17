<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\Publishing\CanonicalAdminImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\CSV\Writer as CSVWriter;
use OpenSpout\Writer\XLSX\Writer as XLSXWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DatasetViewerController extends Controller
{
    public function __construct(
        private readonly CanonicalDatasetRegistryService $canonicalRegistry,
        private readonly CanonicalAdminImportService $canonicalImport,
    ) {}

    protected array $legacyTableLabels = [
        'statistik_penduduk' => 'Statistik Penduduk',
        'produksi' => 'Produksi Sektoral',
        'pariwisata' => 'Pariwisata',
        'infrastruktur' => 'Infrastruktur',
        'fasilitas_kesehatan' => 'Fasilitas Kesehatan',
        'fasilitas_pendidikan' => 'Fasilitas Pendidikan',
        'sanitasi' => 'Sanitasi & Lingkungan',
        'sumber_air' => 'Sumber Air',
        'tenaga_kerja' => 'Tenaga Kerja',
        'tenaga_medis' => 'Tenaga Medis',
        'apb_desa' => 'APB Desa',
        'mata_pencaharian' => 'Mata Pencaharian',
        'kesejahteraan' => 'Tingkat Kesejahteraan',
        'kelembagaan' => 'Kelembagaan Desa',
    ];

    protected array $hiddenColumns = [
        'id',
        'publication_run_id',
        'source_file_id',
        'staging_record_id',
        'ingestion_batch_id',
        'source_dataset_key',
        'row_hash',
        'natural_key_hash',
        'parsed_payload_hash',
        'raw_payload',
        'metadata',
        'created_at',
        'updated_at',
        'desa_id',
        'kecamatan_id',
        'kabupaten_id',
    ];

    private function resolveTarget(string $identifier): ?array
    {
        $clean = str_replace('operasional.', '', trim($identifier));

        $activeRunId = null;
        try {
            $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
            $datasets = $this->canonicalRegistry->getPublicDatasets();

            foreach ($datasets as $ds) {
                $dsKey = (string) ($ds['dataset_key'] ?? '');
                $targetTable = (string) ($ds['canonical_target_table'] ?? $dsKey);

                if ($clean === $dsKey || $clean === $targetTable) {
                    return [
                        'table' => "operasional.{$targetTable}",
                        'dataset_name' => (string) ($ds['display_name'] ?? ucwords(str_replace('_', ' ', $dsKey))),
                        'dataset_key' => $dsKey,
                        'active_run_id' => $activeRunId,
                        'temporal_field' => $ds['temporal_field'] ?? null,
                        'presentation_category' => $ds['presentation_category'] ?? null,
                    ];
                }
            }
        } catch (\Throwable) {

        }

        if (array_key_exists($clean, $this->legacyTableLabels)) {
            return [
                'table' => "operasional.{$clean}",
                'dataset_name' => $this->legacyTableLabels[$clean],
                'dataset_key' => $clean,
                'active_run_id' => $activeRunId,
                'temporal_field' => null,
                'presentation_category' => null,
            ];
        }

        return null;
    }

    private function getColumns(string $schema, string $tableName): array
    {
        return collect(DB::select(
            'SELECT column_name FROM information_schema.columns WHERE table_schema = ? AND table_name = ? ORDER BY ordinal_position',
            [$schema, $tableName]
        ))->pluck('column_name')->toArray();
    }

    private function parseTable(string $table): array
    {
        $parts = explode('.', $table);
        return [
            'schema' => count($parts) > 1 ? $parts[0] : 'public',
            'tableName' => count($parts) > 1 ? $parts[1] : $table,
        ];
    }

    private function buildDynamicQuery(
        string $table,
        array $columns,
        string $search,
        Request $request,
        ?string $activeRunId,
        ?string $temporalField
    ): array {
        $query = DB::table($table);

        if ($activeRunId && in_array('publication_run_id', $columns, true)) {
            $query->where("{$table}.publication_run_id", $activeRunId);
        }

        $hasDesaId = in_array('desa_id', $columns, true);
        $hasKecamatanId = in_array('kecamatan_id', $columns, true);
        $hasKabupatenId = in_array('kabupaten_id', $columns, true);

        $selects = [];
        $displayColumns = [];
        $searchColumns = [];

        if (in_array('id', $columns, true)) {
            $selects[] = "{$table}.id as _row_id";
        }

        foreach ($columns as $col) {
            if (in_array($col, $this->hiddenColumns, true)) {
                continue;
            }
            $selects[] = "{$table}.{$col}";
            $displayColumns[] = $col;
            $searchColumns[] = "{$table}.{$col}";
        }

        if ($hasDesaId) {
            $query->leftJoin('master_data.desa', "{$table}.desa_id", '=', 'master_data.desa.id');
            $query->leftJoin('master_data.kecamatan', 'master_data.desa.kecamatan_id', '=', 'master_data.kecamatan.id');
            $query->leftJoin('master_data.kabupaten', 'master_data.kecamatan.kabupaten_id', '=', 'master_data.kabupaten.id');

            $selects[] = 'master_data.kabupaten.nama as kabupaten';
            $selects[] = 'master_data.kecamatan.nama as kecamatan';
            $selects[] = 'master_data.desa.nama as desa';
            $selects[] = "{$table}.desa_id";

            $searchColumns[] = 'master_data.kabupaten.nama';
            $searchColumns[] = 'master_data.kecamatan.nama';
            $searchColumns[] = 'master_data.desa.nama';

            array_unshift($displayColumns, 'kabupaten', 'kecamatan', 'desa');
        } elseif ($hasKecamatanId) {
            $query->leftJoin('master_data.kecamatan', "{$table}.kecamatan_id", '=', 'master_data.kecamatan.id');
            $query->leftJoin('master_data.kabupaten', 'master_data.kecamatan.kabupaten_id', '=', 'master_data.kabupaten.id');

            $selects[] = 'master_data.kabupaten.nama as kabupaten';
            $selects[] = 'master_data.kecamatan.nama as kecamatan';

            $searchColumns[] = 'master_data.kabupaten.nama';
            $searchColumns[] = 'master_data.kecamatan.nama';

            array_unshift($displayColumns, 'kabupaten', 'kecamatan');
        } elseif ($hasKabupatenId) {
            $query->leftJoin('master_data.kabupaten', "{$table}.kabupaten_id", '=', 'master_data.kabupaten.id');

            $selects[] = 'master_data.kabupaten.nama as kabupaten';
            $searchColumns[] = 'master_data.kabupaten.nama';

            array_unshift($displayColumns, 'kabupaten');
        }

        $query->select($selects);

        if ($search !== '') {
            $query->where(function ($q) use ($searchColumns, $search) {
                foreach ($searchColumns as $column) {
                    $q->orWhereRaw('CAST(' . $column . ' AS TEXT) ILIKE ?', ['%' . $search . '%']);
                }
            });
        }

        if ($request->filled('kabupaten') && in_array('kabupaten', $displayColumns, true)) {
            $query->where('master_data.kabupaten.nama', 'ILIKE', '%' . $request->query('kabupaten') . '%');
        }

        if ($request->filled('tahun')) {
            $tahun = (string) $request->query('tahun');
            if (in_array('tahun', $columns, true)) {
                $query->where("{$table}.tahun", $tahun);
            } elseif ($temporalField && in_array($temporalField, $columns, true)) {
                $query->whereRaw("CAST({$table}.{$temporalField} AS TEXT) LIKE ?", [$tahun . '%']);
            }
        }

        if ($request->filled('kategori') && in_array('kategori', $columns, true)) {
            $query->where("{$table}.kategori", 'ILIKE', '%' . $request->query('kategori') . '%');
        }

        if ($temporalField && in_array($temporalField, $columns, true)) {
            $query->orderBy("{$table}.{$temporalField}", 'desc');
        } elseif (in_array('tahun', $columns, true)) {
            $query->orderBy("{$table}.tahun", 'desc');
        } elseif (in_array('tanggal_update', $columns, true)) {
            $query->orderBy("{$table}.tanggal_update", 'desc');
        }

        if ($hasDesaId) {
            $query->orderBy('master_data.kabupaten.nama')
                ->orderBy('master_data.kecamatan.nama')
                ->orderBy('master_data.desa.nama');
        }

        if (in_array('id', $columns, true)) {
            $query->orderBy("{$table}.id");
        }

        return [$query, $displayColumns];
    }

    public function index(Request $request, string $table): JsonResponse
    {
        $resolved = $this->resolveTarget($table);
        if (!$resolved) {
            return response()->json([
                'success' => false,
                'message' => 'Dataset tidak ditemukan atau akses ditolak.',
            ], 403);
        }

        $fullTable = $resolved['table'];
        if (!Schema::hasTable($fullTable)) {
            return response()->json([
                'success' => false,
                'message' => 'Struktur tabel dataset tidak ditemukan.',
            ], 404);
        }

        $search = trim((string) $request->query('search', ''));
        $perPage = min(max((int) $request->query('perPage', 25), 5), 100);
        $page = max((int) $request->query('page', 1), 1);

        ['schema' => $schema, 'tableName' => $tableName] = $this->parseTable($fullTable);
        $columns = $this->getColumns($schema, $tableName);

        if (empty($columns)) {
            return response()->json([
                'success' => false,
                'message' => 'Struktur kolom tabel tidak ditemukan.',
            ], 404);
        }

        $activeRunId = $resolved['active_run_id'];
        $temporalField = $resolved['temporal_field'];

        [$query, $displayColumns] = $this->buildDynamicQuery(
            $fullTable,
            $columns,
            $search,
            $request,
            $activeRunId,
            $temporalField
        );

        $totalDesa = null;
        if (in_array('desa_id', $columns, true)) {
            $desaQuery = DB::table($fullTable);
            if ($activeRunId && in_array('publication_run_id', $columns, true)) {
                $desaQuery->where('publication_run_id', $activeRunId);
            }
            $totalDesa = $desaQuery->distinct('desa_id')->count('desa_id');
        }

        $paginator = $query->paginate($perPage, ['*'], 'page', $page);

        $availablePeriods = [];
        $periodCol = ($temporalField && in_array($temporalField, $columns, true))
            ? $temporalField
            : (in_array('tahun', $columns, true) ? 'tahun' : null);

        if ($periodCol) {
            $periodQuery = DB::table($fullTable)->whereNotNull($periodCol);
            if ($activeRunId && in_array('publication_run_id', $columns, true)) {
                $periodQuery->where('publication_run_id', $activeRunId);
            }
            $availablePeriods = $periodQuery
                ->select($periodCol)
                ->distinct()
                ->orderBy($periodCol, 'desc')
                ->limit(25)
                ->pluck($periodCol)
                ->map(static fn ($v) => substr((string) $v, 0, 10))
                ->unique()
                ->values()
                ->all();
        }

        $availableKabupaten = [];
        if (in_array('desa_id', $columns, true)) {
            $availableKabupaten = DB::table('master_data.kabupaten')
                ->where('aktif', true)
                ->orderBy('nama')
                ->pluck('nama')
                ->all();
        }

        $editableColumns = [];
        if ($resolved['active_run_id']) {
            $editableColumns = $this->canonicalImport->getEditableColumns($tableName);
        }

        return response()->json([
            'success' => true,
            'dataset_key' => $resolved['dataset_key'],
            'dataset_name' => $resolved['dataset_name'],
            'presentation_category' => $resolved['presentation_category'],
            'active_publication_run_id' => $activeRunId,
            'table' => $fullTable,
            'columns' => $displayColumns,
            'editable_columns' => $editableColumns,
            'column_count' => count($displayColumns),
            'available_years' => $availablePeriods,
            'available_kabupaten' => $availableKabupaten,
            'total_desa' => $totalDesa,
            'data' => $paginator,
        ]);
    }

    public function storeRow(Request $request, string $table): JsonResponse
    {
        $validated = $request->validate([
            'desa_kode' => ['required', 'string', 'max:30'],
            'snapshot_date' => ['required', 'string', 'max:20'],
            'mode' => ['sometimes', 'string', 'in:insert_only,upsert'],
            'values' => ['required', 'array'],
        ]);

        try {
            $result = $this->canonicalImport->createManualRow(
                $table,
                $validated['desa_kode'],
                $validated['snapshot_date'],
                $validated['values'],
                $validated['mode'] ?? 'insert_only',
                $request
            );

            return response()->json($result, 201);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function updateRow(Request $request, string $table, string $rowId): JsonResponse
    {
        $validated = $request->validate([
            'values' => ['required', 'array'],
        ]);

        try {
            $result = $this->canonicalImport->updateRow($table, $rowId, $validated['values'], $request);
            return response()->json($result, 200);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    public function destroyRow(Request $request, string $table, string $rowId): JsonResponse
    {
        try {
            $result = $this->canonicalImport->deleteRow($table, $rowId, $request);
            return response()->json($result, 200);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage(),
            ], 404);
        }
    }

    public function export(Request $request, string $table): StreamedResponse|JsonResponse
    {
        $resolved = $this->resolveTarget($table);
        if (!$resolved) {
            return response()->json([
                'success' => false,
                'message' => 'Dataset tidak ditemukan atau akses ditolak.',
            ], 403);
        }

        $fullTable = $resolved['table'];
        if (!Schema::hasTable($fullTable)) {
            return response()->json([
                'success' => false,
                'message' => 'Struktur tabel dataset tidak ditemukan.',
            ], 404);
        }

        $search = trim((string) $request->query('search', ''));
        $format = strtolower((string) $request->query('format', 'csv'));
        if (!in_array($format, ['csv', 'xlsx'], true)) {
            $format = 'csv';
        }

        ['schema' => $schema, 'tableName' => $tableName] = $this->parseTable($fullTable);
        $columns = $this->getColumns($schema, $tableName);

        if (empty($columns)) {
            return response()->json([
                'success' => false,
                'message' => 'Struktur kolom tabel tidak ditemukan.',
            ], 404);
        }

        [$query, $displayColumns] = $this->buildDynamicQuery(
            $fullTable,
            $columns,
            $search,
            $request,
            $resolved['active_run_id'],
            $resolved['temporal_field']
        );

        $safeName = preg_replace('/[^a-zA-Z0-9_-]+/', '_', $resolved['dataset_key']);
        $fileName = "{$safeName}_" . date('Y-m-d') . ".{$format}";

        return response()->stream(function () use ($query, $displayColumns, $format) {
            $writer = $format === 'csv' ? new CSVWriter() : new XLSXWriter();
            $writer->openToFile('php://output');

            $headers = array_map(
                static fn (string $col) => implode(' ', array_map('ucfirst', explode('_', $col))),
                $displayColumns
            );
            $writer->addRow(Row::fromValues($headers));

            $query->chunk(500, function ($rows) use ($writer, $displayColumns) {
                foreach ($rows as $row) {
                    $values = [];
                    foreach ($displayColumns as $col) {
                        $value = $row->{$col} ?? null;
                        if ($value === null) {
                            $values[] = '';
                        } elseif (is_bool($value)) {
                            $values[] = $value ? 'Ya' : 'Tidak';
                        } elseif (is_string($value) && $value !== '' && preg_match('/^[=+\-@\t\r]/', $value) === 1) {
                            $values[] = "'" . $value;
                        } else {
                            $values[] = $value;
                        }
                    }
                    $writer->addRow(Row::fromValues($values));
                }
            });

            $writer->close();
        }, 200, [
            'Content-Type' => $format === 'csv'
                ? 'text/csv; charset=UTF-8'
                : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
