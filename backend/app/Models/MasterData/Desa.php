<?php

namespace App\Models\MasterData;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class Desa extends Model
{

    protected $table = 'master_data.desa';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'kecamatan_id',
        'kode',
        'nama',
        'tipologi',
        'luas_ha',
        'kode_bps',
        'status_desa',
        'kode_pos',
        'latitude',
        'longitude',
        'aktif',
    ];

    public function kecamatan(): BelongsTo
    {
        return $this->belongsTo(Kecamatan::class, 'kecamatan_id');
    }

    protected function casts(): array
    {
        return [
            'luas_ha' => 'decimal:2',
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
            'aktif' => 'boolean',
        ];
    }
}
