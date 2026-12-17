<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StatistikPenduduk extends Model
{
    protected $table = 'operasional.statistik_penduduk';

    protected $fillable = [
        'desa_id',
        'tanggal_update',
        'jumlah_penduduk',
        'laki_laki',
        'perempuan',
        'jumlah_kk',
        'kepadatan',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
