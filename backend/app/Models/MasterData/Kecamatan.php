<?php

namespace App\Models\MasterData;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Kecamatan extends Model
{

    protected $table = 'master_data.kecamatan';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'kabupaten_id',
        'kode',
        'nama',
        'kode_bps',
        'luas_km2',
        'latitude',
        'longitude',
    ];

    public function kabupaten(): BelongsTo
    {
        return $this->belongsTo(Kabupaten::class, 'kabupaten_id');
    }

    public function desa(): HasMany
    {
        return $this->hasMany(Desa::class, 'kecamatan_id');
    }

    protected function casts(): array
    {
        return [
            'luas_km2' => 'decimal:2',
            'latitude' => 'decimal:8',
            'longitude' => 'decimal:8',
        ];
    }
}
