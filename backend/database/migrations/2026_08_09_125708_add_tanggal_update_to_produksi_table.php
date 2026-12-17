<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable()->after('desa_id');
            $table->unique(['desa_id', 'tanggal_update', 'komoditas'], 'unq_produksi_grain');
        });
    }

    public function down(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->dropUnique('unq_produksi_grain');
            $table->dropColumn('tanggal_update');
        });
    }
};
