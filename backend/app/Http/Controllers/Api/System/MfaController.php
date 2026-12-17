<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Mail\System\MfaOtpMail;
use App\Models\System\MfaChallenge;
use App\Models\System\TrustedDevice;
use App\Models\System\User;
use App\Services\System\AuditLogService;
use App\Services\System\AuthService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Session;
use Illuminate\Validation\ValidationException;

class MfaController extends Controller
{
    use ApiResponse;

    private const OTP_DIGITS        = 6;
    private const OTP_LIFETIME_MIN  = 5;
    private const OTP_MAX_ATTEMPTS  = 5;
    private const OTP_RESEND_MAX    = 3;
    private const OTP_COOLDOWN_SEC  = 60;

    public function __construct(
        private readonly AuthService    $auth,
        private readonly AuditLogService $auditLog,
    ) {}

    public function requestEmailOtp(Request $request): JsonResponse
    {

        $user = $this->resolveIntermediateUser();

        if (empty($user->email) || is_null($user->email_verified_at)) {
            return $this->errorResponse(
                'Email belum diverifikasi. Email OTP hanya tersedia untuk akun dengan email terverifikasi.',
                null,
                403
            );
        }

        $targetEmail = strtolower(trim($user->email));
        $userKey = 'mfa-email_otp-user:' . $user->id . ':' . hash('sha256', $targetEmail);
        if (RateLimiter::tooManyAttempts($userKey, 5)) {
            $seconds = RateLimiter::availableIn($userKey);
            return $this->errorResponse(
                'Permintaan kode terlalu sering. Silakan coba lagi dalam ' . ceil($seconds / 60) . ' menit.',
                null,
                429
            );
        }

        $ipKey = 'mfa-otp-ip:' . hash('sha256', $request->ip());
        if (RateLimiter::tooManyAttempts($ipKey, 10)) {
            return $this->errorResponse(
                'Permintaan kode terlalu sering. Silakan coba lagi nanti.',
                null,
                429
            );
        }

        $existing = MfaChallenge::where('user_id', $user->id)
            ->where('method', 'email_otp')
            ->whereNull('consumed_at')
            ->latest()
            ->first();

        if ($existing) {

            if ($existing->resend_count >= self::OTP_RESEND_MAX) {
                return $this->errorResponse(
                    'Batas pengiriman ulang tercapai. Silakan tunggu kode sebelumnya kedaluwarsa atau hubungi administrator.',
                    null,
                    429
                );
            }

            if ($existing->cooldown_until && $existing->cooldown_until->isFuture()) {
                $remainingSeconds = (int) now()->diffInSeconds($existing->cooldown_until, false);
                if ($remainingSeconds > 0) {
                    return $this->errorResponse(
                        'Silakan tunggu ' . $remainingSeconds . ' detik sebelum meminta kode baru.',
                        null,
                        429
                    );
                }
            }

            $existing->consumed_at = now();
            $existing->save();
        }

        $otp = $this->generateSecureOtp();

        $challenge = MfaChallenge::create([
            'user_id'      => $user->id,
            'method'       => 'email_otp',
            'otp_hash'     => Hash::make($otp),
            'expires_at'   => now()->addMinutes(self::OTP_LIFETIME_MIN),
            'attempts'     => 0,
            'max_attempts' => self::OTP_MAX_ATTEMPTS,
            'cooldown_until' => now()->addSeconds(self::OTP_COOLDOWN_SEC),
            'resend_count' => $existing ? ($existing->resend_count + 1) : 0,
            'ip_address'   => $request->ip(),
        ]);

        RateLimiter::hit($userKey, 900);
        RateLimiter::hit($ipKey, 900);

        try {
            Mail::to($user->email)->send(new MfaOtpMail(
                otp:         $otp,
                userName:    $user->nama_lengkap,
                ipAddress:   $request->ip(),
                requestedAt: now()->format('d M Y, H:i:s T'),
            ));
        } catch (\Exception $e) {

            Log::error('[MFA] Email OTP send failed', [
                'challenge_id' => $challenge->id,
                'user_id'      => $user->id,
                'error'        => $e->getMessage(),
            ]);

            $challenge->delete();

            return $this->errorResponse(
                'Kode verifikasi belum dapat dikirim. Silakan coba lagi.',
                null,
                503
            );
        }

        $this->auditLog->log(
            'mfa_email_otp_requested',
            $user->id,
            'system.users',
            (string) $user->id,
            null,
            ['challenge_id' => $challenge->id],
            $request
        );

        return $this->successResponse('Kode verifikasi telah dikirim.', [
            'masked_email'     => $this->maskEmail($user->email),
            'cooldown_seconds' => self::OTP_COOLDOWN_SEC,
            'expires_in'       => self::OTP_LIFETIME_MIN * 60,
        ]);
    }

