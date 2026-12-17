<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Infrastruktur extends Model
{
    use SoftDeletes;

    protected $table = 'operasional.infrastruktur';

    protected $fillable = [
        'desa_id',
        'kategori',
        'indikator',
        'nilai',
        'satuan',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
