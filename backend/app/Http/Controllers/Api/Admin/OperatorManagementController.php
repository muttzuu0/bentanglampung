<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\System\User;
use App\Models\System\OperatorScope;
use App\Models\System\Role;
use App\Services\System\AuditLogService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class OperatorManagementController extends Controller
{
    protected AuditLogService $auditLogger;

    public function __construct(AuditLogService $auditLogger)
    {
        $this->auditLogger = $auditLogger;
    }

    public function index(Request $request)
    {

        $operators = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->with('operatorScopes')->paginate($request->get('per_page', 15));

        return response()->json($operators);
    }

    public function show($id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->with('operatorScopes')->findOrFail($id);

        return response()->json($operator);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nama_lengkap' => 'required|string|max:255',
            'username' => ['required', 'string', 'max:255', Rule::unique(User::class, 'username')],
            'email' => ['required', 'email', Rule::unique(User::class, 'email')],
            'nomor_hp' => 'nullable|string|max:20',
            'kabupaten_ids' => 'required|array',
            'kabupaten_ids.*' => ['uuid', Rule::exists(\App\Models\MasterData\Kabupaten::class, 'id')],
        ]);

        $tempPassword = Str::random(12);

        $operator = DB::transaction(function () use ($validated, $request, $tempPassword) {
            $operator = User::create([
                'nama_lengkap' => $validated['nama_lengkap'],
                'username' => $validated['username'],
                'email' => $validated['email'],
                'kode_user' => 'OPR-' . strtoupper(Str::random(6)),
                'nomor_hp' => $validated['nomor_hp'] ?? null,
                'password' => Hash::make($tempPassword),
                'is_active' => true,
                'status' => User::STATUS_ACTIVE,
                'require_password_change' => true,
            ]);

            $operatorRole = Role::where('kode', 'OPERATOR')->firstOrFail();
            $operator->roles()->attach($operatorRole->id);

            foreach ($validated['kabupaten_ids'] as $kabId) {
                OperatorScope::create([
                    'user_id' => $operator->id,
                    'scope_type' => 'KABUPATEN',
                    'kabupaten_id' => $kabId,
                ]);
            }

            $this->auditLogger->log(
                'operator_created',
                $request->user()->id,
                'User',
                (string)$operator->id,
                null,
                ['username' => $operator->username, 'kabupaten_ids' => $validated['kabupaten_ids']],
                $request
            );

            return $operator->load('operatorScopes');
        });

        return response()->json([
            'data' => $operator,
            'temporary_password' => $tempPassword
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->findOrFail($id);

        $validated = $request->validate([
            'nama_lengkap' => 'sometimes|string|max:255',
            'email' => ['sometimes', 'email', Rule::unique(User::class)->ignore($operator->id)],
            'nomor_hp' => 'nullable|string|max:20',
            'kabupaten_ids' => 'sometimes|array',
            'kabupaten_ids.*' => ['uuid', Rule::exists(\App\Models\MasterData\Kabupaten::class, 'id')],
        ]);

        $operator = DB::transaction(function () use ($operator, $validated, $request) {
            $oldData = $operator->only(['nama_lengkap', 'email', 'nomor_hp']);

            if (isset($validated['nama_lengkap'])) $operator->nama_lengkap = $validated['nama_lengkap'];
            if (isset($validated['email'])) $operator->email = $validated['email'];
            if (isset($validated['nomor_hp'])) $operator->nomor_hp = $validated['nomor_hp'];

            $operator->save();

            if (isset($validated['kabupaten_ids'])) {
                OperatorScope::where('user_id', $operator->id)->delete();
                foreach ($validated['kabupaten_ids'] as $kabId) {
                    OperatorScope::create([
                        'user_id' => $operator->id,
                        'scope_type' => 'KABUPATEN',
                        'kabupaten_id' => $kabId,
                    ]);
                }
            }

            $this->auditLogger->log(
                'operator_updated',
                $request->user()->id,
                'User',
                (string)$operator->id,
                $oldData,
                $validated,
                $request
            );

            return $operator->load('operatorScopes');
        });

        return response()->json($operator);
    }

    public function suspend(Request $request, $id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->findOrFail($id);

        DB::transaction(function () use ($operator, $request) {
            $operator->status = User::STATUS_SUSPENDED;
            $operator->is_active = false;
            $operator->save();

            $operator->tokens()->delete();
            \App\Models\System\TrustedDevice::where('user_id', $operator->id)->delete();

            $this->auditLogger->log(
                'operator_suspended',
                $request->user()->id,
                'User',
                (string)$operator->id,
                ['status' => User::STATUS_ACTIVE],
                ['status' => User::STATUS_SUSPENDED],
                $request
            );
        });

        return response()->json(['message' => 'Operator suspended', 'data' => $operator]);
    }

    public function activate(Request $request, $id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->findOrFail($id);

        DB::transaction(function () use ($operator, $request) {
            $oldStatus = $operator->status;
            $operator->status = User::STATUS_ACTIVE;
            $operator->is_active = true;
            $operator->save();

            $this->auditLogger->log(
                'operator_activated',
                $request->user()->id,
                'User',
                (string)$operator->id,
                ['status' => $oldStatus],
                ['status' => User::STATUS_ACTIVE],
                $request
            );
        });

        return response()->json(['message' => 'Operator activated', 'data' => $operator]);
    }

    public function resetPassword(Request $request, $id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->findOrFail($id);

        $tempPassword = Str::random(10);

        DB::transaction(function () use ($operator, $tempPassword, $request) {
            $operator->password = Hash::make($tempPassword);
            $operator->require_password_change = true;
            $operator->save();

            $operator->tokens()->delete();
            \App\Models\System\TrustedDevice::where('user_id', $operator->id)->delete();

            $this->auditLogger->log(
                'password_reset_by_admin',
                $request->user()->id,
                'User',
                (string)$operator->id,
                null,
                null,
                $request
            );
        });

        return response()->json([
            'message' => 'Password reset successfully',
            'temporary_password' => $tempPassword
        ]);
    }

    public function reset2fa(Request $request, $id)
    {
        $operator = User::whereHas('roles', function($q) {
            $q->where('kode', 'OPERATOR');
        })->findOrFail($id);

        DB::transaction(function () use ($operator, $request) {
            $operator->two_factor_secret = null;
            $operator->two_factor_confirmed_at = null;
            $operator->two_factor_recovery_codes = null;
            $operator->save();

            \App\Models\System\TrustedDevice::where('user_id', $operator->id)->delete();

            $this->auditLogger->log(
                'two_factor_reset_by_admin',
                $request->user()->id,
                'User',
                (string)$operator->id,
                null,
                null,
                $request
            );
        });

        return response()->json(['message' => '2FA has been reset']);
    }
}
