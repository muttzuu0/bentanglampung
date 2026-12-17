<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Session;
use Symfony\Component\HttpFoundation\Response;

class AbsoluteSessionTimeout
{

    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::guard('web')->check()) {
            $maxLifetime = config('session.absolute_timeout', 8 * 60 * 60);

            $loginAt = Session::get('auth_login_at');

            if (!$loginAt) {
                Session::put('auth_login_at', now()->timestamp);
            } elseif (now()->timestamp - $loginAt > $maxLifetime) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return response()->json([
                    'success' => false,
                    'message' => 'Sesi telah kedaluwarsa secara absolut (lebih dari 8 jam). Silakan login kembali.',
                    'errors' => null,
                ], 419);
            }
        }

        return $next($request);
    }
}
