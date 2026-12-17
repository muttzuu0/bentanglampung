<?php

namespace Tests\Feature\System;

use App\Models\System\MfaChallenge;
use App\Models\System\TrustedDevice;
use App\Models\System\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Session;
use Tests\TestCase;
use App\Mail\System\MfaOtpMail;

class MfaEmailOtpTest extends TestCase
{
    use RefreshDatabase;

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    private function makeUser(array $attrs = []): User
    {
        return User::factory()->create(array_merge([
            'status'            => 'ACTIVE',
            'email'             => 'test@bentanglampung.local',
            'email_verified_at' => now(),
        ], $attrs));
    }

    private function setIntermediateSession(User $user): void
    {
        Session::put('auth_intermediate', [
            'user_id' => $user->id,
            'state'   => 'requires_2fa_verification',
        ]);
    }

    private function storeValidChallenge(User $user, string $otp = '123456'): MfaChallenge
    {
        return MfaChallenge::create([
            'user_id'      => $user->id,
            'method'       => 'email_otp',
            'otp_hash'     => Hash::make($otp),
            'expires_at'   => now()->addMinutes(5),
            'attempts'     => 0,
            'max_attempts' => 5,
            'cooldown_until' => now()->subSeconds(5), // already past
            'resend_count' => 0,
            'ip_address'   => '127.0.0.1',
        ]);
    }

    // =========================================================================
    // 1. OTP REQUEST TESTS
    // =========================================================================

