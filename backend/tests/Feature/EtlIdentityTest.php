<?php

namespace Tests\Feature;

use App\Models\System\User;
use App\Models\System\Role;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Process;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EtlIdentityTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->mock(\App\Services\System\RbacService::class, function ($mock) {
            $mock->shouldReceive('userHasAnyPermission')
                 ->andReturnUsing(function ($user, $permissions) {
                     return in_array('OPERATOR', $permissions) && $user->id !== 999;
                 });
        });
    }

    private function createOperator()
    {
        return User::factory()->create();
    }

    public function test_authenticated_operator_a_triggers_etl()
    {
        Storage::fake('local');
        Process::fake();

        $operatorA = $this->createOperator();
        $file = UploadedFile::fake()->create('penduduk_a.csv', 100);

        $response = $this->actingAs($operatorA)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ]);

        $response->assertStatus(200);

        Process::assertRan(function ($process) use ($operatorA) {
            $cmd = implode(' ', (array) $process->command);
            return str_contains($cmd, '--submitted-by ' . $operatorA->id);
        });
    }

    public function test_authenticated_operator_b_triggers_etl()
    {
        Storage::fake('local');
        Process::fake();

        $operatorB = $this->createOperator();
        $file = UploadedFile::fake()->create('penduduk_b.csv', 100);

        $response = $this->actingAs($operatorB)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ]);

        $response->assertStatus(200);

        Process::assertRan(function ($process) use ($operatorB) {
            $cmd = implode(' ', (array) $process->command);
            return str_contains($cmd, '--submitted-by ' . $operatorB->id);
        });
    }

    public function test_frontend_attempts_to_provide_different_submitted_by_is_ignored()
    {
        Storage::fake('local');
        Process::fake();

        $operator = $this->createOperator();
        $file = UploadedFile::fake()->create('penduduk_fake.csv', 100);

        // Attempting to spoof as User ID 1
        $response = $this->actingAs($operator)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
            'submitted_by' => 1,
            'user_id' => 1,
            'actor_id' => 1,
        ]);

        $response->assertStatus(200);

        // The process must run with the authenticated operator's ID, NOT ID 1
        Process::assertRan(function ($process) use ($operator) {
            $cmd = implode(' ', (array) $process->command);
            return str_contains($cmd, '--submitted-by ' . $operator->id) &&
                   !str_contains($cmd, '--submitted-by 1 ');
        });
    }

    public function test_missing_identity_fails_safely()
    {
        Storage::fake('local');
        Process::fake();

        $file = UploadedFile::fake()->create('penduduk_anon.csv', 100);

        // Unauthenticated request
        $response = $this->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ]);

        // Should return 401 Unauthorized
        $response->assertStatus(401);
        
        Process::assertNothingRan();
    }

    public function test_operator_authorization_remains_intact()
    {
        Storage::fake('local');
        Process::fake();

        $file = UploadedFile::fake()->create('penduduk_auth.csv', 100);

        // 1. Anonymous
        $this->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ])->assertStatus(401);

        // 2. Unauthorized role (user with no roles)
        $unauthorizedUser = User::factory()->create(['id' => 999]);
        $this->actingAs($unauthorizedUser)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ])->assertStatus(403);

        // 3. Authorized Operator
        $operator = $this->createOperator();
        $this->actingAs($operator)->postJson('/api/v1/operator/etl/import', [
            'domain' => 'penduduk',
            'file' => $file,
        ])->assertStatus(200);
    }
}
