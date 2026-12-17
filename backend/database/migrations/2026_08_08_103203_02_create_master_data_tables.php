<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {
        Schema::create('master_data.provinsi', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->string('kode')->unique();
            $table->string('nama');
            $table->boolean('aktif')->default(true);
            $table->timestamps();
        });

        Schema::create('master_data.kabupaten', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('provinsi_id');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->boolean('aktif')->default(true);
            $table->timestamps();

            $table->foreign('provinsi_id')->references('id')->on('master_data.provinsi')->onDelete('cascade');
        });

        Schema::create('master_data.kecamatan', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('kabupaten_id');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->boolean('aktif')->default(true);
            $table->timestamps();

            $table->foreign('kabupaten_id')->references('id')->on('master_data.kabupaten')->onDelete('cascade');
        });

        Schema::create('master_data.desa', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->uuid('kecamatan_id');
            $table->string('kode')->unique();
            $table->string('nama');
            $table->string('tipologi')->nullable();
            $table->decimal('luas_ha', 12, 2)->nullable();
            $table->string('kode_bps')->nullable();
            $table->string('status_desa')->nullable();
            $table->string('kode_pos')->nullable();
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->boolean('aktif')->default(true);
            $table->timestamps();

            $table->foreign('kecamatan_id')->references('id')->on('master_data.kecamatan')->onDelete('cascade');
        });

        DB::statement('ALTER TABLE master_data.desa ADD COLUMN geometry GEOMETRY(MultiPolygon, 4326)');
        DB::statement('CREATE INDEX desa_geometry_gist ON master_data.desa USING GIST (geometry)');
    }

    public function down(): void
    {
        Schema::dropIfExists('master_data.desa');
        Schema::dropIfExists('master_data.kecamatan');
        Schema::dropIfExists('master_data.kabupaten');
        Schema::dropIfExists('master_data.provinsi');
    }
};
