<?php
namespace App\Console\Commands;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CheckKecamatan extends Command {
    protected $signature = 'check:kecamatan';
    public function handle() {
        $missing = DB::select("SELECT * FROM staging.kecamatan WHERE kode NOT IN (SELECT kode FROM master_data.kecamatan)");
        $this->info("Missing: " . json_encode($missing, JSON_PRETTY_PRINT));
    }
}
