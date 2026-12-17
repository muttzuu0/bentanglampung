<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ApbDesa extends Model
{
    protected $table = 'operasional.apb_desa';

    protected $fillable = [
        'desa_id',
        'tahun',
        'pendapatan',
        'belanja',
        'pembiayaan',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
