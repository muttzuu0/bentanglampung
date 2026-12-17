<?php

namespace App\Http\Middleware;

use App\Models\System\User;
use App\Services\System\RbacService;
use App\Traits\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasPermission
{
    use ApiResponse;

    public function __construct(
        private readonly RbacService $rbac,
    ) {}

    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if (! $user instanceof User) {
            return $this->errorResponse('Unauthenticated.', null, 401);
        }

        $permissionCodes = collect($permissions)
            ->flatMap(fn (string $permission) => preg_split('/[|,]/', $permission) ?: [])
            ->map(fn (string $permission) => trim($permission))
            ->filter()
            ->unique()
            ->values()
            ->all();

        if (! $this->rbac->userHasAnyPermission($user, $permissionCodes)) {
            return $this->errorResponse('Anda tidak memiliki permission yang diperlukan.', [
                'required_permissions' => $permissionCodes,
            ], 403);
        }

        return $next($request);
    }
}
