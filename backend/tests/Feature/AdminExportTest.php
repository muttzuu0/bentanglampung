<?php

namespace Tests\Feature;

use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\Permission;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminExportTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        $superAdminRole = Role::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin']);
        $operatorRole = Role::firstOrCreate(['kode' => 'OPERATOR'], ['nama' => 'Operator']);

        $superAdminPermId = DB::table('system.permissions')->insertGetId([
            'kode' => 'SUPER_ADMIN',
            'nama' => 'SUPER_ADMIN',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        
        DB::table('system.role_permissions')->insert([
            'role_id' => $superAdminRole->id,
            'permission_id' => $superAdminPermId,
            'created_at' => now(),
        ]);

        $this->admin = User::factory()->create();
        $this->admin->roles()->attach($superAdminRole->id);

        $this->operator = User::factory()->create();
        $this->operator->roles()->attach($operatorRole->id);

        $provId = '123e4567-e89b-12d3-a456-426614174003';
        $kabId = '123e4567-e89b-12d3-a456-426614174001';
        $kecId = '123e4567-e89b-12d3-a456-426614174002';
        $desaId = '123e4567-e89b-12d3-a456-426614174000';
        $etlRunId = '123e4567-e89b-12d3-a456-426614174055';
        $stagingRawId = '123e4567-e89b-12d3-a456-426614174099';

        DB::table('master_data.provinsi')->insertOrIgnore(['id' => $provId, 'nama' => 'Provinsi Test', 'kode' => 'PROV']);
        DB::table('master_data.kabupaten')->insertOrIgnore(['id' => $kabId, 'provinsi_id' => $provId, 'nama' => 'Kabupaten Test', 'kode' => 'KAB']);
        DB::table('master_data.kecamatan')->insertOrIgnore(['id' => $kecId, 'kabupaten_id' => $kabId, 'nama' => 'Kecamatan Test', 'kode' => 'KEC']);
        DB::table('master_data.desa')->insertOrIgnore(['id' => $desaId, 'kecamatan_id' => $kecId, 'nama' => 'Desa Test', 'kode' => 'DESA']);
        
        DB::table('operasional.etl_run')->insertOrIgnore([
            'id' => $etlRunId,
            'started_at' => now(),
            'source_name' => 'test.csv',
            'status' => 'COMPLETED',
        ]);
        
        DB::table('operasional.etl_staging_raw')->insertOrIgnore([
            'id' => $stagingRawId,
            'run_id' => $etlRunId,
            'source_file' => 'test.csv',
            'source_row' => 1,
            'raw_data' => json_encode(['jumlah_penduduk' => 100]),
            'status' => 'MAPPED',
        ]);
        
        DB::table('operasional.statistik_penduduk')->insertOrIgnore([
            'id' => '123e4567-e89b-12d3-a456-426614174010',
            'desa_id' => $desaId,
            'staging_raw_id' => '123e4567-e89b-12d3-a456-426614174099',
            'jumlah_penduduk' => 100,
            'laki_laki' => 50,
            'perempuan' => 50,
            'jumlah_kk' => 25,
            'kepadatan' => 10.5,
            'tanggal_update' => '2026-08-01',
        ]);
    }

    public function test_anonymous_cannot_access_export()
    {
        $response = $this->getJson('/api/v1/admin/export/datasets');
        $response->assertStatus(401);
    }

    public function test_operator_cannot_access_export()
    {
        $response = $this->actingAs($this->operator)->getJson('/api/v1/admin/export/datasets');
        $response->assertStatus(403);
    }

    public function test_admin_can_list_exportable_datasets()
    {
        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/export/datasets');
        
        $response->assertStatus(200);
        $response->assertJsonFragment(['id' => 'STATISTIK_PENDUDUK']);
        $response->assertJsonFragment(['id' => 'PRODUKSI']); // Produksi is now unblocked for data viewing
    }

    public function test_admin_can_preview_dataset()
    {
        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/export/STATISTIK_PENDUDUK/preview');
        
        $response->assertStatus(200);
        $response->assertJsonPath('total', 1);
        $response->assertJsonPath('data.0.jumlah_penduduk', 100);
        $response->assertJsonPath('data.0.nama_desa', 'Desa Test');
    }

    public function test_admin_can_export_csv()
    {
        $response = $this->actingAs($this->admin)->get('/api/v1/admin/export/STATISTIK_PENDUDUK?format=csv');
        
        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
        $response->assertHeader('Content-Disposition');
        
        // Assert Audit Log was created
        $this->assertDatabaseHas('system.audit_logs', [
            'user_id' => $this->admin->id,
            'event' => 'EXPORT_DATA',
            'target_id' => 'STATISTIK_PENDUDUK',
        ]);
    }

    public function test_admin_can_export_xlsx()
    {
        $response = $this->actingAs($this->admin)->get('/api/v1/admin/export/STATISTIK_PENDUDUK?format=xlsx');
        
        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }
}
