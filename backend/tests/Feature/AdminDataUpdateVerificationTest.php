<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\DataSubmission;
use Illuminate\Support\Facades\DB;

class AdminDataUpdateVerificationTest extends TestCase
{
    // Don't use RefreshDatabase, we want to test against the real dev DB state

    public function test_admin_can_access_summary()
    {
        $admin = User::whereHas('roles', function($q) { $q->where('nama', 'SUPER_ADMIN'); })->first();
        if (!$admin) {
            $this->markTestSkipped('No admin user found.');
        }

        $response = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/submissions/summary');
        
        $response->assertStatus(200);
        $response->assertJsonStructure(['total', 'pending', 'approved', 'rejected']);
    }

    public function test_admin_can_access_submissions_list()
    {
        $admin = User::whereHas('roles', function($q) { $q->where('nama', 'SUPER_ADMIN'); })->first();
        if (!$admin) {
            $this->markTestSkipped('No admin user found.');
        }

        $response = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/submissions');
        
        $response->assertStatus(200);
        $response->assertJsonStructure(['data', 'current_page', 'last_page']);
    }

    public function test_anonymous_is_rejected()
    {
        $response = $this->getJson('/api/v1/admin/submissions');
        $response->assertStatus(401);
    }

    public function test_operator_is_rejected()
    {
        $operator = User::whereHas('roles', function($q) { $q->where('nama', 'OPERATOR'); })->first();
        if (!$operator) {
            $this->markTestSkipped('No operator user found.');
        }

        $response = $this->actingAs($operator, 'sanctum')->getJson('/api/v1/admin/submissions');
        $response->assertStatus(403);
    }

    public function test_submission_details_404_if_missing()
    {
        $admin = User::whereHas('roles', function($q) { $q->where('nama', 'SUPER_ADMIN'); })->first();
        if (!$admin) {
            $this->markTestSkipped('No admin user found.');
        }

        // We know DB is empty, so this should 404
        $response = $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/submissions/nonexistent-id');
        $response->assertStatus(404);
    }
}
