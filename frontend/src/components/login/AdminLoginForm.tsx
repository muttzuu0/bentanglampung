import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Lock, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/constants';
import { LoginHeader } from './LoginHeader';
import { LoginFooter } from './LoginFooter';
import type { LoginCredentials } from './LoginCard';

interface AdminLoginFormProps {
  onSubmit: (credentials: LoginCredentials) => void;
  isLoading: boolean;
  error: string | null;
}

export function AdminLoginForm({ onSubmit, isLoading, error }: AdminLoginFormProps) {
  const [kodeUser, setKodeUser] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ kode_user: kodeUser, password, remember });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="w-full max-w-[420px] rounded-[24px] border border-white/15 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.4)] relative"
    >
      <button
        type="button"
        onClick={() => navigate(ROUTES.HOME)}
        className="absolute top-6 left-6 text-white/60 hover:text-white transition-colors flex items-center text-[13px] font-medium"
      >
        <ArrowLeft size={15} className="mr-1.5" />
        Beranda
      </button>

      <div className="mt-5">
        <LoginHeader title="Portal Administrator" />
      </div>

      <div className="mt-6 mb-6 text-center">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 mb-2.5">
          <ShieldCheck size={13} className="text-amber-300" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Akses Admin</span>
        </div>
        <h3 className="text-white text-[18px] font-bold tracking-wide">Masuk ke Panel Admin</h3>
        <p className="text-white/65 text-xs mt-1">
          Masuk menggunakan username atau akun Gmail Administrator yang terdaftar.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-400/35 bg-red-500/20 px-4 py-3 text-[13px] text-red-100 leading-snug"
          >
            {error}
          </motion.div>
        )}

        <div className="space-y-3.5">
          <div className="relative">
            <label htmlFor="admin-kode_user" className="sr-only">
              Username atau Gmail
            </label>
            <User
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="admin-kode_user"
              type="text"
              required
              value={kodeUser}
              onChange={(e) => setKodeUser(e.target.value)}
              placeholder="Username atau Gmail"
              className="h-[50px] w-full rounded-xl border border-transparent bg-white pl-11 pr-4 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#C98E10] focus:ring-2 focus:ring-[#C98E10]/50 transition-all shadow-inner"
              autoComplete="username"
              disabled={isLoading}
            />
          </div>

          <div className="relative">
            <label htmlFor="admin-password" className="sr-only">
              Kata Sandi
            </label>
            <Lock
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="admin-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata Sandi"
              className="h-[50px] w-full rounded-xl border border-transparent bg-white pl-11 pr-12 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-[#C98E10] focus:ring-2 focus:ring-[#C98E10]/50 transition-all shadow-inner"
              autoComplete="current-password"
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? (
                <svg className="size-[20px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="size-[20px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.543 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[13px] text-white/80 hover:text-white">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              disabled={isLoading}
              className="h-4 w-4 rounded border-white/30 bg-white/10 text-[#C98E10] focus:ring-[#C98E10]"
            />
            <span>Ingat saya</span>
          </label>
          <button
            type="button"
            onClick={() => navigate('/admin/forgot-password')}
            className="text-[13px] font-medium text-white/80 hover:text-white transition-colors"
          >
            Lupa kata sandi?
          </button>
        </div>

        <button
          type="submit"
          disabled={isLoading || !kodeUser.trim() || !password}
          className="group relative flex w-full justify-center rounded-xl bg-[#C98E10] px-4 py-3.5 text-sm font-bold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C98E10] disabled:opacity-65 disabled:cursor-not-allowed transition-all shadow-lg hover:bg-[#b07c0e] overflow-hidden mt-2"
        >
          <span className="relative z-10 flex items-center">
            {isLoading ? (
              <>
                <Loader2 size={18} className="animate-spin mr-2" />
                Memverifikasi...
              </>
            ) : (
              'Masuk Administrator'
            )}
          </span>
        </button>
      </form>

      <div className="mt-7">
        <LoginFooter />
      </div>
    </motion.div>
  );
}
