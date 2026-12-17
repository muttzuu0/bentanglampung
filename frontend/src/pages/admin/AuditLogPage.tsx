import { useState, useEffect, useCallback } from 'react';
import { Pagination, ErrorState, Modal, FilterPanel, FilterGroup } from '@/components/ui';
import { AdminPageHeader } from '@/components/admin/AdminThemePrimitives';
import { api } from '@/services';
import { format } from 'date-fns';
import { Search, ShieldCheck, Terminal, Clock, Eye, Server, RefreshCw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface AuditLog {
  id: string;
  event: string;
  user_id: string;
  target_type: string;
  target_id: string;
  old_values: any;
  new_values: any;
  ip_address: string;
  user_agent: string;
  created_at: string;
  user?: {
    nama_lengkap: string;
    username: string;
  };
}

const EVENT_META: Record<string, { label: string; cls: string }> = {
  login_success: { label: 'Login Berhasil', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40' },
  login_failed: { label: 'Login Gagal', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40' },
  login_failed_account_status: { label: 'Login Ditolak (Status)', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40' },
  login_failed_rbac: { label: 'Akses Ditolak (RBAC)', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-800/40' },
  logout: { label: 'Logout', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  logout_other_devices: { label: 'Cabut Sesi Perangkat Lain', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/40' },
  password_changed: { label: 'Ubah Kata Sandi', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/40' },
  password_reset_requested: { label: 'Permintaan Reset Sandi', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/40' },
  password_reset_completed: { label: 'Reset Sandi Berhasil', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40' },
  mfa_email_verified: { label: 'Verifikasi Email MFA', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40' },
  dataset_imported_and_published: { label: 'Import & Publikasi Dataset', cls: 'bg-blue-50 text-[#103B83] border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/40' },
  dataset_row_created: { label: 'Tambah Data Manual', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/40' },
  dataset_row_updated: { label: 'Edit Baris Dataset', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/30 dark:text-sky-300 dark:border-sky-800/40' },
  dataset_row_deleted: { label: 'Hapus Baris Dataset', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/40' },
  contact_replied: { label: 'Balas Pesan Publik', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800/40' },
  contact_deleted: { label: 'Hapus Pesan Publik', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
};

const EVENT_OPTIONS = Object.keys(EVENT_META);

export function AuditLogPage() {
  const [data, setData] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const [usersLookup, setUsersLookup] = useState<{ id: string, nama_lengkap: string }[]>([]);

  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');
  const [draftEvent, setDraftEvent] = useState('');
  const [draftUserId, setDraftUserId] = useState('');
  const [draftTargetType, setDraftTargetType] = useState('');
  const [draftTargetId, setDraftTargetId] = useState('');

  const [appliedFilters, setAppliedFilters] = useState({
    startDate: '', endDate: '', event: '', userId: '', targetType: '', targetId: ''
  });

  const activeFilterCount = Object.values(appliedFilters).filter(Boolean).length;

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get<{ data: AuditLog[]; last_page: number }>('/admin/audit-logs', {
        params: {
          page,
          per_page: 15,
          ...(appliedFilters.startDate && { start_date: appliedFilters.startDate }),
          ...(appliedFilters.endDate && { end_date: appliedFilters.endDate }),
          ...(appliedFilters.event && { event: appliedFilters.event }),
          ...(appliedFilters.userId && { user_id: appliedFilters.userId }),
          ...(appliedFilters.targetType && { target_type: appliedFilters.targetType }),
          ...(appliedFilters.targetId && { target_id: appliedFilters.targetId })
        }
      });
      const payload = res as unknown as { data?: AuditLog[]; last_page?: number; meta?: { last_page?: number } };
      setData(Array.isArray(payload.data) ? payload.data : []);
      setTotalPages(payload.meta?.last_page ?? payload.last_page ?? 1);
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    api
      .get<any>('/admin/users/lookup')
      .then((res) => {
        const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        setUsersLookup(list);
      })
      .catch(() => setUsersLookup([]));
  }, []);

  const handleApplyFilters = () => {
    setAppliedFilters({
      startDate: draftStartDate,
      endDate: draftEndDate,
      event: draftEvent,
      userId: draftUserId,
      targetType: draftTargetType,
      targetId: draftTargetId
    });
    setPage(1);
  };

  const handleResetFilters = () => {
    setDraftStartDate('');
    setDraftEndDate('');
    setDraftEvent('');
    setDraftUserId('');
    setDraftTargetType('');
    setDraftTargetId('');

    setAppliedFilters({
      startDate: '', endDate: '', event: '', userId: '', targetType: '', targetId: ''
    });
    setPage(1);
  };

  const handleDeleteLog = async (logId: string) => {
    if (!window.confirm('Hapus catatan audit log ini?')) return;
    try {
      await api.delete(`/admin/audit-logs/${logId}`);
      toast.success('Log audit dihapus.');
      fetchLogs();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal hapus log audit.');
    }
  };

  const handleClearAllLogs = async () => {
    const scopeText = activeFilterCount > 0 ? 'sesuai filter yang aktif' : 'SELURUH riwayat log audit';
    if (!window.confirm(`Apakah Anda yakin ingin menghapus ${scopeText}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    try {
      const res = await api.delete<{ message?: string }>('/admin/audit-logs', {
        params: {
          ...(appliedFilters.startDate && { start_date: appliedFilters.startDate }),
          ...(appliedFilters.endDate && { end_date: appliedFilters.endDate }),
          ...(appliedFilters.event && { event: appliedFilters.event }),
          ...(appliedFilters.userId && { user_id: appliedFilters.userId }),
          ...(appliedFilters.targetType && { target_type: appliedFilters.targetType }),
          ...(appliedFilters.targetId && { target_id: appliedFilters.targetId }),
        },
      });
      toast.success(res.message || 'Log audit berhasil dibersihkan.');
      setPage(1);
      fetchLogs();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal membersihkan log audit.');
    }
  };

  const inputCls = "w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1468D6]/50 dark:focus:ring-amber-400 focus:border-[#1468D6]/50 dark:focus:border-amber-400 transition-colors text-slate-900 dark:text-white";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Keamanan & Pelacakan"
        syncBadge={activeFilterCount > 0 ? `${activeFilterCount} Filter Aktif` : 'Tercatat Real-Time'}
        title="Audit"
        highlight="Log Sistem"
        description="Rekam jejak autentikasi, perubahan dataset, dan aktivitas administratif portal."
        actions={
          <>
            {data.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllLogs}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-bold border border-rose-400/30 transition-colors disabled:opacity-50"
              >
                <Trash2 size={14} /> {activeFilterCount > 0 ? 'Hapus Log Terfilter' : 'Hapus Semua Log'}
              </button>
            )}
            <button
              type="button"
              onClick={() => fetchLogs()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Memuat...' : 'Segarkan Log'}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

        <div className="lg:col-span-1 bg-white dark:bg-[#0F2040]/50 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm sticky top-24 backdrop-blur-sm transition-colors">
          <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <Search size={18} className="text-amber-500" />
            <h3 className="text-sm font-bold text-[#0F2040] dark:text-white">Pencarian Log</h3>
          </div>
          <FilterPanel onReset={handleResetFilters}>
            <FilterGroup label="Periode Waktu" defaultOpen={true}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Mulai Tanggal</label>
                  <input type="date" value={draftStartDate} onChange={e => setDraftStartDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Sampai Tanggal</label>
                  <input type="date" value={draftEndDate} onChange={e => setDraftEndDate(e.target.value)} className={inputCls} />
                </div>
              </div>
            </FilterGroup>

            <FilterGroup label="Aktor & Event" defaultOpen={true}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Aktor (Pengguna)</label>
                  <select value={draftUserId} onChange={e => setDraftUserId(e.target.value)} className={inputCls}>
                    <option value="">Semua Aktor</option>
                    {usersLookup.map(user => <option key={user.id} value={user.id}>{user.nama_lengkap}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Tipe Event</label>
                  <select value={draftEvent} onChange={e => setDraftEvent(e.target.value)} className={inputCls}>
                    <option value="">Semua Event</option>
                    {EVENT_OPTIONS.map((ev) => (
                      <option key={ev} value={ev}>
                        {EVENT_META[ev]?.label || ev}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </FilterGroup>

            <FilterGroup label="Target Spesifik" defaultOpen={true}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Target Type</label>
                  <input type="text" value={draftTargetType} onChange={e => setDraftTargetType(e.target.value)} placeholder="Contoh: system.users" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">Target ID</label>
                  <input type="text" value={draftTargetId} onChange={e => setDraftTargetId(e.target.value)} placeholder="Contoh: 12" className={inputCls} />
                </div>
              </div>
            </FilterGroup>

            <div className="pt-5 mt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
              <button onClick={handleApplyFilters} className="w-full py-2.5 rounded-xl bg-[#1468D6] dark:bg-amber-400 text-white dark:text-[#0F2040] font-bold text-sm hover:bg-[#103B83] dark:hover:bg-amber-500 transition-colors shadow-lg shadow-slate-900/10">
                Terapkan Filter
              </button>
              {activeFilterCount > 0 && (
                <button onClick={handleResetFilters} className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-sm hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                  Hapus Filter
                </button>
              )}
            </div>
          </FilterPanel>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden backdrop-blur-sm transition-colors">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0F2040]/80 flex items-center gap-2">
              <Terminal size={18} className="text-slate-500 dark:text-amber-400" />
              <h2 className="text-sm font-bold text-[#0F2040] dark:text-white">Tabel Log Aktivitas</h2>
            </div>

            {loading && data.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-8 h-8 border-[3px] border-amber-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-slate-500 text-sm font-medium">Memuat audit log...</span>
              </div>
            ) : error ? (
              <div className="p-8 text-center text-rose-500"><ErrorState message={error.message} onRetry={fetchLogs} /></div>
            ) : (
              <div className={`overflow-x-auto relative ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
                <table className="w-full text-left text-sm whitespace-nowrap border-collapse">
                  <thead className="bg-slate-50 dark:bg-[#0F2040]/80 border-b border-slate-200 dark:border-slate-800 transition-colors">
                    <tr>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2040] dark:text-amber-400">Waktu</th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2040] dark:text-amber-400">Aktor & IP</th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2040] dark:text-amber-400">Event Aktivitas</th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2040] dark:text-amber-400">Target Entitas</th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#0F2040] dark:text-amber-400 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {data.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-slate-500 dark:text-slate-400">
                          {activeFilterCount > 0 ? "Tidak ada log yang sesuai dengan filter." : "Belum ada aktivitas terekam."}
                        </td>
                      </tr>
                    ) : (
                      data.map((row, idx) => (
                        <tr key={row.id} className={`${idx % 2 === 0 ? 'bg-white dark:bg-transparent' : 'bg-slate-50/50 dark:bg-white/[0.02]'} hover:bg-[#1468D6]/5 dark:hover:bg-amber-400/5 transition-colors`}>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <Clock size={14} className="text-slate-400" />
                              <span className="text-xs font-mono text-slate-600 dark:text-slate-300">{format(new Date(row.created_at), 'dd MMM yyyy HH:mm:ss')}</span>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-bold text-[#0F2040] dark:text-slate-200">{row.user?.nama_lengkap || 'System'}</div>
                            <div className="text-[10px] font-mono text-slate-500 mt-1">{row.ip_address}</div>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-tight ${
                                EVENT_META[row.event]?.cls ||
                                'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {EVENT_META[row.event]?.label || row.event}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="text-xs font-semibold text-[#0F2040] dark:text-slate-200">{row.target_type}</div>
                            <div className="text-[10px] font-mono text-slate-400 truncate w-32 mt-0.5" title={row.target_id}>{row.target_id}</div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setSelectedLog(row)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-[#1468D6]/10 hover:text-[#1468D6] dark:hover:bg-amber-400/10 dark:hover:text-amber-400 transition-colors text-xs font-bold"
                              >
                                <Eye size={14} /> Detail
                              </button>
                              <button
                                onClick={() => handleDeleteLog(row.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-xs font-bold"
                              >
                                <Trash2 size={14} /> Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {totalPages > 1 && (
                  <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0F2040]/50 flex justify-center transition-colors">
                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={!!selectedLog} onClose={() => setSelectedLog(null)} title="Inspeksi Log Audit" size="full">
        {selectedLog && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 dark:bg-slate-800/70 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1">Event</p>
                <p className="font-mono text-sm font-semibold text-[#0F2040] dark:text-amber-400 break-all">{selectedLog.event}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1">Waktu</p>
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{format(new Date(selectedLog.created_at), 'dd MMM yyyy HH:mm:ss')}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1">Aktor</p>
                <p className="text-sm font-semibold text-[#0F2040] dark:text-white">{selectedLog.user?.nama_lengkap || 'System'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mb-1">IP Address</p>
                <p className="font-mono text-sm font-semibold text-slate-600 dark:text-slate-300">{selectedLog.ip_address}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-2 px-1">
                  <Server size={14} className="text-rose-500" />
                  <p className="text-sm font-bold text-[#0F2040] dark:text-white">Nilai Lama</p>
                </div>
                <div className="flex-1 bg-[#0F2040] rounded-2xl p-4 overflow-hidden shadow-inner border border-slate-800">
                  <pre className="text-emerald-400 font-mono text-xs overflow-auto max-h-64 whitespace-pre-wrap">
                    {selectedLog.old_values ? JSON.stringify(selectedLog.old_values, null, 2) : 'null'}
                  </pre>
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-2 px-1">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  <p className="text-sm font-bold text-[#0F2040] dark:text-white">Nilai Baru</p>
                </div>
                <div className="flex-1 bg-[#0F2040] rounded-2xl p-4 overflow-hidden shadow-inner border border-slate-800">
                  <pre className="text-amber-400 font-mono text-xs overflow-auto max-h-64 whitespace-pre-wrap">
                    {selectedLog.new_values ? JSON.stringify(selectedLog.new_values, null, 2) : 'null'}
                  </pre>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <button onClick={() => setSelectedLog(null)} className="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-200 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                Tutup Inspeksi
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
