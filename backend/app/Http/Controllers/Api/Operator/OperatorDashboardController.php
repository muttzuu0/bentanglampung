<?php

namespace App\Http\Controllers\Api\Operator;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\System\DataSubmission;
use Illuminate\Support\Facades\DB;
use App\Services\Publishing\DatasetPublisherRegistry;
use App\Enums\DatasetReadiness;

class OperatorDashboardController extends Controller
{
    public function index(Request $request, DatasetPublisherRegistry $registry)
    {
        $user = $request->user();

        $kabupatenIds = $user->operatorScopes()
            ->where('scope_type', 'KABUPATEN')
            ->pluck('kabupaten_id');

        $totalDesaInScope = 0;
        if ($kabupatenIds->isNotEmpty()) {
            $kecamatanIds = DB::table('master_data.kecamatan')
                ->whereIn('kabupaten_id', $kabupatenIds)
                ->pluck('id');

            if ($kecamatanIds->isNotEmpty()) {
                $totalDesaInScope = DB::table('master_data.desa')
                    ->whereIn('kecamatan_id', $kecamatanIds)
                    ->count();
            }
        }

        $datasetStatuses = $registry->getAllStatuses();
        $readyDatasets = count(array_filter($datasetStatuses, fn($s) => $s === DatasetReadiness::READY));

        $mySubmissionsCount = DataSubmission::where('submitter_id', $user->id)->count();
        $myReadyCount = DataSubmission::where('submitter_id', $user->id)->where('status', 'READY_FOR_REVIEW')->count();
        $myApprovedCount = DataSubmission::where('submitter_id', $user->id)->where('status', 'APPROVED_AND_PUBLISHED')->count();
        $myRejectedCount = DataSubmission::where('submitter_id', $user->id)->where('status', 'REJECTED')->count();

        $kpi = [
            'total_desa_in_scope' => $totalDesaInScope,
            'dataset_ready' => $readyDatasets,
            'submission_total' => $mySubmissionsCount,
            'submission_ready_for_review' => $myReadyCount,
            'submission_approved' => $myApprovedCount,
            'submission_rejected' => $myRejectedCount,
        ];

        return response()->json([
            'kpi' => $kpi,
            'scopes' => $kabupatenIds
        ]);
    }
}
