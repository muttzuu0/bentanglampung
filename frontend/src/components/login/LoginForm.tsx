import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, User } from 'lucide-react';

interface LoginFormProps {
  onSubmit: (credentials: LoginCredentials) => void;
  isLoading?: boolean;
  error?: string | null;
}

export interface LoginCredentials {
  kode_user: string;
  password: string;
  remember: boolean;
}

export function LoginForm({ onSubmit, isLoading = false, error = null }: LoginFormProps) {
  const [kodeUser, setKodeUser] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedKodeUser = kodeUser.trim();
    if (!trimmedKodeUser) {
      return;
    }

    if (!password) {
      return;
    }

    onSubmit({
      kode_user: trimmedKodeUser,
      password,
      remember,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-red-300/30 bg-red-500/15 px-4 py-3 text-sm text-red-100"
        >
          {error}
        </motion.p>
      )}

      <div className="relative">
        <label htmlFor="login-kode-user" className="sr-only">
          ID Pengguna
        </label>
        <User
          size={16}
          className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-500"
        />
        <input
          id="login-kode-user"
          type="text"
          value={kodeUser}
          onChange={(event) => setKodeUser(event.target.value)}
          placeholder="Masukkan ID Pengguna"
          autoComplete="username"
          disabled={isLoading}
          className="h-10 w-full rounded-full border border-white/80 bg-white/95 pl-12 pr-5 text-sm text-slate-800 shadow-inner outline-none placeholder:text-slate-400 focus:border-amber-300 focus:ring-2 focus:ring-amber-300/45 disabled:cursor-not-allowed disabled:opacity-70"
        />
      </div>

      <div className="relative">
        <label htmlFor="login-password" className="sr-only">
          Kata Sandi
        </label>
        <Lock
          size={16}
          className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-500"
        />
        <input
          id="login-password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Masukkan kata sandi"
          autoComplete="current-password"
          disabled={isLoading}
          className="h-10 w-full rounded-full border border-white/80 bg-white/95 pl-12 pr-12 text-sm text-slate-800 shadow-inner outline-none placeholder:text-slate-400 focus:border-amber-300 focus:ring-2 focus:ring-amber-300/45 disabled:cursor-not-allowed disabled:opacity-70"
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-300/45"
          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          title={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          tabIndex={0}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      <div className="flex items-center justify-between text-sm text-white/80">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={isLoading}
            className="rounded border-white/30 bg-white/10 text-amber-400 focus:ring-amber-400 focus:ring-offset-0 disabled:opacity-70"
          />
          Ingat saya
        </label>
        <a
          href="/admin/forgot-password"
          onClick={(e) => {
            if (isLoading) e.preventDefault();
          }}
          className="hover:text-white hover:underline transition-colors focus:outline-none focus:ring-2 focus:ring-white rounded disabled:opacity-70"
        >
          Lupa kata sandi?
        </a>
      </div>

      <motion.button
        type="submit"
        disabled={isLoading}
        whileHover={!isLoading ? { y: -1 } : undefined}
        whileTap={!isLoading ? { scale: 0.98 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className="flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#F7C51A] to-[#E5A900] px-6 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(234,179,8,0.22)] outline-none transition hover:from-[#FFD33A] hover:to-[#EAB308] focus:ring-2 focus:ring-amber-200/70 disabled:cursor-not-allowed disabled:opacity-75"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" />
            Memproses
          </span>
        ) : (
          'Masuk'
        )}
      </motion.button>
    </form>
  );
}
