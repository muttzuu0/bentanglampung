<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {

        Schema::create('gis_clean_desa', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode', 13)->unique();
            $table->string('nama', 100);
            $table->uuid('kecamatan_id');
            $table->string('kecamatan_kode', 10);
            $table->string('kecamatan_nama', 100);
            $table->uuid('kabupaten_id');
            $table->string('kabupaten_kode', 10);
            $table->string('kabupaten_nama', 100);
            $table->uuid('provinsi_id');
            $table->string('provinsi_kode', 10);
            $table->string('provinsi_nama', 100);
            $table->geometry('geometry', 'MultiPolygon', 4326);
            $table->decimal('luas_ha', 15, 2)->nullable();
            $table->decimal('ketinggian_dpl', 15, 2)->nullable();
            $table->timestamps();

            $table->index('kecamatan_id');
            $table->index('kabupaten_id');
            $table->index('provinsi_id');
            $table->index('kode');
            $table->spatialIndex('geometry');
        });

        Schema::create('gis_clean_kecamatan', function (Blueprint $table) {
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
            $table->integer('desa_count')->default(0);
            $table->timestamps();

            $table->index('kabupaten_id');
            $table->index('provinsi_id');
            $table->index('kode');
            $table->spatialIndex('geometry');
        });

        Schema::create('gis_clean_kabupaten', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode', 10)->unique();
            $table->string('nama', 100);
            $table->uuid('provinsi_id');
            $table->string('provinsi_kode', 10);
            $table->string('provinsi_nama', 100);
            $table->geometry('geometry', 'MultiPolygon', 4326);
            $table->decimal('luas_ha', 15, 2)->nullable();
            $table->integer('kecamatan_count')->default(0);
            $table->integer('desa_count')->default(0);
            $table->timestamps();

            $table->index('provinsi_id');
            $table->index('kode');
            $table->spatialIndex('geometry');
        });

        Schema::create('gis_clean_provinsi', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('kode', 10)->unique();
            $table->string('nama', 100);
            $table->geometry('geometry', 'MultiPolygon', 4326);
            $table->decimal('luas_ha', 15, 2)->nullable();
            $table->integer('kabupaten_count')->default(0);
            $table->integer('kecamatan_count')->default(0);
            $table->integer('desa_count')->default(0);
            $table->timestamps();

            $table->index('kode');
            $table->spatialIndex('geometry');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gis_clean_provinsi');
        Schema::dropIfExists('gis_clean_kabupaten');
        Schema::dropIfExists('gis_clean_kecamatan');
        Schema::dropIfExists('gis_clean_desa');
    }
};
