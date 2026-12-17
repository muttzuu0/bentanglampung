<?php

namespace Tests\Feature\System;

use App\Models\System\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthMessageContractTest extends TestCase
{
    use DatabaseTransactions;

    public function test_invalid_credentials_message_is_non_enumerating_and_clear(): void
    {
        User::factory()->create([
            'kode_user' => 'admin',
            'password' => Hash::make('correct-password'),
            'status' => User::STATUS_ACTIVE,
            'email_verified_at' => now(),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'kode_user' => 'admin',
            'password' => 'wrong-password',
            'login_type' => 'admin',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('message', 'Validasi gagal.')
            ->assertJsonPath('errors.kode_user.0', 'ID pengguna atau kata sandi tidak sesuai.');
    }

    public function test_inactive_account_message_is_explicit(): void
    {
        User::factory()->create([
            'kode_user' => 'inactive-user',
            'password' => Hash::make('password123'),
            'status' => User::STATUS_INACTIVE,
            'email_verified_at' => now(),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'kode_user' => 'inactive-user',
            'password' => 'password123',
            'login_type' => 'admin',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('errors.kode_user.0', 'Akun Anda tidak aktif. Silakan hubungi administrator.');
    }
}
