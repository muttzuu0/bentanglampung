<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        Schema::create('operasional.etl_run', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->timestampTz('started_at');
            $table->timestampTz('completed_at')->nullable();
            $table->string('source_name');
            $table->string('status');
        });

        DB::statement("ALTER TABLE operasional.etl_run ADD CONSTRAINT chk_etl_run_status CHECK (status IN ('RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'))");

        Schema::create('operasional.etl_staging_raw', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('run_id');
            $table->string('source_file');
            $table->integer('source_row');
            $table->jsonb('raw_data');
            $table->string('status');

            $table->foreign('run_id')
                  ->references('id')
                  ->on('operasional.etl_run')
                  ->onDelete('cascade');
        });

        DB::statement("ALTER TABLE operasional.etl_staging_raw ADD CONSTRAINT chk_etl_staging_raw_status CHECK (status IN ('PENDING', 'MAPPED', 'UNMATCHED', 'AMBIGUOUS'))");

        Schema::table('operasional.etl_staging_raw', function (Blueprint $table) {
            $table->index(['run_id', 'source_file', 'source_row'], 'idx_etl_staging_raw_composite');
            $table->index('status', 'idx_etl_staging_raw_status');
        });

        Schema::table('operasional.etl_staging_raw', function (Blueprint $table) {
            $table->unique(['run_id', 'source_file', 'source_row'], 'unq_etl_staging_raw_ingestion');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operasional.etl_staging_raw');
        Schema::dropIfExists('operasional.etl_run');
    }
};
