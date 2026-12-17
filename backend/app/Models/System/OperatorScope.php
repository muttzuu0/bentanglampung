<?php

namespace App\Models\System;

use App\Models\MasterData\Kabupaten;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OperatorScope extends Model
{
    use HasFactory;

    protected $table = 'system.operator_scopes';

    protected $fillable = [
        'user_id',
        'scope_type',
        'kabupaten_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
