<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        DB::statement('CREATE SCHEMA IF NOT EXISTS staging;');

        Schema::create('staging.ingestion_runs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->timestampTz('started_at')->nullable();
            $table->timestampTz('finished_at')->nullable();
            $table->string('status', 32)->default('running');
            $table->string('parser_version', 64)->default('prodeskel-canonical-v1');
            $table->integer('source_file_count')->default(0);
            $table->integer('source_row_count')->default(0);
            $table->integer('accepted_row_count')->default(0);
            $table->integer('rejected_row_count')->default(0);
            $table->integer('warning_row_count')->default(0);
            $table->integer('pending_row_count')->default(0);
            $table->integer('master_row_count')->default(0);
            $table->jsonb('source_manifest')->nullable();
            $table->string('created_by')->nullable();
            $table->timestampsTz();

            $table->index('status');
            $table->index('parser_version');
        });

        Schema::create('staging.ingestion_files', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ingestion_run_id');
            $table->string('dataset_key', 64);
            $table->string('source_path', 255);
            $table->string('source_file', 128);
            $table->string('expected_sha256', 64);
            $table->string('actual_sha256', 64)->nullable();
            $table->string('definition_hash', 64)->nullable();
            $table->bigInteger('file_size')->default(0);
            $table->integer('row_count')->default(0);
            $table->integer('column_count')->default(0);
            $table->string('definition_status', 32)->nullable();
            $table->string('parser_version', 64)->default('prodeskel-canonical-v1');
            $table->string('status', 32)->default('pending');
            $table->integer('accepted_rows')->default(0);
            $table->integer('rejected_rows')->default(0);
            $table->integer('warning_rows')->default(0);
            $table->integer('pending_rows')->default(0);
            $table->integer('master_rows')->default(0);
            $table->timestampTz('started_at')->nullable();
            $table->timestampTz('finished_at')->nullable();
            $table->jsonb('error_summary')->nullable();
            $table->timestampsTz();

            $table->foreign('ingestion_run_id')->references('id')->on('staging.ingestion_runs')->onDelete('cascade');
            $table->index('ingestion_run_id');
            $table->index('dataset_key');
            $table->index('status');
            $table->index('source_path');
        });

        Schema::create('staging.raw_rows', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('ingestion_run_id');
            $table->uuid('ingestion_file_id');
            $table->string('dataset_key', 64);
            $table->string('source_path', 255);
            $table->string('source_file', 128);
            $table->integer('source_row_index');
            $table->string('source_sheet_name', 64)->nullable();
            $table->integer('source_sheet_row_index')->nullable();
            $table->string('raw_content_hash', 64);
            $table->string('source_row_identity', 128);
            $table->jsonb('raw_values');
            $table->text('raw_row_text')->nullable();
            $table->date('parsed_date')->nullable();
            $table->string('geography_resolution_status', 32);
            $table->string('resolved_desa_kode', 32)->nullable();
            $table->string('validation_status', 32);
            $table->string('duplicate_classification', 32)->nullable();
            $table->jsonb('validation_errors')->nullable();
            $table->jsonb('validation_warnings')->nullable();
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('ingestion_run_id')->references('id')->on('staging.ingestion_runs')->onDelete('cascade');
            $table->foreign('ingestion_file_id')->references('id')->on('staging.ingestion_files')->onDelete('cascade');
            $table->index('ingestion_run_id');
            $table->index('ingestion_file_id');
            $table->index('dataset_key');
            $table->index('validation_status');
            $table->index('resolved_desa_kode');
            $table->index('source_path');
            $table->index('raw_content_hash');
        });

        Schema::create('staging.parsed_rows', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('raw_row_id')->unique();
            $table->uuid('ingestion_run_id');
            $table->uuid('ingestion_file_id');
            $table->string('dataset_key', 64);
            $table->string('desa_kode', 32)->nullable();
            $table->date('snapshot_date')->nullable();
            $table->string('natural_key_hash', 64)->nullable();
            $table->string('parsed_payload_hash', 64)->nullable();
            $table->jsonb('dimensions')->nullable();
            $table->jsonb('measures')->nullable();
            $table->jsonb('attributes')->nullable();
            $table->jsonb('pending_fields')->nullable();
            $table->jsonb('metadata')->nullable();
            $table->string('parser_version', 64)->default('prodeskel-canonical-v1');
            $table->string('validation_status', 32);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('raw_row_id')->references('id')->on('staging.raw_rows')->onDelete('cascade');
            $table->foreign('ingestion_run_id')->references('id')->on('staging.ingestion_runs')->onDelete('cascade');
            $table->foreign('ingestion_file_id')->references('id')->on('staging.ingestion_files')->onDelete('cascade');
            $table->index('ingestion_run_id');
            $table->index('ingestion_file_id');
            $table->index('dataset_key');
            $table->index('desa_kode');
            $table->index('snapshot_date');
            $table->index('natural_key_hash');
            $table->index('parsed_payload_hash');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staging.parsed_rows');
        Schema::dropIfExists('staging.raw_rows');
        Schema::dropIfExists('staging.ingestion_files');
        Schema::dropIfExists('staging.ingestion_runs');
    }
};
