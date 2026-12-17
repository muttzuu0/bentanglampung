<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\DatasetReadiness;
use App\Http\Controllers\Controller;
use App\Models\System\AuditLog;
use App\Services\Publishing\DatasetPublisherRegistry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\CSV\Writer as CSVWriter;
use OpenSpout\Writer\XLSX\Writer as XLSXWriter;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportController extends Controller
{
    public function __construct(
        private readonly DatasetPublisherRegistry $registry,
    ) {}

    public function getDatasets()
    {
        $statuses = $this->registry->getAllStatuses();
        $datasets = [];

        foreach ($statuses as $id => $status) {
            if ($status === DatasetReadiness::READY) {
                $dataset = DB::table('system.dataset_registries')
                    ->where('dataset_key', $id)
                    ->orWhereRaw("legacy_keys @> ?", [json_encode([$id])])
                    ->first(['target_schema', 'target_table', 'display_name']);

                if ($dataset) {
                    $datasets[] = [
                        'id' => $id,
                        'name' => $dataset->display_name ?? ucwords(strtolower(str_replace('_', ' ', $id))),
                        'table' => "{$dataset->target_schema}.{$dataset->target_table}"
                    ];
                }
            }
        }

        return response()->json($datasets);
    }

    private function resolveTable(string $datasetId): ?string
    {
        $dataset = DB::table('system.dataset_registries')
            ->where('dataset_key', $datasetId)
            ->orWhereRaw("legacy_keys @> ?", [json_encode([$datasetId])])
            ->first(['target_schema', 'target_table']);

        if (!$dataset) {
            return null;
        }

        return "{$dataset->target_schema}.{$dataset->target_table}";
    }

    private function buildQuery(string $datasetId, Request $request)
    {
        $status = $this->registry->getStatus($datasetId);

        if ($status !== DatasetReadiness::READY) {
            abort(403, 'Dataset is not ready for export.');
        }

        $tableName = $this->resolveTable($datasetId);

        if (!$tableName || !\Illuminate\Support\Facades\Schema::hasTable($tableName)) {
            abort(404, 'Dataset table not found.');
        }

        $query = DB::table($tableName);

        if ($request->filled('desa_id') && \Illuminate\Support\Facades\Schema::hasColumn($tableName, 'desa_id')) {
            $query->where('desa_id', $request->input('desa_id'));
        }

        if ($request->filled('tanggal_update') && \Illuminate\Support\Facades\Schema::hasColumn($tableName, 'tanggal_update')) {
            $query->whereDate('tanggal_update', $request->input('tanggal_update'));
        }

        $canonicalDataset = DB::table('system.dataset_registries')
            ->where('dataset_key', $datasetId)
            ->orWhereRaw("legacy_keys @> ?", [json_encode([$datasetId])])
            ->first(['dataset_key']);

        if ($canonicalDataset && $canonicalDataset->dataset_key === 'kependudukan_penduduk_kk') {
            $query->join('master_data.desa', "{$tableName}.desa_id", '=', 'master_data.desa.id')
                  ->join('master_data.kecamatan', 'master_data.desa.kecamatan_id', '=', 'master_data.kecamatan.id')
                  ->join('master_data.kabupaten', 'master_data.kecamatan.kabupaten_id', '=', 'master_data.kabupaten.id')
                  ->select(
                      "{$tableName}.*",
                      'master_data.desa.nama as nama_desa',
                      'master_data.kecamatan.nama as nama_kecamatan',
                      'master_data.kabupaten.nama as nama_kabupaten'
                  );

            if ($request->filled('kabupaten_id')) {
                $query->where('master_data.kecamatan.kabupaten_id', $request->input('kabupaten_id'));
            }
            if ($request->filled('kecamatan_id')) {
                $query->where('master_data.desa.kecamatan_id', $request->input('kecamatan_id'));
            }
        }

        return $query;
    }

    public function preview(Request $request, $datasetId)
    {
        $query = $this->buildQuery($datasetId, $request);

        $total = $query->count();
        $records = $query->limit(10)->get();

        return response()->json([
            'total' => $total,
            'data' => $records
        ]);
    }

    public function export(Request $request, $datasetId)
    {
        $format = $request->input('format', 'csv');
        if (!in_array($format, ['csv', 'xlsx'])) {
            abort(422, 'Invalid format requested.');
        }

        $query = $this->buildQuery($datasetId, $request);
        $total = $query->count();

        if ($total === 0) {
            abort(400, 'Dataset is empty or filters returned 0 records.');
        }

        $filename = strtolower($datasetId) . '_export_' . date('Ymd_His') . '.' . $format;

        AuditLog::create([
            'user_id' => $request->user()->id,
            'event' => 'EXPORT_DATA',
            'target_id' => $datasetId,
            'new_values' => [
                'format' => $format,
                'filters' => $request->all(),
                'total_records' => $total
            ]
        ]);

        return new StreamedResponse(function () use ($query, $format, $datasetId) {
            $writer = $format === 'csv' ? new CSVWriter() : new XLSXWriter();

            $writer->openToFile('php://output');

            $headersWritten = false;

            $tableName = $this->resolveTable($datasetId);

            $query->orderBy("{$tableName}.id")->chunk(1000, function ($records) use ($writer, &$headersWritten) {
                foreach ($records as $record) {
                    $array = (array)$record;

                    if (!$headersWritten) {
                        $headers = array_keys($array);
                        $writer->addRow(Row::fromValues($headers));
                        $headersWritten = true;
                    }

                    $safeValues = array_map(static function ($val) {
                        if (is_string($val) && $val !== '' && preg_match('/^[=+\-@\t\r]/', $val) === 1) {
                            return "'" . $val;
                        }
                        return $val;
                    }, array_values($array));

                    $writer->addRow(Row::fromValues($safeValues));
                }
            });

            $writer->close();
        }, 200, [
            'Content-Type' => $format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ]);
    }
}
