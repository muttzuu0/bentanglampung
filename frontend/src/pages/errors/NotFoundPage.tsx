import { Link } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import { MapPinOff, ArrowLeft, Home } from 'lucide-react';
import { ROUTES } from '@/constants';
import { motion } from 'framer-motion';

export function NotFoundPage() {
  useDocumentTitle('Halaman Tidak Ditemukan (404) — BENTANG Lampung');

  return (
    <div className="flex min-h-[85vh] flex-col items-center justify-center px-6 py-24 text-center relative overflow-hidden bg-slate-50">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-tr from-[#003399]/5 to-[#F59E0B]/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#F59E0B]/10 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#003399]/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        className="flex flex-col items-center"
      >
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-[#F59E0B] blur-xl opacity-20 rounded-full" />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-[#001b5c] to-[#003399] text-white shadow-xl">
            <MapPinOff size={56} className="text-[#F59E0B]" />
          </div>
        </div>

        <h1 className="text-8xl font-black text-[#003399] tracking-tighter mb-2 drop-shadow-sm">
          404
        </h1>

        <h2 className="mt-2 text-2xl font-bold text-slate-800">
          Titik Koordinat Tidak Ditemukan
        </h2>

        <p className="mt-4 text-base text-slate-600 max-w-lg leading-relaxed font-medium">
          Maaf, rute atau halaman geospasial yang Anda tuju sepertinya berada di luar jangkauan peta BENTANG Lampung. Mari kembali ke titik awal.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link to={ROUTES.HOME} className="flex items-center gap-2 bg-[#003399] text-white px-8 py-3.5 rounded-xl font-bold hover:bg-[#002266] transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
            <Home size={18} />
            Kembali ke Beranda
          </Link>
          <button onClick={() => window.history.back()} className="flex items-center gap-2 bg-white text-slate-700 border-2 border-slate-200 px-8 py-3.5 rounded-xl font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5">
            <ArrowLeft size={18} />
            Halaman Sebelumnya
          </button>
        </div>
      </motion.div>
    </div>
  );
}
