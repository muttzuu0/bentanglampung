import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  MapPin,
  Building2,
  Landmark,
  Loader2,
  Database,
  Crosshair,
  ChevronRight,
  Copy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/services';

export type RegionalDirectoryTab = 'kabupaten' | 'kecamatan' | 'desa';

interface RegionalDirectoryModalProps {
  isOpen: boolean;
  initialTab?: RegionalDirectoryTab;
  onClose: () => void;
  onSelectKabupaten?: (kode: string) => void;
  onSelectKecamatan?: (kode: string, feature?: any) => void;
  onSelectDesa?: (kode: string, feature?: any) => void;
}

interface KabItem {
  id: string;
  kode: string;
  nama: string;
  jumlah_kecamatan: number;
  jumlah_desa: number;
}

interface KecItem {
  id: string;
  kode: string;
  nama: string;
  kabupaten_kode: string;
  kabupaten_nama: string;
  jumlah_desa: number;
}

interface DesaItem {
  id: string;
  kode: string;
  nama: string;
  status_desa?: string | null;
  kecamatan_kode: string;
  kecamatan_nama: string;
  kabupaten_kode: string;
  kabupaten_nama: string;
}

export function RegionalDirectoryModal({
  isOpen,
  initialTab = 'kabupaten',
  onClose,
  onSelectKabupaten,
  onSelectKecamatan,
  onSelectDesa,
}: RegionalDirectoryModalProps) {
  const [activeTab, setActiveTab] = useState<RegionalDirectoryTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [kabFilter, setKabFilter] = useState('');
  const [kecFilter, setKecFilter] = useState('');

  const [allKabOptions, setAllKabOptions] = useState<KabItem[]>([]);
  const [kabList, setKabList] = useState<KabItem[]>([]);
  const [kecList, setKecList] = useState<KecItem[]>([]);
  const [desaList, setDesaList] = useState<DesaItem[]>([]);
  const [desaTotal, setDesaTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSearchQuery('');
      setKabFilter('');
      setKecFilter('');
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const loadKabupaten = useCallback(async (q = '', updateAllOptions = false) => {
    try {
      setLoading(true);
      const res = await api.get<{ data: KabItem[] }>('/admin/wilayah/directory', {
        params: { level: 'kabupaten', q: q.trim() || undefined, limit: 100 },
      });
      const rows = Array.isArray(res.data) ? res.data : [];
      setKabList(rows);
      if (updateAllOptions) setAllKabOptions(rows);
    } catch {
      setKabList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadKecamatan = useCallback(async (kabKode = '', q = '') => {
    try {
      setLoading(true);
      const res = await api.get<{ data: KecItem[] }>('/admin/wilayah/directory', {
        params: {
          level: 'kecamatan',
          kabupaten_kode: kabKode || undefined,
          q: q.trim() || undefined,
          limit: 500,
        },
      });
      setKecList(Array.isArray(res.data) ? res.data : []);
    } catch {
      setKecList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDesa = useCallback(async (kabKode = '', kecKode = '', q = '') => {
    try {
      setLoading(true);
      const res = await api.get<{ data: DesaItem[]; total: number }>('/admin/wilayah/directory', {
        params: {
          level: 'desa',
          kabupaten_kode: kabKode || undefined,
          kecamatan_kode: kecKode || undefined,
          q: q.trim() || undefined,
          limit: 300,
        },
      });
      setDesaList(Array.isArray(res.data) ? res.data : []);
      setDesaTotal(res.total ?? (res.data?.length ?? 0));
    } catch {
      setDesaList([]);
      setDesaTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    loadKabupaten('', true);
  }, [isOpen, loadKabupaten]);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      if (activeTab === 'kabupaten') {
        loadKabupaten(searchQuery, false);
      } else if (activeTab === 'kecamatan') {
        loadKecamatan(kabFilter, searchQuery);
      } else {
        loadDesa(kabFilter, kecFilter, searchQuery);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [isOpen, activeTab, searchQuery, kabFilter, kecFilter, loadKabupaten, loadKecamatan, loadDesa]);

  useEffect(() => {
    if (isOpen && activeTab === 'desa' && kabFilter) {
      loadKecamatan(kabFilter, '');
    }
  }, [isOpen, activeTab, kabFilter, loadKecamatan]);

  const handleCopyCode = (kode: string, nama: string) => {
    navigator.clipboard?.writeText(kode).then(
      () => toast.success(`Kode ${nama} (${kode}) disalin.`),
      () => toast.error('Gagal menyalin kode.')
    );
  };

  const handleFocusKab = (kode: string) => {
    onSelectKabupaten?.(kode);
    onClose();
  };

  const handleFocusKec = (kec: KecItem) => {
    onSelectKecamatan?.(kec.kode, {
      properties: {
        reference: { kode: kec.kode, nama: kec.nama, level: 'kecamatan' },
        hierarchy: { kode_kabupaten: kec.kabupaten_kode, nama_kabupaten: kec.kabupaten_nama },
      },
    });
    onClose();
  };

  const handleFocusDesa = (desa: DesaItem) => {
    onSelectDesa?.(desa.kode, {
      properties: {
        reference: { kode: desa.kode, nama: desa.nama, level: 'desa' },
        hierarchy: {
          kode_kabupaten: desa.kabupaten_kode,
          nama_kabupaten: desa.kabupaten_nama,
          kode_kecamatan: desa.kecamatan_kode,
          nama_kecamatan: desa.kecamatan_nama,
        },
      },
    });
    onClose();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[10000] m-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ scale: 0.97, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Direktori Wilayah Provinsi Lampung"
            className="w-full max-w-5xl h-[86vh] max-h-[820px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#0A2246] via-[#103B83] to-[#0D2E66] border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                  Direktori Wilayah <span className="text-amber-400">Provinsi Lampung</span>
                </h2>
                <p className="text-xs text-slate-200/80 mt-0.5 truncate">
                  Master wilayah resmi PostgreSQL · 15 Kab/Kota · 229 Kecamatan · 2.630 Desa/Kelurahan
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                aria-label="Tutup direktori"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 space-y-3 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 gap-1 self-start">
                  {[
                    { key: 'kabupaten' as const, label: 'Kabupaten / Kota', icon: MapPin },
                    { key: 'kecamatan' as const, label: 'Kecamatan', icon: Building2 },
                    { key: 'desa' as const, label: 'Desa / Kelurahan', icon: Landmark },
                  ].map(({ key, label, icon: Icon }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveTab(key);
                        setSearchQuery('');
                        if (key === 'kabupaten') {
                          setKabFilter('');
                          setKecFilter('');
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                        activeTab === key
                          ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246] shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon size={13} />
                      {label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Cari nama atau kode ${activeTab}...`}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
                  />
                </div>
              </div>

              {activeTab !== 'kabupaten' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={kabFilter}
                    onChange={(e) => {
                      setKabFilter(e.target.value);
                      setKecFilter('');
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <option value="">Semua Kabupaten / Kota ({allKabOptions.length || 15})</option>
                    {allKabOptions.map((k) => (
                      <option key={k.kode} value={k.kode}>
                        {k.nama}
                      </option>
                    ))}
                  </select>

                  {activeTab === 'desa' && (
                    <select
                      value={kecFilter}
                      onChange={(e) => setKecFilter(e.target.value)}
                      disabled={!kabFilter}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50"
                    >
                      <option value="">
                        {kabFilter ? 'Semua Kecamatan' : 'Pilih Kabupaten dahulu'}
                      </option>
                      {kecList.map((kec) => (
                        <option key={kec.kode} value={kec.kode}>
                          {kec.nama} ({kec.jumlah_desa} desa)
                        </option>
                      ))}
                    </select>
                  )}

                  {activeTab === 'desa' && (
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 sm:ml-auto tabular-nums">
                      Menampilkan {desaList.length.toLocaleString('id-ID')} dari {desaTotal.toLocaleString('id-ID')} desa
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 bg-white dark:bg-slate-900">
              {loading ? (
                <div className="h-56 flex flex-col items-center justify-center text-slate-400">
                  <Loader2 size={26} className="animate-spin text-[#C98E10] mb-2" />
                  <p className="text-xs font-semibold">Memuat daftar wilayah...</p>
                </div>
              ) : activeTab === 'kabupaten' ? (
                kabList.length === 0 ? (
                  <p className="text-center py-12 text-xs text-slate-400">Tidak ada kabupaten/kota yang cocok.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {kabList.map((kab) => (
                      <div
                        key={kab.kode}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 hover:border-[#103B83]/40 dark:hover:border-amber-400/40 transition-colors flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 dark:text-white leading-snug truncate" title={kab.nama}>
                              {kab.nama}
                            </p>
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">Kode: {kab.kode}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/30 text-[#103B83] dark:text-blue-300 text-[10px] font-bold whitespace-nowrap shrink-0 tabular-nums">
                            {kab.jumlah_kecamatan} Kec
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Total <strong className="text-slate-800 dark:text-slate-200">{kab.jumlah_desa}</strong> desa / kelurahan
                        </p>
                        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleFocusKab(kab.kode)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#103B83] hover:bg-[#0B2C66] text-white text-[11px] font-bold transition-colors whitespace-nowrap"
                          >
                            <Crosshair size={12} /> Fokus Peta
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setKabFilter(kab.kode);
                              setActiveTab('kecamatan');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-bold whitespace-nowrap"
                          >
                            Kecamatan <ChevronRight size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : activeTab === 'kecamatan' ? (
                kecList.length === 0 ? (
                  <p className="text-center py-12 text-xs text-slate-400">Tidak ada kecamatan yang cocok.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {kecList.map((kec) => (
                      <div
                        key={kec.kode}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 hover:border-[#103B83]/40 transition-colors flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 dark:text-white truncate" title={kec.nama}>
                              {kec.nama}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{kec.kabupaten_nama}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold whitespace-nowrap shrink-0 tabular-nums">
                            {kec.jumlah_desa} Desa
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-400 tabular-nums">Kode: {kec.kode}</p>
                        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleFocusKec(kec)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#103B83] hover:bg-[#0B2C66] text-white text-[11px] font-bold transition-colors whitespace-nowrap"
                          >
                            <Crosshair size={12} /> Fokus Peta
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setKabFilter(kec.kabupaten_kode);
                              setKecFilter(kec.kode);
                              setActiveTab('desa');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-bold whitespace-nowrap"
                          >
                            Desa <ChevronRight size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : desaList.length === 0 ? (
                <p className="text-center py-12 text-xs text-slate-400">Tidak ada desa/kelurahan yang cocok.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                        <th className="px-4 py-2.5 font-bold text-slate-500 uppercase whitespace-nowrap">Kode Desa</th>
                        <th className="px-4 py-2.5 font-bold text-slate-500 uppercase whitespace-nowrap">Nama Desa / Kel</th>
                        <th className="px-4 py-2.5 font-bold text-slate-500 uppercase whitespace-nowrap">Kecamatan</th>
                        <th className="px-4 py-2.5 font-bold text-slate-500 uppercase whitespace-nowrap">Kabupaten / Kota</th>
                        <th className="px-4 py-2.5 font-bold text-slate-500 uppercase text-right whitespace-nowrap">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {desaList.map((d) => (
                        <tr key={d.kode} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                            <button
                              type="button"
                              onClick={() => handleCopyCode(d.kode, d.nama)}
                              title="Salin kode desa"
                              className="inline-flex items-center gap-1 hover:text-[#103B83] dark:hover:text-amber-400 transition-colors"
                            >
                              {d.kode} <Copy size={11} className="opacity-60" />
                            </button>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{d.nama}</td>
                          <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{d.kecamatan_nama}</td>
                          <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">{d.kabupaten_nama}</td>
                          <td className="px-4 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleFocusDesa(d)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#103B83] hover:bg-[#0B2C66] text-white text-[11px] font-bold"
                              >
                                <Crosshair size={11} /> Peta
                              </button>
                              <Link
                                to="/admin/data/viewer/kependudukan_penduduk_kk"
                                onClick={onClose}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-400/15 text-[#9A6A08] dark:text-amber-300 text-[11px] font-bold hover:bg-amber-100"
                              >
                                <Database size={11} /> Katalog
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
