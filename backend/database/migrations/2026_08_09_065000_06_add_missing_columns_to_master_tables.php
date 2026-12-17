<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('master_data.provinsi', function (Blueprint $table) {
            $table->string('kode_bps')->nullable();
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
        });

        Schema::table('master_data.kabupaten', function (Blueprint $table) {
            $table->string('kode_bps')->nullable();
            $table->string('ibukota')->nullable();
            $table->decimal('luas_km2', 12, 2)->nullable();
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
        });

        Schema::table('master_data.kecamatan', function (Blueprint $table) {
            $table->string('kode_bps')->nullable();
            $table->string('ibukota')->nullable();
            $table->decimal('luas_km2', 12, 2)->nullable();
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('master_data.provinsi', function (Blueprint $table) {
            $table->dropColumn(['kode_bps', 'latitude', 'longitude']);
        });

        Schema::table('master_data.kabupaten', function (Blueprint $table) {
            $table->dropColumn(['kode_bps', 'ibukota', 'luas_km2', 'latitude', 'longitude']);
        });

        Schema::table('master_data.kecamatan', function (Blueprint $table) {
            $table->dropColumn(['kode_bps', 'ibukota', 'luas_km2', 'latitude', 'longitude']);
        });
    }
};
