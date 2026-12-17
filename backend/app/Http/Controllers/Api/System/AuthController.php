<?php

namespace App\Http\Controllers\Api\System;

use App\Http\Controllers\Controller;
use App\Http\Requests\System\Auth\ChangePasswordRequest;
use App\Http\Requests\System\Auth\LoginRequest;
use App\Http\Requests\System\Auth\UpdateProfileRequest;
use App\Http\Resources\System\UserResource;
use App\Models\System\User;
use App\Services\System\AuthService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Hash;
use Illuminate\Auth\Events\PasswordReset;

class AuthController extends Controller
{
    use ApiResponse;

    public function __construct(
        private readonly AuthService $auth,
        private readonly \App\Services\System\AuditLogService $auditLog,
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $payload = $this->auth->login($request->validated(), $request->boolean('remember'), $request);

        $response = $this->successResponse('Login berhasil', $this->formatAuthPayload($payload, $request), 200);

        if (isset($payload['trusted_device_token'])) {
            $response->cookie(
                'trusted_device',
                $payload['trusted_device_token'],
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

    public function verify2fa(Request $request): JsonResponse
    {
        $request->validate(['totp' => 'required|string|min:6|max:10']);
        $payload = $this->auth->verify2fa($request->input('totp'), $request);

        $response = $this->successResponse('Login berhasil.', $this->formatAuthPayload($payload, $request), 200);

        if (isset($payload['trusted_device_token'])) {
            $response->cookie(
                'trusted_device',
                $payload['trusted_device_token'],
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

    public function forceChangePassword(Request $request): JsonResponse
    {
        $request->validate([
            'password' => 'required|string|min:8|confirmed',
        ]);

        $payload = $this->auth->forceChangePassword($request->only('password'), $request);

        return $this->successResponse('Password diubah.', $this->formatAuthPayload($payload, $request), 200);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email:rfc', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();

        if ($user) {
            try {
                Password::broker()->sendResetLink(['email' => $user->email]);
                $this->auditLog->log('password_reset_requested', $user->id, 'system.users', (string) $user->id, null, null, $request);
            } catch (\Throwable $e) {
                \Log::error('[Auth] Forgot password email send failed', [
                    'user_id' => $user->id,
                    'email' => $user->email,
                    'error' => $e->getMessage(),
                ]);

                return $this->errorResponse(
                    'Layanan pengiriman email pemulihan sedang mengalami gangguan. Silakan coba lagi beberapa saat lagi.',
                    null,
                    503
                );
            }
        }

        return $this->successResponse('Jika akun dengan email tersebut terdaftar, tautan reset kata sandi telah dikirim ke kotak masuk email Anda.');
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email:rfc', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $normalizedEmail = strtolower(trim($validated['email']));
        $matchedUser = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();
        $brokerEmail = $matchedUser?->email ?? $normalizedEmail;

        $status = Password::broker()->reset(
            [
                'email' => $brokerEmail,
                'password' => $validated['password'],
                'password_confirmation' => $request->input('password_confirmation'),
                'token' => $validated['token'],
            ],
            function (User $user, string $password) use ($request) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'require_password_change' => false,
                ])->setRememberToken(\Illuminate\Support\Str::random(60));

                $user->save();

                event(new PasswordReset($user));

                $this->auditLog->log('password_reset_completed', $user->id, 'system.users', (string) $user->id, null, null, $request);

                $user->tokens()->delete();
                \App\Models\System\TrustedDevice::where('user_id', $user->id)->delete();
                if (\Illuminate\Support\Facades\Auth::guard('web')->check()) {
                    \Illuminate\Support\Facades\Auth::guard('web')->logoutOtherDevices($password);
                }
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return $this->successResponse('Kata sandi berhasil direset. Silakan masuk menggunakan kata sandi baru Anda.');
        }

        if ($matchedUser) {
            $this->auditLog->log('password_reset_failed', $matchedUser->id, 'system.users', (string) $matchedUser->id, null, ['status' => $status], $request);
        }

        return $this->errorResponse('Tautan reset kata sandi sudah kedaluwarsa atau tidak valid.', null, 400);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->auth->logout($request);

        return $this->successResponse('Logout berhasil.')
            ->withCookie(cookie()->forget(config('session.cookie')))
            ->withCookie(cookie()->forget(\Illuminate\Support\Facades\Auth::guard('web')->getRecallerName()));
    }

    public function logoutOtherDevices(Request $request): JsonResponse
    {
        $request->validate(['password' => 'required|string']);

        $this->auth->logoutOtherDevices($this->authenticatedUser($request), $request->input('password'), $request);

        return $this->successResponse('Berhasil keluar dari semua perangkat lainnya.');
    }

    public function trustDevice(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $token = $this->auth->registerTrustedDevice($user, $request);

        return $this->successResponse('Perangkat ini telah dipercaya.')
            ->cookie(
                'trusted_device',
                $token,
                43200,
                '/',
                config('session.domain'),
                (bool) config('session.secure', false),
                true,
                false,
                config('session.same_site', 'lax')
            );
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request)->load('roles.permissions');

        return $this->successResponse('Data user berhasil diambil.', [
            'user' => UserResource::make($user)->resolve($request),
        ]);
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        $user = $this->auth->updateProfile($this->authenticatedUser($request), $request->validated());

        return $this->successResponse('Profil berhasil diperbarui.', [
            'user' => UserResource::make($user)->resolve($request),
        ]);
    }

    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $this->auth->changePassword($this->authenticatedUser($request), $request->validated(), $request);

        return $this->successResponse('Password berhasil diubah. Silakan login kembali.');
    }

    private function formatAuthPayload(array $payload, Request $request): array
    {
        if (isset($payload['user'])) {
            $payload['user'] = UserResource::make($payload['user'])->resolve($request);
        }
        return $payload;
    }

    private function authenticatedUser(Request $request): User
    {

        $user = $request->user() ?? $request->user('web');

        return $user;
    }
}
