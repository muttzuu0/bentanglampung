<?php

namespace App\Http\Controllers\Api\Operator;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\System\DataSubmission;

class OperatorSubmissionController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $query = DataSubmission::with(['submitter'])
            ->where('submitter_id', $user->id);

        if ($request->has('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->has('dataset')) {
            $query->where('dataset', $request->query('dataset'));
        }

        $submissions = $query->orderBy('submitted_at', 'desc')
            ->paginate($request->query('per_page', 15));

        return response()->json($submissions);
    }

    public function show(Request $request, $id)
    {
        $user = $request->user();

        $submission = DataSubmission::with(['submitter', 'records'])
            ->where('submitter_id', $user->id)
            ->findOrFail($id);

        return response()->json($submission);
    }
}
