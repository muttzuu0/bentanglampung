<?php
namespace App\Console\Commands;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
class TestGis extends Command {
    protected $signature = 'test:gis';
    public function handle() {
        $r = DB::selectOne("SELECT ST_AsText(geometry) as wkt, ST_AsGeoJSON(geometry)::text as geo FROM master_data.desa WHERE geometry IS NOT NULL LIMIT 1");
        $this->info("WKT prefix: " . substr($r->wkt, 0, 50));
        $this->info("GeoJSON prefix: " . substr($r->geo, 0, 200));
    }
}
