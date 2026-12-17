<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class TenagaKerja extends Model
{
    use SoftDeletes;

    protected $table = 'operasional.tenaga_kerja';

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
