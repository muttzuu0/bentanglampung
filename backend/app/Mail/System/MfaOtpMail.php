<?php

namespace App\Mail\System;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MfaOtpMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly string $otp,
        public readonly string $userName,
        public readonly string $ipAddress,
        public readonly string $requestedAt,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Kode Verifikasi BENTANG Lampung',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.system.mfa-otp',
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
