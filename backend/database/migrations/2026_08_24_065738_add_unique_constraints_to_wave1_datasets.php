<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.infrastruktur', function (Blueprint $table) {
            $table->unique(['desa_id', 'kategori', 'indikator'], 'unq_infrastruktur_grain');
        });

        Schema::table('operasional.apb_desa', function (Blueprint $table) {
            $table->unique(['desa_id', 'tahun'], 'unq_apb_desa_grain');
        });

        Schema::table('operasional.sanitasi', function (Blueprint $table) {
            $table->unique(['desa_id', 'indikator'], 'unq_sanitasi_grain');
        });

        Schema::table('operasional.sumber_air', function (Blueprint $table) {
            $table->unique(['desa_id', 'indikator'], 'unq_sumber_air_grain');
        });

        Schema::table('operasional.fasilitas_kesehatan', function (Blueprint $table) {
            $table->unique(['desa_id', 'jenis'], 'unq_faskes_grain');
        });

        Schema::table('operasional.tenaga_medis', function (Blueprint $table) {
            $table->unique(['desa_id', 'jenis'], 'unq_tenaga_medis_grain');
        });
    }

    public function down(): void
    {
        Schema::table('operasional.tenaga_medis', function (Blueprint $table) {
            $table->dropUnique('unq_tenaga_medis_grain');
        });

        Schema::table('operasional.fasilitas_kesehatan', function (Blueprint $table) {
            $table->dropUnique('unq_faskes_grain');
        });

        Schema::table('operasional.sumber_air', function (Blueprint $table) {
            $table->dropUnique('unq_sumber_air_grain');
        });

        Schema::table('operasional.sanitasi', function (Blueprint $table) {
            $table->dropUnique('unq_sanitasi_grain');
        });

        Schema::table('operasional.apb_desa', function (Blueprint $table) {
            $table->dropUnique('unq_apb_desa_grain');
        });

        Schema::table('operasional.infrastruktur', function (Blueprint $table) {
            $table->dropUnique('unq_infrastruktur_grain');
        });
    }
};
