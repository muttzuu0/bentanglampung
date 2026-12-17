<?php

namespace App\Models\MasterData;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Kabupaten extends Model
{

    protected $table = 'master_data.kabupaten';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'provinsi_id',
        'kode',
        'nama',
        'kode_bps',
        'ibukota',
        'luas_km2',
        'latitude',
        'longitude',
    ];

    public function provinsi(): BelongsTo
    {
        return $this->belongsTo(Provinsi::class, 'provinsi_id');
    }

    public function kecamatan(): HasMany
    {
        return $this->hasMany(Kecamatan::class, 'kabupaten_id');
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
