<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        if (!Schema::hasTable('operasional.apb_desa')) {
            Schema::create('operasional.apb_desa', function (Blueprint $table) {
                $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
                $table->uuid('desa_id');
                $table->integer('tahun');
                $table->decimal('pendapatan', 15, 2)->nullable();
                $table->decimal('belanja', 15, 2)->nullable();
                $table->decimal('pembiayaan', 15, 2)->nullable();

                $table->date('tanggal_update')->nullable();
                $table->uuid('staging_raw_id')->nullable();

                $table->timestamps();

                $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
                $table->unique(['desa_id', 'tahun']);
            });
        }

        if (!Schema::hasTable('operasional.mata_pencaharian')) {
            Schema::create('operasional.mata_pencaharian', function (Blueprint $table) {
                $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
                $table->uuid('desa_id');
                $table->string('kategori');
                $table->integer('laki_laki')->nullable();
                $table->integer('perempuan')->nullable();
                $table->integer('total')->nullable();

                $table->date('tanggal_update')->nullable();
                $table->uuid('staging_raw_id')->nullable();

                $table->timestamps();

                $table->foreign('desa_id')->references('id')->on('master_data.desa')->onDelete('cascade');
                $table->unique(['desa_id', 'kategori']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('operasional.mata_pencaharian');
        Schema::dropIfExists('operasional.apb_desa');
    }
};
