<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('gis_display_kecamatan', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode', 10)->unique();
            $table->string('nama', 100);
            $table->uuid('kabupaten_id');
            $table->string('kabupaten_kode', 10);
            $table->string('kabupaten_nama', 100);
            $table->uuid('provinsi_id');
            $table->string('provinsi_kode', 10);
            $table->string('provinsi_nama', 100);
            $table->geometry('geometry', 'MultiPolygon', 4326);
            $table->decimal('luas_ha', 15, 2)->nullable();
            $table->timestamps();

            $table->index('kabupaten_id');
            $table->index('kabupaten_kode');
            $table->spatialIndex('geometry');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gis_display_kecamatan');
    }
};
