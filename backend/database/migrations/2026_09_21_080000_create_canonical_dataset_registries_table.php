<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        DB::statement('CREATE SCHEMA IF NOT EXISTS system');

        Schema::create('system.dataset_registries', function (Blueprint $table) {
            $table->id();
            $table->string('dataset_key', 100)->unique();
            $table->string('display_name', 255);
            $table->string('category', 100);
            $table->string('source_name', 100);
            $table->string('source_file', 255);
            $table->string('target_schema', 63);
            $table->string('target_table', 63);
            $table->string('dataset_type', 50);
            $table->string('grain', 50)->default('desa');
            $table->string('temporal_field', 50)->nullable();
            $table->jsonb('dimension_fields')->default('[]');
            $table->jsonb('natural_key')->default('[]');
            $table->jsonb('indicator_definitions')->default('[]');
            $table->jsonb('legacy_keys')->default('[]');
            $table->string('definition_status', 50)->default('pending_verification');
            $table->boolean('is_public')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('category');
            $table->index(['target_schema', 'target_table']);
            $table->index('definition_status');
            $table->index('is_public');
        });

        $configPath = config_path('canonical_datasets.php');
        $datasets = config('canonical_datasets.datasets');
        if (empty($datasets) && file_exists($configPath)) {
            $loaded = require $configPath;
            $datasets = $loaded['datasets'] ?? [];
        }

        if (!empty($datasets)) {
            $now = now();
            foreach ($datasets as $d) {
                DB::table('system.dataset_registries')->insert([
                    'dataset_key' => $d['dataset_key'],
                    'display_name' => $d['display_name'],
                    'category' => $d['presentation_category'] ?? $d['category'] ?? 'Uncategorized',
                    'source_name' => $d['source_group'] ?? $d['source_name'] ?? '',
                    'source_file' => $d['source_file'] ?? '',
                    'target_schema' => $d['target_schema'],
                    'target_table' => $d['target_table'],
                    'dataset_type' => $d['dataset_type'],
                    'grain' => $d['grain'] ?? 'desa',
                    'temporal_field' => $d['temporal_field'] ?? null,
                    'dimension_fields' => json_encode($d['dimension_fields'] ?? []),
                    'natural_key' => json_encode($d['natural_key'] ?? []),
                    'indicator_definitions' => json_encode($d['indicator_definitions'] ?? []),
                    'legacy_keys' => json_encode($d['legacy_keys'] ?? []),
                    'definition_status' => $d['definition_status'] ?? 'pending_verification',
                    'is_public' => (bool) ($d['is_public'] ?? false),
                    'is_active' => (bool) ($d['is_active'] ?? true),
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        DB::statement('DROP TABLE IF EXISTS public.dataset_registries CASCADE');

        DB::statement("
            CREATE OR REPLACE VIEW public.dataset_registries AS
            SELECT
                s.id,
                s.dataset_key AS file_name,
                CASE
                    WHEN s.target_schema = 'operasional' AND EXISTS (
                        SELECT 1 FROM information_schema.tables t
                        WHERE t.table_schema = 'operasional' AND t.table_name = 'v2_' || s.target_table
                    ) THEN 'operasional.v2_' || s.target_table
                    ELSE s.target_schema || '.' || s.target_table
                END AS table_name,
                s.category,
                s.dataset_type AS type,
                NULL::varchar AS eav_field,
                CASE
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions) = 'array' AND jsonb_array_length(s.indicator_definitions) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'id')
                        FROM jsonb_array_elements(s.indicator_definitions) elem
                    )
                    ELSE '[]'::jsonb
                END AS headers,
                CASE
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions) = 'array' AND jsonb_array_length(s.indicator_definitions) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'id')
                        FROM jsonb_array_elements(s.indicator_definitions) elem
                    )
                    ELSE '[]'::jsonb
                END AS indicators,
                s.dataset_key,
                s.display_name,
                s.source_name,
                s.source_file,
                s.target_schema,
                s.target_table,
                s.dataset_type,
                s.grain,
                s.temporal_field,
                s.dimension_fields,
                s.natural_key,
                s.indicator_definitions,
                s.definition_status,
                s.is_public,
                s.is_active,
                s.created_at,
                s.updated_at
            FROM system.dataset_registries s
            WHERE s.is_active = true AND s.dataset_type != 'master'
        ");
    }

    public function down(): void
    {

        DB::statement('DROP VIEW IF EXISTS public.dataset_registries CASCADE');

        Schema::dropIfExists('system.dataset_registries');

        Schema::create('public.dataset_registries', function (Blueprint $table) {
            $table->id();
            $table->string('file_name')->unique();
            $table->string('table_name')->unique();
            $table->string('category');
            $table->string('type');
            $table->string('eav_field')->nullable();
            $table->json('headers');
            $table->json('indicators')->nullable();
            $table->timestamps();
        });
    }
};
