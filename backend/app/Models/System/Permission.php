<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Permission extends Model
{
    protected $table = 'system.permissions';

    protected $fillable = [
        'kode',
        'nama',
        'modul',
        'deskripsi',
    ];

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'system.role_permissions', 'permission_id', 'role_id')
            ->withPivot('created_at');
    }
}
