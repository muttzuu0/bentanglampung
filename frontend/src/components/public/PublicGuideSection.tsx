import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  MapPin,
  FileBarChart2,
  Layers,
  Download,
  FileText,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Maximize2,
  X,
  Compass,
  SlidersHorizontal,
  Mail,
  Loader2,
} from 'lucide-react';
import { ROUTES } from '@/constants';
import { downloadGuidePdf } from '@/utils/guidePdf';

interface PublicGuideSectionProps {
  onOpenPdfModal: () => void;
  onOpenContactForm: () => void;
}

interface GuideCallout {
  num: string;
  title: string;
  desc: string;
}

interface GuideStep {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  icon: typeof MapPin;
  callouts: GuideCallout[];
  tip: string;
  ctaLabel: string;
  ctaTo?: string;
  ctaAction?: 'contact';
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'peta-wilayah',
    number: '01',
    shortTitle: 'Peta Wilayah',
    title: 'Eksplorasi Peta Wilayah Administratif',
    subtitle:
      'Telusuri batas wilayah resmi Provinsi Lampung mulai dari 15 Kabupaten/Kota, 229 Kecamatan, hingga 2.630 Desa/Kelurahan secara interaktif.',
    image: '/images/panduan/step-1-peta-wilayah.jpg',
    imageAlt: 'Panduan Langkah 1: Eksplorasi Peta Wilayah Administratif BENTANG Lampung',
    icon: MapPin,
    callouts: [
      {
        num: '1',
        title: 'Pop-up Pencarian Cepat',
        desc: 'Ketik nama kabupaten, kecamatan, atau desa untuk langsung mengarahkan kamera peta ke lokasi tujuan.',
      },
      {
        num: '2',
        title: 'Poligon & Informasi Wilayah',
        desc: 'Klik poligon atau pin emas untuk melihat ringkasan wilayah; kamera otomatis menyesuaikan posisi pop-up agar poligon tetap terlihat utuh.',
      },
      {
        num: '3',
        title: 'Pilihan Jenis Peta (Basemap)',
        desc: 'Ganti tampilan dasar antara Citra Satelit, Peta Jalan (OSM), Topografi, atau mode Terang/Gelap sesuai kebutuhan.',
      },
    ],
    tip: 'Gunakan scroll mouse atau tombol + / - untuk memperbesar hingga batas desa, dan klik tombol reset untuk kembali ke cakupan Provinsi Lampung.',
    ctaLabel: 'Buka Peta Wilayah',
    ctaTo: ROUTES.PETA_WILAYAH,
  },
  {
    id: 'detail-wilayah',
    number: '02',
    shortTitle: 'Detail Wilayah',
    title: 'Membaca Profil & Detail Informasi Wilayah',
    subtitle:
      'Buka halaman profil khusus tiap daerah untuk melihat ringkasan demografi, cakupan administratif, dan potensi daerah berbasis data resmi.',
    image: '/images/panduan/step-2-detail-wilayah.jpg',
    imageAlt: 'Panduan Langkah 2: Membaca Profil dan Detail Wilayah BENTANG Lampung',
    icon: FileBarChart2,
    callouts: [
      {
        num: '1',
        title: 'Identitas & Batas Wilayah',
        desc: 'Menampilkan nama resmi Kabupaten/Kota beserta siluet poligon dan informasi administratif daerah yang dipilih.',
      },
      {
        num: '2',
        title: 'Ringkasan Data & Grafik Sektoral',
        desc: 'Seluruh angka penduduk, jumlah kecamatan, desa/kelurahan, dan grafik indikator ditarik langsung dari basis data PostgreSQL aktif.',
      },
      {
        num: '3',
        title: 'Tombol Kembali ke Wilayah Terakhir',
        desc: 'Klik "Kembali ke Peta" untuk pulang tepat ke posisi wilayah terakhir yang Anda pilih tanpa harus mencari ulang dari awal.',
      },
    ],
    tip: 'Dari pop-up informasi di Peta Wilayah, klik tombol "Lihat Detail Wilayah" untuk membuka halaman profil lengkap daerah tersebut.',
    ctaLabel: 'Jelajahi Peta & Profil',
    ctaTo: ROUTES.PETA_WILAYAH,
  },
  {
    id: 'peta-webgis',
    number: '03',
    shortTitle: 'Peta WebGIS',
    title: 'Analisis Data Tematik di Peta WebGIS',
    subtitle:
      'Visualisasikan 35 dataset resmi Prodeskel dalam peta choropleth berwarna yang selaras dari tingkat Kabupaten, Kecamatan, hingga Desa.',
    image: '/images/panduan/step-3-peta-webgis.jpg',
    imageAlt: 'Panduan Langkah 3: Analisis Data Tematik Peta WebGIS BENTANG Lampung',
    icon: Layers,
    callouts: [
      {
        num: '1',
        title: 'Filter Kategori, Dataset & Indikator',
        desc: 'Pilih 1 dari 8 kategori Prodeskel, tentukan dataset dan indikator spesifik, lalu saring hingga Kabupaten, Kecamatan, atau Desa.',
      },
      {
        num: '2',
        title: 'Peta Choropleth & Legenda Warna',
        desc: 'Gradasi warna otomatis mengelompokkan nilai dari Rendah hingga Tinggi sehingga ketimpangan dan potensi wilayah terbaca seketika.',
      },
      {
        num: '3',
        title: 'Section Analitik & Peringkat Bawah',
        desc: 'Gulir ke bawah peta untuk melihat ringkasan statistik, grafik perbandingan, dan peringkat wilayah yang selalu sinkron dengan filter aktif.',
      },
    ],
    tip: 'Setiap dataset berdimensi (seperti komoditas pangan, fasilitas pendidikan, atau tenaga medis) menyediakan filter sub-kategori agar analisis lebih tajam.',
    ctaLabel: 'Buka Peta WebGIS',
    ctaTo: ROUTES.PETA_WEBGIS,
  },
  {
    id: 'ekspor-bantuan',
    number: '04',
    shortTitle: 'Ekspor & Bantuan',
    title: 'Unduh CSV, Cetak PDF & Hubungi Admin',
    subtitle:
      'Manfaatkan data untuk riset, perencanaan, atau laporan resmi melalui fitur ekspor langsung serta layanan komunikasi ke tim pengelola.',
    image: '/images/panduan/step-4-ekspor-bantuan.jpg',
    imageAlt: 'Panduan Langkah 4: Ekspor CSV, Laporan PDF, dan Hubungi Admin BENTANG Lampung',
    icon: Download,
    callouts: [
      {
        num: '1',
        title: 'Ekspor Tabel CSV Siap Olah',
        desc: 'Pada Peta WebGIS, klik "Ekspor CSV" untuk mengunduh data hasil filter yang rapi dan langsung siap dibuka di Excel.',
      },
      {
        num: '2',
        title: 'Cetak Laporan PDF Profesional',
        desc: 'Klik "Ekspor PDF" untuk menghasilkan ringkasan laporan wilayah terstruktur yang siap dicetak atau dilampirkan dalam dokumen.',
      },
      {
        num: '3',
        title: 'Formulir Pesan ke Administrator',
        desc: 'Butuh klarifikasi data atau bantuan teknis? Kirim pesan melalui form "Hubungi Kami" dan balasan dikirim langsung ke email Anda.',
      },
    ],
    tip: 'Pastikan filter Kabupaten/Kecamatan/Desa dan indikator pada Peta WebGIS sudah sesuai sebelum menekan tombol Ekspor CSV atau PDF.',
    ctaLabel: 'Kirim Pesan ke Admin',
    ctaAction: 'contact',
  },
];

