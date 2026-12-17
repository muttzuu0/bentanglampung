<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class CheckOperatorScope
{

    public function handle(Request $request, Closure $next): Response
    {
        $user = Auth::guard('web')->user() ?? Auth::guard('sanctum')->user();
        if (!$user) {
            return $this->forbidden('Unauthorized', 401);
        }

        if ($user->roles()->where('kode', 'SUPER_ADMIN')->exists()) {
            return $next($request);
        }

        if (!$user->roles()->where('kode', 'OPERATOR')->exists()) {
            return $next($request);
        }

        $operatorScopes = DB::table('system.operator_scopes')
            ->where('user_id', $user->id)
            ->pluck('kabupaten_id')
            ->toArray();

        $id = $request->route('id');

        if ($id) {
            if ($request->is('api/*/kabupaten/*') || $request->is('api/*/operasional/*')) {

                $kabupatenId = $this->resolveKabupatenId($request, $id);

                if ($kabupatenId && !in_array($kabupatenId, $operatorScopes)) {
                    return $this->forbidden('Anda tidak memiliki akses ke wilayah ini (Luar Scope).');
                }
            }
        }

        return $next($request);
    }

    private function resolveKabupatenId(Request $request, $id): ?string
    {
        if ($request->is('api/*/kabupaten/*')) {
            return $id;
        }

        if ($request->is('api/*/kecamatan/*')) {
            $kecamatan = DB::table('master_data.kecamatan')->where('id', $id)->first();
            return $kecamatan ? $kecamatan->kabupaten_id : null;
        }

        if ($request->is('api/*/desa/*') || $request->is('api/*/operasional/*')) {

            if ($request->is('api/*/desa/*')) {
                $desa = DB::table('master_data.desa')->where('id', $id)->first();
                if ($desa) {
                    $kecamatan = DB::table('master_data.kecamatan')->where('id', $desa->kecamatan_id)->first();
                    return $kecamatan ? $kecamatan->kabupaten_id : null;
                }
            }
        }

        if ($request->has('kabupaten_id')) {
            return $request->input('kabupaten_id');
        }

        return null;
    }

    private function forbidden(string $message, int $status = 403): Response
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'errors' => null,
        ], $status);
    }
}
