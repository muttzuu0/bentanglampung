<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.statistik_penduduk', function (Blueprint $table) {
            $table->unique(['desa_id', 'tanggal_update'], 'unq_statistik_penduduk_grain');
        });
    }

    public function down(): void
    {
        Schema::table('operasional.statistik_penduduk', function (Blueprint $table) {
            $table->dropUnique('unq_statistik_penduduk_grain');
        });
    }
};
