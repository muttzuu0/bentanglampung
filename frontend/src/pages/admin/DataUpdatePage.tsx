import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import {
  Database,
  Upload,
  CheckCircle2,
  Eye,
  RefreshCw,
  FileSpreadsheet,
  Search,
  Layers,
  BarChart3,
  Clock,
  Loader2,
  X,
  Download,
  Table2,
  Map as MapIcon,
  Info,
  PlusCircle,
  HelpCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Pagination, ErrorState, Badge, Drawer } from '@/components/ui';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/AdminThemePrimitives';
import { api } from '@/services';
import { useDocumentTitle } from '@/hooks';
import type { CanonicalDataset } from '@/types';
import { PRODESKEL_CATEGORIES, resolveProdeskelCategory } from '@/config/prodeskelTaxonomy';

interface SubmissionSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

interface Submission {
  id: string;
  dataset_identifier: string;
  periode?: string | null;
  total_records?: number;
  status: string;
  submitted_at: string;
  source_filename?: string | null;
  validation_summary?: {
    total_rows: number;
    valid_rows: number;
    invalid_rows: number;
    mode?: string;
  };
  submitter?: { nama_lengkap: string };
}

interface SubmissionRecord {
  id: string;
  submission_id: string;
  desa_id: string;
  action: string;
  payload: Record<string, unknown>;
}

interface EditableColumnMeta {
  name: string;
  data_type: string;
  nullable: boolean;
}

interface CatalogDatasetOption {
  dataset_key: string;
  nama: string;
  tabel: string;
  kategori: string;
  canonical_domain?: string | null;
  period_options?: string[];
  import_columns?: string[];
  import_columns_meta?: EditableColumnMeta[];
  jumlah_data: number;
  pembaruan_terakhir: string | null;
}

interface CatalogResponse {
  active_publication_run_id: string | null;
  summary: {
    total_datasets: number;
    ready_datasets: number;
    no_data_datasets: number;
    total_fact_rows: number;
  };
  data: CatalogDatasetOption[];
}

interface FilePreview {
  headers: string[];
  rows: string[][];
  totalRows: number;
}

interface WilayahOption {
  kode: string;
  nama: string;
}

function resolveCatKey(item: CatalogDatasetOption): string {
  return resolveProdeskelCategory({
    dataset_key: item.dataset_key,
    display_name: item.nama,
    canonical_domain: item.canonical_domain || '',
    presentation_category: item.kategori as CanonicalDataset['presentation_category'],
  } as CanonicalDataset);
}

