<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;
use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\DataSubmission;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminApprovalTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Ensure roles exist
        Role::firstOrCreate(['nama' => 'SUPER_ADMIN'], ['kode' => 'SUPER_ADMIN']);
        Role::firstOrCreate(['nama' => 'OPERATOR'], ['kode' => 'OPERATOR']);
    }

    private function createAdmin()
    {
        $admin = User::factory()->create();
        $role = Role::where('kode', 'SUPER_ADMIN')->first();
        $admin->roles()->attach($role->id);

        $permissionId = DB::table('system.permissions')->insertGetId([
            'kode' => 'SUPER_ADMIN',
            'nama' => 'SUPER_ADMIN',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        
        DB::table('system.role_permissions')->insert([
            'role_id' => $role->id,
            'permission_id' => $permissionId,
            'created_at' => now(),
        ]);

        return $admin;
    }

    private function createOperator()
    {
        $operator = User::factory()->create();
        $role = Role::where('kode', 'OPERATOR')->first();
        $operator->roles()->attach($role->id);
        return $operator;
    }

    private function createSubmission($status = 'READY_FOR_REVIEW')
    {
        return DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'STATISTIK_PENDUDUK',
            'status' => $status,
            'submitted_by' => $this->createOperator()->id,
            'submitted_at' => now(),
        ]);
    }

    public function test_anonymous_is_rejected_from_approval()
    {
        $submission = $this->createSubmission();
        $response = $this->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
        $response->assertStatus(401);
    }

    public function test_operator_is_rejected_from_approval()
    {
        $operator = $this->createOperator();
        $submission = $this->createSubmission();
        
        $response = $this->actingAs($operator, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submission->id}/approve");
             
        $response->assertStatus(403);
    }

    public function test_admin_can_reject_submission()
    {
        $admin = $this->createAdmin();
        $submission = $this->createSubmission('READY_FOR_REVIEW');

        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submission->id}/reject", [
                 'rejection_reason' => 'Data tidak valid'
             ]);

        $response->assertStatus(200);

        // Verify DB
        $this->assertDatabaseHas('system.data_submissions', [
            'id' => $submission->id,
            'status' => 'REJECTED',
            'rejected_by' => $admin->id,
            'rejection_reason' => 'Data tidak valid'
        ]);

        // Verify Audit Log
        $this->assertDatabaseHas('system.audit_logs', [
            'user_id' => $admin->id,
            'event' => 'REJECT_SUBMISSION',
            'target_id' => $submission->id
        ]);
    }

    public function test_invalid_state_transition_is_rejected()
    {
        $admin = $this->createAdmin();
        
        // Cannot approve DRAFT
        $submissionDraft = $this->createSubmission('DRAFT');
        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submissionDraft->id}/approve");
        $response->assertStatus(409);

        // Cannot approve already APPROVED
        $submissionApproved = $this->createSubmission('APPROVED_AND_PUBLISHED');
        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submissionApproved->id}/approve");
        $response->assertStatus(409);
        
        // Cannot reject already REJECTED
        $submissionRejected = $this->createSubmission('REJECTED');
        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submissionRejected->id}/reject", [
                 'rejection_reason' => 'Reason'
             ]);
        $response->assertStatus(409);
    }

    public function test_nonexistent_submission_404()
    {
        $admin = $this->createAdmin();
        $randomUuid = Str::uuid()->toString();
        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$randomUuid}/approve");
        $response->assertStatus(404);
    }
    
    // We intentionally mock/skip the full successful publishing test if we don't have all the master data seeded for StatistikPendudukPublisher
    // But we can at least test the happy path if the publisher returns quickly or throws an error.
    public function test_approval_handles_publishing_failure_with_rollback()
    {
        $admin = $this->createAdmin();
        // Give it a dataset that doesn't have a publisher to trigger 501
        $submission = DataSubmission::create([
            'id' => Str::uuid(),
            'dataset_identifier' => 'UNIMPLEMENTED_DATASET',
            'status' => 'READY_FOR_REVIEW',
            'submitted_by' => $this->createOperator()->id,
            'submitted_at' => now(),
        ]);

        $response = $this->actingAs($admin, 'sanctum')
             ->postJson("/api/v1/admin/approvals/{$submission->id}/approve");

        $response->assertStatus(501);

        // Verify it rolled back and is STILL READY_FOR_REVIEW
        $this->assertDatabaseHas('system.data_submissions', [
            'id' => $submission->id,
            'status' => 'READY_FOR_REVIEW'
        ]);
        
        // Verify NO audit log was written
        $this->assertDatabaseMissing('system.audit_logs', [
            'event' => 'APPROVE_SUBMISSION',
            'target_id' => $submission->id
        ]);
    }
}
