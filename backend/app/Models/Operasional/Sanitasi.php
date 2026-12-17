<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Sanitasi extends Model
{
    use SoftDeletes;

    protected $table = 'operasional.sanitasi';

    protected $fillable = [
        'desa_id',
        'indikator',
        'nilai',
        'satuan',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