const PRODESKEL_PILLS = [
  'Kependudukan',
  'Kesehatan',
  'Pendidikan',
  'Ekonomi & Produksi',
  'Prasarana & Infrastruktur',
  'Tata Guna Lahan',
  'Sosial Budaya & Wisata',
  'Pemerintahan Desa',
];

const QUICK_TIPS = [
  {
    icon: Compass,
    title: 'Navigasi Tanpa Login',
    desc: 'Seluruh Peta Wilayah, Profil Daerah, Peta WebGIS, dan fitur Ekspor CSV/PDF terbuka bebas untuk publik tanpa akun.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Filter Berjenjang Real-Time',
    desc: 'Data di peta maupun tabel analitik otomatis menyesuaikan saat Anda berpindah level Provinsi, Kabupaten, Kecamatan, atau Desa.',
  },
  {
    icon: CheckCircle2,
    title: '100% Data Resmi Prodeskel',
    desc: 'Seluruh 35 dataset dan indikator bersumber langsung dari basis data kanonik PostgreSQL Pemerintah Provinsi Lampung.',
  },
];

export function PublicGuideSection({ onOpenPdfModal, onOpenContactForm }: PublicGuideSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      await downloadGuidePdf();
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const activeStep = GUIDE_STEPS[activeIdx]!;
  const ActiveIcon = activeStep.icon;

  useEffect(() => {
    if (!lightboxImage) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [lightboxImage]);

  const handlePrev = () => setActiveIdx((prev) => (prev === 0 ? GUIDE_STEPS.length - 1 : prev - 1));
  const handleNext = () => setActiveIdx((prev) => (prev === GUIDE_STEPS.length - 1 ? 0 : prev + 1));

  return (
    <section id="panduan-section" className="relative bg-white py-24 md:py-28 overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[280px] bg-[#003399]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#003399]/8 border border-[#003399]/15 text-[#003399] font-extrabold text-xs uppercase tracking-widest mb-4">
              <BookOpen size={14} className="text-[#F59E0B]" />
              Panduan Pengguna Publik
            </div>
            <h3 className="text-3xl md:text-4xl lg:text-[42px] font-black text-slate-900 tracking-tight leading-tight">
              Cara Mudah Menggunakan{' '}
              <span className="text-[#003399]">BENTANG</span>{' '}
              <span className="text-[#F59E0B]">Lampung</span>
            </h3>
            <p className="text-slate-600 text-base md:text-lg mt-3 leading-relaxed">
              Ikuti 4 langkah konkret berikut untuk menjelajahi peta batas wilayah, membaca profil daerah, menganalisis 35 dataset WebGIS, hingga mengunduh laporan CSV &amp; PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenPdfModal}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#003399] hover:bg-[#002266] text-white font-bold text-sm shadow-lg shadow-[#003399]/20 transition-all hover:-translate-y-0.5"
            >
              <FileText size={16} className="text-[#F59E0B]" />
              Baca Buku Panduan
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-amber-50 hover:bg-[#F59E0B] text-[#003399] border-2 border-[#F59E0B] font-extrabold text-sm transition-all hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-wait"
            >
              {isDownloadingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isDownloadingPdf ? 'Mengunduh PDF...' : 'Unduh PDF Lengkap'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {GUIDE_STEPS.map((step, idx) => {
            const StepIcon = step.icon;
            const isActive = idx === activeIdx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group text-left p-4 rounded-2xl border-2 transition-all duration-300 flex items-center gap-3.5 ${
                  isActive
                    ? 'bg-gradient-to-br from-[#003399] to-[#001b5c] border-[#F59E0B] text-white shadow-xl shadow-[#003399]/20 -translate-y-0.5'
                    : 'bg-white border-slate-200 hover:border-[#F59E0B]/70 text-slate-700 hover:bg-slate-50 shadow-xs'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-black text-sm transition-colors ${
                    isActive
                      ? 'bg-[#F59E0B] text-[#001b5c] shadow-md'
                      : 'bg-[#003399]/8 text-[#003399] group-hover:bg-[#F59E0B]/20'
                  }`}
                >
                  <StepIcon size={20} />
                </div>
                <div className="min-w-0">
                  <span
                    className={`block text-[10px] font-black uppercase tracking-widest ${
                      isActive ? 'text-[#F59E0B]' : 'text-slate-400'
                    }`}
                  >
                    Langkah {step.number}
                  </span>
                  <span className={`block text-sm font-extrabold truncate ${isActive ? 'text-white' : 'text-slate-800'}`}>
                    {step.shortTitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-[2rem] border-2 border-slate-200/90 shadow-[0_24px_60px_-20px_rgba(0,27,92,0.16)] overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#003399] via-[#F59E0B] to-[#003399]" />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="grid lg:grid-cols-12 gap-0"
            >
              <div className="lg:col-span-7 bg-gradient-to-br from-slate-50 via-blue-50/40 to-amber-50/30 p-5 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200/80">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-xs text-xs font-extrabold text-[#003399]">
                    <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                    Ilustrasi Langkah {activeStep.number} dari 04
                  </div>
                  <button
                    type="button"
                    onClick={() => setLightboxImage({ src: activeStep.image, title: `Langkah ${activeStep.number} — ${activeStep.title}` })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#003399] text-slate-600 hover:text-white border border-slate-200 text-xs font-bold transition-colors shadow-xs"
                  >
                    <Maximize2 size={13} />
                    Perbesar Gambar
                  </button>
                </div>

                <div
                  onClick={() => setLightboxImage({ src: activeStep.image, title: `Langkah ${activeStep.number} — ${activeStep.title}` })}
                  className="group relative rounded-2xl overflow-hidden border-2 border-white shadow-xl cursor-zoom-in bg-white"
                >
                  <img
                    src={activeStep.image}
                    alt={activeStep.imageAlt}
                    className="w-full h-auto aspect-video object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-[#001b5c]/85 backdrop-blur-sm text-white text-[11px] font-bold flex items-center gap-1.5 opacity-90 group-hover:opacity-100">
                    <Maximize2 size={12} className="text-[#F59E0B]" />
                    Klik untuk memperbesar
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {GUIDE_STEPS.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveIdx(i)}
                        aria-label={`Langkah ${s.number}`}
                        className={`h-2 rounded-full transition-all ${
                          i === activeIdx ? 'w-8 bg-[#003399]' : 'w-2 bg-slate-300 hover:bg-[#F59E0B]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-[#003399] text-slate-600 hover:text-[#003399] flex items-center justify-center transition-colors shadow-xs"
                      aria-label="Langkah sebelumnya"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="w-9 h-9 rounded-full bg-[#003399] hover:bg-[#F59E0B] text-white hover:text-[#001b5c] flex items-center justify-center transition-colors shadow-md"
                      aria-label="Langkah berikutnya"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className="w-9 h-9 rounded-xl bg-[#003399] text-[#F59E0B] flex items-center justify-center shadow-sm">
                        <ActiveIcon size={18} />
                      </span>
                      <span className="text-xs font-black uppercase tracking-widest text-[#F59E0B]">
                        Panduan Langkah {activeStep.number}
                      </span>
                    </div>
                    <h4 className="text-2xl font-black text-[#001b5c] leading-snug">{activeStep.title}</h4>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{activeStep.subtitle}</p>
                  </div>

                  <div className="space-y-3">
                    {activeStep.callouts.map((c) => (
                      <div
                        key={c.num}
                        className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-[#F59E0B]/60 transition-colors"
                      >
                        <div className="w-7 h-7 rounded-full bg-[#F59E0B] text-[#001b5c] font-black text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                          {c.num}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#003399] leading-snug">{c.title}</p>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-amber-50/90 border border-[#F59E0B]/40 p-3.5 flex items-start gap-3">
                    <Sparkles size={16} className="text-[#D97706] shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-950/90 leading-relaxed">
                      <strong className="font-extrabold">Tips Cepat:</strong> {activeStep.tip}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                  {activeStep.ctaAction === 'contact' ? (
                    <button
                      type="button"
                      onClick={onOpenContactForm}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#003399] hover:bg-[#F59E0B] text-white hover:text-[#001b5c] font-extrabold text-sm shadow-lg transition-all"
                    >
                      <Mail size={16} />
                      {activeStep.ctaLabel}
                    </button>
                  ) : (
                    <Link
                      to={activeStep.ctaTo || ROUTES.PETA_WILAYAH}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#003399] hover:bg-[#F59E0B] text-white hover:text-[#001b5c] font-extrabold text-sm shadow-lg transition-all"
                    >
                      {activeStep.ctaLabel}
                      <ArrowRight size={16} />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-4 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                  >
                    Langkah Berikutnya
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-8 rounded-3xl bg-gradient-to-r from-[#001b5c] via-[#003399] to-[#001b5c] p-6 sm:p-8 text-white shadow-xl border border-[#F59E0B]/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#F59E0B] mb-1.5">
                Cakupan Data Resmi Terintegrasi
              </p>
              <h4 className="text-xl sm:text-2xl font-black leading-snug">
                8 Kategori Prodeskel · 35 Dataset · 2.630 Desa/Kelurahan
              </h4>
            </div>
            <div className="flex flex-wrap gap-2 max-w-2xl">
              {PRODESKEL_PILLS.map((label) => (
                <Link
                  key={label}
                  to={ROUTES.PETA_WEBGIS}
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#F59E0B] text-white hover:text-[#001b5c] border border-white/15 text-xs font-bold transition-colors"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mt-8">
          {QUICK_TIPS.map((item) => {
            const TipIcon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-[#F59E0B]/60 hover:bg-white hover:shadow-md transition-all flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-[#003399]/10 text-[#003399] flex items-center justify-center shrink-0">
                  <TipIcon size={20} />
                </div>
                <div>
                  <h5 className="font-extrabold text-sm text-[#001b5c]">{item.title}</h5>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {lightboxImage && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLightboxImage(null)}
                className="fixed inset-0 z-[10000] m-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
              >
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-white/20"
                >
                  <div className="px-6 py-4 bg-gradient-to-r from-[#001b5c] to-[#003399] text-white flex items-center justify-between gap-4">
                    <h4 className="font-extrabold text-sm sm:text-base truncate">{lightboxImage.title}</h4>
                    <button
                      type="button"
                      onClick={() => setLightboxImage(null)}
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
                      aria-label="Tutup pratinjau gambar"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="bg-slate-100 p-3 sm:p-5">
                    <img
                      src={lightboxImage.src}
                      alt={lightboxImage.title}
                      className="w-full max-h-[78vh] object-contain rounded-xl bg-white shadow-md"
                    />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
