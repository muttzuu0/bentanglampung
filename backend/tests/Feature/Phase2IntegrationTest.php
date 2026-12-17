<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\Role;
use App\Models\MasterData\Kabupaten;
use App\Models\System\AuditLog;
use Illuminate\Support\Facades\DB;
use App\Enums\DatasetReadiness;

class Phase2IntegrationTest extends TestCase
{
    use DatabaseTransactions;

    protected $superAdmin;
    protected $operator;
    protected $provinsiId;
    protected $kabupaten1;
    protected $kabupaten2;

    protected function setUp(): void
    {
        parent::setUp();

        // Seed needed roles and permissions
        $roleSuperAdmin = Role::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin', 'level' => 1]);
        $roleOperator = Role::firstOrCreate(['kode' => 'OPERATOR'], ['nama' => 'Operator', 'level' => 3]);

        $permSuperAdmin = DB::table('system.permissions')->insertGetId(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin', 'deskripsi' => 'Super Admin', 'created_at' => now(), 'updated_at' => now()]);
        $permOperator = DB::table('system.permissions')->insertGetId(['kode' => 'OPERATOR', 'nama' => 'Operator', 'deskripsi' => 'Operator', 'created_at' => now(), 'updated_at' => now()]);

        DB::table('system.role_permissions')->insert(['role_id' => $roleSuperAdmin->id, 'permission_id' => $permSuperAdmin]);
        DB::table('system.role_permissions')->insert(['role_id' => $roleOperator->id, 'permission_id' => $permOperator]);

        // Create Super Admin
        $this->superAdmin = User::factory()->create(['status' => 'ACTIVE']);
        $this->superAdmin->roles()->attach($roleSuperAdmin->id);

        // Create Provinsi
        $this->provinsiId = DB::table('master_data.provinsi')->insertGetId([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'kode' => '18',
            'nama' => 'LAMPUNG',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Create Kabupaten
        $this->kabupaten1 = DB::table('master_data.kabupaten')->insertGetId([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'provinsi_id' => $this->provinsiId,
            'kode' => '18.01',
            'nama' => 'KAB. LAMPUNG SELATAN',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->kabupaten2 = DB::table('master_data.kabupaten')->insertGetId([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'provinsi_id' => $this->provinsiId,
            'kode' => '18.02',
            'nama' => 'KAB. LAMPUNG TENGAH',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Create Operator
        $this->operator = User::factory()->create(['status' => 'ACTIVE']);
        $this->operator->roles()->attach(Role::where('kode', 'OPERATOR')->first()->id);
        DB::table('system.operator_scopes')->insert([
            'user_id' => $this->operator->id,
            'scope_type' => 'KABUPATEN',
            'kabupaten_id' => $this->kabupaten1,
        ]);
    }

    public function test_super_admin_dashboard_returns_200()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'kpi' => [
                'total_kabupaten',
                'total_kecamatan',
                'total_desa',
                'dataset_total',
                'dataset_ready',
                'dataset_blocked',
                'submission_ready',
                'submission_approved',
                'submission_rejected',
                'operator_active',
                'operator_suspended',
            ]
        ]);
    }

    public function test_operator_dashboard_admin_returns_403()
    {
        $response = $this->actingAs($this->operator)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_operator_management_by_operator_returns_403()
    {
        $response = $this->actingAs($this->operator)->getJson('/api/v1/admin/operators');
        $response->assertStatus(403);
    }

    public function test_super_admin_can_create_operator_and_scope_is_saved()
    {
        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators', [
            'nama_lengkap' => 'New Operator',
            'username' => 'newoperator',
            'email' => 'new@bentang.id',
            'kode_user' => 'OP-001',
            'kabupaten_ids' => [$this->kabupaten2]
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('system.users', ['username' => 'newoperator']);
        
        $newOperator = User::where('username', 'newoperator')->first();
        $this->assertDatabaseHas('system.operator_scopes', [
            'user_id' => $newOperator->id,
            'kabupaten_id' => $this->kabupaten2,
        ]);

        // Audit log created
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'operator_created',
            'user_id' => $this->superAdmin->id,
        ]);
    }

    public function test_suspend_operator_logs_audit()
    {
        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators/'.$this->operator->id.'/suspend');
        $response->assertStatus(200);

        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'status' => 'SUSPENDED', 'is_active' => false]);
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'operator_suspended',
            'user_id' => $this->superAdmin->id,
        ]);
    }

    public function test_activate_operator_logs_audit()
    {
        $this->operator->update(['status' => 'SUSPENDED', 'is_active' => false]);

        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators/'.$this->operator->id.'/activate');
        $response->assertStatus(200);

        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'status' => 'ACTIVE', 'is_active' => true]);
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'operator_activated',
            'user_id' => $this->superAdmin->id,
        ]);
    }

    public function test_reset_password_requires_password_change_and_logs_audit()
    {
        $this->operator->update(['require_password_change' => false]);

        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators/'.$this->operator->id.'/reset-password');
        $response->assertStatus(200);

        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'require_password_change' => true]);
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'password_reset_by_admin',
            'user_id' => $this->superAdmin->id,
        ]);
    }

    public function test_reset_2fa_clears_secret_and_logs_audit()
    {
        $this->operator->update(['two_factor_secret' => 'SECRET', 'two_factor_confirmed_at' => now()]);

        $response = $this->actingAs($this->superAdmin)->postJson('/api/v1/admin/operators/'.$this->operator->id.'/reset-2fa');
        $response->assertStatus(200);

        $this->assertDatabaseHas('system.users', ['id' => $this->operator->id, 'two_factor_secret' => null, 'two_factor_confirmed_at' => null]);
        $this->assertDatabaseHas('system.audit_logs', [
            'event' => 'two_factor_reset_by_admin',
            'user_id' => $this->superAdmin->id,
        ]);
    }

    public function test_dataset_readiness_returns_status()
    {
        $response = $this->actingAs($this->superAdmin)->getJson('/api/v1/admin/dashboard/readiness');
        $response->assertStatus(200);
        $response->assertJsonPath('datasets.STATISTIK_PENDUDUK', 'NO_DATA');
        $response->assertJsonPath('datasets.PRODUKSI', 'NO_DATA');
    }
}
