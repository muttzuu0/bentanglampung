import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks';
import { authService, type TrustedDevice } from '@/services/auth';
import { AdminPageHeader } from '@/components/admin/AdminThemePrimitives';
import { User as UserIcon, Shield, Lock, AlertTriangle, Key, MonitorSmartphone, Mail, BadgeCheck, Trash2 } from 'lucide-react';

export function ProfilePage() {
  useDocumentTitle('Profil & Keamanan | Admin BENTANG');
  const { user, login } = useAuth();

  const [profileData, setProfileData] = useState({
    nama_lengkap: user?.nama_lengkap || '',
    email: user?.email || '',
    nomor_hp: user?.nomor_hp || '',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [mfaEmail, setMfaEmail] = useState(user?.email || '');

  useEffect(() => {
    if (!user) return;
    setProfileData({
      nama_lengkap: user.nama_lengkap || '',
      email: user.email || '',
      nomor_hp: user.nomor_hp || '',
    });
    setMfaEmail((prev) => prev || user.email || '');
  }, [user]);
  const [mfaOtp, setMfaOtp] = useState('');
  const [mfaOtpSent, setMfaOtpSent] = useState(false);
  const [mfaCooldown, setMfaCooldown] = useState(0);
  const [isSendingMfaOtp, setIsSendingMfaOtp] = useState(false);
  const [isVerifyingMfaEmail, setIsVerifyingMfaEmail] = useState(false);
  const [mfaEmailMessage, setMfaEmailMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (mfaCooldown <= 0) return;
    const timer = window.setInterval(() => setMfaCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [mfaCooldown]);

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [logoutPassword, setLogoutPassword] = useState('');
  const [isLoggingOutDevices, setIsLoggingOutDevices] = useState(false);
  const [logoutMessage, setLogoutMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [trustedDevices, setTrustedDevices] = useState<TrustedDevice[]>([]);

  const loadTrustedDevices = useCallback(async () => {
    try {
      const res = await authService.getTrustedDevices();
      setTrustedDevices(res.data?.devices ?? []);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    loadTrustedDevices();
  }, [loadTrustedDevices]);

  const handleRevokeDevice = async (id: number) => {
    try {
      await authService.revokeTrustedDevice(id);
      setTrustedDevices((prev) => prev.filter((d) => d.id !== id));
    } catch {
      setLogoutMessage({ type: 'error', text: 'Gagal mencabut perangkat terpercaya.' });
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileMessage(null);
    try {
      const res = await authService.updateProfile(profileData);
      setProfileMessage({ type: 'success', text: 'Profil berhasil diperbarui.' });
      if (res.data?.user) {
        login(res.data.user);
      }
    } catch (error: any) {
      setProfileMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal memperbarui profil. Periksa kembali data Anda.'
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleRequestMfaEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingMfaOtp(true);
    setMfaEmailMessage(null);
    try {
      const res = await authService.requestEmailVerification(mfaEmail.trim());
      setMfaCooldown(res.data.cooldown_seconds ?? 60);
      setMfaOtpSent(true);
      setMfaOtp('');
      setMfaEmailMessage({ type: 'success', text: `Kode verifikasi dikirim ke ${res.data.masked_email}.` });
    } catch (error: any) {
      setMfaEmailMessage({ type: 'error', text: error.response?.data?.message || 'Gagal mengirim kode verifikasi email.' });
    } finally {
      setIsSendingMfaOtp(false);
    }
  };

  const handleVerifyMfaEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifyingMfaEmail(true);
    setMfaEmailMessage(null);
    try {
      await authService.verifyEmailVerification(mfaOtp);
      setMfaEmailMessage({ type: 'success', text: 'Email MFA berhasil diverifikasi.' });
      setMfaOtp('');
      setMfaOtpSent(false);
      setMfaCooldown(0);
      if (user) login({ ...user, email: mfaEmail.trim(), email_verified_at: new Date().toISOString() });
    } catch (error: any) {
      setMfaEmailMessage({ type: 'error', text: error.response?.data?.message || 'Kode verifikasi email tidak valid.' });
    } finally {
      setIsVerifyingMfaEmail(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsChangingPassword(true);
    setPasswordMessage(null);
    try {
      await authService.changePassword(passwordData);
      setPasswordMessage({ type: 'success', text: 'Kata sandi berhasil diubah. Semua perangkat terpercaya telah dicabut.' });
      setPasswordData({ current_password: '', password: '', password_confirmation: '' });
    } catch (error: any) {
      setPasswordMessage({
        type: 'error',
        text: error.response?.data?.message || 'Gagal mengubah kata sandi.'
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogoutDevices = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingOutDevices(true);
    setLogoutMessage(null);
    try {
      await authService.logoutOtherDevices(logoutPassword);
      setLogoutMessage({ type: 'success', text: 'Berhasil keluar dari semua perangkat lainnya.' });
      setLogoutPassword('');
    } catch (error: any) {
      setLogoutMessage({
        type: 'error',
        text: error.response?.data?.message || 'Kata sandi tidak valid.'
      });
    } finally {
      setIsLoggingOutDevices(false);
    }
  };

  const inputCls = "block w-full pl-11 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1468D6]/50 dark:focus:ring-amber-400/50 focus:border-[#1468D6] dark:focus:border-amber-400 disabled:opacity-60 transition-all font-medium text-sm";
  const iconWrapCls = "absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400";
  const btnCls = "px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-lg";

  return (
    <div className="space-y-6 pb-10">
      <AdminPageHeader
        badge="Pengaturan Akun Administrator"
        syncBadge={user?.email_verified_at ? 'Email Terverifikasi' : 'Belum Verifikasi Email'}
        title="Profil &"
        highlight="Keamanan"
        description="Kelola profil Administrator, kata sandi, verifikasi email MFA, dan perangkat terpercaya."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0F2040]/80 flex items-center gap-2">
              <BadgeCheck className="text-amber-500" size={18} />
              <h2 className="text-sm font-bold text-[#0F2040] dark:text-white">Ringkasan Akun</h2>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-400/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl font-black shadow-inner border border-amber-200 dark:border-amber-400/20">
                  {user?.nama_lengkap?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-black text-lg text-[#0F2040] dark:text-white">{user?.nama_lengkap}</p>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{user?.roles?.[0]?.nama || user?.roles?.[0]?.kode || 'Administrator'}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Username</span>
                  <span className="text-sm font-mono font-bold text-[#0F2040] dark:text-amber-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded">{user?.username || '—'}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">ID Pengguna</span>
                  <span className="text-sm font-mono font-medium text-[#0F2040] dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">{user?.kode_user}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Status</span>
                  <span className={`inline-flex px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${user?.is_active ? 'bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20' : 'bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20'}`}>
                    {user?.is_active ? 'Aktif' : 'Non-Aktif'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Terakhir Login</span>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {user?.last_login ? new Date(user.last_login).toLocaleString('id-ID') : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0F2040]/80 flex items-center gap-2">
              <Mail className="text-[#1468D6] dark:text-amber-400" size={18} />
              <h2 className="text-sm font-bold text-[#0F2040] dark:text-white">Verifikasi Email MFA</h2>
            </div>
            <div className="p-6">
              <div className="mb-5 flex items-center gap-2 text-sm bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                {user?.email_verified_at ? (
                  <><BadgeCheck className="text-emerald-500" size={18} /><span className="text-emerald-700 dark:text-emerald-400 font-bold">Aktif & Terverifikasi</span></>
                ) : (
                  <><AlertTriangle className="text-amber-500" size={18} /><span className="text-slate-600 dark:text-slate-400 font-medium">Belum Diaktifkan</span></>
                )}
              </div>

              {mfaEmailMessage && (
                <div className={`p-4 rounded-xl mb-5 text-sm font-medium border ${mfaEmailMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  {mfaEmailMessage.text}
                </div>
              )}

              <form onSubmit={handleRequestMfaEmail} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Email Keamanan</label>
                  <div className="relative">
                    <div className={iconWrapCls}><Mail size={16} /></div>
                    <input type="email" value={mfaEmail} onChange={(e) => setMfaEmail(e.target.value)} required disabled={isSendingMfaOtp || isVerifyingMfaEmail} className={inputCls} />
                  </div>
                </div>
                <button type="submit" disabled={isSendingMfaOtp || mfaCooldown > 0} className={`w-full ${btnCls} ${mfaCooldown > 0 ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 shadow-none' : 'bg-[#1468D6] dark:bg-amber-400 text-white dark:text-[#0F2040] hover:bg-[#103B83] dark:hover:bg-amber-500 shadow-slate-900/10'}`}>
                  {mfaCooldown > 0 ? `Kirim Ulang (${mfaCooldown}s)` : 'Kirim Kode Verifikasi'}
                </button>
              </form>

              {mfaOtpSent && (
                <form onSubmit={handleVerifyMfaEmail} className="space-y-4 mt-5 pt-5 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kode OTP (6 Digit)</label>
                    <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} value={mfaOtp} onChange={(e) => setMfaOtp(e.target.value.replace(/\D/g, ''))} required className="block w-full px-4 py-3 border border-indigo-200 rounded-xl bg-indigo-50/50 text-[#0F2040] tracking-[0.5em] text-center font-mono font-black text-xl focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400" />
                  </div>
                  <button type="submit" disabled={isVerifyingMfaEmail || mfaOtp.length !== 6} className={`w-full ${btnCls} bg-[#1468D6] dark:bg-amber-400 text-white dark:text-[#0F2040] hover:bg-[#103B83] dark:hover:bg-amber-500 shadow-slate-900/10 disabled:opacity-50`}>
                    Verifikasi OTP
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0F2040]/80 flex items-center gap-2">
              <UserIcon className="text-emerald-500 dark:text-amber-400" size={18} />
              <h2 className="text-sm font-bold text-[#0F2040] dark:text-white">Ubah Informasi Profil</h2>
            </div>
            <div className="p-6">
              {profileMessage && (
                <div className={`p-4 rounded-xl mb-6 text-sm font-medium border flex items-center gap-3 ${profileMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  <AlertTriangle size={18} /> {profileMessage.text}
                </div>
              )}
              <form onSubmit={handleProfileSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nama Lengkap</label>
                  <div className="relative">
                    <div className={iconWrapCls}><UserIcon size={16} /></div>
                    <input type="text" value={profileData.nama_lengkap} onChange={(e) => setProfileData({ ...profileData, nama_lengkap: e.target.value })} required disabled={isSavingProfile} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Email Terdaftar</label>
                    <div className="relative">
                      <div className={iconWrapCls}><Mail size={16} /></div>
                      <input type="email" value={profileData.email} readOnly disabled className={inputCls} />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Ubah email melalui panel Verifikasi Email MFA di samping.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Nomor Telepon</label>
                    <div className="relative">
                      <div className={iconWrapCls}><span className="text-sm font-black">#</span></div>
                      <input type="text" value={profileData.nomor_hp} onChange={(e) => setProfileData({ ...profileData, nomor_hp: e.target.value })} disabled={isSavingProfile} className={inputCls} />
                    </div>
                  </div>
                </div>
                <div className="pt-2 flex justify-end">
                  <button type="submit" disabled={isSavingProfile} className={`${btnCls} bg-[#1468D6] dark:bg-amber-400 text-white dark:text-[#0F2040] hover:bg-[#103B83] dark:hover:bg-amber-500 shadow-[#1468D6]/30 dark:shadow-amber-400/30 disabled:opacity-60`}>
                    {isSavingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0F2040]/80 flex items-center gap-2">
              <Lock className="text-[#1468D6] dark:text-amber-400" size={18} />
              <h2 className="text-sm font-bold text-[#0F2040] dark:text-white">Ganti Kata Sandi</h2>
            </div>
            <div className="p-6">
              {passwordMessage && (
                <div className={`p-4 rounded-xl mb-6 text-sm font-medium border flex items-center gap-3 ${passwordMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  <AlertTriangle size={18} /> {passwordMessage.text}
                </div>
              )}
              <form onSubmit={handlePasswordSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kata Sandi Saat Ini</label>
                  <div className="relative">
                    <div className={iconWrapCls}><Key size={16} /></div>
                    <input type="password" value={passwordData.current_password} onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })} required disabled={isChangingPassword} className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Kata Sandi Baru</label>
                    <div className="relative">
                      <div className={iconWrapCls}><Lock size={16} /></div>
                      <input type="password" value={passwordData.password} onChange={(e) => setPasswordData({ ...passwordData, password: e.target.value })} required disabled={isChangingPassword} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">Konfirmasi Sandi Baru</label>
                    <div className="relative">
                      <div className={iconWrapCls}><Lock size={16} /></div>
                      <input type="password" value={passwordData.password_confirmation} onChange={(e) => setPasswordData({ ...passwordData, password_confirmation: e.target.value })} required disabled={isChangingPassword} className={inputCls} />
                    </div>
                  </div>
                </div>
                <div className="pt-2 flex justify-end">
                  <button type="submit" disabled={isChangingPassword} className={`${btnCls} bg-[#1468D6] dark:bg-amber-400 text-white dark:text-[#0F2040] hover:bg-[#103B83] dark:hover:bg-amber-500 shadow-slate-900/10 disabled:opacity-60`}>
                    {isChangingPassword ? 'Memproses...' : 'Perbarui Kata Sandi'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0F2040]/50 rounded-2xl border border-rose-200 dark:border-rose-500/20 shadow-sm overflow-hidden hover:shadow-lg transition-all duration-300 backdrop-blur-sm">
            <div className="p-5 border-b border-rose-100 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="text-rose-500" size={18} />
                <h2 className="text-sm font-bold text-rose-900 dark:text-rose-400">Keamanan Sesi Perangkat</h2>
              </div>
            </div>
            <div className="p-6">
              {logoutMessage && (
                <div className={`p-4 rounded-xl mb-6 text-sm font-medium border flex items-center gap-3 ${logoutMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                  <AlertTriangle size={18} /> {logoutMessage.text}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <MonitorSmartphone size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-[#0F2040] dark:text-slate-200">Keluar dari semua perangkat</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-4 leading-relaxed">
                    Semua perangkat yang dipercaya akan dicabut secara paksa. Anda perlu melakukan login dan verifikasi kembali pada login berikutnya di setiap perangkat tersebut.
                  </p>
                  {trustedDevices.length > 0 && (
                    <div className="mb-4 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Perangkat Terpercaya ({trustedDevices.length})
                      </p>
                      {trustedDevices.map((dev) => (
                        <div
                          key={dev.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 dark:text-white truncate">{dev.device_label}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {dev.ip_address || '—'} · Aktif s/d {new Date(dev.expires_at).toLocaleDateString('id-ID')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRevokeDevice(dev.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-300 font-bold hover:bg-rose-100 transition-colors shrink-0"
                          >
                            <Trash2 size={12} /> Cabut
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <form onSubmit={handleLogoutDevices} className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <div className={iconWrapCls}><Key size={16} /></div>
                      <input type="password" placeholder="Masukkan kata sandi untuk konfirmasi" value={logoutPassword} onChange={(e) => setLogoutPassword(e.target.value)} required disabled={isLoggingOutDevices} className={inputCls} />
                    </div>
                    <button type="submit" disabled={isLoggingOutDevices} className={`${btnCls} bg-rose-600 text-white hover:bg-rose-700 shadow-rose-600/20 disabled:opacity-60 whitespace-nowrap`}>
                      {isLoggingOutDevices ? 'Memproses...' : 'Cabut Semua Sesi'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
