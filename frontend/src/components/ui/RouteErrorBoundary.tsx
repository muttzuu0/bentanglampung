import { isRouteErrorResponse, useRouteError, Link } from 'react-router';
import { AlertTriangle, RefreshCw, Home, LogIn } from 'lucide-react';
import { ROUTES } from '@/constants';

export function RouteErrorBoundary() {
  const error = useRouteError();

  let title = 'Terjadi Kesalahan Halaman';
  let description = 'Aplikasi mengalami gangguan tak terduga saat memuat halaman ini. Silakan muat ulang halaman.';

  if (isRouteErrorResponse(error)) {
    title = `Kesalahan ${error.status}`;
    description = error.statusText || description;
  } else if (error instanceof Error && error.message) {
    description = error.message;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] dark:bg-slate-950 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center text-amber-500">
          <AlertTriangle size={28} />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#04357E] hover:bg-[#0B3E91] text-white text-xs font-bold shadow-sm transition-colors"
          >
            <RefreshCw size={14} /> Muat Ulang
          </button>
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0F2040] text-xs font-bold transition-colors"
          >
            <LogIn size={14} /> Halaman Login
          </Link>
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
          >
            <Home size={14} /> Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
