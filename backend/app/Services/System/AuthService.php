<?php

namespace App\Services\System;

use App\Models\System\User;
use App\Models\System\TrustedDevice;
use App\Repositories\System\AuthRepository;
use App\Repositories\System\LoginLogRepository;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Session;
use Illuminate\Validation\ValidationException;
use PragmaRX\Google2FA\Google2FA;

class AuthService
{
    public function __construct(
        private readonly AuthRepository $users,
        private readonly LoginLogRepository $loginLogs,
        private readonly RbacService $rbac,
        private readonly AuditLogService $auditLog,
    ) {}

    public function login(array $credentials, bool $remember, Request $request): array
    {
        $user = $this->users->findByKodeUser((string) $credentials['kode_user']);

        if (! $user || ! Hash::check((string) $credentials['password'], $user->password)) {
            if ($user) {
                $this->auditLog->log('login_failed', $user->id, 'system.users', (string)$user->id, null, null, $request);
            }
            throw ValidationException::withMessages([
                'kode_user' => ['ID pengguna atau kata sandi tidak sesuai.'],
            ]);
        }

        if ($user->status === User::STATUS_INACTIVE) {
            $this->auditLog->log('login_failed_account_status', $user->id, 'system.users', (string)$user->id, null, ['status' => $user->status], $request);
            throw ValidationException::withMessages([
                'kode_user' => ['Akun Anda tidak aktif. Silakan hubungi administrator.'],
            ]);
        }

        if ($user->status === User::STATUS_SUSPENDED) {
            $this->auditLog->log('login_failed_account_status', $user->id, 'system.users', (string)$user->id, null, ['status' => $user->status], $request);
            throw ValidationException::withMessages([
                'kode_user' => ['Akun Anda sedang ditangguhkan. Silakan hubungi administrator.'],
            ]);
        }

        $loginType = $credentials['login_type'] ?? 'admin';

        if ($loginType !== 'admin') {
            $this->auditLog->log('login_failed_rbac', $user->id, 'system.users', (string)$user->id, null, ['login_type' => $loginType], $request);
            throw ValidationException::withMessages([
                'kode_user' => ['Akses ditolak. Sistem ini hanya menggunakan peran Administrator.'],
            ]);
        }

        if (!$user->roles->whereIn('kode', ['SUPER_ADMIN', 'ADMIN'])->isNotEmpty()) {
            $this->auditLog->log('login_failed_rbac', $user->id, 'system.users', (string)$user->id, null, ['login_type' => 'admin'], $request);
            throw ValidationException::withMessages([
                'kode_user' => ['Akses ditolak. Anda tidak memiliki izin sebagai Administrator.'],
            ]);
        }

        if ($user->status === User::STATUS_PENDING_VERIFICATION) {
            Session::put('auth_intermediate', ['user_id' => $user->id, 'state' => 'requires_email_verification', 'remember' => $remember]);
            return ['state' => 'requires_email_verification', 'message' => 'Email akun Anda belum diverifikasi. Silakan verifikasi email terlebih dahulu.'];
        }

        if ($user->require_password_change) {
            Session::put('auth_intermediate', ['user_id' => $user->id, 'state' => 'requires_password_change', 'remember' => $remember]);
            return ['state' => 'requires_password_change', 'message' => 'Anda harus mengganti kata sandi sebelum melanjutkan.'];
        }

        $deviceToken = $request->cookie('trusted_device');
        if ($deviceToken) {
            $trusted = TrustedDevice::where('user_id', $user->id)
                ->where('device_token', hash('sha256', $deviceToken))
                ->where('expires_at', '>', now())
                ->first();

            if ($trusted) {

                $trusted->last_used_at = now();
                $trusted->save();
                $this->auditLog->log('trusted_device_used', $user->id, 'system.users', (string)$user->id, null, null, $request);
                return $this->finalizeLogin($user, $remember, $request);
            }
        }

        $hasTotp = !empty($user->two_factor_secret) && !empty($user->two_factor_confirmed_at);
        $hasVerifiedEmailMfa = !empty($user->email) && !is_null($user->email_verified_at);

        if (!$hasTotp && !config('auth.enforce_mfa', true)) {
            return $this->finalizeLogin($user, $remember, $request);
        }

        if (!$hasTotp && !$hasVerifiedEmailMfa) {
            $google2fa = new Google2FA();
            $secret = $google2fa->generateSecretKey();

            $qrCodeUrl = $google2fa->getQRCodeUrl(
                config('app.name'),
                $user->email ?? $user->kode_user,
                $secret
            );

            Session::put('auth_intermediate', [
                'user_id' => $user->id,
                'state' => 'requires_2fa_setup',
                'pending_secret' => $secret
            ]);

            return [
                'state' => 'requires_2fa_setup',
                'message' => 'Setup 2FA diperlukan.',
                'qr_code_url' => $qrCodeUrl,
                'secret' => $secret
            ];
        }

        Session::put('auth_intermediate', ['user_id' => $user->id, 'state' => 'requires_2fa_verification']);

        $availableMethods = [];
        if (!empty($user->two_factor_recovery_codes)) {
            $availableMethods[] = 'recovery';
        }
        if ($hasTotp) {
            $availableMethods[] = 'totp';
        }

        $maskedEmail = null;
        if ($hasVerifiedEmailMfa) {
            $availableMethods[] = 'email_otp';
            $maskedEmail = $this->maskEmail($user->email);
        }

        return [
            'state'             => 'requires_2fa_verification',
            'message'           => 'Verifikasi 2FA diperlukan.',
            'available_methods' => $availableMethods,
            'masked_email'      => $maskedEmail,
        ];
    }

