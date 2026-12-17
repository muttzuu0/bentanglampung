<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\Operasional\Produksi;

class BackfillProduksiLegacyMetrics extends Command
{

    protected $signature = 'produksi:backfill-legacy';

    protected $description = 'Backfills legacy metrics from etl.staging_raw for Tanaman Pangan records in operasional.produksi';

    public function handle()
    {
        $this->info("Starting legacy backfill for Produksi...");

        $produksis = Produksi::whereNotNull('staging_raw_id')
            ->whereNull('metrics')
            ->get();

        if ($produksis->isEmpty()) {
            $this->info("No legacy Produksi records found requiring backfill.");
            return;
        }

        $this->info("Found {$produksis->count()} records. Processing...");

        $count = 0;
        DB::transaction(function () use ($produksis, &$count) {
            foreach ($produksis as $produksi) {

                $staging = DB::table('operasional.etl_staging_raw')
                    ->where('id', $produksi->staging_raw_id)
                    ->first();

                if (!$staging || empty($staging->raw_data)) {
                    $this->warn("Missing or empty raw data for Produksi ID: {$produksi->id}");
                    continue;
                }

                $rawData = json_decode($staging->raw_data, true);

                $metrics = [];

                $parseNum = function($str) {
                    if (!$str) return 0;
                    $str = str_replace('.', '', $str);
                    $str = str_replace(',', '.', $str);
                    return (float)$str;
                };

                if (isset($rawData['col_08'])) $metrics['luas_lahan'] = $parseNum($rawData['col_08']);
                if (isset($rawData['col_09'])) $metrics['hasil_panen'] = $parseNum($rawData['col_09']);
                if (isset($rawData['col_10'])) $metrics['nilai'] = $parseNum($rawData['col_10']);
                if (isset($rawData['col_11'])) $metrics['biaya'] = $parseNum($rawData['col_11']);
                if (isset($rawData['col_12'])) $metrics['keuntungan'] = $parseNum($rawData['col_12']);

                if (!empty($metrics)) {
                    $produksi->update(['metrics' => $metrics]);
                    $count++;
                }
            }
        });

        $this->info("Successfully backfilled metrics for {$count} records.");
    }
}
