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
            $table->string('source_hash', 64)->nullable()->after('source_file');
            $table->string('presentation_category', 50)->nullable()->after('canonical_domain');
            $table->integer('presentation_order')->default(0)->after('presentation_category');
            $table->string('geography_strategy', 50)->default('kode_pum')->after('temporal_type');
            $table->string('semantic_confidence', 20)->default('HIGH')->after('definition_status');
            $table->string('evidence_level', 50)->default('raw_plus_parser')->after('semantic_confidence');
            $table->jsonb('evidence_sources')->default('[]')->after('evidence_level');

            $table->index('presentation_category');
            $table->index('semantic_confidence');
            $table->index('evidence_level');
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
                    'category' => $d['presentation_category'] ?? $d['canonical_domain'] ?? 'Umum',
                    'source_name' => 'Prodeskel ' . ($d['source_group'] ?? 'Umum'),
                    'source_file' => $d['source_file'],
                    'source_path' => $d['source_path'] ?? $d['source_file'],
                    'source_hash' => $d['source_hash'] ?? null,
                    'source_group' => $d['source_group'] ?? 'Umum',
                    'canonical_domain' => $d['canonical_domain'] ?? 'umum',
                    'presentation_category' => $d['presentation_category'] ?? null,
                    'presentation_order' => $d['presentation_order'] ?? 0,
                    'target_schema' => $d['target_schema'] ?? 'operasional',
                    'target_table' => $d['target_table'],
                    'dataset_type' => $d['dataset_type'],
                    'grain' => $d['grain'] ?? 'desa',
                    'temporal_field' => $d['temporal_field'] ?? null,
                    'temporal_type' => $d['temporal_type'] ?? 'snapshot',
                    'geography_strategy' => $d['geography_strategy'] ?? 'kode_pum',
                    'dimension_fields' => json_encode($d['dimension_fields'] ?? []),
                    'natural_key' => json_encode($d['natural_key'] ?? []),
                    'indicator_definitions' => json_encode($d['indicator_definitions'] ?? []),
                    'definition_status' => $d['definition_status'] ?? 'pending_verification',
                    'semantic_confidence' => $d['semantic_confidence'] ?? 'HIGH',
                    'evidence_level' => $d['evidence_level'] ?? 'raw_plus_parser',
                    'evidence_sources' => json_encode($d['evidence_sources'] ?? []),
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
                COALESCE(s.presentation_category, s.canonical_domain) AS category,
                s.dataset_type AS type,
                NULL::varchar AS eav_field,
                CASE
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions) = 'array' AND jsonb_array_length(s.indicator_definitions) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'indicator_key')
                        FROM jsonb_array_elements(s.indicator_definitions) elem
                    )
                    ELSE '[]'::jsonb
                END AS headers,
                CASE
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions) = 'array' AND jsonb_array_length(s.indicator_definitions) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'indicator_key')
                        FROM jsonb_array_elements(s.indicator_definitions) elem
                    )
                    ELSE '[]'::jsonb
                END AS indicators,
                s.dataset_key,
                s.legacy_key,
                s.display_name,
                s.source_path,
                s.source_group,
                s.source_file,
                s.source_hash,
                s.canonical_domain,
                s.presentation_category,
                s.presentation_order,
                s.source_name,
                s.target_schema,
                s.target_table,
                s.dataset_type,
                s.grain,
                s.temporal_field,
                s.temporal_type,
                s.geography_strategy,
                s.dimension_fields,
                s.natural_key,
                s.indicator_definitions,
                s.definition_status,
                s.semantic_confidence,
                s.evidence_level,
                s.evidence_sources,
                s.public_readiness,
                s.is_public,
                s.is_active,
                s.created_at,
                s.updated_at
            FROM system.dataset_registries s
            WHERE s.is_active = true
              AND s.is_public = true
              AND s.public_readiness = 'ready'
              AND s.definition_status = 'verified'
              AND s.semantic_confidence = 'HIGH'
              AND s.dataset_type != 'master'
        ");
    }

    public function down(): void
    {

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
                '[]'::jsonb AS headers,
                '[]'::jsonb AS indicators,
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

        Schema::table('system.dataset_registries', function (Blueprint $table) {
            $table->dropIndex(['presentation_category']);
            $table->dropIndex(['semantic_confidence']);
            $table->dropIndex(['evidence_level']);
            $table->dropColumn([
                'source_hash',
                'presentation_category',
                'presentation_order',
                'geography_strategy',
                'semantic_confidence',
                'evidence_level',
                'evidence_sources',
            ]);
        });
    }
};
