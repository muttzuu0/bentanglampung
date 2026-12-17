<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\System\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuditLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = AuditLog::with('user:id,nama_lengkap,username');

        if ($request->filled('event')) {
            $query->where('event', $request->query('event'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->query('user_id'));
        }

        if ($request->filled('target_type')) {
            $query->where('target_type', 'ILIKE', '%' . $request->query('target_type') . '%');
        }

        if ($request->filled('target_id')) {
            $query->where('target_id', 'ILIKE', '%' . $request->query('target_id') . '%');
        }

        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->query('start_date'));
        }

        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->query('end_date'));
        }

        $sortField = $request->query('sort_by', 'created_at');
        $sortOrder = $request->query('sort_order', 'desc');

        $allowedSorts = ['created_at', 'event', 'user_id'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortOrder === 'asc' ? 'asc' : 'desc');
        }

        $logs = $query->paginate(min((int) $request->query('per_page', 15), 100));

        return response()->json($logs);
    }

    public function destroy(AuditLog $auditLog): JsonResponse
    {
        $auditLog->delete();

        return response()->json(['success' => true, 'message' => 'Log audit berhasil dihapus.']);
    }

    public function clearAll(Request $request): JsonResponse
    {
        $query = AuditLog::query();

        if ($request->filled('event')) {
            $query->where('event', $request->input('event'));
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }
        if ($request->filled('target_type')) {
            $query->where('target_type', 'ILIKE', '%' . $request->input('target_type') . '%');
        }
        if ($request->filled('target_id')) {
            $query->where('target_id', 'ILIKE', '%' . $request->input('target_id') . '%');
        }
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->input('start_date'));
        }
        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->input('end_date'));
        }

        $deleted = $query->delete();

        return response()->json([
            'success' => true,
            'deleted_count' => $deleted,
            'message' => $deleted > 0
                ? "{$deleted} catatan log audit berhasil dibersihkan."
                : 'Tidak ada catatan log audit yang dihapus.',
        ]);
    }
}
