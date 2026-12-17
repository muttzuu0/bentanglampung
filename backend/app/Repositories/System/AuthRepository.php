<?php

namespace App\Repositories\System;

use App\Models\System\User;
use Carbon\CarbonInterface;

class AuthRepository
{
    public function findActiveByKodeUser(string $kodeUser): ?User
    {
        return User::query()
            ->where('kode_user', $kodeUser)
            ->where('is_active', true)
            ->first();
    }

    public function findByKodeUser(string $kodeUser): ?User
    {
        return User::query()
            ->where(function ($query) use ($kodeUser): void {
                $query->whereRaw('LOWER(kode_user) = ?', [mb_strtolower($kodeUser)])
                    ->orWhereRaw('LOWER(username) = ?', [mb_strtolower($kodeUser)])
                    ->orWhereRaw('LOWER(email) = ?', [mb_strtolower($kodeUser)]);
            })
            ->first();
    }

    public function updateProfile(User $user, array $attributes): User
    {
        $user->fill($attributes);
        $user->save();

        return $user->refresh();
    }

    public function updatePassword(User $user, string $hashedPassword): User
    {
        $user->forceFill([
            'password' => $hashedPassword,
        ])->save();

        return $user->refresh();
    }

    public function updateLastLogin(User $user, CarbonInterface $loggedInAt): void
    {
        $user->forceFill([
            'last_login' => $loggedInAt,
        ])->save();
    }
}
