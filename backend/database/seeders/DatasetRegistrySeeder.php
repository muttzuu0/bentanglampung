<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatasetRegistrySeeder extends Seeder
{

    public function run(): void
    {
        $configPath = config_path('canonical_datasets.php');
        $datasets = config('canonical_datasets.datasets');
        if (empty($datasets) && file_exists($configPath)) {
            $loaded = require $configPath;
            $datasets = $loaded['datasets'] ?? [];
        }

        if (empty($datasets)) {
            $this->command->error('No canonical datasets found in config/canonical_datasets.php');
            return;
        }

        $now = now();
        $count = 0;

        foreach ($datasets as $d) {
            DB::table('system.dataset_registries')->updateOrInsert(
                ['dataset_key' => $d['dataset_key']],
                [
                    'legacy_key' => $d['legacy_key'] ?? null,
                    'legacy_keys' => json_encode($d['legacy_keys'] ?? []),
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
                    'structure_type' => $d['structure_type'] ?? 'flat',
                    'grain' => $d['grain'] ?? 'desa',
                    'temporal_field' => $d['temporal_field'] ?? null,
                    'temporal_type' => $d['temporal_type'] ?? 'snapshot',
                    'geography_strategy' => $d['geography_strategy'] ?? 'kode_pum',
                    'dimension_fields' => json_encode($d['dimension_fields'] ?? []),
                    'natural_key' => json_encode($d['natural_key'] ?? []),
                    'indicator_definitions' => json_encode($d['indicator_definitions'] ?? []),
                    'attribute_definitions' => json_encode($d['attribute_definitions'] ?? []),
                    'definition_status' => $d['definition_status'] ?? 'pending_verification',
                    'semantic_confidence' => $d['semantic_confidence'] ?? 'HIGH',
                    'evidence_level' => $d['evidence_level'] ?? 'raw_plus_parser',
                    'evidence_sources' => json_encode($d['evidence_sources'] ?? []),
                    'public_readiness' => $d['public_readiness'] ?? 'ready',
                    'is_public' => (bool) ($d['is_public'] ?? false),
                    'is_active' => (bool) ($d['is_active'] ?? true),
                    'updated_at' => $now,
                ]
            );
            $count++;
        }

        $this->command->info("Successfully seeded {$count} canonical dataset registries into system.dataset_registries.");
    }
}
