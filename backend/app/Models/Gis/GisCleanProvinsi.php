<?php

namespace App\Models\Gis;

use Illuminate\Database\Eloquent\Model;

class GisCleanProvinsi extends Model
{
    protected $table = 'gis_provinsi_clean';
    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'kode',
        'nama',
        'geometry',
    ];
}
