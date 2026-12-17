<?php

namespace App\Http\Requests\System\Auth;

use App\Http\Requests\ApiRequest;
use App\Models\System\User;

class UpdateProfileRequest extends ApiRequest
{

    public function rules(): array
    {
        $userId = $this->user()?->getAuthIdentifier();

        return [
            'nama_lengkap' => ['sometimes', 'required', 'string', 'max:150'],
            'username' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
                function (string $attribute, mixed $value, \Closure $fail) use ($userId): void {
                    if ($value === null || trim((string) $value) === '') {
                        return;
                    }
                    $taken = User::whereRaw('LOWER(username) = ?', [strtolower(trim((string) $value))])
                        ->when($userId, fn ($q) => $q->whereKeyNot($userId))
                        ->exists();
                    if ($taken) {
                        $fail('Username tersebut sudah digunakan oleh akun lain.');
                    }
                },
            ],
            'email' => [
                'sometimes',
                'nullable',
                'email:rfc',
                'max:150',
                function (string $attribute, mixed $value, \Closure $fail) use ($userId): void {
                    if ($value === null || trim((string) $value) === '') {
                        return;
                    }
                    $taken = User::whereRaw('LOWER(email) = ?', [strtolower(trim((string) $value))])
                        ->when($userId, fn ($q) => $q->whereKeyNot($userId))
                        ->exists();
                    if ($taken) {
                        $fail('Email tersebut sudah digunakan oleh akun lain.');
                    }
                },
            ],
            'nomor_hp' => ['sometimes', 'nullable', 'string', 'max:20'],
        ];
    }
}
