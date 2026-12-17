<?php

namespace App\Services\System;

use App\Models\System\AuditLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Request as RequestFacade;
use Illuminate\Support\Arr;

class AuditLogService
{

    protected array $redactedFields = [
        'password',
        'password_confirmation',
        'current_password',
        'two_factor_secret',
        'remember_token',
        'csrf_token',
        'session_id',
        'verification_token',
        'reset_token',
        'token',
        'access_token',
    ];

    public function log(
        string $event,
        ?int $userId = null,
        ?string $targetType = null,
        ?string $targetId = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?Request $request = null
    ): AuditLog {
        $req = $request ?? RequestFacade::instance();

        return AuditLog::create([
            'user_id' => $userId,
            'event' => $event,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'old_values' => $oldValues ? $this->sanitize($oldValues) : null,
            'new_values' => $newValues ? $this->sanitize($newValues) : null,
            'ip_address' => $req->ip(),
            'user_agent' => $req->userAgent(),
        ]);
    }

    protected function sanitize(array $data): array
    {
        $sanitized = $data;

        foreach ($this->redactedFields as $field) {
            if (Arr::has($sanitized, $field)) {
                Arr::set($sanitized, $field, '[REDACTED]');
            }
        }

        return $sanitized;
    }
}
