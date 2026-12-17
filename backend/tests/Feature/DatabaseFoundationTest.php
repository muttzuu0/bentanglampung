<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use Illuminate\Support\Str;

class DatabaseFoundationTest extends TestCase
{
    public function test_laravel_database_connection()
    {
        $this->assertNotNull(DB::connection()->getPdo());
        $expectedDb = (string) config('database.connections.' . config('database.default') . '.database');
        $this->assertEquals($expectedDb, DB::connection()->getDatabaseName());
    }

    public function test_postgis_availability()
    {
        $result = DB::select("SELECT PostGIS_full_version() AS version");
        $this->assertNotEmpty($result);
        $this->assertStringContainsString('POSTGIS=', $result[0]->version);
    }

    public function test_uuid_generation()
    {
        $result = DB::select("SELECT uuid_generate_v4() AS uuid");
        $this->assertNotEmpty($result);
        $this->assertTrue(Str::isUuid($result[0]->uuid));
    }

    public function test_master_table_existence()
    {
        $tables = [
            'master_data.provinsi',
            'master_data.kabupaten',
            'master_data.kecamatan',
            'master_data.desa'
        ];

        foreach ($tables as $table) {
            $parts = explode('.', $table);
            $schema = $parts[0];
            $tableName = $parts[1];

            $exists = DB::selectOne("
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = ? 
                    AND table_name = ?
                )
            ", [$schema, $tableName])->exists;

            $this->assertTrue($exists, "Table {$table} does not exist.");
        }
    }

    public function test_geometry_column_and_srid()
    {
        // verify geometry column in desa
        $columnInfo = DB::selectOne("
            SELECT type, srid 
            FROM geometry_columns 
            WHERE f_table_schema = 'master_data' 
            AND f_table_name = 'desa' 
            AND f_geometry_column = 'geometry'
        ");

        $this->assertNotNull($columnInfo, "Geometry column in master_data.desa not found.");
        $this->assertEquals('MULTIPOLYGON', strtoupper($columnInfo->type));
        $this->assertEquals(4326, $columnInfo->srid);
    }

    public function test_spatial_index_existence()
    {
        $indexInfo = DB::selectOne("
            SELECT indexname, indexdef
            FROM pg_indexes
            WHERE schemaname = 'master_data'
            AND tablename = 'desa'
            AND indexname = 'desa_geometry_gist'
        ");

        $this->assertNotNull($indexInfo, "Spatial index desa_geometry_gist not found.");
        $this->assertStringContainsString('gist', strtolower($indexInfo->indexdef));
    }

    public function test_foreign_key_existence()
    {
        // verify that desa has a foreign key to kecamatan
        $fkInfo = DB::selectOne("
            SELECT
                tc.table_schema, 
                tc.constraint_name, 
                tc.table_name, 
                kcu.column_name, 
                ccu.table_schema AS foreign_table_schema,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name 
            FROM 
                information_schema.table_constraints AS tc 
                JOIN information_schema.key_column_usage AS kcu
                  ON tc.constraint_name = kcu.constraint_name
                  AND tc.table_schema = kcu.table_schema
                JOIN information_schema.constraint_column_usage AS ccu
                  ON ccu.constraint_name = tc.constraint_name
                  AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = 'desa' AND kcu.column_name = 'kecamatan_id';
        ");

        $this->assertNotNull($fkInfo, "Foreign key for kecamatan_id in desa not found.");
        $this->assertEquals('kecamatan', $fkInfo->foreign_table_name);
        $this->assertEquals('master_data', $fkInfo->foreign_table_schema);
        $this->assertEquals('id', $fkInfo->foreign_column_name);
    }
}
