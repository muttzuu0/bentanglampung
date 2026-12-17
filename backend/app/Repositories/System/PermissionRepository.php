<?php

namespace App\Repositories\System;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PermissionRepository
{

    public function getUserPermissionCodes(int $userId): Collection
    {
        return DB::table('system.user_roles as user_roles')
            ->join('system.roles as roles', 'roles.id', '=', 'user_roles.role_id')
            ->join('system.role_permissions as role_permissions', 'role_permissions.role_id', '=', 'roles.id')
            ->join('system.permissions as permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('user_roles.user_id', $userId)
            ->where('roles.is_active', true)
            ->distinct()
            ->pluck('permissions.kode')
            ->values();
    }

    public function userHasAnyPermission(int $userId, array $permissionCodes): bool
    {
        if ($permissionCodes === []) {
            return false;
        }

        $permissionCodes[] = '*';

        return DB::table('system.user_roles as user_roles')
            ->join('system.roles as roles', 'roles.id', '=', 'user_roles.role_id')
            ->join('system.role_permissions as role_permissions', 'role_permissions.role_id', '=', 'roles.id')
            ->join('system.permissions as permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('user_roles.user_id', $userId)
            ->where('roles.is_active', true)
            ->whereIn('permissions.kode', array_values(array_unique($permissionCodes)))
            ->exists();
    }
}
