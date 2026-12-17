import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import { MapPin, Building, Landmark, Search, Database, Upload, Info } from 'lucide-react';
import { WebGisExplorer } from '@/components/map/WebGisExplorer';
import { RegionalDirectoryModal, type RegionalDirectoryTab } from '@/components/map/RegionalDirectoryModal';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/AdminThemePrimitives';
import { useKabupatenLayer } from '@/services';
import { dashboardService } from '@/services/dashboard.service';

export function PetaWilayahPage() {
  useDocumentTitle('Peta Wilayah | Admin BENTANG');

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [directoryTab, setDirectoryTab] = useState<RegionalDirectoryTab | null>(null);
  const [counts, setCounts] = useState<{ kabupaten: number | null; kecamatan: number | null; desa: number | null }>({
    kabupaten: null,
    kecamatan: null,
    desa: null,
  });

  const { data: geoKabupaten } = useKabupatenLayer();

  useEffect(() => {
    dashboardService
      .getDashboard()
      .then((res) => {
        setCounts({
          kabupaten: res.kpi.total_kabupaten,
          kecamatan: res.kpi.total_kecamatan,
          desa: res.kpi.total_desa,
        });
      })
      .catch(() => {});
  }, []);

  const totalKab = counts.kabupaten ?? geoKabupaten?.features?.length ?? 0;
  const totalKec = counts.kecamatan ?? 0;
  const totalDesa = counts.desa ?? 0;

  const handleSelectKabupaten = (kode: string) => {
    window.dispatchEvent(new CustomEvent('select-kabupaten', { detail: kode }));
  };

  const handleSelectKecamatan = (kode: string, feature?: any) => {
    window.dispatchEvent(new CustomEvent('select-kecamatan', { detail: { kode, feature } }));
  };

  const handleSelectDesa = (kode: string, feature?: any) => {
    window.dispatchEvent(new CustomEvent('select-desa', { detail: { kode, feature } }));
  };

  useEffect(() => {
    const handleSetFullscreen = (e: Event) => {
      const customEvent = e as CustomEvent<boolean>;
      setIsFullscreen(customEvent.detail);
    };
    window.addEventListener('set-map-fullscreen', handleSetFullscreen);
    return () => window.removeEventListener('set-map-fullscreen', handleSetFullscreen);
  }, []);

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[9990] bg-slate-950 flex flex-col">
        <WebGisExplorer mode="administrative" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Master Spasial Administratif"
        syncBadge="Sinkron Master Wilayah & Publik"
        title="Peta"
        highlight="Wilayah Lampung"
        description="Inspeksi batas Kabupaten/Kota hingga Desa/Kelurahan serta salin kode wilayah melalui Direktori Wilayah."
        actions={
          <>
            <Link
              to="/admin/data"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Database size={14} /> Katalog Data
            </Link>
            <Link
              to="/admin/pembaruan"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Upload size={14} /> Tambah / Import Data
            </Link>
            <button
              type="button"
              onClick={() => setDirectoryTab('kabupaten')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Search size={14} /> Direktori Wilayah
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminStatCard
          label="Kabupaten / Kota"
          value={totalKab > 0 ? totalKab.toLocaleString('id-ID') : '—'}
          subtext="Klik untuk buka direktori kabupaten/kota"
          icon={MapPin}
          tone="navy"
          onClick={() => setDirectoryTab('kabupaten')}
        />
        <AdminStatCard
          label="Kecamatan"
          value={totalKec > 0 ? totalKec.toLocaleString('id-ID') : '—'}
          subtext="Klik untuk buka direktori kecamatan"
          icon={Building}
          tone="emerald"
          onClick={() => setDirectoryTab('kecamatan')}
        />
        <AdminStatCard
          label="Desa / Kelurahan"
          value={totalDesa > 0 ? totalDesa.toLocaleString('id-ID') : '—'}
          subtext="Klik untuk cari kode desa & fokus peta"
          icon={Landmark}
          tone="gold"
          onClick={() => setDirectoryTab('desa')}
        />
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-2">
          <Info size={14} className="text-[#103B83] dark:text-amber-400 shrink-0" />
          <span>
            Klik poligon untuk menelusuri <strong>Kabupaten → Kecamatan → Desa</strong>, atau buka{' '}
            <strong>Direktori Wilayah</strong> untuk mencari &amp; menyalin kode desa.
          </span>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-[calc(100vh-360px)] min-h-[540px] flex flex-col">
        <WebGisExplorer mode="administrative" />
      </div>

      <RegionalDirectoryModal
        isOpen={directoryTab !== null}
        initialTab={directoryTab || 'kabupaten'}
        onClose={() => setDirectoryTab(null)}
        onSelectKabupaten={handleSelectKabupaten}
        onSelectKecamatan={handleSelectKecamatan}
        onSelectDesa={handleSelectDesa}
      />
    </div>
  );
}
