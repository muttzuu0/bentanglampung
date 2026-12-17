<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\System\DataSubmission;

class AdminSubmissionController extends Controller
{

    public function index(Request $request)
    {
        $query = DataSubmission::with(['submitter', 'approver', 'rejector']);

        if ($request->filled('q')) {
            $q = $request->input('q');
            $query->where(function ($qBuilder) use ($q) {
                $qBuilder->where('id', 'like', "%{$q}%")
                         ->orWhere('source_filename', 'like', "%{$q}%");
            });
        }

        if ($request->filled('dataset')) {
            $query->where('dataset_identifier', $request->input('dataset'));
        }

        if ($request->filled('kabupaten')) {
            $query->where('kabupaten_id', $request->input('kabupaten'));
        }

        if ($request->filled('periode')) {
            $query->where('periode', $request->input('periode'));
        }

        if ($request->filled('operator')) {
            $query->where('submitted_by', $request->input('operator'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('submitted_at', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('submitted_at', '<=', $request->input('date_to'));
        }

        $query->orderBy('submitted_at', 'desc');

        $submissions = $query->paginate($request->input('per_page', 15));

        return response()->json($submissions);
    }

    public function summary()
    {
        $total = DataSubmission::count();
        $pending = DataSubmission::where('status', 'READY_FOR_REVIEW')->count();
        $approved = DataSubmission::where('status', 'APPROVED_AND_PUBLISHED')->count();
        $rejected = DataSubmission::where('status', 'REJECTED')->count();

        return response()->json([
            'total' => $total,
            'pending' => $pending,
            'approved' => $approved,
            'rejected' => $rejected,
        ]);
    }

    public function show($id)
    {
        $submission = DataSubmission::with(['submitter', 'approver', 'rejector'])->findOrFail($id);

        return response()->json($submission);
    }

    public function records(Request $request, $id)
    {
        $submission = DataSubmission::findOrFail($id);

        $records = $submission->records()->paginate($request->input('per_page', 15));

        return response()->json($records);
    }
}
