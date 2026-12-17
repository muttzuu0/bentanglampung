<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class ProduksiAdminController extends Controller
{

    public function overview(): JsonResponse
    {
        $domainCounts = DB::table('operasional.produksi')
            ->select('kategori', DB::raw('COUNT(*) as total_records'), DB::raw('SUM(CASE WHEN jumlah IS NULL THEN 1 ELSE 0 END) as total_null'))
            ->groupBy('kategori')
            ->get()
            ->keyBy('kategori');

        $configurations = [
            'Tanaman Pangan' => [
                'status' => 'CLOSED / STABLE',
                'primary_metric' => 'hasil_panen',
                'unit' => 'Ton',
                'thematic' => 'ENABLED',
                'data_quality' => 'SAFE',
            ],
            'Perkebunan' => [
                'status' => 'CLOSED / STABLE',
                'primary_metric' => 'col_09 + col_11',
                'unit' => 'Ton',
                'thematic' => 'ENABLED',
                'data_quality' => 'SAFE',
            ],
            'Apotik Hidup' => [
                'status' => 'BUSINESS-DECISION-REQUIRED',
                'primary_metric' => 'N/A',
                'unit' => 'MIXED',
                'thematic' => 'DISABLED',
                'data_quality' => 'REVIEW REQUIRED',
            ],
            'Buah Buahan' => [
                'status' => 'BUSINESS-DECISION-REQUIRED',
                'primary_metric' => 'N/A',
                'unit' => 'MIXED',
                'thematic' => 'DISABLED',
                'data_quality' => 'REVIEW REQUIRED',
            ],
            'Budi Daya Air Tawar' => [
                'status' => 'BUSINESS-DECISION-REQUIRED',
                'primary_metric' => 'N/A',
                'unit' => 'MIXED',
                'thematic' => 'DISABLED',
                'data_quality' => 'REVIEW REQUIRED',
            ],
            'Hasil Tangkapan' => [
                'status' => 'BUSINESS-DECISION-REQUIRED',
                'primary_metric' => 'N/A',
                'unit' => 'MIXED',
                'thematic' => 'DISABLED',
                'data_quality' => 'REVIEW REQUIRED',
            ],
            'Hasil Hutan' => [
                'status' => 'ATTRIBUTE-ONLY',
                'primary_metric' => 'N/A',
                'unit' => 'N/A',
                'thematic' => 'DISABLED',
                'data_quality' => 'SAFE',
            ],
            'Peternakan' => [
                'status' => 'ATTRIBUTE-ONLY',
                'primary_metric' => 'N/A',
                'unit' => 'N/A',
                'thematic' => 'DISABLED',
                'data_quality' => 'SAFE',
            ],
            'Bahan Galian' => [
                'status' => 'ATTRIBUTE-ONLY',
                'primary_metric' => 'N/A',
                'unit' => 'N/A',
                'thematic' => 'DISABLED',
                'data_quality' => 'SAFE',
            ],
        ];

        $results = [];
        $totalRecords = 0;
        $thematicEnabled = 0;
        $attributeOnly = 0;

        foreach ($configurations as $domain => $config) {
            $count = $domainCounts->has($domain) ? $domainCounts->get($domain)->total_records : 0;
            $nullCount = $domainCounts->has($domain) ? (int)$domainCounts->get($domain)->total_null : 0;
            $totalRecords += $count;

            if ($config['thematic'] === 'ENABLED') {
                $thematicEnabled++;
            } else {
                $attributeOnly++;
            }

            $results[] = array_merge(['domain' => $domain, 'total_records' => $count, 'total_null' => $nullCount], $config);
        }

        return response()->json([
            'summary' => [
                'total_records' => $totalRecords,
                'total_domains' => count($configurations),
                'thematic_enabled' => $thematicEnabled,
                'attribute_only' => $attributeOnly,
                'financial_leakage' => 0
            ],
            'domains' => $results
        ]);
    }
}
