<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Services\Publishing\DatasetPublisherRegistry;
use App\Enums\DatasetReadiness;

class PublicDataCatalogController extends Controller
{

    public function index(): JsonResponse
    {
        $registries = \Illuminate\Support\Facades\DB::table('dataset_registries')->get();
        $catalog = [];

        foreach ($registries as $registry) {
            $jumlahData = 0;
            $pembaruanTerakhir = null;
            $table = $registry->table_name;

            try {
                $jumlahData = \Illuminate\Support\Facades\DB::table($table)->count();

                $columns = \Illuminate\Support\Facades\Schema::getColumnListing($table);

                if (in_array('updated_at', $columns)) {
                    $pembaruanTerakhir = \Illuminate\Support\Facades\DB::table($table)->max('updated_at');
                } elseif (in_array('created_at', $columns)) {
                    $pembaruanTerakhir = \Illuminate\Support\Facades\DB::table($table)->max('created_at');
                }
            } catch (\Exception $e) {

            }

            $catalog[] = [
                'id' => strtoupper($table),
                'nama' => strtoupper(str_replace(['prodeskel_', '_'], ['', ' '], $table)),
                'tabel' => $table,
                'jumlah_data' => $jumlahData,
                'pembaruan_terakhir' => $pembaruanTerakhir,
                'status' => 'READY',
                'reason' => null,
            ];
        }

        return response()->json(['data' => $catalog]);
    }
}
