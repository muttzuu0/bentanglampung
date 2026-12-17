<?php

namespace Tests\Feature\System;

use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\DataSubmission;
use App\Models\System\AuditLog;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
    }

    public function test_dashboard_requires_authentication()
    {
        $response = $this->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(401);
    }

    public function test_dashboard_requires_super_admin()
    {
        // Create operator user
        $operatorRole = Role::firstOrCreate(['kode' => 'OPERATOR', 'nama' => 'Operator']);
        $user = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $user->roles()->attach($operatorRole->id);

        $response = $this->actingAs($user)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_dashboard_returns_real_kpi_and_data()
    {
        $superAdminRole = Role::firstOrCreate(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin']);
        $permission = \App\Models\System\Permission::firstOrCreate(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin Permission']);
        if (!$superAdminRole->permissions()->where('kode', 'SUPER_ADMIN')->exists()) {
            $superAdminRole->permissions()->attach($permission->id);
        }
        
        $user = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $user->roles()->attach($superAdminRole->id);

        $response = $this->actingAs($user)->getJson('/api/v1/admin/dashboard');
        
        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'kpi' => [
                         'total_kabupaten',
                         'total_kecamatan',
                         'total_desa',
                         'dataset_total',
                         'dataset_ready',
                         'dataset_blocked',
                         'total_fact_rows',
                         'total_indicators',
                         'submission_ready',
                         'submission_approved',
                         'submission_rejected',
                         'unread_contacts',
                         'total_contacts',
                         'total_audit_logs',
                     ],
                     'recent_submissions',
                     'recent_activities',
                     'recent_contacts',
                 ]);
                 
        // Verify sensitive fields are hidden
        if (count($response->json('recent_activities')) > 0) {
            $activity = $response->json('recent_activities.0');
            $this->assertArrayNotHasKey('email', $activity['user'] ?? []);
            $this->assertArrayNotHasKey('password', $activity['user'] ?? []);
            $this->assertArrayNotHasKey('two_factor_secret', $activity['user'] ?? []);
        }
    }

    public function test_dashboard_readiness_returns_data()
    {
        $superAdminRole = Role::firstOrCreate(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin']);
        $permission = \App\Models\System\Permission::firstOrCreate(['kode' => 'SUPER_ADMIN', 'nama' => 'Super Admin Permission']);
        if (!$superAdminRole->permissions()->where('kode', 'SUPER_ADMIN')->exists()) {
            $superAdminRole->permissions()->attach($permission->id);
        }
        
        $user = User::factory()->create(['status' => User::STATUS_ACTIVE]);
        $user->roles()->attach($superAdminRole->id);

        $response = $this->actingAs($user)->getJson('/api/v1/admin/dashboard/readiness');
        
        $response->assertStatus(200)
                 ->assertJsonStructure([
                     'datasets'
                 ]);
    }
}
