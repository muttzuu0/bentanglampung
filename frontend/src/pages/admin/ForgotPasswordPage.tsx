import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Loader2, Mail, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import { authService } from '@/services/auth';
import logoBentang from '@/assets/images/logo-bentang.png';

export function ForgotPasswordPage() {
  useDocumentTitle('Lupa Kata Sandi | Admin BENTANG Lampung');

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned) {
      setError('Masukkan alamat email Administrator yang terdaftar.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      await authService.getCsrfCookie().catch(() => {});
      const res = await authService.forgotPassword(cleaned);

      setSuccessMessage(
        res.message ||
          'Jika akun dengan email tersebut terdaftar, tautan reset kata sandi telah dikirim ke kotak masuk email Anda.'
      );
    } catch (err: any) {
      const payload = err?.response?.data ?? {};
      const fieldError =
        payload.errors && typeof payload.errors === 'object'
          ? Object.values(payload.errors as Record<string, string[]>).flat().find(Boolean)
          : undefined;
      setError(fieldError || payload.message || 'Gagal mengirim tautan pemulihan kata sandi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F5F7FA] p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-[0_24px_56px_rgba(2,6,23,0.1)]"
      >
        <div className="bg-gradient-to-r from-[#0A2246] via-[#103B83] to-[#0D2E66] px-7 pt-6 pb-7 text-white relative">
          <div className="h-[3px] absolute top-0 inset-x-0 bg-gradient-to-r from-[#C98E10] via-[#F59E0B] to-[#C98E10]/30" />
          <button
            type="button"
            onClick={() => navigate(ROUTES.LOGIN)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white transition-colors mb-5"
          >
            <ArrowLeft size={14} /> Kembali ke Login
          </button>

          <div className="flex items-center gap-3">
            <img src={logoBentang} alt="BENTANG Lampung" className="h-10 w-auto object-contain shrink-0" />
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <ShieldCheck size={12} /> Pemulihan Akun Admin
              </div>
              <h1 className="text-xl font-extrabold leading-tight">Lupa Kata Sandi</h1>
            </div>
          </div>
        </div>

        <div className="p-7">
          {successMessage ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-5 text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">Permintaan Terkirim</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{successMessage}</p>
                <p className="text-[11px] text-slate-400">Periksa kotak masuk maupun folder Spam/Promosi di Gmail Anda.</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.LOGIN)}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#103B83] hover:bg-[#0B2C66] transition-colors shadow-sm"
              >
                Kembali ke Halaman Login
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan alamat email Administrator yang terdaftar untuk menerima tautan reset kata sandi.
              </p>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 leading-relaxed"
                >
                  {error}
                </motion.div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="forgot-email" className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Email Administrator
                </label>
                <div className="relative">
                  <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contoh: admin@gmail.com"
                    disabled={isLoading}
                    autoComplete="email"
                    className="h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#103B83] focus:ring-2 focus:ring-[#103B83]/20 transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !email.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C98E10] hover:bg-[#b07c0e] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Mengirim Tautan...
                  </>
                ) : (
                  'Kirim Tautan Reset Sandi'
                )}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