    public function verify2fa(string $totp, Request $request): array
    {
        $intermediate = Session::get('auth_intermediate');
        $allowedStates = ['requires_2fa_setup', 'requires_2fa_verification'];
        if (!$intermediate || !isset($intermediate['user_id']) || !in_array($intermediate['state'] ?? null, $allowedStates, true)) {
            throw ValidationException::withMessages(['totp' => ['Sesi Anda telah berakhir. Silakan masuk kembali.']]);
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
            throw ValidationException::withMessages(['totp' => ['Sesi autentikasi tidak valid. Silakan masuk kembali.']]);
        }

        $isSetup = $intermediate['state'] === 'requires_2fa_setup';
        $google2fa = new Google2FA();
        $google2fa->setWindow(1);

        if ($isSetup) {
            $secretToVerify = $intermediate['pending_secret'] ?? null;
            if (!$secretToVerify) {
                throw ValidationException::withMessages(['totp' => ['Sesi Anda telah berakhir. Silakan masuk kembali.']]);
            }

            $valid = $google2fa->verifyKey($secretToVerify, $totp);

            if (!$valid) {
                throw ValidationException::withMessages(['totp' => ['Kode autentikator tidak sesuai. Periksa kode Anda dan coba lagi.']]);
            }

            $recoveryCodes = [];
            $hashedRecoveryCodes = [];
            for ($i = 0; $i < 8; $i++) {
                $code = \Illuminate\Support\Str::random(10);
                $recoveryCodes[] = $code;
                $hashedRecoveryCodes[] = \Illuminate\Support\Facades\Hash::make($code);
            }

            $user->two_factor_secret = $secretToVerify;
            $user->two_factor_confirmed_at = now();
            $user->two_factor_recovery_codes = $hashedRecoveryCodes;
            $user->save();

            $this->auditLog->log('2fa_setup_success', $user->id, 'system.users', (string)$user->id, null, null, $request);

            $trustDevice = $request->boolean('trust_device');
            $loginResponse = $this->finalizeLogin($user, $trustDevice, $request);
            $loginResponse['recovery_codes'] = $recoveryCodes;

            if ($trustDevice) {
                $loginResponse['trusted_device_token'] = $this->registerTrustedDevice($user, $request);
            }

            return $loginResponse;
        }

        $valid = $google2fa->verifyKey($user->two_factor_secret, $totp);

        if (!$valid) {

            $hashedCodes = $user->two_factor_recovery_codes ?? [];
            $usedIndex = -1;

            foreach ($hashedCodes as $index => $hashedCode) {
                if (\Illuminate\Support\Facades\Hash::check($totp, $hashedCode)) {
                    $usedIndex = $index;
                    break;
                }
            }

            if ($usedIndex !== -1) {
                $valid = true;
                unset($hashedCodes[$usedIndex]);
                $user->two_factor_recovery_codes = array_values($hashedCodes);
                $user->save();
                $this->auditLog->log('recovery_code_used', $user->id, 'system.users', (string)$user->id, null, null, $request);
            }
        }

        if (!$valid) {
            $this->auditLog->log('2fa_failed', $user->id, 'system.users', (string)$user->id, null, null, $request);
            throw ValidationException::withMessages(['totp' => ['Kode autentikator tidak sesuai. Periksa kode Anda dan coba lagi.']]);
        }

        $this->auditLog->log('2fa_verify_success', $user->id, 'system.users', (string)$user->id, null, null, $request);

        $trustDevice = $request->boolean('trust_device');
        $loginResponse = $this->finalizeLogin($user, $trustDevice, $request);

        if ($trustDevice) {
            $loginResponse['trusted_device_token'] = $this->registerTrustedDevice($user, $request);
        }

        return $loginResponse;
    }