    public function verifyEmailOtp(Request $request): JsonResponse
    {
        $request->validate([
            'otp'          => 'required|string|digits:6',
            'trust_device' => 'boolean',
        ]);

        $otp = $request->input('otp');

        $user = $this->resolveIntermediateUser();

        $challenge = MfaChallenge::where('user_id', $user->id)
            ->where('method', 'email_otp')
            ->whereNull('consumed_at')
            ->latest()
            ->first();

        $genericError = 'Kode verifikasi tidak valid atau sudah kedaluwarsa.';

        if (!$challenge || !$challenge->isValid()) {
            return $this->errorResponse($genericError, null, 422);
        }

        $isValid = Hash::check($otp, $challenge->otp_hash);

        if (!$isValid) {
            $challenge->incrementAttempts();
            $this->auditLog->log(
                'mfa_email_otp_failed',
                $user->id,
                'system.users',
                (string) $user->id,
                null,
                ['challenge_id' => $challenge->id, 'attempts' => $challenge->fresh()->attempts],
                $request
            );
            return $this->errorResponse($genericError, null, 422);
        }

        $challenge->consume();

        $this->auditLog->log(
            'mfa_email_otp_success',
            $user->id,
            'system.users',
            (string) $user->id,
            null,
            ['challenge_id' => $challenge->id],
            $request
        );

        $loginResponse = $this->auth->finalizeLoginPublic($user, false, $request);

        $trustDevice = $request->boolean('trust_device');
        if ($trustDevice) {
            $token = $this->auth->registerTrustedDevice($user, $request);
            $loginResponse['trusted_device_token'] = $token;
        }

        $response = $this->successResponse('Login berhasil.', $loginResponse, 200);

        if (isset($loginResponse['trusted_device_token'])) {
            $response->cookie(
                'trusted_device',
                $loginResponse['trusted_device_token'],
                43200,
                '/',
                config('session.domain'),
                (bool) config('session.secure', false),
                true,
                false,
                config('session.same_site', 'lax')
            );
        }

        return $response;
    }

