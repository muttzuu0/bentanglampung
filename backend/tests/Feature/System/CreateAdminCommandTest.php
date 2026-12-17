<?php

namespace Tests\Feature\System;

use App\Console\Commands\CreateAdminCommand;
use App\Models\System\Permission;
use App\Models\System\Role;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class CreateAdminCommandTest extends TestCase
{
    use DatabaseTransactions;

    public function test_super_admin_role_and_permission_are_created_consistently(): void
    {
        $command = new CreateAdminCommand();

        $command->ensureSuperAdminRoleAndPermission();

        $this->assertDatabaseHas('system.roles', [
            'kode' => 'SUPER_ADMIN',
        ]);

        $role = Role::where('kode', 'SUPER_ADMIN')->first();
        $this->assertNotNull($role);

        $this->assertDatabaseHas('system.permissions', [
            'kode' => 'SUPER_ADMIN',
        ]);

        $permission = Permission::where('kode', 'SUPER_ADMIN')->first();
        $this->assertNotNull($permission);
        $this->assertDatabaseHas('system.role_permissions', [
            'role_id' => $role->id,
            'permission_id' => $permission->id,
        ]);
    }
}