    public function forceChangePassword(array $attributes, Request $request): array
    {
        $intermediate = Session::get('auth_intermediate');
        if (!$intermediate || ($intermediate['state'] ?? null) !== 'requires_password_change') {
            throw ValidationException::withMessages(['password' => ['Akses ditolak.']]);
        }

        $user = User::with('roles')->find($intermediate['user_id'] ?? null);
        if (
            !$user
            || !$user->is_active
            || $user->status === User::STATUS_SUSPENDED
            || !$user->roles->whereIn('kode', ['SUPER_ADMIN', 'ADMIN'])->isNotEmpty()
        ) {
            Session::forget('auth_intermediate');
            throw ValidationException::withMessages(['password' => ['Akses ditolak.']]);
        }

        $user->password = Hash::make((string) $attributes['password']);
        $user->require_password_change = false;
        $user->save();

        $this->auditLog->log('password_changed_forced', $user->id, 'system.users', (string)$user->id, null, null, $request);

        TrustedDevice::where('user_id', $user->id)->delete();

        Session::forget('auth_intermediate');

        if (empty($user->two_factor_secret) || empty($user->two_factor_confirmed_at)) {
            $google2fa = new Google2FA();
            $secret = $user->two_factor_secret ?: $google2fa->generateSecretKey();

            $qrCodeUrl = $google2fa->getQRCodeUrl(
                config('app.name'),
                $user->email ?? $user->kode_user,
                $secret
            );

            Session::put('auth_intermediate', [
                'user_id' => $user->id,
                'state' => 'requires_2fa_setup',
                'pending_secret' => $secret
            ]);

            return [
                'state' => 'requires_2fa_setup',
                'message' => 'Setup 2FA diperlukan.',
                'qr_code_url' => $qrCodeUrl,
                'secret' => $secret
            ];
        }

        Session::put('auth_intermediate', ['user_id' => $user->id, 'state' => 'requires_2fa_verification']);
        return ['state' => 'requires_2fa_verification', 'message' => 'Verifikasi 2FA diperlukan.'];
    }

    private function finalizeLogin(User $user, bool $remember, Request $request): array
    {
        return $this->finalizeLoginPublic($user, $remember, $request);
    }

    public function finalizeLoginPublic(User $user, bool $remember, Request $request): array
    {
        DB::transaction(function () use ($user, $remember, $request) {
            $loggedInAt = now();
            $this->users->updateLastLogin($user, $loggedInAt);
            $this->loginLogs->recordSuccessfulLogin($user, $request, $loggedInAt);
            $this->auditLog->log('login_success', $user->id, 'system.users', (string)$user->id, null, null, $request);

            Auth::guard('web')->login($user, $remember);
            $request->session()->regenerate();
            Session::forget('auth_intermediate');
        });

        $freshUser = $user->refresh()->load('roles.permissions');
        return [
            'state'       => 'authenticated',
            'user'        => $freshUser,
            'permissions' => $this->rbac->permissionCodesFor($freshUser),
        ];
    }