    public function requestEmailVerification(Request $request): JsonResponse
    {

        $user = $request->user();
        $validated = $request->validate([
            'email' => ['required', 'email:rfc', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));
        $emailTaken = User::whereRaw('LOWER(email) = ?', [$email])
            ->whereKeyNot($user->id)
            ->exists();
        if ($emailTaken) {
            return $this->errorResponse('Email tersebut sudah digunakan oleh akun lain.', null, 422);
        }
        $rateKey = 'mfa-email_setup-user:' . $user->id . ':' . hash('sha256', $email);
        if (RateLimiter::tooManyAttempts($rateKey, 3)) {
            return $this->errorResponse(
                'Permintaan verifikasi terlalu sering. Silakan coba lagi dalam ' . ceil(RateLimiter::availableIn($rateKey) / 60) . ' menit.',
                null,
                429
            );
        }

        $existing = MfaChallenge::where('user_id', $user->id)
            ->where('method', 'email_setup')
            ->whereNull('consumed_at')
            ->latest()
            ->first();

        if ($existing?->cooldown_until?->isFuture()) {
            return $this->errorResponse(
                'Silakan tunggu ' . now()->diffInSeconds($existing->cooldown_until) . ' detik sebelum meminta kode baru.',
                null,
                429
            );
        }

        if ($existing) {
            if ($existing->resend_count >= self::OTP_RESEND_MAX) {
                return $this->errorResponse('Batas pengiriman ulang tercapai. Silakan coba lagi setelah kode kedaluwarsa.', null, 429);
            }
            $existing->consume();
        }

        $otp = $this->generateSecureOtp();
        $challenge = MfaChallenge::create([
            'user_id' => $user->id,
            'method' => 'email_setup',
            'otp_hash' => Hash::make($otp),
            'expires_at' => now()->addMinutes(self::OTP_LIFETIME_MIN),
            'max_attempts' => self::OTP_MAX_ATTEMPTS,
            'cooldown_until' => now()->addSeconds(self::OTP_COOLDOWN_SEC),
            'resend_count' => $existing ? $existing->resend_count + 1 : 0,
            'ip_address' => $request->ip(),
        ]);

        try {
            Mail::to($email)->send(new MfaOtpMail(
                otp: $otp,
                userName: $user->nama_lengkap,
                ipAddress: $request->ip(),
                requestedAt: now()->format('d M Y, H:i:s T'),
            ));
        } catch (\Throwable $e) {
            Log::error('[MFA] Email verification send failed', [
                'challenge_id' => $challenge->id,
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);
            $challenge->delete();

            return $this->errorResponse(
                'Kode verifikasi belum dapat dikirim melalui server email. Silakan coba lagi nanti.',
                null,
                503
            );
        }

        Session::put('mfa_email_setup', [
            'challenge_id' => $challenge->id,
            'email' => $email,
        ]);
        RateLimiter::hit($rateKey, 900);

        return $this->successResponse('Kode verifikasi telah dikirim.', [
            'masked_email' => $this->maskEmail($email),
            'cooldown_seconds' => self::OTP_COOLDOWN_SEC,
            'expires_in' => self::OTP_LIFETIME_MIN * 60,
        ]);
    }

    public function verifyEmailVerification(Request $request): JsonResponse
    {
        $request->validate(['otp' => 'required|string|digits:6']);

        $user = $request->user();
        $pending = Session::get('mfa_email_setup');
        $challenge = $pending && isset($pending['challenge_id'])
            ? MfaChallenge::where('id', $pending['challenge_id'])
                ->where('user_id', $user->id)
                ->where('method', 'email_setup')
                ->whereNull('consumed_at')
                ->first()
            : null;

        if (!$challenge || !$challenge->isValid() || empty($pending['email'])) {
            return $this->errorResponse('Kode verifikasi tidak valid atau sudah kedaluwarsa.', null, 422);
        }

        if (!Hash::check($request->input('otp'), $challenge->otp_hash)) {
            $challenge->incrementAttempts();
            return $this->errorResponse('Kode verifikasi tidak valid atau sudah kedaluwarsa.', null, 422);
        }

        $email = strtolower(trim($pending['email']));
        $emailInUse = User::whereRaw('LOWER(email) = ?', [$email])->whereKeyNot($user->id)->exists();
        if ($emailInUse) {
            $challenge->consume();
            Session::forget('mfa_email_setup');
            return $this->errorResponse('Email tersebut sudah digunakan akun lain.', null, 422);
        }

        $challenge->consume();
        $user->forceFill([
            'email' => $email,
            'email_verified_at' => now(),
        ])->save();
        Session::forget('mfa_email_setup');

        $this->auditLog->log(
            'mfa_email_verified',
            $user->id,
            'system.users',
            (string) $user->id,
            null,
            ['email_domain' => substr(strrchr($email, '@'), 1)],
            $request
        );

        return $this->successResponse('Email MFA berhasil diverifikasi.', [
            'masked_email' => $this->maskEmail($email),
            'email_verified_at' => $user->email_verified_at?->toISOString(),
        ]);
    }

    public function listTrustedDevices(Request $request): JsonResponse
    {

        $user = $request->user();

        $devices = TrustedDevice::where('user_id', $user->id)
            ->where('expires_at', '>', now())
            ->orderByDesc('last_used_at')
            ->get()
            ->map(fn ($d) => [
                'id'           => $d->id,
                'device_label' => $d->device_label ?? 'Perangkat tidak dikenal',
                'ip_address'   => $d->ip_address,
                'last_used_at' => $d->last_used_at?->toIso8601String(),
                'expires_at'   => $d->expires_at->toIso8601String(),
                'created_at'   => $d->created_at->toIso8601String(),
            ]);

        return $this->successResponse('Daftar perangkat tepercaya.', ['devices' => $devices]);
    }

    public function revokeTrustedDevice(Request $request, int $id): JsonResponse
    {

        $user = $request->user();

        $device = TrustedDevice::where('user_id', $user->id)->findOrFail($id);
        $device->delete();

        $this->auditLog->log(
            'trusted_device_revoked',
            $user->id,
            'system.trusted_devices',
            (string) $id,
            null,
            null,
            $request
        );

        return $this->successResponse('Perangkat tepercaya berhasil dicabut.');
    }

    public function revokeAllTrustedDevices(Request $request): JsonResponse
    {

        $user = $request->user();

        $count = TrustedDevice::where('user_id', $user->id)->delete();

        $this->auditLog->log(
            'trusted_devices_revoked_all',
            $user->id,
            'system.trusted_devices',
            (string) $user->id,
            null,
            ['revoked_count' => $count],
            $request
        );

        return $this->successResponse("$count perangkat tepercaya berhasil dicabut.");
    }

    private function resolveIntermediateUser(): User
    {
        $intermediate = Session::get('auth_intermediate');

        if (!$intermediate || empty($intermediate['user_id']) || ($intermediate['state'] ?? null) !== 'requires_2fa_verification') {
            throw ValidationException::withMessages([
                'otp' => ['Sesi Anda telah berakhir. Silakan masuk kembali.'],
            ]);
        }

        $user = User::with('roles')->find($intermediate['user_id']);
        if (
            !$user
            || !$user->is_active
            || $user->status !== User::STATUS_ACTIVE
            || $user->require_password_change
            || !$user->roles->whereIn('kode', ['SUPER_ADMIN', 'ADMIN'])->isNotEmpty()
        ) {
            Session::forget('auth_intermediate');
            throw ValidationException::withMessages([
                'otp' => ['Sesi autentikasi tidak valid. Silakan masuk kembali.'],
            ]);
        }

        return $user;
    }

    private function generateSecureOtp(): string
    {
        $min = (int) str_pad('1', self::OTP_DIGITS, '0');
        $max = (int) str_pad('9', self::OTP_DIGITS, '9');
        return (string) random_int($min, $max);
    }

    private function maskEmail(string $email): string
    {
        [$local, $domain] = explode('@', $email, 2);
        $visible = substr($local, 0, 1);
        $masked  = $visible . str_repeat('*', max(1, strlen($local) - 1));
        return $masked . '@' . $domain;
    }
}
