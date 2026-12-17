<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MataPencaharian extends Model
{
    protected $table = 'operasional.mata_pencaharian';

    protected $fillable = [
        'desa_id',
        'kategori',
        'laki_laki',
        'perempuan',
        'total',
        'tanggal_update',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
