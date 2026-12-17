<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {

        Schema::create('system.data_submissions', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->uuid('etl_run_id')->nullable();

            $table->string('dataset_identifier', 100);
            $table->uuid('kabupaten_id')->nullable();
            $table->string('periode', 20)->nullable();

            $table->string('status', 50);

            $table->string('source_filename', 255)->nullable();
            $table->string('source_checksum', 255)->nullable();

            $table->jsonb('validation_summary')->nullable();

            $table->unsignedBigInteger('submitted_by');
            $table->foreign('submitted_by')->references('id')->on('system.users')->onDelete('restrict');
            $table->timestampTz('submitted_at')->nullable();

            $table->unsignedBigInteger('approved_by')->nullable();
            $table->foreign('approved_by')->references('id')->on('system.users')->onDelete('restrict');
            $table->timestampTz('approved_at')->nullable();

            $table->unsignedBigInteger('rejected_by')->nullable();
            $table->foreign('rejected_by')->references('id')->on('system.users')->onDelete('restrict');
            $table->timestampTz('rejected_at')->nullable();
            $table->text('rejection_reason')->nullable();

            $table->timestamps();

            $table->index('dataset_identifier');
            $table->index('status');
        });

        Schema::create('system.data_submission_records', function (Blueprint $table) {
            $table->uuid('id')->primary();

            $table->uuid('submission_id');
            $table->foreign('submission_id')
                  ->references('id')
                  ->on('system.data_submissions')
                  ->onDelete('cascade');

            $table->uuid('desa_id');
            $table->foreign('desa_id')
                  ->references('id')
                  ->on('master_data.desa')
                  ->onDelete('restrict');

            $table->string('action', 20)->default('INSERT');

            $table->jsonb('payload');
            $table->jsonb('validation_errors')->nullable();

            $table->index('submission_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system.data_submission_records');
        Schema::dropIfExists('system.data_submissions');
    }
};
