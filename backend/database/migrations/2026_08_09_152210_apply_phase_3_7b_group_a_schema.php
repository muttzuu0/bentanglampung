<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {

        Schema::table('operasional.kelembagaan', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();

            $table->integer('tahun')->nullable()->change();
        });

        Schema::table('operasional.infrastruktur', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();
        });

        Schema::table('operasional.fasilitas_kesehatan', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();
        });

        Schema::table('operasional.fasilitas_pendidikan', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();
        });

        Schema::table('operasional.sumber_air', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();
        });

        Schema::table('operasional.sanitasi', function (Blueprint $table) {
            $table->date('tanggal_update')->nullable();
        });

    }

    public function down(): void
    {
        Schema::table('operasional.kelembagaan', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');

            $table->integer('tahun')->nullable(false)->change();
        });

        Schema::table('operasional.infrastruktur', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');
        });

        Schema::table('operasional.fasilitas_kesehatan', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');
        });

        Schema::table('operasional.fasilitas_pendidikan', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');
        });

        Schema::table('operasional.sumber_air', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');
        });

        Schema::table('operasional.sanitasi', function (Blueprint $table) {
            $table->dropColumn('tanggal_update');
        });
    }
};
