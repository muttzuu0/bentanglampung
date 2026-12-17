<?php

namespace Database\Seeders;

use App\Models\System\Permission;
use App\Models\System\Role;
use App\Models\System\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class AdminUserSeeder extends Seeder
{
    public const DEFAULT_KODE_USER = 'ADM-BENTANG-01';
    public const DEFAULT_USERNAME = 'admin';
    public const DEFAULT_NAME = 'Administrator BENTANG Lampung';

    public function run(): void
    {
        $adminEmail = trim((string) env('ADMIN_EMAIL', ''));
        if (
            $adminEmail === ''
            || !filter_var($adminEmail, FILTER_VALIDATE_EMAIL)
            || str_ends_with(strtolower($adminEmail), '@example.com')
        ) {
            throw new RuntimeException(
                'Environment variable ADMIN_EMAIL wajib diisi dengan alamat email administrator yang valid (bukan @example.com) sebelum menjalankan AdminUserSeeder.'
            );
        }

        $adminPassword = (string) env('ADMIN_PASSWORD', '');
        if (trim($adminPassword) === '' || strlen($adminPassword) < 12) {
            throw new RuntimeException(
                'Environment variable ADMIN_PASSWORD wajib diisi minimal 12 karakter sebelum menjalankan AdminUserSeeder. Jangan gunakan password default hardcoded.'
            );
        }

        $adminUsername = trim((string) env('ADMIN_USERNAME', self::DEFAULT_USERNAME)) ?: self::DEFAULT_USERNAME;
        $adminName = trim((string) env('ADMIN_NAME', self::DEFAULT_NAME)) ?: self::DEFAULT_NAME;
        $requirePasswordChange = filter_var(
            env('ADMIN_REQUIRE_PASSWORD_CHANGE', true),
            FILTER_VALIDATE_BOOLEAN
        );

        DB::transaction(function () use ($adminEmail, $adminPassword, $adminUsername, $adminName, $requirePasswordChange): void {

            User::where('email', 'test@example.com')
                ->where('username', 'testuser')
                ->whereDoesntHave('roles')
                ->delete();

            $role = Role::updateOrCreate(
                ['kode' => 'SUPER_ADMIN'],
                [
                    'nama' => 'Administrator',
                    'deskripsi' => 'Administrator tunggal pengelola portal dan data geospasial BENTANG Lampung',
                    'is_active' => true,
                ]
            );

            $permissions = [
                [
                    'kode' => 'SUPER_ADMIN',
                    'nama' => 'Super Admin',
                    'modul' => 'System',
                    'deskripsi' => 'Akses penuh seluruh fitur panel administrator',
                ],
                [
                    'kode' => 'OPERASIONAL_VIEW',
                    'nama' => 'Akses Data Operasional',
                    'modul' => 'Operasional',
                    'deskripsi' => 'Melihat dan mengelola seluruh dataset operasional',
                ],
            ];

            foreach ($permissions as $permData) {
                $permission = Permission::updateOrCreate(
                    ['kode' => $permData['kode']],
                    [
                        'nama' => $permData['nama'],
                        'modul' => $permData['modul'],
                        'deskripsi' => $permData['deskripsi'],
                    ]
                );

                if (!$role->permissions()->where('permission_id', $permission->id)->exists()) {
                    $role->permissions()->attach($permission->id);
                }
            }

            $admin = User::updateOrCreate(
                ['kode_user' => self::DEFAULT_KODE_USER],
                [
                    'nama_lengkap' => $adminName,
                    'username' => $adminUsername,
                    'email' => $adminEmail,
                    'password' => Hash::make($adminPassword),
                    'status' => User::STATUS_ACTIVE,
                    'is_active' => true,
                    'email_verified_at' => now(),
                    'require_password_change' => $requirePasswordChange,
                ]
            );

            if (!$admin->roles()->where('role_id', $role->id)->exists()) {
                $admin->roles()->attach($role->id);
            }
        });
    }
}
