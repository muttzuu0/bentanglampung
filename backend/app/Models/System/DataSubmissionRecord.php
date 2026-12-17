<?php

namespace App\Models\System;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DataSubmissionRecord extends Model
{
    use HasFactory;

    protected $table = 'system.data_submission_records';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'id',
        'submission_id',
        'desa_id',
        'action',
        'payload',
        'validation_errors',
    ];

    protected $casts = [
        'payload' => 'array',
        'validation_errors' => 'array',
    ];

    public function submission(): BelongsTo
    {
        return $this->belongsTo(DataSubmission::class, 'submission_id');
    }

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
