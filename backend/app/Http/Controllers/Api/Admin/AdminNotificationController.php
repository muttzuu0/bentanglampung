<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\System\AuditLog;
use App\Services\CanonicalQuery\CanonicalDatasetRegistryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;

class AdminNotificationController extends Controller
{

    private const IMPORTANT_EVENTS = [
        'dataset_imported_and_published',
        'dataset_row_created',
        'dataset_row_updated',
        'dataset_row_deleted',
        'login_failed',
        'login_failed_rbac',
        'password_changed',
        'mfa_email_verified',
        'contact_replied',
    ];

    public function index(CanonicalDatasetRegistryService $canonicalRegistry): JsonResponse
    {
        $unreadContactsCount = 0;
        $unreadContacts = [];

        if (Schema::hasTable('contact_messages')) {
            $unreadContactsCount = ContactMessage::where('status', 'new')->count();
            $unreadContacts = ContactMessage::query()
                ->where('status', 'new')
                ->select(['id', 'name', 'email', 'subject', 'message', 'created_at'])
                ->latest()
                ->limit(6)
                ->get()
                ->map(static fn ($m) => [
                    'id' => $m->id,
                    'name' => $m->name,
                    'email' => $m->email,
                    'subject' => $m->subject ?: 'Pertanyaan Publik',
                    'excerpt' => mb_strimwidth((string) $m->message, 0, 90, '...'),
                    'created_at' => $m->created_at?->toISOString(),
                ])
                ->all();
        }

        $recentEvents = AuditLog::with('user:id,nama_lengkap')
            ->whereIn('event', self::IMPORTANT_EVENTS)
            ->orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(static fn ($log) => [
                'id' => $log->id,
                'event' => $log->event,
                'actor' => $log->user?->nama_lengkap ?? 'Sistem',
                'target' => $log->target_id ?: $log->target_type,
                'created_at' => $log->created_at?->toISOString(),
            ])
            ->all();

        $datasetReady = 0;
        $datasetTotal = 0;
        try {
            $datasets = $canonicalRegistry->getPublicDatasets();
            $datasetTotal = count($datasets);
            foreach ($datasets as $ds) {
                if ((int) ($ds['canonical_fact_rows'] ?? 0) > 0) {
                    $datasetReady++;
                }
            }
        } catch (\Throwable) {

        }

        return response()->json([
            'unread_contacts_count' => $unreadContactsCount,
            'unread_contacts' => $unreadContacts,
            'recent_events' => $recentEvents,
            'sync_status' => [
                'dataset_ready' => $datasetReady,
                'dataset_total' => $datasetTotal,
            ],
        ]);
    }
}