    public function registerTrustedDevice(User $user, Request $request): string
    {
        $token = \Illuminate\Support\Str::random(60);

        $ua          = $request->userAgent() ?? '';
        $deviceLabel = $this->buildDeviceLabel($ua);

        TrustedDevice::create([
            'user_id'      => $user->id,
            'device_token' => hash('sha256', $token),
            'user_agent'   => $ua,
            'ip_address'   => $request->ip(),
            'device_label' => $deviceLabel,
            'last_used_at' => now(),
            'expires_at'   => now()->addDays(30),
        ]);

        return $token;
    }

    private function buildDeviceLabel(string $ua): string
    {
        $browser = 'Browser Tidak Dikenal';
        $os      = 'Platform Tidak Dikenal';

        if (str_contains($ua, 'Edg/'))         $browser = 'Microsoft Edge';
        elseif (str_contains($ua, 'Chrome'))   $browser = 'Google Chrome';
        elseif (str_contains($ua, 'Firefox'))  $browser = 'Firefox';
        elseif (str_contains($ua, 'Safari'))   $browser = 'Safari';
        elseif (str_contains($ua, 'OPR'))      $browser = 'Opera';

        if (str_contains($ua, 'Windows'))      $os = 'Windows';
        elseif (str_contains($ua, 'Macintosh')) $os = 'macOS';
        elseif (str_contains($ua, 'Linux'))    $os = 'Linux';
        elseif (str_contains($ua, 'iPhone'))   $os = 'iPhone';
        elseif (str_contains($ua, 'iPad'))     $os = 'iPad';
        elseif (str_contains($ua, 'Android'))  $os = 'Android';

        return "$browser — $os";
    }

    private function maskEmail(string $email): string
    {
        [$local, $domain] = explode('@', $email, 2);
        $visible = substr($local, 0, 1);
        $masked  = $visible . str_repeat('*', max(1, strlen($local) - 1));
        return $masked . '@' . $domain;
    }

    public function logout(Request $request): void
    {
        $user = Auth::guard('web')->user();
        if ($user) {
            $this->loginLogs->markLatestSuccessfulLogout($user, now());
            $this->auditLog->log('logout', $user->id, 'system.users', (string)$user->id, null, null, $request);
            $user->setRememberToken(null);
            $user->save();
            $user->tokens()->delete();
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }

    public function updateProfile(User $user, array $attributes): User
    {
        if (array_key_exists('email', $attributes)) {
            $requestedEmail = strtolower(trim((string) $attributes['email']));
            $currentEmail = strtolower((string) $user->email);

            if ($requestedEmail !== $currentEmail) {
                throw ValidationException::withMessages([
                    'email' => ['Perubahan email harus diverifikasi melalui pengaturan keamanan.'],
                ]);
            }
        }

        $allowed = collect($attributes)->only([
            'nama_lengkap',
            'username',
            'email',
            'nomor_hp',
        ])->all();

        return $this->users->updateProfile($user, $allowed)->load('roles.permissions');
    }

    public function changePassword(User $user, array $attributes, Request $request): void
    {
        if (! Hash::check((string) $attributes['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Password saat ini tidak sesuai.'],
            ]);
        }

        $this->users->updatePassword($user, Hash::make((string) $attributes['password']));
        $this->auditLog->log('password_changed', $user->id, 'system.users', (string)$user->id, null, null, $request);

        Auth::guard('web')->logoutOtherDevices((string) $attributes['password']);

        TrustedDevice::where('user_id', $user->id)->delete();
    }
    public function logoutOtherDevices(User $user, string $password, Request $request): void
    {
        if (!Hash::check($password, (string) $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['Kata sandi saat ini tidak sesuai.'],
            ]);
        }

        Auth::guard('web')->logoutOtherDevices($password);

        TrustedDevice::where('user_id', $user->id)->delete();

        $this->auditLog->log('logout_other_devices', $user->id, 'system.users', (string)$user->id, null, null, $request);
    }
}
