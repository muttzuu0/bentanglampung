<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MfaChallenge extends Model
{
    protected $table = 'system.mfa_challenges';

    protected $fillable = [
        'user_id',
        'method',
        'otp_hash',
        'expires_at',
        'attempts',
        'max_attempts',
        'cooldown_until',
        'resend_count',
        'consumed_at',
        'ip_address',
    ];

    protected function casts(): array
    {
        return [
            'expires_at'    => 'datetime',
            'cooldown_until' => 'datetime',
            'consumed_at'   => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function isValid(): bool
    {
        return is_null($this->consumed_at)
            && $this->expires_at->isFuture()
            && $this->attempts < $this->max_attempts;
    }

    public function consume(): void
    {
        $this->consumed_at = now();
        $this->save();
    }

    public function incrementAttempts(): void
    {
        $this->increment('attempts');
    }
}