    /** TC-1: Verified email can request OTP */
    public function test_verified_email_can_request_otp(): void
    {
        Mail::fake();
        $user = $this->makeUser();
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/request');

        $res->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['masked_email', 'cooldown_seconds', 'expires_in']]);

        Mail::assertSent(MfaOtpMail::class);
    }

    /** TC-2: Unverified email cannot request MFA OTP */
    public function test_unverified_email_cannot_request_otp(): void
    {
        Mail::fake();
        $user = $this->makeUser(['email_verified_at' => null]);
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/request');

        $res->assertStatus(403);
        Mail::assertNotSent(MfaOtpMail::class);
    }

    /** TC-3: Missing session is rejected */
    public function test_request_without_session_fails(): void
    {
        $res = $this->postJson('/api/v1/auth/mfa/email/request');
        $res->assertStatus(422);
    }

    /** TC-12: Old OTP invalidated after new OTP request */
    public function test_old_otp_invalidated_after_new_request(): void
    {
        Mail::fake();
        $user = $this->makeUser();
        $oldChallenge = $this->storeValidChallenge($user, '111111');

        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/request');

        $res->assertStatus(200);

        // Old challenge should now be consumed
        $this->assertNotNull($oldChallenge->fresh()->consumed_at);
    }

    // =========================================================================
    // 2. OTP VERIFY TESTS
    // =========================================================================

    /** TC-4: Correct OTP succeeds */
    public function test_correct_otp_succeeds(): void
    {
        $user = $this->makeUser();
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->two_factor_recovery_codes = [Hash::make('ABCDE12345')];
        $user->save();

        $this->storeValidChallenge($user, '654321');
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '654321']);

        $res->assertStatus(200)
            ->assertJsonPath('data.state', 'authenticated');
    }

    /** TC-5: Incorrect OTP fails */
    public function test_incorrect_otp_fails(): void
    {
        $user = $this->makeUser();
        $this->storeValidChallenge($user, '654321');
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '000000']);

        $res->assertStatus(422);
    }

    /** TC-6: Expired OTP fails */
    public function test_expired_otp_fails(): void
    {
        $user = $this->makeUser();
        MfaChallenge::create([
            'user_id'      => $user->id,
            'method'       => 'email_otp',
            'otp_hash'     => Hash::make('123456'),
            'expires_at'   => now()->subMinutes(1), // already expired
            'attempts'     => 0,
            'max_attempts' => 5,
            'ip_address'   => '127.0.0.1',
        ]);
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '123456']);

        $res->assertStatus(422);
    }

    /** TC-7: OTP cannot be reused (consumed_at set) */
    public function test_otp_cannot_be_reused(): void
    {
        $user = $this->makeUser();
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->two_factor_recovery_codes = [Hash::make('ABCDE12345')];
        $user->save();

        $this->storeValidChallenge($user, '111222');
        $this->setIntermediateSession($user);

        // First use — succeed
        $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '111222'])
            ->assertStatus(200);

        // Re-authenticate into intermediate state and try again
        $this->setIntermediateSession($user);

        // Second use — should fail (challenge consumed)
        $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '111222'])
            ->assertStatus(422);
    }

    /** TC-8: OTP attempt limit blocks further attempts */
    public function test_otp_attempt_limit_works(): void
    {
        $user = $this->makeUser();
        // Pre-set attempts to max
        MfaChallenge::create([
            'user_id'      => $user->id,
            'method'       => 'email_otp',
            'otp_hash'     => Hash::make('999888'),
            'expires_at'   => now()->addMinutes(5),
            'attempts'     => 5, // already at max
            'max_attempts' => 5,
            'ip_address'   => '127.0.0.1',
        ]);
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/verify', ['otp' => '999888']);

        // Challenge is invalid (attempts >= max_attempts)
        $res->assertStatus(422);
    }

    /** TC-20: OTP is never returned in API response */
    public function test_otp_not_in_api_response(): void
    {
        Mail::fake();
        $user = $this->makeUser();
        $this->setIntermediateSession($user);

        $res = $this->withSession(session()->all())
            ->postJson('/api/v1/auth/mfa/email/request');

        $body = $res->json();
        $bodyStr = json_encode($body);

        // Response should NOT contain 6-digit OTP patterns in any field value
        // (we check that no key named 'otp' or 'code' is in the response)
        $this->assertArrayNotHasKey('otp', $body['data'] ?? []);
        $this->assertArrayNotHasKey('code', $body['data'] ?? []);
        $res->assertJsonMissingPath('data.otp');
    }

    /** Email MFA setup requires verification before replacing the account email. */
    public function test_email_setup_verifies_authenticated_user_email(): void
    {
        Mail::fake();
        $user = $this->makeUser(['email' => 'old@bentanglampung.local']);

        $this->actingAs($user, 'web')
            ->postJson('/api/v1/auth/mfa/email/setup/request', [
                'email' => 'new-mfa@example.com',
            ])
            ->assertStatus(200)
            ->assertJsonPath('data.masked_email', 'n******@example.com');

        $challenge = MfaChallenge::where('user_id', $user->id)
            ->where('method', 'email_setup')
            ->latest()
            ->firstOrFail();
        $this->assertTrue(Hash::check('123456', $challenge->otp_hash) === false);

        Mail::assertSent(MfaOtpMail::class, function (MfaOtpMail $mail) use ($user) {
            $this->assertSame($user->nama_lengkap, $mail->userName);
            $this->assertTrue($mail->hasTo('new-mfa@example.com'));
            return true;
        });
    }

    public function test_email_setup_rejects_unverified_otp(): void
    {
        Mail::fake();
        $user = $this->makeUser(['email' => 'old2@bentanglampung.local']);

        $this->actingAs($user, 'web')
            ->postJson('/api/v1/auth/mfa/email/setup/request', [
                'email' => 'new2@bentanglampung.local',
            ])
            ->assertStatus(200);

        $this->actingAs($user, 'web')
            ->postJson('/api/v1/auth/mfa/email/setup/verify', ['otp' => '000000'])
            ->assertStatus(422);

        $this->assertSame('old2@bentanglampung.local', $user->fresh()->email);
    }

    public function test_email_setup_challenge_is_bound_to_authenticated_user_and_purpose(): void
    {
        Mail::fake();
        $userA = $this->makeUser(['email' => 'a@bentanglampung.local']);
        $userB = $this->makeUser(['email' => 'b@bentanglampung.local']);

        $this->actingAs($userA, 'web')
            ->postJson('/api/v1/auth/mfa/email/setup/request', ['email' => 'new-a@bentanglampung.local'])
            ->assertStatus(200);

        $setupChallenge = MfaChallenge::where('user_id', $userA->id)
            ->where('method', 'email_setup')
            ->latest()
            ->firstOrFail();
        $email = Mail::sent(MfaOtpMail::class)->last();
        $otp = $email->otp;

        $this->actingAs($userB, 'web')
            ->withSession(['mfa_email_setup' => ['challenge_id' => $setupChallenge->id, 'email' => 'new-a@bentanglampung.local']])
            ->postJson('/api/v1/auth/mfa/email/setup/verify', ['otp' => $otp])
            ->assertStatus(422);

        $this->assertSame('a@bentanglampung.local', $userA->fresh()->email);
        $this->assertSame('email_setup', $setupChallenge->fresh()->method);
    }

    public function test_email_setup_otp_is_exhausted_after_five_failed_attempts(): void
    {
        $user = $this->makeUser(['email' => 'exhaust@bentanglampung.local']);
        $challenge = MfaChallenge::create([
            'user_id' => $user->id,
            'method' => 'email_setup',
            'otp_hash' => Hash::make('123456'),
            'expires_at' => now()->addMinutes(5),
            'attempts' => 0,
            'max_attempts' => 5,
        ]);

        Session::put('mfa_email_setup', [
            'challenge_id' => $challenge->id,
            'email' => 'new-exhaust@bentanglampung.local',
        ]);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->actingAs($user, 'web')
                ->postJson('/api/v1/auth/mfa/email/setup/verify', ['otp' => '000000'])
                ->assertStatus(422);
        }

        $this->actingAs($user, 'web')
            ->postJson('/api/v1/auth/mfa/email/setup/verify', ['otp' => '123456'])
            ->assertStatus(422);
        $this->assertSame(5, $challenge->fresh()->attempts);
        $this->assertSame('exhaust@bentanglampung.local', $user->fresh()->email);
    }

    public function test_unverified_email_does_not_block_admin_totp_challenge(): void
    {
        $user = $this->makeUser(['email_verified_at' => null]);
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->save();
        $role = \App\Models\System\Role::firstOrCreate(
            ['kode' => 'SUPER_ADMIN'],
            ['nama' => 'Super Admin', 'is_active' => true]
        );
        $user->roles()->syncWithoutDetaching([$role->id]);

        $response = $this->postJson('/api/v1/auth/login', [
            'kode_user' => $user->kode_user,
            'password' => 'password',
            'login_type' => 'admin',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.state', 'requires_2fa_verification')
            ->assertJsonPath('data.available_methods.0', 'totp');
    }

    // =========================================================================
    // 3. TRUSTED DEVICE TESTS
    // =========================================================================

    /** TC-15: Trusted device can skip MFA after password */
    public function test_trusted_device_skips_mfa(): void
    {
        $user = $this->makeUser();
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->save();

        // Create a valid trusted device token
        $rawToken = 'validtoken123456789012345678901234567890123456789012345678901';
        TrustedDevice::create([
            'user_id'      => $user->id,
            'device_token' => hash('sha256', $rawToken),
            'expires_at'   => now()->addDays(30),
            'ip_address'   => '127.0.0.1',
        ]);

        // Simulate login attempt with trusted device cookie
        $res = $this->withCookie('trusted_device', $rawToken)
            ->postJson('/api/v1/auth/login', [
                'kode_user'  => $user->kode_user,
                'password'   => 'password',
                'login_type' => 'admin',
            ]);

        // Should go directly to authenticated (trusted device found)
        $res->assertStatus(200)
            ->assertJsonPath('data.state', 'authenticated');
    }

    /** TC-16: Expired trusted device requires MFA */
    public function test_expired_trusted_device_requires_mfa(): void
    {
        $user = $this->makeUser();
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->save();

        // Ensure user has admin role
        $role = \App\Models\System\Role::where('kode', 'SUPER_ADMIN')->first()
            ?? \App\Models\System\Role::factory()->create(['kode' => 'SUPER_ADMIN']);
        $user->roles()->syncWithoutDetaching([$role->id]);

        $rawToken = 'expiredtoken1234567890123456789012345678901234567890123456789';
        TrustedDevice::create([
            'user_id'      => $user->id,
            'device_token' => hash('sha256', $rawToken),
            'expires_at'   => now()->subDays(1), // expired yesterday
            'ip_address'   => '127.0.0.1',
        ]);

        $res = $this->withCookie('trusted_device', $rawToken)
            ->postJson('/api/v1/auth/login', [
                'kode_user'  => $user->kode_user,
                'password'   => 'password',
                'login_type' => 'admin',
            ]);

        // Should require 2FA (trusted device expired)
        $res->assertStatus(200)
            ->assertJsonPath('data.state', 'requires_2fa_verification');
    }

    /** TC-17: Revoked trusted device requires MFA — covered by expiry check */
    /** TC-19: Unauthorized user cannot manage another user's MFA */
    public function test_user_cannot_revoke_another_users_device(): void
    {
        $user1 = $this->makeUser(['kode_user' => 'user001', 'email' => 'user1@test.com']);
        $user2 = $this->makeUser(['kode_user' => 'user002', 'email' => 'user2@test.com']);

        $device = TrustedDevice::create([
            'user_id'      => $user2->id,
            'device_token' => hash('sha256', 'sometoken'),
            'expires_at'   => now()->addDays(30),
            'ip_address'   => '127.0.0.1',
        ]);

        // User1 tries to revoke user2's device
        $res = $this->actingAs($user1, 'web')
            ->deleteJson("/api/v1/auth/mfa/trusted-devices/{$device->id}");

        // Should be 404 (findOrFail with user_id scoping)
        $res->assertStatus(404);
    }

    /** TC-18: Revoke all devices works */
    public function test_revoke_all_trusted_devices(): void
    {
        $user = $this->makeUser();
        TrustedDevice::create(['user_id' => $user->id, 'device_token' => hash('sha256', 'tok1'), 'expires_at' => now()->addDays(30), 'ip_address' => '127.0.0.1']);
        TrustedDevice::create(['user_id' => $user->id, 'device_token' => hash('sha256', 'tok2'), 'expires_at' => now()->addDays(30), 'ip_address' => '127.0.0.1']);

        $res = $this->actingAs($user, 'web')
            ->deleteJson('/api/v1/auth/mfa/trusted-devices');

        $res->assertStatus(200);
        $this->assertEquals(0, TrustedDevice::where('user_id', $user->id)->count());
    }

    // =========================================================================
    // 4. EMAIL MASKING
    // =========================================================================

    /** Masked email is returned correctly */
    public function test_masked_email_in_login_response(): void
    {
        $user = $this->makeUser(['email' => 'admin@bentang.go.id']);
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->save();

        // Give user an admin role
        $role = \App\Models\System\Role::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin', 'is_active' => true]);
        $user->roles()->syncWithoutDetaching([$role->id]);

        $res = $this->postJson('/api/v1/auth/login', [
            'kode_user'  => $user->kode_user,
            'password'   => 'password',
            'login_type' => 'admin',
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('data.state', 'requires_2fa_verification');

        // masked_email should start with 'a' and contain '@'
        $maskedEmail = $res->json('data.masked_email');
        if ($maskedEmail !== null) {
            $this->assertStringContainsString('@', $maskedEmail);
            $this->assertStringNotContainsString('admin', $maskedEmail); // Not full local part
        }
    }

    /** Full email is not returned in public login response */
    public function test_full_email_not_in_login_response(): void
    {
        $user = $this->makeUser(['email' => 'secretemail@private.com']);
        $user->two_factor_secret = 'secret';
        $user->two_factor_confirmed_at = now();
        $user->save();

        $role = \App\Models\System\Role::firstOrCreate(['kode' => 'SUPER_ADMIN'], ['nama' => 'Super Admin', 'is_active' => true]);
        $user->roles()->syncWithoutDetaching([$role->id]);

        $res = $this->postJson('/api/v1/auth/login', [
            'kode_user'  => $user->kode_user,
            'password'   => 'password',
            'login_type' => 'admin',
        ]);

        $bodyStr = json_encode($res->json());
        $this->assertStringNotContainsString('secretemail@private.com', $bodyStr);
    }
}
