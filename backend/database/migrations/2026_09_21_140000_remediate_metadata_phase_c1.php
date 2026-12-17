<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {

        if (Schema::hasTable('staging.parsed_rows')) {
            Schema::table('staging.parsed_rows', function (Blueprint $table) {
                if (!Schema::hasColumn('staging.parsed_rows', 'publication_status')) {
                    $table->string('publication_status', 50)->default('NOT_ELIGIBLE')->index();
                }
            });
        }

        if (Schema::hasTable('staging.raw_rows')) {
            Schema::table('staging.raw_rows', function (Blueprint $table) {
                if (!Schema::hasColumn('staging.raw_rows', 'publication_status')) {
                    $table->string('publication_status', 50)->default('NOT_ELIGIBLE')->index();
                }
            });
        }

        $config = require config_path('canonical_datasets.php');
        $datasets = $config['datasets'] ?? [];

        foreach ($datasets as $d) {
            $key = $d['dataset_key'];
            $existing = DB::table('system.dataset_registries')->where('dataset_key', $key)->first();
            if ($existing) {
                DB::table('system.dataset_registries')->where('dataset_key', $key)->update([
                    'dataset_type' => $d['dataset_type'],
                    'structure_type' => $d['structure_type'],
                    'grain' => $d['grain'],
                    'dimension_fields' => json_encode($d['dimension_fields'] ?? []),
                    'natural_key' => json_encode($d['natural_key'] ?? []),
                    'indicator_definitions' => json_encode($d['indicator_definitions'] ?? []),
                    'attribute_definitions' => json_encode($d['attribute_definitions'] ?? []),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('staging.parsed_rows', 'publication_status')) {
            Schema::table('staging.parsed_rows', function (Blueprint $table) {
                $table->dropColumn('publication_status');
            });
        }

        if (Schema::hasColumn('staging.raw_rows', 'publication_status')) {
            Schema::table('staging.raw_rows', function (Blueprint $table) {
                $table->dropColumn('publication_status');
            });
        }
    }
};
