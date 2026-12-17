<?php

namespace Tests\Feature\Admin;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\Permission;
use App\Models\MasterData\Kabupaten;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class SuperAdminBackendTest extends TestCase
{
    use DatabaseTransactions;

    protected $superAdmin;
    protected $operator;
    protected $kabupaten;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Setup Roles and Permissions
        $superAdminRole = Role::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin', 'is_active' => true]);
        $operatorRole = Role::firstOrCreate(['kode' => 'OPERATOR'], ['nama' => 'Operator', 'is_active' => true]);

        $superAdminPerm = Permission::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin', 'modul' => 'System']);
        if (!$superAdminRole->permissions()->where('permission_id', $superAdminPerm->id)->exists()) {
            $superAdminRole->permissions()->attach($superAdminPerm->id);
        }

        // 2. Setup Users
        $this->superAdmin = User::factory()->create(['status' => User::STATUS_ACTIVE, 'is_active' => true]);
        $this->superAdmin->roles()->attach($superAdminRole->id);

        $this->operator = User::factory()->create(['status' => User::STATUS_ACTIVE, 'is_active' => true]);
        $this->operator->roles()->attach($operatorRole->id);

        // 3. Setup Mock Kabupaten
        $this->kabupaten = Kabupaten::first();
        if (!$this->kabupaten) {
            $provinsi_id = Str::uuid();
            DB::table('master_data.provinsi')->insert(['id' => $provinsi_id, 'nama' => 'TEST PROV', 'kode' => '1', 'aktif' => true]);
            $kab_id = Str::uuid();
            DB::table('master_data.kabupaten')->insert(['id' => $kab_id, 'provinsi_id' => $provinsi_id, 'nama' => 'TEST KAB', 'kode' => '1', 'aktif' => true]);
            $this->kabupaten = Kabupaten::where('id', $kab_id)->first();
        }
        
        // Mock the permission check middleware
        $this->mock(\App\Services\System\RbacService::class, function ($mock) {
            $mock->shouldReceive('userHasAnyPermission')
                 ->andReturnUsing(function ($user, $permissions) {
                     if (in_array('SUPER_ADMIN', $permissions)) {
                         return $user->id === $this->superAdmin->id;
                     }
                     return false;
                 });
        });
    }

    public function test_operator_cannot_access_admin_dashboard()
    {
        $response = $this->actingAs($this->operator)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_super_admin_can_access_dashboard()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'kpi' => [
                'total_kabupaten',
                'dataset_ready'
            ]
        ]);
    }

    public function test_super_admin_can_get_data_readiness()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/dashboard/readiness');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'datasets' => [
                'kependudukan_penduduk_kk'
            ]
        ]);
    }

    public function test_create_operator()
    {
        $payload = [
            'nama_lengkap' => 'New Operator',
            'username' => 'new.operator',
            'email' => 'new@operator.com',
            'kode_user' => '123456',
            'kabupaten_ids' => [$this->kabupaten->id]
        ];

        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators', $payload);
        $response->assertStatus(201);
        $response->assertJsonPath('nama_lengkap', 'New Operator');
        
        // Assert scope created
        $operatorId = $response->json('id');
        $this->assertDatabaseHas('system.operator_scopes', [
            'user_id' => $operatorId,
            'kabupaten_id' => $this->kabupaten->id
        ]);
        
        // Assert Audit Log
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'operator_created',
            'target_id' => $operatorId
        ]);
    }

    public function test_suspend_and_activate_operator()
    {
        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/operators/{$this->operator->id}/suspend");
        $response->assertStatus(200);
        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'status' => 'SUSPENDED']);
        
        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/operators/{$this->operator->id}/activate");
        $response->assertStatus(200);
        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'status' => 'ACTIVE']);
    }

    public function test_reset_password_forces_change()
    {
        $response = $this->actingAs($this->superAdmin)->postJson("/api/v1/admin/operators/{$this->operator->id}/reset-password");
        $response->assertStatus(200);
        $response->assertJsonStructure(['temporary_password']);
        
        $this->assertDatabaseHas('system.users', [
            'id' => $this->operator->id, 
            'require_password_change' => true
        ]);
    }

    public function test_super_admin_can_get_submissions()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/submissions');
        $response->assertStatus(200);
        $response->assertJsonStructure(['data', 'current_page']);
    }

    public function test_audit_log_index()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/audit-logs');
        $response->assertStatus(200);
        $response->assertJsonStructure(['data', 'current_page']);
    }
}
