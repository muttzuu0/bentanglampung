<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {

        Schema::table('system.dataset_registries', function (Blueprint $table) {
            $table->string('canonical_target_table', 64)->nullable()->after('target_table');
        });

        DB::statement("
            UPDATE system.dataset_registries
            SET canonical_target_table = CASE
                WHEN dataset_key = 'sosial_budaya_pariwisata' THEN 'sosial_pariwisata'
                ELSE target_table
            END
            WHERE is_public = true
        ");

        Schema::create('system.canonical_publication_runs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('source_ingestion_run_id');
            $table->string('status', 32)->default('preparing');
            $table->timestampTz('started_at');
            $table->timestampTz('finished_at')->nullable();
            $table->integer('candidate_staging_rows')->default(0);
            $table->integer('canonical_fact_rows')->default(0);
            $table->integer('duplicate_rows_collapsed')->default(0);
            $table->integer('provenance_link_rows')->default(0);
            $table->integer('dataset_count')->default(0);
            $table->string('content_fingerprint', 64)->nullable();
            $table->jsonb('error_summary')->nullable();
            $table->timestampsTz();

            $table->foreign('source_ingestion_run_id')
                ->references('id')
                ->on('staging.ingestion_runs')
                ->onDelete('restrict');

            $table->index('source_ingestion_run_id');
            $table->index('status');
        });

        Schema::create('system.canonical_publication_datasets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->string('dataset_key', 64);
            $table->string('target_table', 64);
            $table->integer('candidate_rows')->default(0);
            $table->integer('canonical_fact_rows')->default(0);
            $table->integer('duplicate_rows_collapsed')->default(0);
            $table->integer('provenance_links')->default(0);
            $table->integer('conflict_rows_excluded')->default(0);
            $table->integer('rejected_rows_excluded')->default(0);
            $table->integer('pending_rows_excluded')->default(0);
            $table->string('status', 32)->default('preparing');
            $table->string('content_hash', 64)->nullable();
            $table->jsonb('error_summary')->nullable();
            $table->timestampsTz();

            $table->foreign('publication_run_id')
                ->references('id')
                ->on('system.canonical_publication_runs')
                ->onDelete('cascade');

            $table->unique(['publication_run_id', 'dataset_key']);
            $table->index('dataset_key');
            $table->index('status');
        });

        Schema::create('system.canonical_publication_state', function (Blueprint $table) {
            $table->integer('id')->primary();
            $table->uuid('active_publication_run_id')->nullable();
            $table->timestampTz('published_at')->nullable();
            $table->timestampTz('activated_at')->nullable();
            $table->timestampsTz();

            $table->foreign('active_publication_run_id')
                ->references('id')
                ->on('system.canonical_publication_runs')
                ->onDelete('set null');
        });

        DB::table('system.canonical_publication_state')->insert([
            'id' => 1,
            'active_publication_run_id' => null,
            'published_at' => null,
            'activated_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Schema::create('system.canonical_fact_index', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->string('dataset_key', 64);
            $table->string('target_table', 64);
            $table->uuid('canonical_fact_id');
            $table->string('natural_key_hash', 64);
            $table->string('parsed_payload_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')
                ->references('id')
                ->on('system.canonical_publication_runs')
                ->onDelete('cascade');

            $table->unique(['publication_run_id', 'dataset_key', 'canonical_fact_id'], 'uq_fact_index_fact_id');
            $table->index(['publication_run_id', 'dataset_key'], 'idx_fact_index_run_ds');
            $table->index('natural_key_hash', 'idx_fact_index_nk_hash');
            $table->index('canonical_fact_id', 'idx_fact_index_fact_lookup');
        });

        Schema::create('system.canonical_fact_provenance', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('publication_run_id');
            $table->uuid('fact_index_id');
            $table->string('dataset_key', 64);
            $table->string('target_table', 64);
            $table->uuid('canonical_fact_id');
            $table->uuid('staging_raw_row_id');
            $table->uuid('staging_parsed_row_id');
            $table->uuid('source_ingestion_run_id');
            $table->string('source_path', 255);
            $table->integer('source_row_index');
            $table->string('raw_content_hash', 64);
            $table->timestampTz('created_at')->useCurrent();

            $table->foreign('publication_run_id')
                ->references('id')
                ->on('system.canonical_publication_runs')
                ->onDelete('cascade');

            $table->foreign('fact_index_id')
                ->references('id')
                ->on('system.canonical_fact_index')
                ->onDelete('cascade');

            $table->foreign('staging_raw_row_id')
                ->references('id')
                ->on('staging.raw_rows')
                ->onDelete('restrict');

            $table->foreign('staging_parsed_row_id')
                ->references('id')
                ->on('staging.parsed_rows')
                ->onDelete('restrict');

            $table->index(['publication_run_id', 'dataset_key'], 'idx_provenance_run_ds');
            $table->index('fact_index_id', 'idx_provenance_fact_index');
            $table->index('canonical_fact_id', 'idx_provenance_canonical_fact');
            $table->index('staging_raw_row_id', 'idx_provenance_raw_row');
            $table->index('staging_parsed_row_id', 'idx_provenance_parsed_row');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system.canonical_fact_provenance');
        Schema::dropIfExists('system.canonical_fact_index');
        Schema::dropIfExists('system.canonical_publication_state');
        Schema::dropIfExists('system.canonical_publication_datasets');
        Schema::dropIfExists('system.canonical_publication_runs');

        Schema::table('system.dataset_registries', function (Blueprint $table) {
            $table->dropColumn('canonical_target_table');
        });
    }
};
