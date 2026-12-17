<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Produksi extends Model
{
    protected $table = 'operasional.produksi';

    protected $fillable = [
        'desa_id',
        'tahun',
        'kategori',
        'komoditas',
        'jumlah',
        'satuan',
        'staging_raw_id',
        'tanggal_update',
        'metrics',
    ];

    protected $casts = [
        'metrics' => 'array',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
