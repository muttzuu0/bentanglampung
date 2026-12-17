<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminWilayahDirectoryController extends Controller
{

    public function index(Request $request): JsonResponse
    {
        $level = strtolower((string) $request->query('level', 'kabupaten'));
        $search = trim((string) $request->query('q', ''));
        $kabupatenKode = trim((string) $request->query('kabupaten_kode', ''));
        $kecamatanKode = trim((string) $request->query('kecamatan_kode', ''));
        $limit = min(max((int) $request->query('limit', 500), 1), 3000);

        if ($level === 'kabupaten') {
            $query = DB::table('master_data.kabupaten as kab')
                ->where('kab.aktif', true)
                ->select(
                    'kab.id',
                    'kab.kode',
                    'kab.nama',
                    DB::raw('(SELECT COUNT(*) FROM master_data.kecamatan k WHERE k.kabupaten_id = kab.id AND k.aktif = true) as jumlah_kecamatan'),
                    DB::raw('(SELECT COUNT(*) FROM master_data.desa d JOIN master_data.kecamatan k ON d.kecamatan_id = k.id WHERE k.kabupaten_id = kab.id AND d.aktif = true) as jumlah_desa')
                )
                ->orderBy('kab.nama');

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('kab.nama', 'ILIKE', "%{$search}%")
                        ->orWhere('kab.kode', 'ILIKE', "%{$search}%");
                });
            }

            $rows = $query->limit($limit)->get();

            return response()->json([
                'level' => 'kabupaten',
                'total' => $rows->count(),
                'data' => $rows,
            ]);
        }

        if ($level === 'kecamatan') {
            $query = DB::table('master_data.kecamatan as kec')
                ->join('master_data.kabupaten as kab', 'kec.kabupaten_id', '=', 'kab.id')
                ->where('kec.aktif', true)
                ->select(
                    'kec.id',
                    'kec.kode',
                    'kec.nama',
                    'kab.id as kabupaten_id',
                    'kab.kode as kabupaten_kode',
                    'kab.nama as kabupaten_nama',
                    DB::raw('(SELECT COUNT(*) FROM master_data.desa d WHERE d.kecamatan_id = kec.id AND d.aktif = true) as jumlah_desa')
                )
                ->orderBy('kab.nama')
                ->orderBy('kec.nama');

            if ($kabupatenKode !== '') {
                $query->where(function ($q) use ($kabupatenKode) {
                    $q->where('kab.kode', $kabupatenKode)
                        ->orWhereRaw("REPLACE(kab.kode, '.', '') = ?", [str_replace('.', '', $kabupatenKode)]);
                });
            }

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('kec.nama', 'ILIKE', "%{$search}%")
                        ->orWhere('kab.nama', 'ILIKE', "%{$search}%")
                        ->orWhere('kec.kode', 'ILIKE', "%{$search}%");
                });
            }

            $rows = $query->limit($limit)->get();

            return response()->json([
                'level' => 'kecamatan',
                'total' => $rows->count(),
                'data' => $rows,
            ]);
        }

        $query = DB::table('master_data.desa as d')
            ->join('master_data.kecamatan as kec', 'd.kecamatan_id', '=', 'kec.id')
            ->join('master_data.kabupaten as kab', 'kec.kabupaten_id', '=', 'kab.id')
            ->where('d.aktif', true)
            ->select(
                'd.id',
                'd.kode',
                'd.nama',
                'd.status_desa',
                'kec.id as kecamatan_id',
                'kec.kode as kecamatan_kode',
                'kec.nama as kecamatan_nama',
                'kab.id as kabupaten_id',
                'kab.kode as kabupaten_kode',
                'kab.nama as kabupaten_nama'
            )
            ->orderBy('kab.nama')
            ->orderBy('kec.nama')
            ->orderBy('d.nama');

        if ($kabupatenKode !== '') {
            $query->where(function ($q) use ($kabupatenKode) {
                $q->where('kab.kode', $kabupatenKode)
                    ->orWhereRaw("REPLACE(kab.kode, '.', '') = ?", [str_replace('.', '', $kabupatenKode)]);
            });
        }

        if ($kecamatanKode !== '') {
            $query->where(function ($q) use ($kecamatanKode) {
                $q->where('kec.kode', $kecamatanKode)
                    ->orWhereRaw("REPLACE(kec.kode, '.', '') = ?", [str_replace('.', '', $kecamatanKode)]);
            });
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('d.nama', 'ILIKE', "%{$search}%")
                    ->orWhere('d.kode', 'ILIKE', "%{$search}%")
                    ->orWhere('kec.nama', 'ILIKE', "%{$search}%")
                    ->orWhere('kab.nama', 'ILIKE', "%{$search}%");
            });
        }

        $total = (clone $query)->count();
        $rows = $query->limit($limit)->get();

        return response()->json([
            'level' => 'desa',
            'total' => $total,
            'data' => $rows,
        ]);
    }
}
