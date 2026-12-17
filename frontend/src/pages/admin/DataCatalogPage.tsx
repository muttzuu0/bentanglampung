import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '@/services';
import { useDocumentTitle } from '@/hooks';
import type { CanonicalDataset } from '@/types';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/AdminThemePrimitives';
import {
  PRODESKEL_CATEGORIES,
  getVisibleWebGisIndicators,
  resolveProdeskelCategory,
} from '@/config/prodeskelTaxonomy';
import {
  Users,
  HeartPulse,
  Landmark,
  Database,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Layers,
  Map as MapIcon,
  Home,
  Wheat,
  Search,
  BookOpen,
  Trees,
  Sparkles,
  Upload,
  Table2,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface CatalogApiItem {
  id: string;
  dataset_key: string;
  nama: string;
  tabel: string;
  kategori: string;
  canonical_domain?: string | null;
  structure_type?: string | null;
  temporal_type?: string | null;
  temporal_field?: string | null;
  period_options?: string[];
  indicators?: CanonicalDataset['indicators'];
  dimension_fields?: CanonicalDataset['dimension_fields'];
  jumlah_data: number;
  pembaruan_terakhir: string | null;
  status: 'READY' | 'NO_DATA';
}

interface CatalogApiResponse {
  active_publication_run_id: string | null;
  summary: {
    total_datasets: number;
    ready_datasets: number;
    no_data_datasets: number;
    total_fact_rows: number;
  };
  data: CatalogApiItem[];
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  KEPENDUDUKAN: Users,
  KESEHATAN: HeartPulse,
  PENDIDIKAN: BookOpen,
  EKONOMI: Wheat,
  PRASARANA: Home,
  LAHAN: Trees,
  SOSBUDPAR: Sparkles,
  PEMDES: Landmark,
};

function toCanonicalShape(item: CatalogApiItem): CanonicalDataset {
  return {
    dataset_key: item.dataset_key,
    display_name: item.nama,
    canonical_domain: item.canonical_domain || '',
    presentation_category: item.kategori as CanonicalDataset['presentation_category'],
    presentation_order: 0,
    structure_type: item.structure_type || 'flat',
    temporal_type: item.temporal_type || 'snapshot',
    temporal_field: item.temporal_field || 'tanggal',
    grain: 'desa',
    natural_key: [],
    logical_series_components: [],
    canonical_target_table: item.tabel.replace('operasional.', ''),
    canonical_fact_rows: item.jumlah_data,
    candidate_rows: item.jumlah_data,
    duplicate_rows_collapsed: 0,
    period_options: item.period_options || [],
    dimension_fields: item.dimension_fields || [],
    dimension_options: {},
    indicators: item.indicators || [],
    attributes: [],
  };
}

export function DataCatalogPage() {
  useDocumentTitle('Katalog Data | Admin BENTANG');
  const [searchParams] = useSearchParams();

  const [catalog, setCatalog] = useState<CatalogApiItem[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(() => searchParams.get('category') || 'ALL');

  useEffect(() => {
    const catParam = searchParams.get('category');
    if (catParam) setSelectedCategory(catParam);
  }, [searchParams]);

  const fetchCatalog = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get<CatalogApiResponse>('/admin/data-catalog');
      setCatalog(Array.isArray(res.data) ? res.data : []);
      setActiveRunId(res.active_publication_run_id ?? null);
      if (showToast) toast.success('Katalog data kanonik berhasil disegarkan.');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Gagal memuat katalog data.';
      setError(msg);
      if (showToast) toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog(false);
  }, [fetchCatalog]);

  const enriched = useMemo(() => {
    return catalog.map((item) => {
      const canonical = toCanonicalShape(item);
      const categoryKey = resolveProdeskelCategory(canonical);
      const visibleIndicators = getVisibleWebGisIndicators(canonical);
      return { item, categoryKey, visibleIndicators };
    });
  }, [catalog]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ item, categoryKey, visibleIndicators }) => {
      if (selectedCategory !== 'ALL' && categoryKey !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.nama.toLowerCase().includes(q) ||
        item.dataset_key.toLowerCase().includes(q) ||
        visibleIndicators.some((ind) => ind.indicator_label.toLowerCase().includes(q))
      );
    });
  }, [enriched, selectedCategory, searchQuery]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const entry of filtered) {
      const list = map.get(entry.categoryKey) ?? [];
      list.push(entry);
      map.set(entry.categoryKey, list);
    }
    return PRODESKEL_CATEGORIES.filter((cat) => map.has(cat.key)).map((cat) => ({
      category: cat,
      items: map.get(cat.key)!,
    }));
  }, [filtered]);

  const totalRows = useMemo(() => catalog.reduce((sum, item) => sum + (item.jumlah_data || 0), 0), [catalog]);
  const readyCount = useMemo(() => catalog.filter((item) => item.status === 'READY').length, [catalog]);
  const totalIndicators = useMemo(
    () => enriched.reduce((sum, entry) => sum + entry.visibleIndicators.length, 0),
    [enriched]
  );

  if (loading && catalog.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Katalog Kanonik Prodeskel"
        syncBadge="Sinkron 100% WebGIS Publik"
        metaText={activeRunId ? `Run: ${activeRunId}` : undefined}
        title="Katalog"
        highlight="Data Sektoral"
        description="35 dataset resmi Prodeskel aktif di PostgreSQL. Tinjau tabel desa, ekspor, atau perbarui langsung."
        actions={
          <>
            <Link
              to="/admin/pembaruan"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Upload size={14} /> Import Data
            </Link>
            <button
              type="button"
              onClick={() => fetchCatalog(true)}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Segarkan
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard label="Total Dataset" value={catalog.length} subtext="8 kategori resmi Prodeskel" icon={Layers} tone="navy" />
        <AdminStatCard label="Dataset Siap Publik" value={readyCount} subtext="Tervalidasi & aktif di WebGIS" icon={CheckCircle2} tone="emerald" />
        <AdminStatCard label="Indikator Asli" value={totalIndicators} subtext="100% sesuai dataset Prodeskel" icon={Sparkles} tone="gold" />
        <AdminStatCard label="Total Baris Fakta" value={totalRows.toLocaleString('id-ID')} subtext="Data spasial tingkat desa" icon={BarChart3} tone="slate" />
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 p-5 flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => fetchCatalog(true)}
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
          >
            Coba Lagi
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama dataset, kode, atau indikator..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
            />
          </div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Menampilkan <strong className="text-slate-800 dark:text-white">{filtered.length}</strong> dari {catalog.length} dataset
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${selectedCategory === 'ALL'
                ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
          >
            Semua ({catalog.length})
          </button>
          {PRODESKEL_CATEGORIES.map((cat) => {
            const count = enriched.filter((e) => e.categoryKey === cat.key).length;
            if (count === 0) return null;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${selectedCategory === cat.key
                    ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
              >
                {cat.shortTitle} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center">
          <AlertTriangle size={30} className="mx-auto text-amber-500 mb-2" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Dataset tidak ditemukan</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Coba ubah kata kunci pencarian atau pilih kategori Prodeskel lainnya.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {grouped.map(({ category, items }) => {
            const Icon = CATEGORY_ICONS[category.key] ?? Database;
            return (
              <section key={category.key} className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#103B83]/10 dark:bg-amber-400/15 text-[#103B83] dark:text-amber-300 border border-[#103B83]/15 dark:border-amber-400/20">
                      <Icon size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-white">
                        {category.title}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {items.length} dataset kanonik aktif
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map(({ item, visibleIndicators }) => (
                    <div
                      key={item.dataset_key}
                      className="flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-[#103B83]/35 dark:hover:border-amber-400/35 transition-all p-5"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-slate-900 dark:text-white leading-snug">
                            {item.nama}
                          </h3>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">{item.dataset_key}</p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${item.status === 'READY'
                              ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40'
                              : 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/40'
                            }`}
                        >
                          {item.status === 'READY' ? <CheckCircle2 size={10} /> : <AlertTriangle size={10} />}
                          {item.status === 'READY' ? 'Aktif' : 'Kosong'}
                        </span>
                      </div>

                      {visibleIndicators.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-4">
                          {visibleIndicators.slice(0, 3).map((ind) => (
                            <span
                              key={ind.indicator_key}
                              className="text-[10px] font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded border border-slate-200/80 dark:border-slate-700 truncate max-w-[175px]"
                            >
                              {ind.indicator_label}
                            </span>
                          ))}
                          {visibleIndicators.length > 3 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded">
                              +{visibleIndicators.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Baris Fakta</p>
                          <p className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight">
                            {item.jumlah_data.toLocaleString('id-ID')}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/admin/data/viewer/${item.dataset_key}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#103B83]/10 dark:bg-blue-400/15 text-[#103B83] dark:text-blue-300 hover:bg-[#103B83] hover:text-white text-[11px] font-bold transition-colors"
                            title="Lihat Tabel & Ekspor"
                          >
                            <Table2 size={12} /> Tabel
                          </Link>
                          <Link
                            to={`/admin/pembaruan?dataset=${item.dataset_key}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-[#9A6A08] dark:text-amber-300 hover:bg-[#C98E10] hover:text-white text-[11px] font-bold transition-colors"
                            title="Import / Perbarui Data"
                          >
                            <Upload size={12} /> Import
                          </Link>
                          <Link
                            to={`/admin/webgis?preview=${item.dataset_key}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold transition-colors"
                            title="Preview di Peta WebGIS"
                          >
                            <MapIcon size={12} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
