<?php

namespace App\Repositories\System;

use App\Models\System\LoginLog;
use App\Models\System\User;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;

class LoginLogRepository
{
    public function recordSuccessfulLogin(User $user, Request $request, CarbonInterface $loggedInAt): LoginLog
    {
        $userAgent = (string) $request->userAgent();

        return LoginLog::query()->create([
            'user_id' => $user->id,
            'login_at' => $loggedInAt,
            'ip_address' => $request->ip(),
            'browser' => mb_substr($userAgent, 0, 255),
            'device' => $this->detectDevice($userAgent),
            'status' => LoginLog::STATUS_SUCCESS,
        ]);
    }

    public function markLatestSuccessfulLogout(User $user, CarbonInterface $loggedOutAt): void
    {
        $latestLog = LoginLog::query()
            ->where('user_id', $user->id)
            ->where('status', LoginLog::STATUS_SUCCESS)
            ->whereNull('logout_at')
            ->latest('login_at')
            ->first();

        if ($latestLog) {
            $latestLog->forceFill([
                'logout_at' => $loggedOutAt,
            ])->save();
        }
    }

    private function detectDevice(string $userAgent): string
    {
        if (preg_match('/mobile|android|iphone|ipad|phone/i', $userAgent) === 1) {
            return 'mobile';
        }

        return 'desktop';
    }
}
