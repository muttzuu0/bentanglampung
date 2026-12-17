<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('master_data.etl_reconciliation', function (Blueprint $table) {
            $table->uuid('id')->primary()->default(DB::raw('uuid_generate_v4()'));
            $table->string('source_file')->nullable();
            $table->integer('source_row')->nullable();
            $table->string('provinsi')->nullable();
            $table->string('kabupaten')->nullable();
            $table->string('kecamatan')->nullable();
            $table->string('desa')->nullable();
            $table->string('matching_key')->nullable();
            $table->string('status');
            $table->string('reason')->nullable();
            $table->integer('candidate_count')->default(0);
            $table->timestamps();

            $table->index('status');
            $table->index('matching_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('master_data.etl_reconciliation');
    }
};
