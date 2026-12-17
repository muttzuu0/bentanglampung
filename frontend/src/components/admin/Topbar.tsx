import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Bell,
  Search,
  Menu,
  Moon,
  Sun,
  ExternalLink,
  Database,
  Mail,
  CheckCircle2,
  Compass,
  X,
  Activity,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';
import { Breadcrumb } from '@/components/layout/Breadcrumb';
import { useLocation, useNavigate } from 'react-router';
import { useDarkMode } from '@/hooks/useDarkMode';
import { api, useCanonicalDatasets } from '@/services';
import { ROUTES } from '@/constants';

interface TopbarProps {
  isMobile: boolean;
  toggleMobile: () => void;
}

interface NotificationPayload {
  unread_contacts_count: number;
  unread_contacts: Array<{
    id: number;
    name: string;
    email: string;
    subject: string;
    excerpt: string;
    created_at: string;
  }>;
  recent_events: Array<{
    id: string | number;
    event: string;
    actor: string;
    target: string;
    created_at: string;
  }>;
  sync_status: {
    dataset_ready: number;
    dataset_total: number;
  };
}

const SEGMENT_LABELS: Record<string, string> = {
  admin: 'Admin',
  dashboard: 'Dashboard',
  data: 'Katalog Data',
  viewer: 'Detail Dataset',
  pembaruan: 'Pembaruan & Tambah Data',
  peta: 'Peta Wilayah',
  webgis: 'WebGIS Explorer',
  pesan: 'Pesan Publik',
  'audit-log': 'Audit Log',
  profile: 'Profil & Keamanan',
  export: 'Ekspor Data',
  wilayah: 'Detail Wilayah',
};

const QUICK_ADMIN_PAGES = [
  { label: 'Dashboard Admin', path: '/admin/dashboard', desc: 'Ringkasan KPI, sebaran kategori, dan aktivitas' },
  { label: 'Katalog Data', path: '/admin/data', desc: '35 dataset kanonik Prodeskel tersinkron publik' },
  { label: 'Pembaruan & Tambah Data', path: '/admin/pembaruan', desc: 'Input manual data baru & import CSV/Excel' },
  { label: 'Peta Wilayah', path: '/admin/peta', desc: 'Batas administrasi & direktori wilayah Lampung' },
  { label: 'WebGIS Explorer', path: '/admin/webgis', desc: 'Warna choropleth & preview Peta WebGIS publik' },
  { label: 'Pesan Publik', path: '/admin/pesan', desc: 'Kotak masuk pertanyaan dari halaman Beranda' },
  { label: 'Audit Log', path: '/admin/audit-log', desc: 'Rekam jejak keamanan dan aktivitas sistem' },
  { label: 'Profil & Keamanan', path: '/admin/profile', desc: 'Akun Administrator, sandi, dan verifikasi email' },
];

const EVENT_SHORT_LABELS: Record<string, string> = {
  dataset_imported_and_published: 'Import & Publikasi Dataset',
  dataset_row_created: 'Tambah Data Manual',
  dataset_row_updated: 'Edit Baris Dataset',
  dataset_row_deleted: 'Hapus Baris Dataset',
  login_failed: 'Percobaan Login Gagal',
  login_failed_rbac: 'Akses Ditolak',
  password_changed: 'Kata Sandi Diubah',
  mfa_email_verified: 'Email MFA Diverifikasi',
  contact_replied: 'Balasan Pesan Publik Terkirim',
};

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Baru saja';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} mnt lalu`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} jam lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

