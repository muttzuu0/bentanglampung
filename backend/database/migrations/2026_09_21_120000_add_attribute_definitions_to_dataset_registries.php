<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {
        if (!Schema::hasColumn('system.dataset_registries', 'attribute_definitions')) {
            Schema::table('system.dataset_registries', function (Blueprint $table) {
                $table->jsonb('attribute_definitions')->default('[]')->after('indicator_definitions');
            });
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
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions::jsonb) = 'array' AND jsonb_array_length(s.indicator_definitions::jsonb) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'indicator_key')
                        FROM jsonb_array_elements(s.indicator_definitions::jsonb) elem
                    )
                    ELSE '[]'::jsonb
                END AS headers,
                CASE
                    WHEN s.indicator_definitions IS NOT NULL AND jsonb_typeof(s.indicator_definitions::jsonb) = 'array' AND jsonb_array_length(s.indicator_definitions::jsonb) > 0
                    THEN (
                        SELECT jsonb_agg(elem->>'indicator_key')
                        FROM jsonb_array_elements(s.indicator_definitions::jsonb) elem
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
                s.structure_type,
                s.grain,
                s.temporal_field,
                s.temporal_type,
                s.geography_strategy,
                s.dimension_fields,
                s.natural_key,
                s.indicator_definitions,
                s.attribute_definitions,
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
              AND s.dataset_type != 'master';
        ");
    }

    public function down(): void
    {
        if (Schema::hasColumn('system.dataset_registries', 'attribute_definitions')) {
            Schema::table('system.dataset_registries', function (Blueprint $table) {
                $table->dropColumn('attribute_definitions');
            });
        }
    }
};
