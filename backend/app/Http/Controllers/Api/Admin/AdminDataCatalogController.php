<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\Publishing\CanonicalAdminImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminDataCatalogController extends Controller
{
    public function __construct(
        private readonly CanonicalDatasetRegistryService $canonicalRegistry,
        private readonly CanonicalAdminImportService $canonicalImport,
    ) {}

    public function index(): JsonResponse
    {
        $activeRunId = null;
        $publicDatasets = [];

        try {
            $activeRunId = $this->canonicalRegistry->getActivePublicationRunId();
            $publicDatasets = $this->canonicalRegistry->getPublicDatasets();
        } catch (\Throwable $e) {
            \Log::warning('AdminDataCatalogController: canonical publication unavailable: ' . $e->getMessage());
        }

        $catalog = collect($publicDatasets)->map(function (array $dataset) use ($activeRunId): array {
            $targetTable = (string) ($dataset['canonical_target_table'] ?? $dataset['dataset_key']);
            $fullTable = "operasional.{$targetTable}";
            $jumlahData = (int) ($dataset['canonical_fact_rows'] ?? 0);
            $periodOptions = $dataset['period_options'] ?? [];
            $pembaruanTerakhir = !empty($periodOptions) ? (string) $periodOptions[0] : null;
            $editableColsMeta = [];
            $editableCols = [];

            if (Schema::hasTable($fullTable)) {
                $editableColsMeta = $this->canonicalImport->getEditableColumns($targetTable);
                $editableCols = array_column($editableColsMeta, 'name');

                if ($pembaruanTerakhir === null) {
                    try {
                        $q = DB::table($fullTable);
                        if ($activeRunId && Schema::hasColumn($fullTable, 'publication_run_id')) {
                            $q->where('publication_run_id', $activeRunId);
                        }
                        if (Schema::hasColumn($fullTable, 'updated_at')) {
                            $pembaruanTerakhir = $q->max('updated_at');
                        } elseif (Schema::hasColumn($fullTable, 'snapshot_date')) {
                            $pembaruanTerakhir = $q->max('snapshot_date');
                        }
                    } catch (\Throwable) {

                    }
                }
            }

            $status = $jumlahData > 0 ? 'READY' : 'NO_DATA';
            $reason = $jumlahData > 0 ? null : 'Tabel dataset tersedia namun belum memiliki baris fakta pada publikasi aktif.';

            return [
                'id' => $dataset['dataset_key'],
                'dataset_key' => $dataset['dataset_key'],
                'nama' => $dataset['display_name'] ?? ucwords(str_replace('_', ' ', (string) $dataset['dataset_key'])),
                'tabel' => $fullTable,
                'kategori' => $dataset['presentation_category'] ?? 'LAINNYA',
                'canonical_domain' => $dataset['canonical_domain'] ?? null,
                'dataset_type' => $dataset['dataset_type'] ?? null,
                'structure_type' => $dataset['structure_type'] ?? null,
                'temporal_type' => $dataset['temporal_type'] ?? null,
                'temporal_field' => $dataset['temporal_field'] ?? null,
                'period_options' => $periodOptions,
                'indicators' => $dataset['indicators'] ?? [],
                'dimension_fields' => $dataset['dimension_fields'] ?? [],
                'import_columns' => $editableCols,
                'import_columns_meta' => $editableColsMeta,
                'jumlah_data' => $jumlahData,
                'pembaruan_terakhir' => $pembaruanTerakhir,
                'status' => $status,
                'etl_supported' => true,
                'reason' => $reason,
            ];
        })->values();

        return response()->json([
            'active_publication_run_id' => $activeRunId,
            'summary' => [
                'total_datasets' => $catalog->count(),
                'ready_datasets' => $catalog->where('status', 'READY')->count(),
                'no_data_datasets' => $catalog->where('status', 'NO_DATA')->count(),
                'total_fact_rows' => $catalog->sum('jumlah_data'),
            ],
            'data' => $catalog,
        ]);
    }
}
