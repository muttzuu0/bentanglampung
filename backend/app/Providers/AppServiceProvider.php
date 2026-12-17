<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Services\Publishing\DatasetPublisherRegistry;
use App\Services\Publishing\Publishers\StatistikPendudukPublisher;
use App\Services\Publishing\Publishers\GenericDatasetPublisher;

class AppServiceProvider extends ServiceProvider
{

    public function register(): void
    {
        $this->app->singleton(\App\Services\CanonicalQuery\CanonicalDatasetRegistryService::class);
        $this->app->singleton(\App\Services\CanonicalQuery\CanonicalGeographyScopeService::class);
        $this->app->singleton(\App\Services\CanonicalQuery\CanonicalQueryService::class);
        $this->app->singleton(\App\Services\CanonicalQuery\CanonicalSummaryService::class);
        $this->app->singleton(\App\Services\CanonicalQuery\CanonicalDashboardService::class);

        $this->app->singleton(DatasetPublisherRegistry::class, function ($app) {
            $registry = new DatasetPublisherRegistry();
            $registry->register(new StatistikPendudukPublisher());

            $registry->register(new GenericDatasetPublisher(
                'kependudukan_kesejahteraan',
                'operasional.sosial_kesejahteraan',
                ['desa_id', 'tanggal'],
                ['pra_sejahtera', 'sejahtera_1', 'sejahtera_2', 'sejahtera_3', 'sejahtera_3_plus', 'jumlah', 'staging_raw_id']
            ));

            $registry->register(new GenericDatasetPublisher(
                'infrastruktur_transportasi', 'operasional.infrastruktur_transportasi', ['desa_id', 'kategori', 'jenis_prasarana'], ['baik_km', 'rusak_km', 'jumlah_km', 'staging_raw_id']
            ));
            $registry->register(new GenericDatasetPublisher(
                'keuangan_apbdesa', 'operasional.apb_desa', ['desa_id', 'tanggal'], ['pendapatan', 'belanja', 'pembiayaan', 'staging_raw_id']
            ));
            $registry->register(new GenericDatasetPublisher(
                'kesehatan_sanitasi', 'operasional.kesehatan_sanitasi', ['desa_id', 'indikator'], ['nilai', 'satuan', 'staging_raw_id']
            ));
            $registry->register(new GenericDatasetPublisher(
                'kesehatan_sumber_air', 'operasional.kesehatan_sumber_air', ['desa_id', 'jenis_sumber_air'], ['jumlah_unit', 'pemanfaat_kk', 'staging_raw_id']
            ));
            $registry->register(new GenericDatasetPublisher(
                'kesehatan_prasarana', 'operasional.kesehatan_prasarana', ['desa_id', 'jenis'], ['jumlah', 'staging_raw_id']
            ));
            $registry->register(new GenericDatasetPublisher(
                'kesehatan_tenaga_medis',
                'operasional.kesehatan_tenaga_medis',
                ['desa_id', 'jenis'],
                ['jumlah', 'staging_raw_id']
            ));

            $registry->register(new GenericDatasetPublisher(
                'kependudukan_tenaga_kerja',
                'operasional.sosial_tenaga_kerja',
                ['desa_id', 'kelompok_usia'],
                ['laki_laki', 'perempuan', 'jumlah', 'tanggal', 'staging_raw_id']
            ));

            if ($registry->getStatus('ekonomi_tanaman_pangan') === \App\Enums\DatasetReadiness::READY) {
                $registry->register(new GenericDatasetPublisher(
                    'ekonomi_tanaman_pangan',
                    'operasional.produksi_tanaman_pangan',
                    ['desa_id', 'tanggal', 'komoditas'],
                    ['luas_panen', 'produksi_ton', 'nilai_produksi_rp', 'biaya_produksi_rp', 'saldo_produksi_rp', 'staging_raw_id']
                ));
            }

            return $registry;
        });
    }

    public function boot(): void
    {
        \Illuminate\Support\Facades\RateLimiter::for('login', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by($request->input('kode_user').'|'.$request->ip());
        });

        \Illuminate\Support\Facades\RateLimiter::for('2fa', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by($request->user()?->id.'|'.$request->ip());
        });

        \Illuminate\Support\Facades\RateLimiter::for('email-resend', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(3)->by($request->user()?->id.'|'.$request->ip());
        });
    }
}
