<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->integer('tahun')->nullable()->change();
            $table->string('kategori')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('operasional.produksi', function (Blueprint $table) {
            $table->integer('tahun')->nullable(false)->change();
            $table->string('kategori')->nullable(false)->change();
        });
    }
};
