<?php

namespace Tests\Feature;

use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\Permission;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminGisTest extends TestCase
{
    use DatabaseTransactions;

    private User $superAdmin;
    private User $operator;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Create master_data.wilayah for testing purposes since it's not in standard migrations
        DB::statement('CREATE SCHEMA IF NOT EXISTS master_data');
        DB::statement('
            CREATE TABLE IF NOT EXISTS master_data.wilayah (
                kode varchar(13) PRIMARY KEY,
                nama varchar(100) NOT NULL,
                geometry geometry(MultiPolygon, 4326)
            )
        ');
        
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

        $this->superAdmin = User::factory()->create();
        $this->superAdmin->roles()->attach($superAdminRole->id);

        $this->operator = User::factory()->create();
        $this->operator->roles()->attach($operatorRole->id);
    }

    public function test_unauthenticated_cannot_access_gis(): void
    {
        $response = $this->getJson('/api/v1/admin/gis/kabupaten');
        $response->assertStatus(401);
    }

    public function test_super_admin_can_access_gis_kabupaten(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->getJson('/api/v1/admin/gis/kabupaten');

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'type',
                     'features' => [
                         '*' => [
                             'type',
                             'geometry',
                             'properties'
                         ]
                     ]
                 ]);
                 
        $this->assertEquals('FeatureCollection', $response->json('type'));
    }

    public function test_super_admin_can_access_gis_kecamatan_with_filter(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->getJson('/api/v1/admin/gis/kecamatan?kode_kabupaten=1871');

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'type',
                     'features' => [
                         '*' => [
                             'type',
                             'geometry',
                             'properties'
                         ]
                     ]
                 ]);
    }

    public function test_super_admin_can_access_gis_desa_with_filter(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->getJson('/api/v1/admin/gis/desa?kode_kecamatan=187102');

        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'type',
                     'features'
                 ]);
    }

    public function test_search_wilayah(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->getJson('/api/v1/admin/gis/search?q=tanjung');

        $response->assertStatus(200);
        $this->assertIsArray($response->json());
    }
}
