<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\System\DataSubmission;
use App\Services\Publishing\DatasetPublisherRegistry;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ApprovalController extends Controller
{
    protected DatasetPublisherRegistry $registry;

    public function __construct(DatasetPublisherRegistry $registry)
    {
        $this->registry = $registry;
    }

    public function index(Request $request)
    {
        $submissions = DataSubmission::with(['submitter'])
            ->orderBy('submitted_at', 'desc')
            ->paginate($request->get('per_page', 15));

        return response()->json($submissions);
    }

    public function show($id)
    {
        $submission = DataSubmission::with(['submitter', 'approver', 'rejector'])->findOrFail($id);

        return response()->json($submission);
    }

    public function preview($id)
    {
        $submission = DataSubmission::findOrFail($id);

        try {
            $publisher = $this->registry->getPublisher($submission->dataset_identifier);
            if (!$publisher) {
                return response()->json(['error' => 'Publisher not implemented for ' . $submission->dataset_identifier], 501);
            }
            $records = $submission->records;

            $preview = $publisher->generatePreview($submission);

            return response()->json([
                'submission' => [
                    'id' => $submission->id,
                    'dataset' => $submission->dataset_identifier,
                    'periode' => $submission->periode,
                    'submitted_at' => $submission->submitted_at,
                    'status' => $submission->status,
                ],
                'preview' => $preview,
            ]);
        } catch (\Exception $e) {
            \Log::error('[Approval] Preview generation failed', [
                'submission_id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'error' => config('app.debug')
                    ? 'Failed to generate preview: ' . $e->getMessage()
                    : 'Gagal menghasilkan pratinjau pengajuan data.',
            ], 400);
        }
    }

    public function approve(Request $request, $id)
    {
        try {
            $result = DB::transaction(function () use ($id, $request) {

                $submission = DataSubmission::lockForUpdate()->findOrFail($id);

                if ($submission->status !== 'READY_FOR_REVIEW') {
                    abort(409, 'Conflict: Submission is not in READY_FOR_REVIEW status. Current status: ' . $submission->status);
                }

                $publisher = $this->registry->getPublisher($submission->dataset_identifier);
                if (!$publisher) {
                    abort(501, 'Publisher not implemented for ' . $submission->dataset_identifier);
                }

                $publisher->publish($submission);

                $submission->status = 'APPROVED_AND_PUBLISHED';
                $submission->approved_by = $request->user()->id;
                $submission->approved_at = now();
                $submission->save();

                DB::table('system.audit_logs')->insert([
                    'user_id' => $request->user()->id,
                    'event' => 'APPROVE_SUBMISSION',
                    'target_type' => 'DataSubmission',
                    'target_id' => $submission->id,
                    'old_values' => json_encode(['status' => 'READY_FOR_REVIEW']),
                    'new_values' => json_encode(['status' => 'APPROVED_AND_PUBLISHED']),
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                return $submission;
            });

            return response()->json([
                'message' => 'Submission approved and published successfully',
                'data' => $result
            ]);
        } catch (\Exception $e) {
            Log::error('Approval failed: ' . $e->getMessage());

            if ($e instanceof \Symfony\Component\HttpKernel\Exception\HttpException ||
                $e instanceof \Illuminate\Database\Eloquent\ModelNotFoundException) {
                throw $e;
            }

            return response()->json([
                'message' => 'Failed to publish submission',
                'error' => 'An internal error occurred during publishing.'
            ], 500);
        }
    }

    public function reject(Request $request, $id)
    {
        $request->validate([
            'rejection_reason' => 'required|string|max:1000'
        ]);

        $result = DB::transaction(function () use ($id, $request) {
            $submission = DataSubmission::lockForUpdate()->findOrFail($id);

            if ($submission->status !== 'READY_FOR_REVIEW') {
                abort(409, 'Conflict: Submission is not in READY_FOR_REVIEW status.');
            }

            $submission->status = 'REJECTED';
            $submission->rejected_by = $request->user()->id;
            $submission->rejected_at = now();
            $submission->rejection_reason = $request->input('rejection_reason');
            $submission->save();

            DB::table('system.audit_logs')->insert([
                'user_id' => $request->user()->id,
                'event' => 'REJECT_SUBMISSION',
                'target_type' => 'DataSubmission',
                'target_id' => $submission->id,
                'old_values' => json_encode(['status' => 'READY_FOR_REVIEW']),
                'new_values' => json_encode(['status' => 'REJECTED', 'rejection_reason' => $submission->rejection_reason]),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return $submission;
        });

        return response()->json([
            'message' => 'Submission rejected',
            'data' => $result
        ]);
    }
}
