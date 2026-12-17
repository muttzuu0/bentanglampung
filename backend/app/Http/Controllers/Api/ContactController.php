<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\ContactRepliedMail;
use App\Models\ContactMessage;
use App\Services\System\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class ContactController extends Controller
{
    public function __construct(
        private readonly AuditLogService $auditLog,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email:rfc', 'max:255'],
            'subject' => ['nullable', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $contactMessage = ContactMessage::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'subject' => isset($validated['subject']) && trim((string) $validated['subject']) !== ''
                ? trim((string) $validated['subject'])
                : 'Pertanyaan Umum',
            'message' => trim($validated['message']),
            'status' => 'new',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pesan Anda telah diterima oleh admin BENTANG Lampung.',
            'data' => $contactMessage,
        ], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $messages = ContactMessage::query()
            ->with('replier:id,nama_lengkap')
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))
            ->when($request->filled('q'), function ($query) use ($request) {
                $q = '%' . trim((string) $request->query('q')) . '%';
                $query->where(function ($sub) use ($q) {
                    $sub->where('name', 'ILIKE', $q)
                        ->orWhere('email', 'ILIKE', $q)
                        ->orWhere('subject', 'ILIKE', $q)
                        ->orWhere('message', 'ILIKE', $q);
                });
            })
            ->latest()
            ->paginate(min($request->integer('per_page', 50), 100));

        return response()->json(['data' => $messages]);
    }

    public function update(Request $request, ContactMessage $contact): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'required', 'in:new,read,replied,archived'],
            'reply' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ]);

        $sendEmail = array_key_exists('reply', $validated) && filled($validated['reply']);

        if ($sendEmail) {
            $validated['status'] = 'replied';
            $validated['replied_by'] = $request->user()->id;
            $validated['replied_at'] = now();
        }

        $contact->update($validated);

        $emailSent = false;
        if ($sendEmail) {
            try {
                Mail::to($contact->email)->send(new ContactRepliedMail($contact));
                $emailSent = true;
            } catch (\Throwable $e) {
                \Log::error('Gagal kirim email balasan contact', [
                    'contact_id' => $contact->id,
                    'error' => $e->getMessage(),
                ]);
            }

            $this->auditLog->log(
                'contact_replied',
                $request->user()?->id,
                'contact_messages',
                (string) $contact->id,
                null,
                ['recipient' => $contact->email, 'subject' => $contact->subject, 'email_sent' => $emailSent],
                $request
            );
        }

        return response()->json([
            'success' => true,
            'email_sent' => $emailSent,
            'message' => $sendEmail
                ? ($emailSent ? 'Balasan berhasil disimpan dan dikirim ke email pengirim.' : 'Balasan tersimpan (pengiriman email tertunda).')
                : 'Status pesan diperbarui.',
            'data' => $contact->fresh('replier:id,nama_lengkap'),
        ]);
    }

    public function markAllRead(): JsonResponse
    {
        $updated = ContactMessage::where('status', 'new')->update(['status' => 'read']);

        return response()->json([
            'success' => true,
            'updated_count' => $updated,
            'message' => $updated > 0 ? "{$updated} pesan ditandai sudah dibaca." : 'Semua pesan sudah dibaca.',
        ]);
    }

    public function destroy(Request $request, ContactMessage $contact): JsonResponse
    {
        $id = (string) $contact->id;
        $sender = $contact->email;
        $contact->delete();

        $this->auditLog->log(
            'contact_deleted',
            $request->user()?->id,
            'contact_messages',
            $id,
            ['email' => $sender],
            null,
            $request
        );

        return response()->json([
            'success' => true,
            'message' => 'Pesan publik berhasil dihapus.',
        ]);
    }
}
