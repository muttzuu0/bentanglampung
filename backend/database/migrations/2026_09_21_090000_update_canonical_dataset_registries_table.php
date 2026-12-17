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
            $table->string('source_path', 255)->nullable()->after('source_file');
            $table->string('source_group', 100)->nullable()->after('source_path');
            $table->string('canonical_domain', 100)->nullable()->after('source_group');
            $table->string('temporal_type', 50)->default('snapshot')->after('temporal_field');
            $table->string('public_readiness', 50)->default('ready')->after('definition_status');
            $table->string('legacy_key', 100)->nullable()->after('dataset_key');

            $table->index('canonical_domain');
            $table->index('public_readiness');
        });

        $configPath = config_path('canonical_datasets.php');
        $datasets = config('canonical_datasets.datasets');
        if (empty($datasets) && file_exists($configPath)) {
            $loaded = require $configPath;
            $datasets = $loaded['datasets'] ?? [];
        }

        DB::table('system.dataset_registries')->truncate();

        if (!empty($datasets)) {
            $now = now();
            foreach ($datasets as $d) {
                DB::table('system.dataset_registries')->insert([
                    'dataset_key' => $d['dataset_key'],
                    'legacy_key' => $d['legacy_key'] ?? null,
                    'display_name' => $d['display_name'],
                    'category' => $d['canonical_domain'] ?? 'Umum',
                    'source_name' => 'Prodeskel ' . ($d['source_group'] ?? 'Umum'),
                    'source_file' => $d['source_file'],
                    'source_path' => $d['source_path'] ?? $d['source_file'],
                    'source_group' => $d['source_group'] ?? 'Umum',
                    'canonical_domain' => $d['canonical_domain'] ?? 'umum',
                    'target_schema' => $d['target_schema'],
                    'target_table' => $d['target_table'],
                    'dataset_type' => $d['dataset_type'],
                    'grain' => $d['grain'] ?? 'desa',
                    'temporal_field' => $d['temporal_field'] ?? null,
                    'temporal_type' => $d['temporal_type'] ?? 'snapshot',
                    'dimension_fields' => json_encode($d['dimension_fields'] ?? []),
                    'natural_key' => json_encode($d['natural_key'] ?? []),
                    'indicator_definitions' => json_encode($d['indicator_definitions'] ?? []),
                    'definition_status' => $d['definition_status'] ?? 'pending_verification',
                    'public_readiness' => $d['public_readiness'] ?? 'ready',
                    'is_public' => (bool) ($d['is_public'] ?? false),
                    'is_active' => (bool) ($d['is_active'] ?? true),
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }

        DB::statement('DROP VIEW IF EXISTS public.dataset_registries CASCADE');
        DB::statement("
            CREATE OR REPLACE VIEW public.dataset_registries AS
            SELECT
                s.id,
                COALESCE(s.legacy_key, s.dataset_key) AS file_name,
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
                s.legacy_key,
                s.display_name,
                s.source_path,
                s.source_group,
                s.canonical_domain,
                s.source_name,
                s.source_file,
                s.target_schema,
                s.target_table,
                s.dataset_type,
                s.grain,
                s.temporal_field,
                s.temporal_type,
                s.dimension_fields,
                s.natural_key,
                s.indicator_definitions,
                s.definition_status,
                s.public_readiness,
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

        Schema::table('system.dataset_registries', function (Blueprint $table) {
            $table->dropIndex(['canonical_domain']);
            $table->dropIndex(['public_readiness']);
            $table->dropColumn([
                'source_path',
                'source_group',
                'canonical_domain',
                'temporal_type',
                'public_readiness',
                'legacy_key'
            ]);
        });
    }
};
