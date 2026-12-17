<?php

namespace App\Services\Ingestion;

use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use RuntimeException;

class MasterXlsReconciler
{
    protected RowHashService $hashService;
    protected GeographyResolver $geoResolver;

    public function __construct(RowHashService $hashService, GeographyResolver $geoResolver)
    {
        $this->hashService = $hashService;
        $this->geoResolver = $geoResolver;
    }

    public function readMasterXls(string $absolutePath): array
    {
        if (!file_exists($absolutePath)) {
            throw new RuntimeException("Master XLS file not found at: {$absolutePath}");
        }

        $scriptPath = __DIR__ . '/scripts/read_master_xls.py';
        $process = new Process(['python', $scriptPath, $absolutePath]);
        $process->setTimeout(60);
        $process->run();

        if (!$process->isSuccessful()) {
            throw new RuntimeException("Failed reading Master XLS via python helper: " . $process->getErrorOutput());
        }

        $data = json_decode($process->getOutput(), true);
        if (!$data || isset($data['error'])) {
            throw new RuntimeException("Error in Master XLS data: " . ($data['error'] ?? 'Invalid JSON output'));
        }

        return $data;
    }

    public function reconcile(array $xlsData): array
    {
        $rows = $xlsData['rows'] ?? [];
        $totalXlsRows = count($rows);

        $currentDesaCount = DB::table('master_data.desa')->count();
        $currentWilayahCount = DB::table('master_data.desa')->count();

        $matchedDesas = 0;
        $unmatchedDesas = 0;
        $ambiguousDesas = 0;
        $unmatchedList = [];

        foreach ($rows as $r) {
            $vals = $r['values'];
            $kab = $vals[1] ?? '';
            $kec = $vals[2] ?? '';
            $desa = $vals[4] ?? '';

            $res = $this->geoResolver->resolveByComposite($kab, $kec, $desa);
            if ($res['status'] === 'RESOLVED') {
                $matchedDesas++;
            } elseif ($res['status'] === 'AMBIGUOUS_GEOGRAPHY') {
                $ambiguousDesas++;
            } else {
                $unmatchedDesas++;
                if (count($unmatchedList) < 10) {
                    $unmatchedList[] = [
                        'row' => $r['sheet_row_index'],
                        'kab' => $kab,
                        'kec' => $kec,
                        'desa' => $desa,
                    ];
                }
            }
        }

        return [
            'xls_sheet' => $xlsData['sheet_name'],
            'xls_header_present' => $xlsData['header_present'],
            'xls_data_start_row' => $xlsData['data_start_row'],
            'xls_total_data_rows' => $totalXlsRows,
            'current_master_desa_count' => $currentDesaCount,
            'current_master_wilayah_count' => $currentWilayahCount,
            'delta_vs_desa' => $totalXlsRows - $currentDesaCount,
            'delta_vs_wilayah' => $totalXlsRows - $currentWilayahCount,
            'composite_matched_to_desa' => $matchedDesas,
            'composite_unmatched_to_desa' => $unmatchedDesas,
            'composite_ambiguous_to_desa' => $ambiguousDesas,
            'sample_unmatched' => $unmatchedList,
        ];
    }
}