function formatColLabel(col: string): string {
  return col
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function isNumericType(dataType: string): boolean {
  return ['integer', 'bigint', 'smallint', 'numeric', 'double precision', 'real'].includes(dataType);
}

export function DataUpdatePage() {
  useDocumentTitle('Pembaruan & Tambah Data | Admin BENTANG');
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeModeTab, setActiveModeTab] = useState<'import' | 'manual'>(() =>
    searchParams.get('tab') === 'manual' ? 'manual' : 'import'
  );

  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [summary, setSummary] = useState<SubmissionSummary | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDatasetKey, setSelectedDatasetKey] = useState<string>(() => searchParams.get('dataset') || '');

  const [importMode, setImportMode] = useState<'upsert' | 'insert_only'>('upsert');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<FilePreview | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  const [kabOptions, setKabOptions] = useState<WilayahOption[]>([]);
  const [kecOptions, setKecOptions] = useState<WilayahOption[]>([]);
  const [desaOptions, setDesaOptions] = useState<WilayahOption[]>([]);
  const [manualKabKode, setManualKabKode] = useState('');
  const [manualKecKode, setManualKecKode] = useState('');
  const [manualDesaKode, setManualDesaKode] = useState('');
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualWriteMode, setManualWriteMode] = useState<'insert_only' | 'upsert'>('insert_only');
  const [manualValues, setManualValues] = useState<Record<string, string>>({});
  const [isSavingManual, setIsSavingManual] = useState(false);

  const [data, setData] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [datasetFilter, setDatasetFilter] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<Submission | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  const [recordsPage, setRecordsPage] = useState(1);
  const [recordsTotalPages, setRecordsTotalPages] = useState(1);

  const allDatasets = useMemo(() => catalog?.data ?? [], [catalog]);

  const datasetsByCategory = useMemo(() => {
    if (selectedCategory === 'ALL') return allDatasets;
    return allDatasets.filter((d) => resolveCatKey(d) === selectedCategory);
  }, [allDatasets, selectedCategory]);

  const selectedDatasetMeta = useMemo(
    () => allDatasets.find((d) => d.dataset_key === selectedDatasetKey) ?? null,
    [allDatasets, selectedDatasetKey]
  );

  const manualEditableFields = useMemo(() => {
    const meta = selectedDatasetMeta?.import_columns_meta ?? [];
    return meta.filter((c) => !['desa_kode', 'snapshot_date'].includes(c.name));
  }, [selectedDatasetMeta]);

  useEffect(() => {
    setManualValues({});
    if (selectedDatasetMeta?.period_options?.[0]) {
      setManualDate(selectedDatasetMeta.period_options[0]);
    }
  }, [selectedDatasetKey, selectedDatasetMeta]);

  useEffect(() => {
    api
      .get<{ data: WilayahOption[] }>('/admin/wilayah/directory', { params: { level: 'kabupaten', limit: 50 } })
      .then((res) => setKabOptions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setManualKecKode('');
    setManualDesaKode('');
    setKecOptions([]);
    setDesaOptions([]);
    if (!manualKabKode) return;
    api
      .get<{ data: WilayahOption[] }>('/admin/wilayah/directory', {
        params: { level: 'kecamatan', kabupaten_kode: manualKabKode, limit: 250 },
      })
      .then((res) => setKecOptions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, [manualKabKode]);

  useEffect(() => {
    setManualDesaKode('');
    setDesaOptions([]);
    if (!manualKecKode) return;
    api
      .get<{ data: WilayahOption[] }>('/admin/wilayah/directory', {
        params: { level: 'desa', kecamatan_kode: manualKecKode, limit: 300 },
      })
      .then((res) => setDesaOptions(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, [manualKecKode]);

  const fetchMeta = useCallback(async () => {
    try {
      const [catRes, sumRes] = await Promise.all([
        api.get<CatalogResponse>('/admin/data-catalog'),
        api.get<SubmissionSummary>('/admin/submissions/summary'),
      ]);
      setCatalog(catRes);
      setSummary(sumRes);

      const paramDs = searchParams.get('dataset');
      const items = catRes.data ?? [];
      if (paramDs && items.some((d) => d.dataset_key === paramDs)) {
        const match = items.find((d) => d.dataset_key === paramDs)!;
        setSelectedDatasetKey(match.dataset_key);
        setSelectedCategory(resolveCatKey(match));
      } else {
        setSelectedDatasetKey((prev) =>
          prev && items.some((d) => d.dataset_key === prev) ? prev : items[0]?.dataset_key || ''
        );
      }
    } catch {
      toast.error('Gagal memuat daftar dataset kanonik.');
    }
  }, [searchParams]);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get<{ data: Submission[]; last_page: number }>('/admin/submissions', {
        params: {
          page,
          per_page: 12,
          q: searchQuery.trim() || undefined,
          status: statusFilter || undefined,
          dataset: datasetFilter || undefined,
        },
      });
      setData(Array.isArray(res.data) ? res.data : []);
      setTotalPages(res.last_page ?? 1);
    } catch (err: any) {
      setError(err instanceof Error ? err : new Error('Gagal memuat riwayat pembaruan data.'));
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, statusFilter, datasetFilter]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const handleCategoryChange = (catKey: string) => {
    setSelectedCategory(catKey);
    const list = catKey === 'ALL' ? allDatasets : allDatasets.filter((d) => resolveCatKey(d) === catKey);
    if (list.length > 0 && !list.some((d) => d.dataset_key === selectedDatasetKey)) {
      setSelectedDatasetKey(list[0]!.dataset_key);
    }
  };

  const handleDatasetChange = (key: string) => {
    setSelectedDatasetKey(key);
    const nextParams: Record<string, string> = {};
    if (key) nextParams.dataset = key;
    if (activeModeTab === 'manual') nextParams.tab = 'manual';
    setSearchParams(nextParams, { replace: true });
  };

  const handleFilePicked = (file: File | null) => {
    setFilePreview(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const allowedExts = ['csv', 'txt', 'xlsx'];
    const maxBytes = 20 * 1024 * 1024;

    if (!allowedExts.includes(ext)) {
      setSelectedFile(null);
      toast.error('Format berkas tidak didukung. Gunakan file .csv atau .xlsx.');
      return;
    }

    if (file.size > maxBytes) {
      setSelectedFile(null);
      toast.error('Ukuran berkas melebihi batas maksimal 20 MB.');
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const buf = new Uint8Array(ev.target?.result as ArrayBuffer);
        let matrix: string[][] = [];

        if (ext === 'csv' || ext === 'txt') {
          const text = new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, '');
          const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          const first = lines[0] || '';
          const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
          matrix = lines.slice(0, 501).map((line) => {
            const cells: string[] = [];
            let cur = '';
            let inQuotes = false;
            for (const ch of line) {
              if (ch === '"') inQuotes = !inQuotes;
              else if (ch === delim && !inQuotes) {
                cells.push(cur.trim());
                cur = '';
              } else {
                cur += ch;
              }
            }
            cells.push(cur.trim());
            return cells;
          });
          setFilePreview({
            headers: matrix[0] ?? [],
            rows: matrix.slice(1, 6),
            totalRows: Math.max(0, lines.length - 1),
          });
        } else {
          const wb = XLSX.read(buf, { type: 'array' });
          const sheetName = wb.SheetNames[0];
          if (!sheetName) return;
          const ws = wb.Sheets[sheetName];
          if (!ws) return;
          const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }) as string[][];
          const nonEmpty = raw.filter((r) => r.some((cell) => String(cell).trim() !== ''));
          setFilePreview({
            headers: (nonEmpty[0] ?? []).map((h) => String(h).trim()),
            rows: nonEmpty.slice(1, 6).map((r) => r.map((c) => String(c).trim())),
            totalRows: Math.max(0, nonEmpty.length - 1),
          });
        }
      } catch {
        toast.error('Tidak dapat membaca pratinjau file. Pastikan format CSV atau XLSX valid.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDownloadTemplate = async (scope: 'full' | 'blank' = 'full') => {
    if (!selectedDatasetKey) return;
    setDownloadingTemplate(true);
    try {
      const response = await fetch(
        `/api/v1/admin/etl/template/${encodeURIComponent(selectedDatasetKey)}?scope=${scope}`,
        {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'text/csv' },
        }
      );
      if (!response.ok) throw new Error('Gagal mengunduh template CSV.');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `template_${selectedDatasetKey}_${scope === 'blank' ? 'kosong_2630_desa' : 'lengkap'}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(
        scope === 'blank'
          ? `Template kosong 2.630 desa "${selectedDatasetMeta?.nama || selectedDatasetKey}" siap diisi di Excel.`
          : `Template lengkap "${selectedDatasetMeta?.nama || selectedDatasetKey}" siap dibuka di Excel.`
      );
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mengunduh template CSV.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDatasetKey) {
      toast.error('Pilih dataset tujuan terlebih dahulu.');
      return;
    }
    if (!selectedFile) {
      toast.error('Pilih file CSV atau Excel (.xlsx) terlebih dahulu.');
      return;
    }

    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('domain', selectedDatasetKey);
      fd.append('mode', importMode);
      const res = await api.post<{ message?: string }>('/admin/etl/import', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.message || 'Data berhasil dipublikasikan ke WebGIS & Peta Wilayah.');
      setSelectedFile(null);
      setFilePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await queryClient.invalidateQueries({ queryKey: ['canonical'] });
      await Promise.all([fetchMeta(), fetchSubmissions()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Gagal mengimport file ke database kanonik.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDatasetKey) {
      toast.error('Pilih dataset tujuan terlebih dahulu.');
      return;
    }
    if (!manualDesaKode) {
      toast.error('Pilih Kabupaten, Kecamatan, dan Desa/Kelurahan terlebih dahulu.');
      return;
    }
    if (!manualDate) {
      toast.error('Tanggal / periode data wajib diisi.');
      return;
    }

    setIsSavingManual(true);
    try {
      const res = await api.post<{ message?: string }>(
        `/admin/data-viewer/${encodeURIComponent(selectedDatasetKey)}/rows`,
        {
          desa_kode: manualDesaKode,
          snapshot_date: manualDate,
          mode: manualWriteMode,
          values: manualValues,
        }
      );
      toast.success(res.message || 'Data baru berhasil disimpan dan tayang di WebGIS.');
      setManualValues({});
      await queryClient.invalidateQueries({ queryKey: ['canonical'] });
      await Promise.all([fetchMeta(), fetchSubmissions()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Gagal menyimpan data baru.');
    } finally {
      setIsSavingManual(false);
    }
  };

  const handleOpenDetail = (id: string) => {
    setSelectedId(id);
    setDrawerOpen(true);
    setRecordsPage(1);
  };

  const fetchDetail = useCallback(async () => {
    if (!selectedId) return;
    try {
      setDetailLoading(true);
      const res = await api.get<Submission>(`/admin/submissions/${selectedId}`);
      setDetailData(res);
    } catch {
      toast.error('Gagal memuat detail pembaruan.');
    } finally {
      setDetailLoading(false);
    }
  }, [selectedId]);

  const fetchRecords = useCallback(async () => {
    if (!selectedId) return;
    try {
      const res = await api.get<{ data: SubmissionRecord[]; last_page: number }>(
        `/admin/submissions/${selectedId}/records`,
        { params: { page: recordsPage, per_page: 10 } }
      );
      setRecords(Array.isArray(res.data) ? res.data : []);
      setRecordsTotalPages(res.last_page ?? 1);
    } catch {
      setRecords([]);
    }
  }, [selectedId, recordsPage]);

  useEffect(() => {
    if (drawerOpen && selectedId) {
      fetchDetail();
      fetchRecords();
    }
  }, [drawerOpen, selectedId, fetchDetail, fetchRecords]);

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setTimeout(() => {
      setSelectedId(null);
      setDetailData(null);
      setRecords([]);
    }, 250);
  };

  const getStatusBadgeVariant = (status: string) => {
    if (status === 'APPROVED_AND_PUBLISHED') return 'success';
    if (status === 'REJECTED' || status === 'VALIDATION_FAILED') return 'error';
    return 'info';
  };

  const formatStatusLabel = (status: string) => {
    if (status === 'APPROVED_AND_PUBLISHED') return 'Terpublikasi';
    if (status === 'REJECTED') return 'Ditolak';
    if (status === 'VALIDATION_FAILED') return 'Validasi Gagal';
    return status.replace(/_/g, ' ');
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Sinkronisasi Satu Data"
        syncBadge="Terhubung 35 Dataset Publik"
        metaText={catalog?.active_publication_run_id ? `Run: ${catalog.active_publication_run_id}` : undefined}
        title="Pembaruan &"
        highlight="Tambah Data"
        description="Input manual per desa atau unggah CSV/Excel untuk 35 dataset Prodeskel — langsung tayang ke WebGIS publik."
        actions={
          <>
            <Link
              to="/admin/data"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Database size={14} /> Katalog Data
            </Link>
            <button
              type="button"
              onClick={() => {
                fetchMeta();
                fetchSubmissions();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Segarkan
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Dataset Publik Aktif"
          value={catalog ? `${catalog.summary.ready_datasets} / ${catalog.summary.total_datasets}` : '—'}
          subtext="Semua 8 kategori Prodeskel"
          icon={Layers}
          tone="navy"
          to="/admin/data"
        />
        <AdminStatCard
          label="Siap Tambah & Import"
          value={allDatasets.length || '—'}
          subtext="Mendukung input manual & CSV/XLSX"
          icon={PlusCircle}
          tone="emerald"
        />
        <AdminStatCard
          label="Total Baris Fakta"
          value={catalog ? catalog.summary.total_fact_rows.toLocaleString('id-ID') : '—'}
          subtext="Tersinkron ke WebGIS & Peta Wilayah"
          icon={BarChart3}
          tone="gold"
          to="/admin/webgis"
        />
        <AdminStatCard
          label="Riwayat Publikasi"
          value={summary ? summary.approved.toLocaleString('id-ID') : '0'}
          subtext="Langsung tayang tanpa antrean"
          icon={CheckCircle2}
          tone="slate"
        />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setActiveModeTab('import')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeModeTab === 'import'
                  ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileSpreadsheet size={14} /> Import Massal (CSV / Excel)
            </button>
            <button
              type="button"
              onClick={() => setActiveModeTab('manual')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeModeTab === 'manual'
                  ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246] shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <PlusCircle size={14} /> Tambah Data Baru (Manual)
            </button>
          </div>

          {selectedDatasetMeta && (
            <div className="flex flex-wrap items-center gap-2">
              {activeModeTab === 'import' && (
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('full')}
                  disabled={downloadingTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 dark:bg-amber-900/30 text-[#9A6A08] dark:text-amber-300 border border-amber-200 dark:border-amber-800/40 hover:bg-amber-100 transition-colors disabled:opacity-50"
                >
                  {downloadingTemplate ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                  Template Lengkap
                </button>
              )}
              <Link
                to={`/admin/data/viewer/${selectedDatasetMeta.dataset_key}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <Table2 size={13} /> Lihat Tabel
              </Link>
              <Link
                to={`/admin/webgis?preview=${selectedDatasetMeta.dataset_key}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-[#103B83] dark:text-blue-300 border border-blue-200 dark:border-blue-800/40 hover:bg-blue-100 transition-colors"
              >
                <MapIcon size={13} /> Preview WebGIS
              </Link>
            </div>
          )}
        </div>

        <div className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 space-y-4">
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Kategori Prodeskel (Sinkron Peta WebGIS Publik)
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleCategoryChange('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  selectedCategory === 'ALL'
                    ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Semua ({allDatasets.length})
              </button>
              {PRODESKEL_CATEGORIES.map((cat) => {
                const count = allDatasets.filter((d) => resolveCatKey(d) === cat.key).length;
                if (count === 0) return null;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => handleCategoryChange(cat.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      selectedCategory === cat.key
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

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Dataset Tujuan ({datasetsByCategory.length} Dataset)
              </label>
              <select
                value={selectedDatasetKey}
                onChange={(e) => handleDatasetChange(e.target.value)}
                disabled={isUploading || isSavingManual || datasetsByCategory.length === 0}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
              >
                {datasetsByCategory.length === 0 ? (
                  <option value="">Memuat daftar dataset...</option>
                ) : (
                  datasetsByCategory.map((ds) => (
                    <option key={ds.dataset_key} value={ds.dataset_key}>
                      {ds.nama} — {ds.jumlah_data.toLocaleString('id-ID')} baris aktif
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedDatasetMeta && (
              <div className="lg:col-span-6 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Tabel Database Aktif</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {selectedDatasetMeta.tabel}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Baris Aktif Publik</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    {selectedDatasetMeta.jumlah_data.toLocaleString('id-ID')} baris
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {activeModeTab === 'import' ? (
          <form onSubmit={handleUploadSubmit} className="p-6 space-y-5">
            <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/40 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <HelpCircle size={16} className="text-[#103B83] dark:text-blue-300 shrink-0" />
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">
                  <strong className="text-[#103B83] dark:text-blue-200">Template CSV siap pakai:</strong> kolom sudah sesuai database — unduh, isi/edit di Excel, lalu unggah kembali.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('full')}
                  disabled={downloadingTemplate || !selectedDatasetKey}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#103B83] hover:bg-[#0B2C66] text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {downloadingTemplate ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                  Template Lengkap
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('blank')}
                  disabled={downloadingTemplate || !selectedDatasetKey}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-[#103B83] dark:text-blue-300 hover:bg-blue-50 text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <FileSpreadsheet size={13} />
                  Kosong (2.630 Desa)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-4 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  3. Mode Import Data
                </label>
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as 'upsert' | 'insert_only')}
                  disabled={isUploading}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
                >
                  <option value="upsert">Tambah Baru &amp; Perbarui Data Lama (Upsert)</option>
                  <option value="insert_only">Tambah Data Baru Saja (Jangan Timpa Data Lama)</option>
                </select>
              </div>

              <div className="lg:col-span-6 space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  4. Pilih File (.csv atau .xlsx)
                </label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/70 hover:border-[#103B83] dark:hover:border-amber-400 cursor-pointer transition-colors">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                      {selectedFile ? selectedFile.name : 'Pilih file CSV / Excel (.xlsx)...'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                      Telusuri
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  {selectedFile && !isUploading && (
                    <button
                      type="button"
                      onClick={() => {
                        handleFilePicked(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500 transition-colors"
                      aria-label="Hapus file"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile || !selectedDatasetKey}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#103B83] hover:bg-[#0B2C66] dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-[#0A2246] text-xs font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                  {isUploading ? 'Memproses...' : importMode === 'insert_only' ? 'Tambah Data' : 'Import & Tayang'}
                </button>
              </div>
            </div>

            {selectedDatasetMeta && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <Info size={14} className="text-[#103B83] dark:text-amber-400" />
                  <span>Kolom yang Dikenali ({selectedDatasetMeta.import_columns?.length ?? 0} kolom)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(selectedDatasetMeta.import_columns ?? []).map((col) => (
                    <span
                      key={col}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-mono border ${
                        col === 'desa_kode' || col === 'snapshot_date'
                          ? 'bg-blue-50 dark:bg-blue-900/30 text-[#103B83] dark:text-blue-300 border-blue-200 dark:border-blue-800/40 font-bold'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {filePreview && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/40 dark:bg-emerald-950/20 overflow-hidden">
                <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-900/30 border-b border-emerald-200/80 dark:border-emerald-800/40 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> Pratinjau File ({filePreview.totalRows.toLocaleString('id-ID')} baris terdeteksi)
                  </span>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400">5 baris pertama</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-white/70 dark:bg-slate-900/60 border-b border-emerald-100 dark:border-emerald-900/40">
                        {filePreview.headers.map((h, i) => (
                          <th key={i} className="px-3 py-2 font-mono font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100/70 dark:divide-slate-800">
                      {filePreview.rows.map((row, ri) => (
                        <tr key={ri} className="bg-white/50 dark:bg-slate-900/30">
                          {filePreview.headers.map((_, ci) => (
                            <td key={ci} className="px-3 py-1.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {row[ci] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleManualSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kabupaten / Kota *
                </label>
                <select
                  value={manualKabKode}
                  onChange={(e) => setManualKabKode(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white"
                >
                  <option value="">Pilih Kabupaten / Kota...</option>
                  {kabOptions.map((k) => (
                    <option key={k.kode} value={k.kode}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kecamatan *
                </label>
                <select
                  value={manualKecKode}
                  onChange={(e) => setManualKecKode(e.target.value)}
                  required
                  disabled={!manualKabKode}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white disabled:opacity-50"
                >
                  <option value="">{manualKabKode ? 'Pilih Kecamatan...' : 'Pilih Kabupaten dulu'}</option>
                  {kecOptions.map((k) => (
                    <option key={k.kode} value={k.kode}>
                      {k.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Desa / Kelurahan *
                </label>
                <select
                  value={manualDesaKode}
                  onChange={(e) => setManualDesaKode(e.target.value)}
                  required
                  disabled={!manualKecKode}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white disabled:opacity-50"
                >
                  <option value="">{manualKecKode ? 'Pilih Desa / Kelurahan...' : 'Pilih Kecamatan dulu'}</option>
                  {desaOptions.map((d) => (
                    <option key={d.kode} value={d.kode}>
                      {d.nama} ({d.kode})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tanggal / Periode Data *
                </label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Perilaku Penyimpanan
                </label>
                <select
                  value={manualWriteMode}
                  onChange={(e) => setManualWriteMode(e.target.value as 'insert_only' | 'upsert')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white"
                >
                  <option value="insert_only">Tambah Data Baru Saja (Tolak jika sudah ada)</option>
                  <option value="upsert">Tambah Baru atau Perbarui jika sudah ada</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-3">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Isi Nilai Indikator &amp; Dimensi ({manualEditableFields.length} kolom)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {manualEditableFields.map((col) => {
                  const numeric = isNumericType(col.data_type);
                  return (
                    <div key={col.name} className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {formatColLabel(col.name)} {!col.nullable && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        type={numeric ? 'number' : col.data_type === 'date' ? 'date' : 'text'}
                        step={col.data_type === 'numeric' || col.data_type === 'double precision' ? 'any' : undefined}
                        required={!col.nullable}
                        value={manualValues[col.name] ?? ''}
                        onChange={(e) =>
                          setManualValues((prev) => ({ ...prev, [col.name]: e.target.value }))
                        }
                        placeholder={numeric ? '0' : `Masukkan ${formatColLabel(col.name)}`}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingManual || !manualDesaKode || !selectedDatasetKey}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#103B83] hover:bg-[#0B2C66] dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-[#0A2246] text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
              >
                {isSavingManual ? <Loader2 size={15} className="animate-spin" /> : <PlusCircle size={15} />}
                {isSavingManual ? 'Menyimpan...' : 'Simpan & Publikasikan Data Baru'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock size={17} className="text-[#C98E10]" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Riwayat Pembaruan &amp; Publikasi</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari sumber / file..."
                className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#103B83]/40 w-48"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="">Semua Status</option>
              <option value="APPROVED_AND_PUBLISHED">Terpublikasi</option>
              <option value="VALIDATION_FAILED">Validasi Gagal</option>
            </select>

            <select
              value={datasetFilter}
              onChange={(e) => {
                setDatasetFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[210px]"
            >
              <option value="">Semua Dataset</option>
              {allDatasets.map((ds) => (
                <option key={ds.dataset_key} value={ds.dataset_key.toUpperCase()}>
                  {ds.nama}
                </option>
              ))}
            </select>

            {(searchQuery || statusFilter || datasetFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('');
                  setDatasetFilter('');
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <ErrorState message={error.message} onRetry={fetchSubmissions} />
          </div>
        ) : (
          <div className={`overflow-x-auto relative ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
            <table className="w-full text-left text-xs whitespace-nowrap border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Waktu</th>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Dataset</th>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sumber</th>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Baris</th>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</th>
                  <th className="px-5 py-3 font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500 dark:text-slate-400">
                      <Database size={26} className="mx-auto mb-2 opacity-40" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">Belum ada riwayat unggahan atau input manual</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Seluruh 35 dataset saat ini aktif dari publikasi kanonik utama. Penambahan atau import baru akan otomatis tercatat di sini.
                      </p>
                    </td>
                  </tr>
                ) : (
                  data.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                        {row.submitted_at ? format(new Date(row.submitted_at), 'dd MMM yyyy HH:mm') : '—'}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-800 dark:text-white">{row.dataset_identifier}</td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">{row.source_filename || '—'}</td>
                      <td className="px-5 py-3.5 font-mono text-slate-700 dark:text-slate-200">
                        {row.validation_summary?.valid_rows?.toLocaleString('id-ID') ?? row.total_records?.toLocaleString('id-ID') ?? '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={getStatusBadgeVariant(row.status)}>{formatStatusLabel(row.status)}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(row.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#103B83]/10 hover:text-[#103B83] text-xs font-bold transition-colors"
                        >
                          <Eye size={13} /> Detail
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-center">
                <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
              </div>
            )}
          </div>
        )}
      </div>

      <Drawer
        isOpen={drawerOpen}
        onClose={handleCloseDrawer}
        position="right"
        title="Detail Pembaruan Dataset"
        width="w-full sm:w-[500px] md:w-[680px]"
      >
        {detailLoading ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-400">
            <Loader2 size={26} className="animate-spin text-amber-500 mb-3" />
            <span className="text-xs font-semibold">Memuat detail pembaruan...</span>
          </div>
        ) : detailData ? (
          <div className="space-y-5 text-slate-700 dark:text-slate-200">
            <div className="bg-slate-50 dark:bg-slate-800/70 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold mb-0.5">Dataset</span>
                  <span className="font-bold text-slate-900 dark:text-white">{detailData.dataset_identifier}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold mb-0.5">Status</span>
                  <Badge variant={getStatusBadgeVariant(detailData.status)}>
                    {formatStatusLabel(detailData.status)}
                  </Badge>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold mb-0.5">Administrator</span>
                  <span>{detailData.submitter?.nama_lengkap || 'Administrator'}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold mb-0.5">Waktu</span>
                  <span>{detailData.submitted_at ? format(new Date(detailData.submitted_at), 'dd MMM yyyy HH:mm') : '—'}</span>
                </div>
                <div className="col-span-2">
                  <span className="block text-[10px] text-slate-400 uppercase font-bold mb-0.5">Sumber</span>
                  <span className="font-mono">{detailData.source_filename || '—'}</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white">Cuplikan Baris Terpublikasi</h4>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-2.5 font-bold uppercase text-slate-500">Aksi</th>
                      <th className="px-4 py-2.5 font-bold uppercase text-slate-500">Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {records.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="px-4 py-6 text-center text-slate-400">
                          Tidak ada cuplikan baris tersimpan.
                        </td>
                      </tr>
                    ) : (
                      records.map((rec) => (
                        <tr key={rec.id}>
                          <td className="px-4 py-2.5">
                            <Badge variant="success">{rec.action}</Badge>
                          </td>
                          <td className="px-4 py-2.5">
                            <div
                              className="max-w-[360px] truncate font-mono text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded"
                              title={JSON.stringify(rec.payload)}
                            >
                              {JSON.stringify(rec.payload)}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {recordsTotalPages > 1 && (
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex justify-center">
                  <Pagination currentPage={recordsPage} totalPages={recordsTotalPages} onPageChange={setRecordsPage} />
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="px-5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-rose-500 text-sm font-medium">Gagal memuat detail pembaruan.</div>
        )}
      </Drawer>
    </div>
  );
}
