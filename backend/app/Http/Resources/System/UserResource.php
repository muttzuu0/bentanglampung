<?php

namespace App\Http\Resources\System;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nama_lengkap' => $this->nama_lengkap,
            'username' => $this->username,
            'email' => $this->email,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'kode_user' => $this->kode_user,
            'nomor_hp' => $this->nomor_hp,
            'is_active' => (bool) $this->is_active,
            'last_login' => $this->last_login?->toISOString(),
            'roles' => RoleResource::collection($this->whenLoaded('roles')),
            'permission_codes' => $this->whenLoaded('roles', fn () => $this->roles
                ->flatMap(fn ($role) => $role->permissions)
                ->pluck('kode')
                ->unique()
                ->values()
                ->all()),
        ];
    }
}
