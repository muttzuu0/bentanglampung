<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'system.users';

    protected $primaryKey = 'id';

    public $timestamps = true;

    protected $fillable = [
        'nama_lengkap',
        'username',
        'email',
        'password',
        'kode_user',
        'nomor_hp',
        'is_active'
    ];

    protected $hidden = [
        'password',
        'remember_token'
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'email_verified_at' => 'datetime',
            'is_active' => 'boolean',
            'last_login' => 'datetime',
        ];
    }
}
