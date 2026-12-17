import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import {
  Layers,
  Search,
  Eye,
  X,
  Maximize2,
  Settings,
  BarChart2,
  Settings2,
  Upload,
  Database,
  Tag,
  Palette,
  RefreshCw,
  Sparkles,
  Table2,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { ROUTES } from '@/constants';
import { WebGisExplorer } from '@/components/map/WebGisExplorer';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/AdminThemePrimitives';
import { useCanonicalDatasets } from '@/services';
import type { CanonicalDataset } from '@/types';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import {
  PRODESKEL_CATEGORIES,
  PRODESKEL_CATEGORY_MAP,
  getFilterableDimensions,
  getProdeskelCategoryTitle,
  getVisibleWebGisIndicators,
  resolveProdeskelCategory,
} from '@/config/prodeskelTaxonomy';

const WEBGIS_COLORS_STORAGE_KEY = 'webgis_dataset_colors_v1';
const WEBGIS_NOTES_STORAGE_KEY = 'webgis_dataset_notes_v1';

const COLOR_SCALE_LABELS: Record<string, { label: string; cls: string; dot: string }> = {
  blue: { label: 'Biru', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/40', dot: 'bg-blue-500' },
  emerald: { label: 'Hijau', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40', dot: 'bg-emerald-500' },
  indigo: { label: 'Indigo', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800/40', dot: 'bg-indigo-500' },
  amber: { label: 'Amber', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/40', dot: 'bg-amber-500' },
  orange: { label: 'Oranye', cls: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/40', dot: 'bg-orange-500' },
  teal: { label: 'Teal', cls: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800/40', dot: 'bg-teal-500' },
  cyan: { label: 'Cyan', cls: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800/40', dot: 'bg-cyan-500' },
  purple: { label: 'Ungu', cls: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/40', dot: 'bg-purple-500' },
  rose: { label: 'Merah Muda', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40', dot: 'bg-rose-500' },
  red: { label: 'Merah', cls: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/40', dot: 'bg-red-500' },
  lime: { label: 'Lime', cls: 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-900/30 dark:text-lime-300 dark:border-lime-800/40', dot: 'bg-lime-500' },
  slate: { label: 'Slate', cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700', dot: 'bg-slate-500' },
};

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function WebGisExplorerPage() {
  useDocumentTitle('WebGIS Explorer | Admin BENTANG');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = Boolean(
    user?.roles?.some((role: any) => ['SUPER_ADMIN', 'ADMIN'].includes(role?.kode || role?.name || role)) ||
    user?.permission_codes?.includes('SUPER_ADMIN')
  );

  const { data: canonicalCatalog, isLoading, isError, refetch } = useCanonicalDatasets();
  const canonicalDatasets: CanonicalDataset[] = useMemo(
    () => canonicalCatalog?.datasets || [],
    [canonicalCatalog]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [previewDatasetId, setPreviewDatasetId] = useState<string | null>(() => searchParams.get('preview'));
  const [editDataset, setEditDataset] = useState<CanonicalDataset | null>(null);

  useEffect(() => {
    const p = searchParams.get('preview');
    if (p) setPreviewDatasetId(p);
  }, [searchParams]);

  const openPreview = (key: string) => {
    setPreviewDatasetId(key);
    setSearchParams({ preview: key }, { replace: true });
  };

  const closePreview = () => {
    setPreviewDatasetId(null);
    setSearchParams({}, { replace: true });
  };

  const [colorOverrides, setColorOverrides] = useState<Record<string, string>>(() =>
    readStorageJson<Record<string, string>>(WEBGIS_COLORS_STORAGE_KEY, {})
  );
  const [notesOverrides, setNotesOverrides] = useState<Record<string, string>>(() =>
    readStorageJson<Record<string, string>>(WEBGIS_NOTES_STORAGE_KEY, {})
  );

  useEffect(() => {
    if (!previewDatasetId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [previewDatasetId]);

  const handleResetColor = (datasetKey: string, displayName: string) => {
    const next = { ...colorOverrides };
    delete next[datasetKey];
    setColorOverrides(next);
    window.localStorage.setItem(WEBGIS_COLORS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('webgis-datasets-updated'));
    toast.success(`Warna "${displayName}" dikembalikan ke warna bawaan kategori.`);
    setEditDataset(null);
  };

  const getDatasetColorKey = (ds: CanonicalDataset) => {
    const prodeskelCat = resolveProdeskelCategory(ds);
    return colorOverrides[ds.dataset_key] || PRODESKEL_CATEGORY_MAP[prodeskelCat]?.defaultColor || 'blue';
  };

  const handleSaveEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editDataset) return;
    const fd = new FormData(e.currentTarget);
    const chosenColor = String(fd.get('colorScale') || 'blue');
    const note = String(fd.get('description') || '').trim();

    const nextColors = { ...colorOverrides, [editDataset.dataset_key]: chosenColor };
    setColorOverrides(nextColors);
    window.localStorage.setItem(WEBGIS_COLORS_STORAGE_KEY, JSON.stringify(nextColors));
    window.dispatchEvent(new Event('webgis-datasets-updated'));

    const nextNotes = { ...notesOverrides, [editDataset.dataset_key]: note };
    setNotesOverrides(nextNotes);
    window.localStorage.setItem(WEBGIS_NOTES_STORAGE_KEY, JSON.stringify(nextNotes));

    toast.success(`Warna & konfigurasi "${editDataset.display_name}" tersinkron ke Peta WebGIS publik.`);
    setEditDataset(null);
  };

  const visibleDatasets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return canonicalDatasets.filter((ds) => {
      if (selectedCategory !== 'ALL' && resolveProdeskelCategory(ds) !== selectedCategory) return false;
      if (!q) return true;
      const inName = ds.display_name.toLowerCase().includes(q) || ds.dataset_key.toLowerCase().includes(q);
      const inInd = getVisibleWebGisIndicators(ds).some((i) => i.indicator_label.toLowerCase().includes(q));
      return inName || inInd;
    });
  }, [canonicalDatasets, selectedCategory, searchQuery]);

  const totalInds = useMemo(
    () => canonicalDatasets.reduce((a, ds) => a + getVisibleWebGisIndicators(ds).length, 0),
    [canonicalDatasets]
  );
  const totalFactRows = useMemo(
    () => canonicalDatasets.reduce((a, ds) => a + (ds.canonical_fact_rows || 0), 0),
    [canonicalDatasets]
  );
  const dimensionDatasetsCount = useMemo(
    () => canonicalDatasets.filter((ds) => getFilterableDimensions(ds).length > 0).length,
    [canonicalDatasets]
  );

  const categories = useMemo(
    () =>
      PRODESKEL_CATEGORIES.filter(
        (cat) => canonicalDatasets.length === 0 || canonicalDatasets.some((ds) => resolveProdeskelCategory(ds) === cat.key)
      ),
    [canonicalDatasets]
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Manajemen Layer Spasial"
        syncBadge="Sinkron Kanonik Real-Time"
        metaText={canonicalCatalog?.active_publication_run_id ? `Run: ${canonicalCatalog.active_publication_run_id}` : undefined}
        title="WebGIS"
        highlight="Explorer"
        description={`Atur warna choropleth, pratinjau langsung WebGIS publik, dan kelola ${canonicalDatasets.length} dataset kanonik.`}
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
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Segarkan
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard label="Dataset Kanonik" value={canonicalDatasets.length} subtext="Aktif di Peta WebGIS publik" icon={Layers} tone="navy" />
        <AdminStatCard label="Indikator Asli" value={totalInds} subtext="Sesuai data mentah Prodeskel" icon={BarChart2} tone="gold" />
        <AdminStatCard label="Baris Fakta" value={totalFactRows.toLocaleString('id-ID')} subtext="Tervalidasi di PostgreSQL" icon={Database} tone="emerald" />
        <AdminStatCard label="Dataset Berdimensi" value={dimensionDatasetsCount} subtext="Mendukung filter sub-kategori" icon={Sparkles} tone="slate" />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${selectedCategory === 'ALL'
                  ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
            >
              Semua ({canonicalDatasets.length})
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${selectedCategory === cat.key
                    ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
              >
                {cat.shortTitle}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari dataset atau indikator..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-[#103B83]/40 dark:text-white w-64"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-slate-400">
            <div className="w-7 h-7 border-[3px] border-amber-400/30 border-t-amber-500 rounded-full animate-spin mb-3" />
            <p className="text-xs font-semibold">Memuat katalog layer WebGIS...</p>
          </div>
        ) : isError ? (
          <div className="p-14 text-center text-rose-500">
            <p className="font-bold text-sm mb-3">Gagal memuat katalog kanonik dari backend.</p>
            <button onClick={() => refetch()} className="px-4 py-2 bg-[#103B83] text-white rounded-xl text-xs font-bold">
              Coba Lagi
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700">
                  <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Dataset</th>
                  <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Warna Choropleth</th>
                  <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Indikator Asli</th>
                  <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Baris Fakta</th>
                  <th className="p-4 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries(
                  visibleDatasets.reduce((acc, ds) => {
                    const cat = resolveProdeskelCategory(ds);
                    if (!acc[cat]) acc[cat] = [];
                    acc[cat].push(ds);
                    return acc;
                  }, {} as Record<string, CanonicalDataset[]>)
                ).map(([cat, items]) => (
                  <React.Fragment key={cat}>
                    <tr className="bg-slate-100/70 dark:bg-slate-800/50">
                      <td colSpan={5} className="px-4 py-2 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                        {getProdeskelCategoryTitle(cat)}{' '}
                        <span className="font-normal text-slate-400">({items.length} dataset)</span>
                      </td>
                    </tr>
                    {items.map((ds, idx) => {
                      const colorKey = getDatasetColorKey(ds);
                      const colorBadge = COLOR_SCALE_LABELS[colorKey] || COLOR_SCALE_LABELS.blue!;
                      const visibleInds = getVisibleWebGisIndicators(ds);
                      const filterDims = getFilterableDimensions(ds);
                      return (
                        <tr key={ds.dataset_key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[#103B83]/10 dark:bg-blue-400/15 text-[#103B83] dark:text-blue-300 flex items-center justify-center font-bold text-xs shrink-0">
                                {idx + 1}
                              </div>
                              <div>
                                <p className="font-bold text-slate-800 dark:text-white text-sm leading-tight">{ds.display_name}</p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">{ds.dataset_key}</p>
                                {filterDims.length > 0 && (
                                  <span className="inline-block mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                                    Dimensi: {filterDims.map((d) => d.label).join(', ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${colorBadge.cls}`}>
                              <span className={`w-2 h-2 rounded-full ${colorBadge.dot}`} />
                              {colorBadge.label}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1 max-w-[260px]">
                              {visibleInds.slice(0, 3).map((m) => (
                                <span
                                  key={m.indicator_key}
                                  className="text-[10px] font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded border border-slate-200 dark:border-slate-700"
                                >
                                  {m.indicator_label}
                                </span>
                              ))}
                              {visibleInds.length > 3 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded">
                                  +{visibleInds.length - 3}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="text-sm font-extrabold text-slate-800 dark:text-white">
                              {(ds.canonical_fact_rows || 0).toLocaleString('id-ID')}
                            </div>
                            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Tervalidasi</div>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openPreview(ds.dataset_key)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#103B83]/10 dark:bg-blue-400/15 text-[#103B83] dark:text-blue-300 font-bold text-xs hover:bg-[#103B83] hover:text-white transition-colors inline-flex items-center gap-1"
                              >
                                <Eye size={12} /> Preview
                              </button>
                              <Link
                                to={`/admin/data/viewer/${ds.dataset_key}`}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1"
                              >
                                <Table2 size={12} /> Tabel
                              </Link>
                              <Link
                                to={`/admin/pembaruan?dataset=${ds.dataset_key}`}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-[#9A6A08] dark:text-amber-300 font-bold text-xs hover:bg-[#C98E10] hover:text-white transition-colors inline-flex items-center gap-1"
                              >
                                <Upload size={12} /> Import
                              </Link>
                              {isAdmin && (
                                <button
                                  onClick={() => setEditDataset(ds)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1"
                                  title="Atur Skema Warna & Detail"
                                >
                                  <Settings2 size={12} /> Warna
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
                {visibleDatasets.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-400">
                      Tidak ada dataset kanonik yang sesuai pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {previewDatasetId && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closePreview}
                className="fixed inset-0 z-[10000] m-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
              >
                <motion.div
                  initial={{ scale: 0.97, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.97, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white dark:bg-slate-950 w-full max-w-[96vw] h-[94vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-[#0A2246] via-[#103B83] to-[#0D2E66] text-white shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                        <Maximize2 size={15} className="text-amber-400" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm leading-tight truncate">
                          Preview Peta WebGIS —{' '}
                          <span className="text-amber-300">
                            {canonicalDatasets.find((d) => d.dataset_key === previewDatasetId)?.display_name || previewDatasetId}
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-200/75 truncate">
                          Tampilan langsung portal publik · Tekan ESC untuk menutup
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/admin/pembaruan?dataset=${previewDatasetId}`}
                        onClick={closePreview}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
                      >
                        <Upload size={13} /> Update Data
                      </Link>
                      <a
                        href={ROUTES.PETA_WEBGIS}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold transition-colors"
                      >
                        <ExternalLink size={13} /> Portal Publik
                      </a>
                      <button
                        type="button"
                        onClick={closePreview}
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                        aria-label="Tutup preview"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden relative bg-slate-50 dark:bg-slate-950">
                    <WebGisExplorer mode="webgis" initialDatasetId={previewDatasetId} />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {editDataset && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setEditDataset(null)}
                  className="fixed inset-0 z-[9998] m-0 bg-slate-950/45 backdrop-blur-xs"
                />
                <motion.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                  className="fixed top-0 right-0 bottom-0 m-0 w-full max-w-lg bg-white dark:bg-slate-900 z-[9999] shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 overflow-hidden"
                >
              <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-[#B47B09] dark:text-amber-300 rounded-lg">
                    <Settings size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{editDataset.display_name}</h3>
                    <p className="text-[11px] font-mono text-slate-400">{editDataset.dataset_key}</p>
                  </div>
                </div>
                <button
                  onClick={() => setEditDataset(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Kategori</span>
                      <span className="font-bold text-slate-800 dark:text-white flex items-center gap-1 mt-0.5">
                        <Tag size={11} className="text-amber-500" /> {getProdeskelCategoryTitle(resolveProdeskelCategory(editDataset))}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Baris Fakta</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                        {editDataset.canonical_fact_rows.toLocaleString('id-ID')} baris
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Tabel Sumber</span>
                      <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 block mt-0.5 truncate">
                        operasional.{editDataset.canonical_target_table}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                      <Palette size={12} /> Skema Warna Peta Choropleth (Sinkron Publik)
                    </label>
                    <select
                      name="colorScale"
                      defaultValue={getDatasetColorKey(editDataset)}
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                    >
                      {Object.entries(COLOR_SCALE_LABELS).map(([key, meta]) => (
                        <option key={key} value={key}>
                          {meta.label} ({key})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                      Catatan Metadata Admin
                    </label>
                    <textarea
                      name="description"
                      rows={2}
                      defaultValue={notesOverrides[editDataset.dataset_key] || ''}
                      placeholder="Catatan internal mengenai sumber atau cakupan dataset..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 dark:text-white text-sm resize-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1 mb-2">
                      <BarChart2 size={12} /> Daftar Indikator Asli ({getVisibleWebGisIndicators(editDataset).length})
                    </label>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                      {getVisibleWebGisIndicators(editDataset).map((ind) => (
                        <div
                          key={ind.indicator_key}
                          className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-700"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 dark:text-white truncate">{ind.indicator_label}</div>
                            <div className="text-[10px] font-mono text-slate-400">{ind.indicator_key}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                            {ind.unit || '-'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleResetColor(editDataset.dataset_key, editDataset.display_name)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors"
                  >
                    <RotateCcw size={13} /> Reset Warna
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-[#103B83] hover:bg-[#0B2C66] dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-[#0A2246] font-bold py-2.5 px-4 rounded-xl shadow-sm transition-colors text-xs"
                  >
                    Simpan Warna &amp; Konfigurasi Peta
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
