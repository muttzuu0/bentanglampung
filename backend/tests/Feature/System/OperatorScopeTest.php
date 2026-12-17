<?php

namespace Tests\Feature\System;

use App\Models\System\User;
use App\Models\System\Role;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OperatorScopeTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Define routes for testing middleware since they might not be fully defined in api.php yet for this specific test pattern
        \Illuminate\Support\Facades\Route::get('api/v1/kabupaten/{id}', function () {
            return response()->json(['success' => true]);
        })->middleware(['web', 'operator_scope']);
        
        \Illuminate\Support\Facades\Route::get('api/v1/desa/{id}', function () {
            return response()->json(['success' => true]);
        })->middleware(['web', 'operator_scope']);
        
        \Illuminate\Support\Facades\Route::get('api/v1/admin/super', function () {
            return response()->json(['success' => true]);
        })->middleware(['web', 'operator_scope', 'permission:MANAGE_SYSTEM']);
    }

    public function test_super_admin_bypasses_scope()
    {
        $user = User::factory()->create();
        $role = Role::create(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin']);
        $user->roles()->attach($role);

        $response = $this->actingAs($user)->getJson('/api/v1/kabupaten/some-uuid');

        $response->assertStatus(200);
    }

    public function test_operator_own_scope_access()
    {
        $user = User::factory()->create();
        $role = Role::create(['kode' => 'OPERATOR', 'nama' => 'Operator']);
        $user->roles()->attach($role);

        $provinsiId = DB::table('master_data.provinsi')->insertGetId(['kode' => '18', 'nama' => 'Lampung', 'aktif' => true]);
        
        DB::table('master_data.kabupaten')->insert([
            'id' => '11111111-1111-1111-1111-111111111111',
            'provinsi_id' => $provinsiId,
            'kode' => '1801',
            'nama' => 'Kabupaten A'
        ]);

        DB::table('system.operator_scopes')->insert([
            'user_id' => $user->id,
            'kabupaten_id' => '11111111-1111-1111-1111-111111111111'
        ]);

        $response = $this->actingAs($user)->getJson('/api/v1/kabupaten/11111111-1111-1111-1111-111111111111');

        $response->assertStatus(200);
    }

    public function test_operator_cross_scope_access_denied()
    {
        $user = User::factory()->create();
        $role = Role::create(['kode' => 'OPERATOR', 'nama' => 'Operator']);
        $user->roles()->attach($role);

        $provinsiId = DB::table('master_data.provinsi')->insertGetId(['kode' => '18', 'nama' => 'Lampung', 'aktif' => true]);
        
        DB::table('master_data.kabupaten')->insert([
            'id' => '11111111-1111-1111-1111-111111111111',
            'provinsi_id' => $provinsiId,
            'kode' => '1801',
            'nama' => 'Kabupaten A'
        ]);
        
        DB::table('master_data.kabupaten')->insert([
            'id' => '22222222-2222-2222-2222-222222222222',
            'provinsi_id' => $provinsiId,
            'kode' => '1802',
            'nama' => 'Kabupaten B'
        ]);

        DB::table('system.operator_scopes')->insert([
            'user_id' => $user->id,
            'kabupaten_id' => '11111111-1111-1111-1111-111111111111'
        ]);

        $response = $this->actingAs($user)->getJson('/api/v1/kabupaten/22222222-2222-2222-2222-222222222222');

        $response->assertStatus(403)
                 ->assertJsonPath('message', 'Anda tidak memiliki akses ke wilayah ini (Luar Scope).');
    }

    public function test_operator_desa_in_scope_access()
    {
        $user = User::factory()->create();
        $role = Role::create(['kode' => 'OPERATOR', 'nama' => 'Operator']);
        $user->roles()->attach($role);

        $provinsiId = DB::table('master_data.provinsi')->insertGetId(['kode' => '18', 'nama' => 'Lampung', 'aktif' => true]);
        
        DB::table('master_data.kabupaten')->insert([
            'id' => '11111111-1111-1111-1111-111111111111',
            'provinsi_id' => $provinsiId,
            'kode' => '1801',
            'nama' => 'Kabupaten A'
        ]);

        $kecamatanId = DB::table('master_data.kecamatan')->insertGetId([
            'kabupaten_id' => '11111111-1111-1111-1111-111111111111',
            'kode' => '180101',
            'nama' => 'Kecamatan A'
        ]);

        $desaId = DB::table('master_data.desa')->insertGetId([
            'kecamatan_id' => $kecamatanId,
            'kode' => '1801012001',
            'nama' => 'Desa A'
        ]);

        DB::table('system.operator_scopes')->insert([
            'user_id' => $user->id,
            'kabupaten_id' => '11111111-1111-1111-1111-111111111111'
        ]);

        $response = $this->actingAs($user)->getJson('/api/v1/desa/' . $desaId);

        $response->assertStatus(200);
    }
    
    public function test_operator_privilege_escalation_denied()
    {
        $user = User::factory()->create();
        $role = Role::create(['kode' => 'OPERATOR', 'nama' => 'Operator']);
        $user->roles()->attach($role);

        // Try to access super admin route, should fail because permission middleware denies it (403) or missing route
        // Assuming there is a permission check middleware
        
        $response = $this->actingAs($user)->getJson('/api/v1/admin/super');
        $response->assertStatus(403);
    }
}
