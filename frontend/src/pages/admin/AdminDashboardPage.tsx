import { useState, useEffect, useCallback, useMemo } from 'react';
import { dashboardService, type DashboardResponse } from '@/services/dashboard.service';
import { useCanonicalDatasets } from '@/services';
import { AdminPageHeader, AdminStatCard } from '@/components/admin/AdminThemePrimitives';
import { PRODESKEL_CATEGORIES, resolveProdeskelCategory } from '@/config/prodeskelTaxonomy';
import {
  Map,
  Database,
  Mail,
  BarChart3,
  ChevronRight,
  Layers,
  RefreshCw,
  Activity,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import { ROUTES } from '@/constants';

const DASHBOARD_EVENT_LABELS: Record<string, string> = {
  login_success: 'Login Berhasil',
  login_failed: 'Login Gagal',
  logout: 'Logout',
  password_changed: 'Kata Sandi Diubah',
  password_reset_requested: 'Permintaan Reset Sandi',
  password_reset_completed: 'Reset Sandi Berhasil',
  mfa_email_verified: 'Email MFA Diverifikasi',
  dataset_imported_and_published: 'Import & Publikasi Dataset',
  dataset_row_created: 'Tambah Data Manual',
  dataset_row_updated: 'Edit Baris Dataset',
  dataset_row_deleted: 'Hapus Baris Dataset',
  contact_replied: 'Balas Pesan Publik',
  contact_deleted: 'Hapus Pesan Publik',
};

export function AdminDashboardPage() {
  useDocumentTitle('Dashboard Admin | BENTANG Lampung');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { data: canonicalCatalog } = useCanonicalDatasets();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await dashboardService.getDashboard();
      setData(res);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Gagal memuat data dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const categoryBreakdown = useMemo(() => {
    const datasets = canonicalCatalog?.datasets ?? [];
    return PRODESKEL_CATEGORIES.map((cat) => {
      const items = datasets.filter((ds) => resolveProdeskelCategory(ds) === cat.key);
      const rows = items.reduce((sum, ds) => sum + (ds.canonical_fact_rows || 0), 0);
      return { key: cat.key, title: cat.shortTitle, count: items.length, rows };
    }).filter((c) => c.count > 0);
  }, [canonicalCatalog]);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-56 rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/40 p-10 text-center space-y-3">
        <p className="text-sm font-bold text-red-600 dark:text-red-400">{error}</p>
        <button
          onClick={fetchData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#103B83] text-white text-xs font-bold hover:bg-[#0B2C66] transition-colors"
        >
          <RefreshCw size={14} /> Muat Ulang Dashboard
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { kpi } = data;
  const readiness = kpi.dataset_total > 0 ? Math.round((kpi.dataset_ready / kpi.dataset_total) * 100) : 0;
  const chartMax = Math.max(...data.chart_data.map((item) => item.value), 1);
  const unreadContacts = kpi.unread_contacts ?? 0;
  const totalFactRows = kpi.total_fact_rows ?? 0;
  const totalIndicators = kpi.total_indicators ?? 0;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Satu Data. Satu Peta. Lampung Maju."
        syncBadge={data.active_publication_run_id ? 'Sinkron Publik Aktif' : undefined}
        title="Dashboard"
        highlight="Administrator"
        description={`Ringkasan ${kpi.dataset_ready} dataset Prodeskel aktif, batas wilayah, WebGIS publik, dan layanan pesan masyarakat.`}
        actions={
          <>
            <Link
              to="/admin/pembaruan"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors"
            >
              <Upload size={14} /> Import Data
            </Link>
            <Link
              to="/admin/webgis"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <Layers size={14} /> Kelola WebGIS
            </Link>
            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors disabled:opacity-60"
              title="Segarkan Dashboard"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Wilayah Administrasi"
          value={`${kpi.total_desa.toLocaleString('id-ID')} Desa`}
          subtext={`${kpi.total_kabupaten} Kab/Kota · ${kpi.total_kecamatan} Kecamatan`}
          icon={Map}
          tone="navy"
          to={ROUTES.ADMIN_PETA}
        />
        <AdminStatCard
          label="Kesiapan Dataset"
          value={`${readiness}%`}
          subtext={`${kpi.dataset_ready}/${kpi.dataset_total} Aktif · ${totalIndicators} Indikator`}
          icon={Database}
          tone="emerald"
          to="/admin/data"
        />
        <AdminStatCard
          label="Baris Fakta Publik"
          value={totalFactRows.toLocaleString('id-ID')}
          subtext="Tersinkron ke Peta WebGIS"
          icon={BarChart3}
          tone="gold"
          to="/admin/webgis"
        />
        <AdminStatCard
          label="Pesan Publik Baru"
          value={unreadContacts}
          subtext={`Total ${kpi.total_contacts ?? 0} pesan · ${kpi.total_audit_logs.toLocaleString('id-ID')} audit log`}
          icon={Mail}
          tone="slate"
          to={ROUTES.ADMIN_CONTACTS}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-[#103B83] dark:text-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sebaran 8 Kategori Prodeskel Aktif
              </h3>
            </div>
            <Link
              to="/admin/data"
              className="text-xs font-bold text-[#103B83] dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              Katalog <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {categoryBreakdown.map((cat) => (
              <Link
                key={cat.key}
                to={`/admin/data?category=${encodeURIComponent(cat.key)}`}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:border-[#103B83]/35 dark:hover:border-amber-400/35 transition-colors"
              >
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">{cat.title}</p>
                <p className="text-lg font-extrabold text-[#103B83] dark:text-amber-400 mt-1 leading-none">
                  {cat.count} <span className="text-[10px] font-semibold text-slate-400">dataset</span>
                </p>
                <p className="text-[10px] text-slate-400 mt-1">{cat.rows.toLocaleString('id-ID')} baris</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-[#C98E10]" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Aktivitas 7 Hari Terakhir</h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {kpi.total_audit_logs.toLocaleString('id-ID')} log
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2.5 items-end h-40 pt-3">
            {data.chart_data.map((item) => {
              const height = item.value > 0 ? Math.max((item.value / chartMax) * 100, 14) : 6;
              return (
                <div key={item.date || item.day} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{item.value}</span>
                  <div className="w-full h-24 flex items-end bg-slate-100 dark:bg-slate-800/70 rounded-lg p-1">
                    <div
                      className={`w-full rounded-md transition-all duration-500 ${item.value > 0
                          ? 'bg-gradient-to-t from-[#103B83] to-[#C98E10]'
                          : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      style={{ height: `${height}%` }}
                      title={`${item.date || item.day}: ${item.value} aktivitas`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{item.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Aktivitas Terbaru</h3>
            <Link
              to="/admin/audit-log"
              className="text-xs font-bold text-[#103B83] dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              Semua <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recent_activities && data.recent_activities.length > 0 ? (
              data.recent_activities.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-[#103B83] dark:text-amber-400 truncate">
                      {DASHBOARD_EVENT_LABELS[act.event] || act.event}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(act.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 font-medium truncate">
                    {act.user?.nama_lengkap ? `${act.user.nama_lengkap} · ` : ''}
                    {act.target_type}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Belum ada aktivitas tercatat.</p>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Pesan Publik Terbaru</h3>
            <Link
              to={ROUTES.ADMIN_CONTACTS}
              className="text-xs font-bold text-[#103B83] dark:text-amber-400 hover:underline flex items-center gap-1"
            >
              Buka Inbox <ChevronRight size={14} />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recent_contacts && data.recent_contacts.length > 0 ? (
              data.recent_contacts.slice(0, 5).map((msg) => (
                <Link
                  key={msg.id}
                  to={`${ROUTES.ADMIN_CONTACTS}?id=${msg.id}`}
                  className="block p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 hover:border-[#103B83]/35 dark:hover:border-amber-400/40 text-xs transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-slate-900 dark:text-white truncate">{msg.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${msg.status === 'new'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                          : msg.status === 'replied'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                    >
                      {msg.status}
                    </span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 truncate">{msg.subject || msg.email}</p>
                </Link>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">Belum ada pesan publik masuk.</p>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 flex flex-col">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Status Sinkronisasi Portal</h3>
            <a
              href={ROUTES.PETA_WEBGIS}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-[#103B83] dark:text-amber-400 hover:underline inline-flex items-center gap-1"
            >
              Portal WebGIS <ExternalLink size={12} />
            </a>
          </div>
          <div className="space-y-2.5 text-xs flex-1">
            <Link
              to="/admin/data"
              className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-slate-600 dark:text-slate-300 font-medium">Dataset Kanonik Siap</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                {kpi.dataset_ready} / {kpi.dataset_total}
              </span>
            </Link>
            <Link
              to="/admin/webgis"
              className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-slate-600 dark:text-slate-300 font-medium">Indikator Asli Prodeskel</span>
              <span className="font-extrabold text-[#B47B09] dark:text-amber-400">{totalIndicators} indikator</span>
            </Link>
            <Link
              to="/admin/pembaruan"
              className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-slate-600 dark:text-slate-300 font-medium">Import Terpublikasi</span>
              <span className="font-extrabold text-[#103B83] dark:text-blue-300">{kpi.submission_approved}</span>
            </Link>
            <Link
              to={ROUTES.ADMIN_CONTACTS}
              className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="text-slate-600 dark:text-slate-300 font-medium">Pesan Belum Dibaca</span>
              <span className="font-extrabold text-slate-800 dark:text-white">{unreadContacts}</span>
            </Link>
          </div>
          {data.active_publication_run_id && (
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active Publication Run</p>
              <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate mt-0.5">
                {data.active_publication_run_id}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
