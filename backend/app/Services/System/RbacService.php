<?php

namespace App\Services\System;

use App\Models\System\User;
use App\Repositories\System\PermissionRepository;
use Illuminate\Support\Collection;

class RbacService
{
    public function __construct(
        private readonly PermissionRepository $permissions,
    ) {}

    public function permissionCodesFor(User $user): Collection
    {
        return $this->permissions->getUserPermissionCodes((int) $user->id);
    }

    public function userHasAnyPermission(User $user, array $permissionCodes): bool
    {
        return $this->permissions->userHasAnyPermission((int) $user->id, $permissionCodes);
    }
}
