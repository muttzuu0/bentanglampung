<?php
namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GeometryAudit extends Command
{
    protected $signature = 'audit:geometry';

    public function handle()
    {
        $tables = ['kabupaten', 'kecamatan', 'desa'];

        $this->info("=== SPATIAL CAPABILITY AUDIT ===");

        foreach ($tables as $table) {
            $this->info("\nChecking master_data.{$table}...");

            $columns = DB::select("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'master_data' AND table_name = ?", [$table]);
            $hasGeometry = collect($columns)->contains('column_name', 'geometry');

            $this->info("Column 'geometry' exists: " . ($hasGeometry ? 'YES' : 'NO'));

            if ($hasGeometry) {
                $stats = DB::selectOne("
                    SELECT
                        COUNT(*) as total_rows,
                        COUNT(geometry) as with_geometry,
                        COUNT(CASE WHEN geometry IS NOT NULL AND ST_IsValid(geometry) THEN 1 END) as valid_geometry,
                        MAX(ST_GeometryType(geometry)) as type,
                        MAX(ST_SRID(geometry)) as srid
                    FROM master_data.{$table}
                ");

                $this->info("Total Rows: {$stats->total_rows}");
                $this->info("Rows with Geometry: {$stats->with_geometry}");
                $this->info("Valid Geometries: {$stats->valid_geometry}");
                $this->info("Geometry Type: {$stats->type}");
                $this->info("SRID: {$stats->srid}");
            } else {
                $total = DB::table("master_data.{$table}")->count();
                $this->info("Total Rows: {$total}");
            }
        }
    }
}
