<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\System\AuditLog;
use App\Models\System\DataSubmission;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use App\Services\Publishing\DatasetPublisherRegistry;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class AdminDashboardController extends Controller
{
    public function index(
        DatasetPublisherRegistry $registry,
        CanonicalDatasetRegistryService $canonicalRegistry
    ) {
        $activeRunId = null;
        $totalDatasets = 0;
        $readyDatasets = 0;
        $totalFactRows = 0;
        $totalIndicators = 0;

        try {
            $activeRunId = $canonicalRegistry->getActivePublicationRunId();
            $publicDatasets = $canonicalRegistry->getPublicDatasets();
            $totalDatasets = count($publicDatasets);

            foreach ($publicDatasets as $ds) {
                $factRows = (int) ($ds['canonical_fact_rows'] ?? 0);
                $totalFactRows += $factRows;
                if ($factRows > 0) {
                    $readyDatasets++;
                }

                $sourceIndicators = array_filter(
                    $ds['indicators'] ?? [],
                    static fn (array $ind): bool => ($ind['indicator_origin'] ?? 'source') !== 'derived'
                );
                $totalIndicators += count($sourceIndicators);
            }
        } catch (\Throwable $e) {

            $registries = DB::table('system.dataset_registries')
                ->whereNotNull('canonical_target_table')
                ->get();
            $totalDatasets = $registries->count();
            foreach ($registries as $reg) {
                try {
                    $table = "{$reg->target_schema}.{$reg->target_table}";
                    if (Schema::hasTable($table)) {
                        $count = DB::table($table)->count();
                        $totalFactRows += $count;
                        if ($count > 0) {
                            $readyDatasets++;
                        }
                    }
                } catch (\Throwable) {

                }
            }
        }

        $blockedDatasets = max(0, $totalDatasets - $readyDatasets);

        $chartData = collect(range(6, 0))->map(function ($daysAgo) {
            $date = now()->subDays($daysAgo);

            return [
                'day' => $date->format('D'),
                'date' => $date->toDateString(),
                'value' => AuditLog::whereDate('created_at', $date->toDateString())->count(),
            ];
        })->values();

        $unreadContacts = Schema::hasTable('contact_messages')
            ? ContactMessage::where('status', 'new')->count()
            : 0;
        $totalContacts = Schema::hasTable('contact_messages')
            ? ContactMessage::count()
            : 0;

        $kpi = [
            'total_kabupaten' => DB::table('master_data.kabupaten')->where('aktif', true)->count(),
            'total_kecamatan' => DB::table('master_data.kecamatan')->where('aktif', true)->count(),
            'total_desa' => DB::table('master_data.desa')->where('aktif', true)->count(),
            'dataset_total' => $totalDatasets,
            'dataset_ready' => $readyDatasets,
            'dataset_blocked' => $blockedDatasets,
            'total_fact_rows' => $totalFactRows,
            'total_indicators' => $totalIndicators,
            'submission_ready' => DataSubmission::where('status', 'READY_FOR_REVIEW')->count(),
            'submission_approved' => DataSubmission::where('status', 'APPROVED_AND_PUBLISHED')->count(),
            'submission_rejected' => DataSubmission::where('status', 'REJECTED')->count(),
            'unread_contacts' => $unreadContacts,
            'total_contacts' => $totalContacts,
            'total_audit_logs' => AuditLog::count(),
        ];

        $recentSubmissions = DataSubmission::with(['submitter:id,nama_lengkap,username'])
            ->orderBy('submitted_at', 'desc')
            ->limit(5)
            ->get();

        $recentActivities = AuditLog::with(['user:id,nama_lengkap,username'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        $recentContacts = Schema::hasTable('contact_messages')
            ? ContactMessage::query()
                ->select(['id', 'name', 'email', 'subject', 'status', 'created_at'])
                ->latest()
                ->limit(5)
                ->get()
            : [];

        return response()->json([
            'active_publication_run_id' => $activeRunId,
            'kpi' => $kpi,
            'chart_data' => $chartData,
            'recent_submissions' => $recentSubmissions,
            'recent_activities' => $recentActivities,
            'recent_contacts' => $recentContacts,
            'priority_zones' => null,
        ]);
    }

    public function dataReadiness(
        DatasetPublisherRegistry $registry,
        CanonicalDatasetRegistryService $canonicalRegistry
    ) {
        $statusMap = [];

        try {
            $publicDatasets = $canonicalRegistry->getPublicDatasets();
            foreach ($publicDatasets as $ds) {
                $statusMap[$ds['dataset_key']] = ((int) ($ds['canonical_fact_rows'] ?? 0)) > 0 ? 'READY' : 'NO_DATA';
            }
        } catch (\Throwable) {
            $registries = DB::table('system.dataset_registries')->get();
            foreach ($registries as $reg) {
                $architecturalStatus = $registry->getStatus($reg->dataset_key);
                $hasData = false;
                $table = "{$reg->target_schema}.{$reg->target_table}";
                if (!empty($reg->target_table) && Schema::hasTable($table)) {
                    try {
                        $hasData = DB::table($table)->count() > 0;
                    } catch (\Throwable) {
                    }
                }

                $statusMap[$reg->dataset_key] = $hasData
                    ? 'READY'
                    : ($architecturalStatus->value === 'READY' ? 'NO_DATA' : 'BLOCKED');
            }
        }

        return response()->json([
            'datasets' => $statusMap,
        ]);
    }
}
