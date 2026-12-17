import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import { authService } from '@/services/auth';
import logoBentang from '@/assets/images/logo-bentang.png';

export function ResetPasswordPage() {
  useDocumentTitle('Reset Kata Sandi | Admin BENTANG Lampung');

  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !passwordConfirmation) return;

    if (password.length < 8) {
      setError('Kata sandi minimal 8 karakter.');
      return;
    }

    if (password !== passwordConfirmation) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      await authService.getCsrfCookie().catch(() => {});
      await authService.resetPassword({
        token: token || '',
        email: email || '',
        password,
        password_confirmation: passwordConfirmation,
      });

      setSuccess(true);
    } catch (err: any) {
      const payload = err?.response?.data ?? {};
      const fieldError =
        payload.errors && typeof payload.errors === 'object'
          ? Object.values(payload.errors as Record<string, string[]>).flat().find(Boolean)
          : undefined;
      setError(fieldError || payload.message || 'Gagal mereset kata sandi. Silakan minta tautan baru.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!token || !email) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F5F7FA] p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-lg space-y-4">
          <p className="text-sm font-bold text-rose-600">Tautan reset kata sandi tidak valid atau tidak lengkap.</p>
          <button
            type="button"
            onClick={() => navigate('/admin/forgot-password')}
            className="w-full py-2.5 px-4 rounded-xl bg-[#103B83] text-white text-xs font-bold hover:bg-[#0B2C66] transition-colors"
          >
            Minta Tautan Baru
          </button>
        </div>
      </div>
    );
  }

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
                <ShieldCheck size={12} /> Reset Kata Sandi
              </div>
              <h1 className="text-xl font-extrabold leading-tight">Buat Sandi Baru</h1>
            </div>
          </div>
        </div>

        <div className="p-7">
          {success ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900">Kata Sandi Diperbarui</h2>
                <p className="text-xs text-slate-600">Silakan masuk kembali menggunakan kata sandi baru Anda.</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.LOGIN)}
                className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#103B83] hover:bg-[#0B2C66] transition-colors"
              >
                Masuk Sekarang
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
                Akun: <strong className="text-slate-900">{email}</strong>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
                >
                  {error}
                </motion.div>
              )}

              <div className="space-y-3">
                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Kata sandi baru (min. 8 karakter)"
                    required
                    minLength={8}
                    disabled={isLoading}
                    className="h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#103B83] focus:ring-2 focus:ring-[#103B83]/20 transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Tampilkan sandi"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>

                <div className="relative">
                  <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reset-password-confirm"
                    type={showPasswordConfirm ? 'text' : 'password'}
                    value={passwordConfirmation}
                    onChange={(event) => setPasswordConfirmation(event.target.value)}
                    placeholder="Konfirmasi kata sandi baru"
                    required
                    minLength={8}
                    disabled={isLoading}
                    className="h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#103B83] focus:ring-2 focus:ring-[#103B83]/20 transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswordConfirm((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Tampilkan konfirmasi sandi"
                  >
                    {showPasswordConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !password || !passwordConfirmation}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C98E10] hover:bg-[#b07c0e] px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan Kata Sandi Baru'
                )}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
