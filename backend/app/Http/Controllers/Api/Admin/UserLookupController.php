<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\System\User;
use Illuminate\Http\Request;

class UserLookupController extends Controller
{
    public function index(Request $request)
    {

        $users = User::select('id', 'nama_lengkap', 'username', 'kode_user')
            ->orderBy('nama_lengkap')
            ->get();

        return response()->json($users);
    }
}