export function Topbar({ isMobile, toggleMobile }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const { isDark, toggleDarkMode } = useDarkMode();

  const { data: canonicalCatalog } = useCanonicalDatasets();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifData, setNotifData] = useState<NotificationPayload | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      setNotifLoading(true);
      const res = await api.get<NotificationPayload>('/admin/notifications');
      setNotifData(res);
    } catch {
      // Non-blocking
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 30_000);
    const onRefresh = () => loadNotifications();
    window.addEventListener('bentang-notifications-updated', onRefresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('bentang-notifications-updated', onRefresh);
    };
  }, [loadNotifications, pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.post('/admin/contacts/mark-all-read');
      await loadNotifications();
    } catch {
      // Ignore
    }
  };

  const breadcrumbs = useMemo(() => {
    const paths = pathname.split('/').filter(Boolean);
    if (paths.length === 0 || (paths[0] === 'admin' && paths.length === 1)) {
      return [
        { label: 'Admin', path: '/admin/dashboard' },
        { label: 'Dashboard', path: '/admin/dashboard' },
      ];
    }
    return paths.map((segment, idx) => {
      const mapped = SEGMENT_LABELS[segment];
      const label =
        mapped ??
        segment
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (ch) => ch.toUpperCase());
      return {
        label,
        path: idx === 0 && segment === 'admin' ? '/admin/dashboard' : '/' + paths.slice(0, idx + 1).join('/'),
      };
    });
  }, [pathname]);

  const title = breadcrumbs[breadcrumbs.length - 1]?.label ?? 'Dashboard';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { pages: QUICK_ADMIN_PAGES.slice(0, 5), datasets: [] };

    const pages = QUICK_ADMIN_PAGES.filter(
      (p) => p.label.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
    ).slice(0, 4);

    const datasets = (canonicalCatalog?.datasets ?? [])
      .filter(
        (ds) =>
          ds.display_name.toLowerCase().includes(q) ||
          ds.dataset_key.toLowerCase().includes(q) ||
          ds.presentation_category.toLowerCase().includes(q)
      )
      .slice(0, 6);

    return { pages, datasets };
  }, [searchQuery, canonicalCatalog]);

  const unreadCount = notifData?.unread_contacts_count ?? 0;

  return (
    <header className="sticky top-0 z-20 h-20 flex items-center justify-between px-4 sm:px-8 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 transition-colors shadow-sm">
      <div className="flex items-center gap-4 min-w-0">
        {isMobile && (
          <button
            onClick={toggleMobile}
            className="p-2 -ml-1 rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle menu"
          >
            <Menu size={22} />
          </button>
        )}
        <div className="flex flex-col gap-0.5 min-w-0">
          <div className="hidden md:block">
            <Breadcrumb
              items={breadcrumbs}
              className="[&_a]:text-slate-500 [&_a:hover]:text-[#103B83] dark:[&_a:hover]:text-[#F59E0B] [&_span]:text-slate-400 [&_svg]:text-slate-400"
            />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#103B83] dark:text-white leading-tight truncate">
            {title}
          </h2>
        </div>
      </div>

      <div ref={searchRef} className="hidden lg:flex max-w-md w-full px-6 relative">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search size={16} className="text-slate-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Cari menu admin atau 35 dataset kanonik..."
            className="w-full pl-10 pr-9 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#103B83]/40 dark:focus:ring-[#F59E0B]/40 transition-all text-slate-900 dark:text-white placeholder:text-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
              aria-label="Hapus pencarian"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {searchOpen && (
          <div className="absolute left-6 right-6 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
            <div className="max-h-96 overflow-y-auto p-2 space-y-2">
              {searchResults.pages.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Halaman Admin
                  </p>
                  {searchResults.pages.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <Compass size={15} className="text-[#103B83] dark:text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{item.label}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.datasets.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Dataset Kanonik
                  </p>
                  {searchResults.datasets.map((ds) => (
                    <button
                      key={ds.dataset_key}
                      type="button"
                      onClick={() => {
                        navigate(`/admin/data/viewer/${ds.dataset_key}`);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Database size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{ds.display_name}</p>
                          <p className="text-[10px] font-mono text-slate-400 truncate">{ds.dataset_key}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {ds.canonical_fact_rows.toLocaleString('id-ID')} baris
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.pages.length === 0 && searchResults.datasets.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-slate-400">
                  Tidak ditemukan menu atau dataset untuk &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <a
          href={ROUTES.PETA_WEBGIS}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#103B83] dark:text-amber-400 bg-blue-50 dark:bg-amber-400/10 hover:bg-blue-100 dark:hover:bg-amber-400/20 border border-blue-200/70 dark:border-amber-400/20 transition-colors"
          title="Buka Portal WebGIS Publik"
        >
          <span>Portal Publik</span>
          <ExternalLink size={13} />
        </a>

        <button
          onClick={toggleDarkMode}
          className="p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-[#103B83] dark:hover:text-[#F59E0B] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Toggle Dark Mode"
        >
          {isDark ? <Sun size={19} /> : <Moon size={19} />}
        </button>

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) loadNotifications();
            }}
            className="p-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-[#103B83] dark:hover:text-[#F59E0B] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative"
            aria-label="Notifikasi"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C98E10] text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-[360px] max-w-[92vw] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                    Pusat Notifikasi
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                      {unreadCount} baru
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-[11px] font-bold text-[#103B83] dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                      title="Tandai semua pesan publik dibaca"
                    >
                      <CheckCheck size={12} /> Tandai dibaca
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={loadNotifications}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title="Segarkan notifikasi"
                  >
                    <RefreshCw size={12} className={notifLoading ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                <div className="p-2.5 space-y-1.5">
                  <div className="px-2 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Pesan Publik Masuk
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        navigate(ROUTES.ADMIN_CONTACTS);
                        setNotifOpen(false);
                      }}
                      className="text-[10px] font-bold text-[#103B83] dark:text-amber-400 hover:underline"
                    >
                      Buka Inbox
                    </button>
                  </div>

                  {notifData?.unread_contacts && notifData.unread_contacts.length > 0 ? (
                    notifData.unread_contacts.map((msg) => (
                      <button
                        key={msg.id}
                        type="button"
                        onClick={() => {
                          navigate(`${ROUTES.ADMIN_CONTACTS}?id=${msg.id}`);
                          setNotifOpen(false);
                        }}
                        className="w-full flex items-start gap-3 p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-900/10 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-left transition-colors border border-amber-200/50 dark:border-amber-800/30"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#103B83]/10 dark:bg-amber-400/15 text-[#103B83] dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                          <Mail size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{msg.name}</p>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatRelativeTime(msg.created_at)}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                            {msg.subject}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">{msg.excerpt}</p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                      <span>Tidak ada pesan publik yang belum dibaca.</span>
                    </div>
                  )}
                </div>

                <div className="p-2.5 space-y-1.5">
                  <div className="px-2 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Aktivitas Sistem Penting
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        navigate('/admin/audit-log');
                        setNotifOpen(false);
                      }}
                      className="text-[10px] font-bold text-[#103B83] dark:text-amber-400 hover:underline"
                    >
                      Lihat Audit Log
                    </button>
                  </div>

                  {notifData?.recent_events && notifData.recent_events.length > 0 ? (
                    notifData.recent_events.slice(0, 4).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          navigate('/admin/audit-log');
                          setNotifOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Activity size={13} className="text-[#C98E10] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {EVENT_SHORT_LABELS[ev.event] || ev.event}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {ev.actor} · {ev.target}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatRelativeTime(ev.created_at)}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-2 text-[11px] text-slate-400">Belum ada aktivitas sistem terbaru.</p>
                  )}
                </div>

                <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/40 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    Sinkron Publik: {notifData?.sync_status?.dataset_ready ?? 35}/
                    {notifData?.sync_status?.dataset_total ?? 35} Dataset
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/admin/pembaruan');
                      setNotifOpen(false);
                    }}
                    className="font-bold text-[#103B83] dark:text-amber-400 hover:underline"
                  >
                    Kelola Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
