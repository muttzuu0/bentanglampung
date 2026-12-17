<?php

namespace App\Http\Requests\System\Auth;

use App\Http\Requests\ApiRequest;

class LoginRequest extends ApiRequest
{

    public function rules(): array
    {
        return [
            'login_type' => ['sometimes', 'nullable', 'string', 'in:admin'],
            'kode_user' => ['required', 'string', 'max:100'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
