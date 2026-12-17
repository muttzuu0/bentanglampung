<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.kesejahteraan', function (Blueprint $table) {
            $table->unique(['desa_id', 'tanggal_update'], 'unq_kesejahteraan_grain');
        });
    }

    public function down(): void
    {
        Schema::table('operasional.kesejahteraan', function (Blueprint $table) {
            $table->dropUnique('unq_kesejahteraan_grain');
        });
    }
};
