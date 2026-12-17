<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\System\User;
use App\Models\System\Role;
use App\Models\System\Permission;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Throwable;

class CreateAdminCommand extends Command
{

    protected $signature = 'bentang:create-admin';

    protected $description = 'Interactively provision a real administrative user securely';

    public function handle(): int
    {
        $this->info('=====================================');
        $this->info('  BENTANG LAMPUNG ADMIN PROVISIONING');
        $this->info('=====================================');

        $kodeUser = $this->ask('ID Pengguna (e.g. 198001012010011001)');

        if (empty($kodeUser)) {
            $this->error('ID Pengguna is required.');
            return self::FAILURE;
        }

        if (User::where('kode_user', $kodeUser)->exists()) {
            $this->error("A user with ID Pengguna '{$kodeUser}' already exists.");
            return self::FAILURE;
        }

        $namaLengkap = $this->ask('Nama Lengkap (e.g. Administrator)');

        if (empty($namaLengkap)) {
            $this->error('Nama Lengkap is required.');
            return self::FAILURE;
        }

        $password = $this->secret('Kata Sandi');
        $passwordConfirmation = $this->secret('Konfirmasi Kata Sandi');

        if (empty($password) || strlen($password) < 8) {
            $this->error('Kata Sandi wajib diisi minimal 8 karakter.');
            return self::FAILURE;
        }

        if ($password !== $passwordConfirmation) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }

        try {
            DB::beginTransaction();

            $user = User::create([
                'kode_user' => $kodeUser,
                'nama_lengkap' => $namaLengkap,
                'password' => Hash::make($password),
                'status' => User::STATUS_ACTIVE,
                'is_active' => true,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();

            $role = $this->ensureSuperAdminRoleAndPermission();

            if (!$user->roles()->where('role_id', $role->id)->exists()) {
                $user->roles()->attach($role->id);
            }

            DB::commit();

            $this->info("\nAdministrator account securely provisioned!");
            $this->info("ID Pengguna: {$kodeUser}");
            $this->warn("Keep your password safe. It is never printed or stored in plaintext.");

            return self::SUCCESS;
        } catch (Throwable $e) {
            DB::rollBack();
            $this->error('Failed to provision administrator: ' . $e->getMessage());
            return self::FAILURE;
        }
    }

    public function ensureSuperAdminRoleAndPermission(): Role
    {
        $role = Role::firstOrCreate(
            ['kode' => 'SUPER_ADMIN'],
            ['nama' => 'Super Admin', 'deskripsi' => 'Super Administrator', 'is_active' => true]
        );

        $permission = Permission::firstOrCreate(
            ['kode' => 'SUPER_ADMIN'],
            ['nama' => 'Super Admin', 'modul' => 'System', 'deskripsi' => 'Akses administratif tingkat super administrator']
        );

        if (!$role->permissions()->where('permission_id', $permission->id)->exists()) {
            $role->permissions()->attach($permission->id);
        }

        return $role;
    }
}
