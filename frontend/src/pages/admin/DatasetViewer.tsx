import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  Search,
  Download,
  ChevronDown,
  Filter,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Database,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  Upload,
  PlusCircle,
  Trash2,
  Pencil,
  Save,
} from 'lucide-react';
import { Modal } from '@/components/ui';
import { api } from '@/services';
import { useDocumentTitle } from '@/hooks';
import toast from 'react-hot-toast';

interface PaginatedData {
  current_page: number;
  data: Record<string, unknown>[];
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

interface EditableColMeta {
  name: string;
  data_type: string;
  nullable: boolean;
}

interface ViewerResponse {
  success: boolean;
  dataset_key?: string;
  dataset_name: string;
  presentation_category?: string | null;
  active_publication_run_id?: string | null;
  table: string;
  columns: string[];
  editable_columns?: EditableColMeta[];
  column_count: number;
  available_years?: string[];
  available_kabupaten?: string[];
  total_desa?: number | null;
  data: PaginatedData;
}

function isNumericCol(dataType: string): boolean {
  return ['integer', 'bigint', 'smallint', 'numeric', 'double precision', 'real'].includes(dataType);
}

function formatHeader(col: string) {
  return col
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function CellValue({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-slate-300 dark:text-slate-600 italic text-xs">—</span>;
  }
  if (typeof value === 'boolean') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${value
            ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40'
            : 'bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-300 border-red-200 dark:border-red-800/40'
          }`}
      >
        {value ? <CheckCircle2 size={9} /> : <XCircle size={9} />}
        {value ? 'Ya' : 'Tidak'}
      </span>
    );
  }
  if (typeof value === 'number') {
    return <span className="font-mono text-xs text-slate-800 dark:text-slate-100">{value.toLocaleString('id-ID')}</span>;
  }
  if (typeof value === 'object') {
    const json = JSON.stringify(value);
    return (
      <span className="font-mono text-xs text-slate-400 truncate max-w-[200px] block" title={json}>
        {json}
      </span>
    );
  }
  const str = String(value);
  return str.length > 72 ? (
    <span className="truncate max-w-[260px] block text-slate-700 dark:text-slate-200" title={str}>
      {str}
    </span>
  ) : (
    <span className="text-slate-700 dark:text-slate-200">{str}</span>
  );
}

export function DatasetViewer() {
  const { tableName } = useParams<{ tableName: string }>();
  const queryClient = useQueryClient();
  const [data, setData] = useState<ViewerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ kabupaten: '', tahun: '' });
  const [page, setPage] = useState(1);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [editingRow, setEditingRow] = useState<{ rowId: string; label: string; values: Record<string, string> } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useDocumentTitle(data?.dataset_name ? `${data.dataset_name} | Admin BENTANG` : 'Detail Dataset | Admin BENTANG');

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  const fetchDataset = useCallback(
    async (q: string, p: number, f: typeof filters) => {
      if (!tableName) return;
      try {
        setLoading(true);
        setError(null);
        const qp: Record<string, unknown> = { page: p, perPage: 25 };
        if (q.trim()) qp.search = q.trim();
        if (f.kabupaten) qp.kabupaten = f.kabupaten;
        if (f.tahun) qp.tahun = f.tahun;

        const res = await api.get<ViewerResponse>(`/admin/data-viewer/${encodeURIComponent(tableName)}`, {
          params: qp,
        });
        setData(res);
      } catch (err: any) {
        setError(err?.response?.data?.message || err?.message || 'Gagal memuat tabel dataset dari server.');
      } finally {
        setLoading(false);
      }
    },
    [tableName]
  );

  useEffect(() => {
    fetchDataset(search, page, filters);
  }, [tableName, page]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      fetchDataset(val, 1, filters);
    }, 400);
  };

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setPage(1);
    fetchDataset(search, 1, next);
  };

  const handleExport = async (fmt: 'csv' | 'xlsx') => {
    if (!tableName) return;
    setDropdownOpen(false);
    setExporting(true);
    try {
      const params = new URLSearchParams({ format: fmt });
      if (search.trim()) params.set('search', search.trim());
      if (filters.kabupaten) params.set('kabupaten', filters.kabupaten);
      if (filters.tahun) params.set('tahun', filters.tahun);

      const response = await fetch(`/api/v1/admin/data-viewer/${encodeURIComponent(tableName)}/export?${params.toString()}`, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: fmt === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
      });

      if (!response.ok) {
        throw new Error('Gagal mengekspor dataset dari server.');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${tableName}_${new Date().toISOString().slice(0, 10)}.${fmt}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Dataset berhasil diekspor ke format ${fmt.toUpperCase()}.`);
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mengekspor data.');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenEdit = (row: Record<string, unknown>, rowId: string) => {
    const editableFields = (data?.editable_columns ?? []).filter(
      (c) => !['desa_kode', 'snapshot_date'].includes(c.name)
    );
    const initial: Record<string, string> = {};
    for (const col of editableFields) {
      const val = row[col.name];
      initial[col.name] = val === null || val === undefined ? '' : String(val);
    }
    const wilayahLabel = [row.desa, row.kecamatan, row.kabupaten].filter(Boolean).join(', ') || String(row.desa_kode ?? rowId);
    setEditingRow({ rowId, label: wilayahLabel, values: initial });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableName || !editingRow) return;
    setSavingEdit(true);
    try {
      const res = await api.put<{ message?: string }>(
        `/admin/data-viewer/${encodeURIComponent(tableName)}/rows/${encodeURIComponent(editingRow.rowId)}`,
        { values: editingRow.values }
      );
      toast.success(res.message || 'Baris data berhasil diperbarui.');
      setEditingRow(null);
      await queryClient.invalidateQueries({ queryKey: ['canonical'] });
      fetchDataset(search, page, filters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal memperbarui baris data.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteRow = async (rowId: string) => {
    if (!tableName || !window.confirm('Hapus baris data ini dari dataset aktif? Perubahan langsung tersinkron ke Peta WebGIS publik.')) {
      return;
    }
    try {
      await api.delete(`/admin/data-viewer/${encodeURIComponent(tableName)}/rows/${encodeURIComponent(rowId)}`);
      toast.success('Baris data berhasil dihapus.');
      await queryClient.invalidateQueries({ queryKey: ['canonical'] });
      fetchDataset(search, page, filters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menghapus baris data.');
    }
  };

  if (!tableName) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <AlertTriangle size={36} className="text-amber-400" />
        <p className="text-slate-500">Parameter dataset tidak ditemukan.</p>
      </div>
    );
  }

  const pd = data?.data;
  const rows = pd?.data ?? [];
  const columns = data?.columns ?? [];
  const availableYears = data?.available_years ?? [];
  const availableKabupaten = data?.available_kabupaten ?? [];

  return (
    <div className="space-y-6">
      <div className="relative rounded-2xl bg-gradient-to-r from-[#0A2246] via-[#103B83] to-[#0D2E66] border border-[#1E4E9E]/50 shadow-lg">
        <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
          <div className="h-[3px] w-full bg-gradient-to-r from-[#C98E10] via-[#F59E0B] to-[#C98E10]/20" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, #F59E0B 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
        </div>
        <div className="relative p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <Link
              to="/admin/data"
              className="mt-0.5 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors shrink-0"
              title="Kembali ke Katalog Data"
            >
              <ChevronLeft size={18} />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30">
                  <Database size={10} /> Dataset Kanonik
                </span>
                {data?.presentation_category && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    {data.presentation_category}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-white leading-tight truncate">
                {data?.dataset_name || tableName}
              </h1>
              <p className="text-xs font-mono text-slate-400 mt-1 truncate">
                {data?.table || tableName}
                {typeof data?.total_desa === 'number' ? ` · ${data.total_desa.toLocaleString('id-ID')} desa tercakup` : ''}
                {pd ? ` · ${pd.total.toLocaleString('id-ID')} baris` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to={`/admin/pembaruan?dataset=${encodeURIComponent(tableName)}&tab=manual`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
            >
              <PlusCircle size={14} /> Tambah Data Baru
            </Link>
            <Link
              to={`/admin/pembaruan?dataset=${encodeURIComponent(tableName)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Upload size={14} /> Import CSV/XLSX
            </Link>
            <button
              type="button"
              onClick={() => fetchDataset(search, page, filters)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Segarkan
            </button>

            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                disabled={exporting || !pd || pd.total === 0}
                onClick={() => setDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2040] text-xs font-bold shadow-lg shadow-amber-400/20 transition-all disabled:opacity-50"
              >
                {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                Ekspor Data
                <ChevronDown size={13} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileText size={14} className="text-emerald-600" />
                    Unduh CSV (Lengkap)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('xlsx')}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileSpreadsheet size={14} className="text-blue-600" />
                    Unduh Excel (.xlsx)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={handleSearchChange}
            placeholder="Cari desa, kecamatan, kabupaten, atau nilai..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <Filter size={13} /> Filter:
          </div>

          {availableKabupaten.length > 0 && (
            <select
              value={filters.kabupaten}
              onChange={(e) => handleFilterChange('kabupaten', e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="">Semua Kabupaten/Kota</option>
              {availableKabupaten.map((kab) => (
                <option key={kab} value={kab}>
                  {kab}
                </option>
              ))}
            </select>
          )}

          {availableYears.length > 0 && (
            <select
              value={filters.tahun}
              onChange={(e) => handleFilterChange('tahun', e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-2 px-3 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-400/50"
            >
              <option value="">Semua Periode</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}

          {(search || filters.kabupaten || filters.tahun) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                const reset = { kabupaten: '', tahun: '' };
                setFilters(reset);
                setPage(1);
                fetchDataset('', 1, reset);
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        {error ? (
          <div className="p-12 text-center space-y-3">
            <AlertTriangle size={32} className="mx-auto text-rose-500" />
            <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{error}</p>
            <button
              type="button"
              onClick={() => fetchDataset(search, page, filters)}
              className="px-4 py-2 rounded-xl bg-[#0F2040] text-white text-xs font-bold hover:bg-[#142A55]"
            >
              Coba Lagi
            </button>
          </div>
        ) : loading ? (
          <div className="p-14 flex flex-col items-center justify-center text-slate-400">
            <Loader2 size={28} className="animate-spin text-amber-500 mb-3" />
            <p className="text-xs font-semibold">Memuat data kanonik dari PostgreSQL...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center space-y-2">
            <Database size={32} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Tidak ada baris data yang cocok</p>
            <p className="text-xs text-slate-400">Ubah kata kunci pencarian atau reset filter untuk melihat seluruh data.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider w-12">
                      #
                    </th>
                    {columns.map((col) => (
                      <th
                        key={col}
                        className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
                      >
                        {formatHeader(col)}
                      </th>
                    ))}
                    <th className="px-4 py-3 font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((row, idx) => {
                    const rowId = typeof row._row_id === 'string' ? row._row_id : null;
                    return (
                      <tr
                        key={rowId || idx}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-4 py-3 text-slate-400 font-mono">
                          {((pd?.from ?? 1) + idx).toLocaleString('id-ID')}
                        </td>
                        {columns.map((col) => (
                          <td key={col} className="px-4 py-3 whitespace-nowrap">
                            <CellValue value={row[col]} />
                          </td>
                        ))}
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {rowId && (
                            <div className="inline-flex items-center gap-1.5">
                              {(data?.editable_columns?.length ?? 0) > 2 && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(row, rowId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-[#103B83] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-[11px] font-bold transition-colors"
                                  title="Edit baris ini"
                                >
                                  <Pencil size={11} /> Edit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(rowId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-[11px] font-bold transition-colors"
                                title="Hapus baris ini"
                              >
                                <Trash2 size={11} /> Hapus
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pd && (
              <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-900/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Menampilkan <strong>{(pd.from ?? 0).toLocaleString('id-ID')}</strong> –{' '}
                  <strong>{(pd.to ?? 0).toLocaleString('id-ID')}</strong> dari{' '}
                  <strong>{pd.total.toLocaleString('id-ID')}</strong> baris · Halaman {pd.current_page} / {pd.last_page}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pd.current_page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    disabled={pd.current_page >= pd.last_page}
                    onClick={() => setPage((p) => Math.min(pd.last_page, p + 1))}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <Modal
        isOpen={!!editingRow}
        onClose={() => !savingEdit && setEditingRow(null)}
        title={`Edit Data — ${editingRow?.label ?? ''}`}
        description="Perubahan langsung tersimpan ke PostgreSQL dan tayang di WebGIS publik."
        size="lg"
      >
        {editingRow && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(data?.editable_columns ?? [])
                .filter((c) => !['desa_kode', 'snapshot_date'].includes(c.name))
                .map((field) => {
                  const numeric = isNumericCol(field.data_type);
                  return (
                    <div key={field.name} className="space-y-1">
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        {formatHeader(field.name)}
                      </label>
                      <input
                        type={numeric ? 'number' : 'text'}
                        step={numeric ? 'any' : undefined}
                        value={editingRow.values[field.name] ?? ''}
                        onChange={(e) =>
                          setEditingRow((prev) =>
                            prev ? { ...prev, values: { ...prev.values, [field.name]: e.target.value } } : null
                          )
                        }
                        disabled={savingEdit}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
                      />
                    </div>
                  );
                })}
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                disabled={savingEdit}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#103B83] hover:bg-[#0B2C66] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
              >
                {savingEdit ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
