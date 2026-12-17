<?php

namespace App\Models\Operasional;

use App\Models\MasterData\Desa;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class FasilitasKesehatan extends Model
{
    use SoftDeletes;

    protected $table = 'operasional.fasilitas_kesehatan';

    protected $fillable = [
        'desa_id',
        'jenis',
        'jumlah',
    ];

    public function desa(): BelongsTo
    {
        return $this->belongsTo(Desa::class, 'desa_id');
    }
}
