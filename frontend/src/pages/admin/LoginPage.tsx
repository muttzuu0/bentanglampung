import { useState, useEffect, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ROUTES } from '@/constants';
import { useDocumentTitle } from '@/hooks';
import {
  AdminLoginForm,
  Setup2FACard,
  Verify2FACard,
  RecoveryCodeCard,
  type LoginCredentials,
} from '@/components/login';
import { useAuth } from '@/hooks/useAuth';
import { authService, type BackendAuthResponse } from '@/services/auth';
import loginBgSiger from '@/assets/images/login-bg-siger-1.jpg';
import logoBentang from '@/assets/images/logo-bentang.png';
import logoLampung from '@/assets/images/logo-lampung.png';
import logoDiskominfotik from '@/assets/images/logo-diskominfotik.png';
import { LoginHeader } from '@/components/login/LoginHeader';
import { LoginFooter } from '@/components/login/LoginFooter';

function BrandingPanel() {
  return (
    <section className="hidden bg-white px-10 py-12 md:col-span-5 md:flex md:flex-col lg:px-14 lg:py-14 relative z-10">
      <div className="flex items-center gap-4">
        <img src={logoBentang} alt="BENTANG Lampung" className="h-14 w-auto object-contain flex-shrink-0" />
        <div className="flex flex-col">
          <p className="text-[17px] font-extrabold text-[#0B3E91] leading-tight tracking-tight">BENTANG LAMPUNG</p>
          <p className="text-[10px] font-bold tracking-[0.15em] text-slate-400 uppercase mt-0.5">
            WebGIS &amp; Spatial Intelligence
          </p>
        </div>
      </div>

      <div className="mt-12">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 mb-5">
          <ShieldCheck size={14} className="text-[#0B3E91]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B3E91]">
            Portal Administrator Terpadu
          </span>
        </div>
        <h1 className="text-[38px] lg:text-[46px] font-black leading-[1.1] text-slate-900 tracking-tight">
          Satu Data.<br />Satu Peta.<br />Satu Lampung Maju.
        </h1>
        <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-slate-500 font-medium">
          Panel kendali tunggal bagi Administrator untuk mengelola katalog dataset kanonik Prodeskel, peta WebGIS publik, dan layanan informasi geospasial Provinsi Lampung.
        </p>
      </div>

      <footer className="mt-auto pt-8 flex items-center gap-4 border-t border-slate-100">
        <div className="flex items-center gap-2 border-r border-slate-200 pr-4">
          <img src={logoLampung} alt="Logo Provinsi Lampung" className="h-8 w-auto object-contain" />
          <img src={logoDiskominfotik} alt="Logo Diskominfotik" className="h-8 w-auto object-contain" />
        </div>
        <div className="flex flex-col">
          <p className="text-[11px] font-bold text-slate-700 leading-tight">Diskominfotik Provinsi Lampung</p>
          <p className="text-[10px] text-slate-500 leading-tight">&copy; {new Date().getFullYear()} All rights reserved</p>
        </div>
      </footer>
    </section>
  );
}

