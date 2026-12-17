<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->jsonb('metrics')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->dropColumn('metrics');
        });
    }
};
