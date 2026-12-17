<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Kesejahteraan extends Model
{
    protected $table = 'operasional.kesejahteraan';

    protected $fillable = [
        'desa_id',
        'tanggal_update',
        'pra_sejahtera',
        'sejahtera_1',
        'sejahtera_2',
        'sejahtera_3',
        'sejahtera_3_plus',
        'jumlah_kk',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