function VisualPanel({ children }: { children: ReactNode }) {
  return (
    <section className="relative hidden min-h-0 overflow-hidden bg-[#061B3F] md:col-span-7 md:flex md:items-center md:justify-center">
      <img src={loginBgSiger} alt="Lanskap Provinsi Lampung" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-[#061B3F]/75" aria-hidden="true" />
      <div className="login-gis-grid absolute inset-0 opacity-35" aria-hidden="true" />
      <div className="login-gis-contours absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="absolute inset-0" aria-hidden="true">
        <MapPin className="absolute top-[22%] left-[24%] size-5 text-white/18" strokeWidth={1.7} />
        <MapPin className="absolute top-[44%] right-[18%] size-4 text-white/16" strokeWidth={1.7} />
        <MapPin className="absolute bottom-[24%] left-[36%] size-4 text-white/14" strokeWidth={1.7} />
      </div>
      <div className="relative z-10 flex w-full items-center justify-center px-8 py-8">
        {children}
      </div>
    </section>
  );
}

export function LoginPage() {
  useDocumentTitle('Login Administrator | BENTANG Lampung');
  const { user, isLoading: authChecking, login, logout } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authState, setAuthState] = useState<string>('login');
  const [authData, setAuthData] = useState<BackendAuthResponse['data'] | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  useEffect(() => {
    authService.getCsrfCookie().catch(() => {});
  }, []);

  const isAlreadyAdmin =
    !authChecking &&
    Boolean(user) &&
    Boolean(
      user?.roles?.some((r: any) => r.kode === 'SUPER_ADMIN' || r.kode === 'ADMIN') ||
        user?.permission_codes?.includes('SUPER_ADMIN')
    );

  const handleLogoutAndRelogin = async () => {
    setIsSwitchingAccount(true);
    try {
      await logout();
    } finally {
      setIsSwitchingAccount(false);
    }
  };

  const handleAuthResult = (res: BackendAuthResponse) => {
    if (res.data.state === 'authenticated' && res.data.user) {
      if (res.data.recovery_codes && res.data.recovery_codes.length > 0) {
        setRecoveryCodes(res.data.recovery_codes);
        setAuthData(res.data);
        setAuthState('show_recovery_codes');
      } else {
        login(res.data.user);
        navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
      }
    } else {
      setAuthState(res.data.state);
      setAuthData(res.data);
    }
  };

  const handleFinishRecoveryCodes = async (trustDevice: boolean) => {
    if (trustDevice) {
      try {
        await authService.trustDevice();
      } catch (err) {
        console.error('Failed to trust device:', err);
      }
    }

    if (authData?.user) {
      login(authData.user);
    }
    navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
  };

  const handleError = (err: any) => {
    const status = err.response?.status;
    const payload = err.response?.data ?? {};

    if (status === 429) {
      setError('Terlalu banyak percobaan login. Silakan tunggu beberapa saat sebelum mencoba lagi.');
      return;
    }

    if (status === 419) {
      authService.getCsrfCookie().catch(() => {});
      setError('Token keamanan sesi kedaluwarsa. Silakan coba masuk kembali.');
      return;
    }

    if (status === 403) {
      setError('Akses ditolak. Hanya Administrator yang diperbolehkan masuk.');
      return;
    }

    if (status === 422) {
      const firstFieldError =
        payload.errors && typeof payload.errors === 'object'
          ? Object.values(payload.errors as Record<string, string[]>).flat().find(Boolean)
          : undefined;

      setError(firstFieldError || payload.message || 'Validasi gagal. Periksa kembali kredensial Anda.');
      return;
    }

    if (status >= 500) {
      setError('Terjadi kesalahan pada server. Silakan coba lagi beberapa saat.');
      return;
    }

    setError(payload.message || 'Tidak dapat terhubung ke server autentikasi.');
  };

  const handleLogin = async (credentials: LoginCredentials) => {
    const trimmedKodeUser = credentials.kode_user.trim();
    if (!trimmedKodeUser) {
      setError('Username atau Gmail wajib diisi.');
      return;
    }

    if (!credentials.password) {
      setError('Kata sandi wajib diisi.');
      return;
    }

    setError(null);
    setIsLoading(true);
    const payload = {
      kode_user: trimmedKodeUser,
      password: credentials.password,
      remember: credentials.remember ? 'true' : 'false',
      login_type: 'admin',
    };

    try {
      await authService.getCsrfCookie().catch(() => {});
      const res = await authService.login(payload);
      handleAuthResult(res);
    } catch (err: any) {
      if (err?.response?.status === 419) {
        try {
          await authService.getCsrfCookie();
          const retryRes = await authService.login(payload);
          handleAuthResult(retryRes);
          return;
        } catch (retryErr: any) {
          handleError(retryErr);
          return;
        }
      }
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2fa = async (code: string, trustDevice: boolean = false) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await authService.verify2fa(code, trustDevice);
      handleAuthResult(res);
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (otp: string, trustDevice: boolean = false) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await authService.verifyEmailOtp(otp, trustDevice);
      handleAuthResult(res);
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel2fa = async () => {
    await authService.logout().catch(() => {});
    setAuthState('login');
    setAuthData(null);
    setError(null);
  };

  const handleForceChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const res = await authService.forceChangePassword(newPassword, confirmPassword);
      handleAuthResult(res);
    } catch (err: any) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  };

  const renderFormContent = () => {
    if (authState !== 'login') {
      const cardContainer =
        'w-full max-w-[400px] rounded-[24px] border border-white/10 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.36)] relative';

      if (authState === 'requires_2fa_setup') {
        return (
          <Setup2FACard
            key="setup2fa"
            qrCodeUrl={authData?.qr_code_url || ''}
            secret={authData?.secret || ''}
            isLoading={isLoading}
            error={error}
            onVerify={handleVerify2fa}
            onCancel={handleCancel2fa}
          />
        );
      }

      if (authState === 'requires_2fa_verification') {
        return (
          <Verify2FACard
            key="verify2fa"
            isLoading={isLoading}
            error={error}
            availableMethods={authData?.available_methods}
            maskedEmail={authData?.masked_email}
            onVerifyTotp={handleVerify2fa}
            onVerifyEmailOtp={handleVerifyEmailOtp}
            onCancel={handleCancel2fa}
          />
        );
      }

      if (authState === 'show_recovery_codes' && recoveryCodes) {
        return (
          <RecoveryCodeCard
            key="recovery"
            recoveryCodes={recoveryCodes}
            onContinue={handleFinishRecoveryCodes}
          />
        );
      }

      if (authState === 'requires_password_change') {
        return (
          <motion.div
            key="pwd-change"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={cardContainer}
          >
            <LoginHeader title="Ganti Kata Sandi" />
            <div className="mt-6">
              <p className="text-white/80 text-sm mb-4 text-center">
                Anda wajib memperbarui kata sandi akun Administrator sebelum melanjutkan.
              </p>
              <form onSubmit={handleForceChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/80 mb-1">Kata Sandi Baru</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="block w-full rounded-xl border border-white/20 bg-white/10 text-white placeholder-white/40 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40 sm:text-sm px-3.5 py-2.5 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white/80 mb-1">Konfirmasi Kata Sandi</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="block w-full rounded-xl border border-white/20 bg-white/10 text-white placeholder-white/40 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40 sm:text-sm px-3.5 py-2.5 outline-none"
                  />
                </div>
                {error && <p className="text-xs text-red-300 bg-red-500/20 border border-red-400/30 rounded-lg px-3 py-2">{error}</p>}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center py-3 px-4 rounded-xl text-sm font-bold text-[#04357E] bg-amber-400 hover:bg-amber-300 disabled:opacity-50 transition-colors"
                >
                  {isLoading ? 'Memproses...' : 'Simpan & Lanjutkan'}
                </button>
              </form>
            </div>
            <LoginFooter />
          </motion.div>
        );
      }

      if (authState === 'requires_email_verification') {
        return (
          <motion.div
            key="email-verify"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={cardContainer}
          >
            <LoginHeader title="Verifikasi Email" />
            <div className="mt-6 text-center">
              <p className="text-white/80 text-sm mb-5">
                Akun Administrator membutuhkan verifikasi email sebelum dapat mengakses panel.
              </p>
              <button
                onClick={() => setAuthState('login')}
                className="w-full flex justify-center py-2.5 px-4 border border-white/40 rounded-xl text-sm font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Kembali ke Login
              </button>
            </div>
            <LoginFooter />
          </motion.div>
        );
      }
    }

    if (isAlreadyAdmin && user) {
      return (
        <motion.div
          key="active-session"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-[420px] rounded-[24px] border border-white/15 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.4)] text-white"
        >
          <LoginHeader title="Sesi Administrator Aktif" />
          <div className="mt-6 rounded-2xl bg-white/10 border border-white/15 p-4 text-center space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Sedang Masuk Sebagai</p>
            <p className="text-base font-extrabold text-white">{user.nama_lengkap}</p>
            <p className="text-xs text-white/75 font-mono">{user.username} · {user.email}</p>
          </div>
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => navigate(ROUTES.ADMIN_DASHBOARD, { replace: true })}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#C98E10] hover:bg-[#b07c0e] transition-colors shadow-lg"
            >
              Lanjut ke Dashboard Admin
            </button>
            <button
              type="button"
              onClick={handleLogoutAndRelogin}
              disabled={isSwitchingAccount}
              className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white/90 bg-white/10 hover:bg-white/15 border border-white/20 transition-colors disabled:opacity-60"
            >
              {isSwitchingAccount ? 'Mengakhiri sesi...' : 'Keluar & Login Ulang'}
            </button>
          </div>
          <div className="mt-7">
            <LoginFooter />
          </div>
        </motion.div>
      );
    }

    return (
      <AnimatePresence mode="wait">
        <AdminLoginForm
          key="admin"
          onSubmit={handleLogin}
          isLoading={isLoading}
          error={error}
        />
      </AnimatePresence>
    );
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F5F7FA] p-4 sm:p-6 lg:p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="grid w-full max-w-[1400px] overflow-hidden rounded-2xl bg-white shadow-2xl md:min-h-[620px] md:grid-cols-12 lg:min-h-[680px] my-4"
      >
        <BrandingPanel />
        <VisualPanel>{renderFormContent()}</VisualPanel>
        <section className="flex min-h-[calc(100dvh-48px)] items-center justify-center px-5 py-8 md:hidden relative overflow-hidden bg-[#061B3F]">
          <img src={loginBgSiger} alt="Lanskap Provinsi Lampung" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="relative z-10 w-full flex justify-center">{renderFormContent()}</div>
        </section>
      </motion.div>
    </main>
  );
}
