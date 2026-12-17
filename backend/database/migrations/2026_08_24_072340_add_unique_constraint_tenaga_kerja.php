<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        $duplicateCount = DB::table('operasional.tenaga_kerja')
            ->select('desa_id', 'kategori')
            ->groupBy('desa_id', 'kategori')
            ->havingRaw('COUNT(*) > 1')
            ->count();

        if ($duplicateCount > 0) {
            throw new \Exception("Cannot create unique constraint on operasional.tenaga_kerja: found {$duplicateCount} duplicate groups.");
        }

        Schema::table('operasional.tenaga_kerja', function (Blueprint $table) {
            $table->unique(['desa_id', 'kategori'], 'unq_tenaga_kerja_grain');
        });
    }

    public function down(): void
    {
        Schema::table('operasional.tenaga_kerja', function (Blueprint $table) {
            $table->dropUnique('unq_tenaga_kerja_grain');
        });
    }
};
