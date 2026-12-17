import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2, Smartphone, Mail, Key, Send, Clock } from 'lucide-react';
import { authService } from '@/services/auth';

type MfaMethod = 'totp' | 'email_otp' | 'recovery';

interface Verify2FACardProps {
  isLoading: boolean;
  error: string | null;
  availableMethods?: string[];
  maskedEmail?: string | null;
  onVerifyTotp: (totp: string, trustDevice: boolean) => void;
  onVerifyEmailOtp: (otp: string, trustDevice: boolean) => void;
  onCancel: () => void;
}

const COOLDOWN_DEFAULT = 60;

export function Verify2FACard({
  isLoading,
  error,
  availableMethods = ['totp', 'recovery'],
  maskedEmail,
  onVerifyTotp,
  onVerifyEmailOtp,
  onCancel,
}: Verify2FACardProps) {
  const hasEmailOtp = availableMethods.includes('email_otp') && !!maskedEmail;
  const hasTotp     = availableMethods.includes('totp');

  const defaultMethod: MfaMethod = hasTotp ? 'totp' : (hasEmailOtp ? 'email_otp' : 'recovery');
  const [method, setMethod]         = useState<MfaMethod>(defaultMethod);
  const [totp, setTotp]             = useState('');
  const [otp, setOtp]               = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [trustDevice, setTrustDevice]   = useState(false);

  const [otpSent, setOtpSent]           = useState(false);
  const [sendingOtp, setSendingOtp]     = useState(false);
  const [otpError, setOtpError]         = useState<string | null>(null);
  const [cooldown, setCooldown]         = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = (seconds: number) => {
    setCooldown(seconds);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setOtpError(null);
    try {
      const res = await authService.requestEmailOtp();
      setOtpSent(true);
      startCooldown(res.data.cooldown_seconds ?? COOLDOWN_DEFAULT);
    } catch (err: any) {
      const msg = err.response?.data?.message ?? 'Gagal mengirim kode. Silakan coba lagi.';
      setOtpError(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (method === 'totp')       onVerifyTotp(totp, trustDevice);
    else if (method === 'email_otp') onVerifyEmailOtp(otp, trustDevice);
    else                          onVerifyTotp(recoveryCode, trustDevice);
  };

  const isFormValid = () => {
    if (method === 'totp')       return totp.length === 6;
    if (method === 'email_otp')  return otpSent && otp.length === 6;
    return recoveryCode.length === 10;
  };

  const sharedInputClass =
    'block w-full rounded-xl border border-white/20 bg-white/10 text-white placeholder-white/20 focus:border-white focus:ring-2 focus:ring-white/50 sm:text-2xl p-3 text-center tracking-[0.5em] font-mono transition-all outline-none';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      className="w-full max-w-[440px] rounded-[24px] border border-white/10 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.36)]"
    >
      <div className="flex flex-col items-center mb-6">
        <h2 className="text-xl font-bold text-white tracking-wide">BENTANG Lampung</h2>
        <p className="text-sm font-medium text-white/60 uppercase tracking-widest mt-1">Verifikasi Identitas</p>
      </div>

      <div className="flex rounded-xl overflow-hidden border border-white/15 mb-6 text-xs font-semibold">
        {hasTotp && (
          <button
            type="button"
            onClick={() => { setMethod('totp'); setTotp(''); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors ${
              method === 'totp' ? 'bg-white text-[#04357E]' : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            <Smartphone size={13} /> Authenticator
          </button>
        )}
        {hasEmailOtp && (
          <button
            type="button"
            onClick={() => { setMethod('email_otp'); setOtp(''); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors ${
              method === 'email_otp' ? 'bg-white text-[#04357E]' : 'text-white/60 hover:text-white hover:bg-white/10'
            }`}
          >
            <Mail size={13} /> Email OTP
          </button>
        )}
        <button
          type="button"
          onClick={() => { setMethod('recovery'); setRecoveryCode(''); }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 transition-colors ${
            method === 'recovery' ? 'bg-white text-[#04357E]' : 'text-white/60 hover:text-white hover:bg-white/10'
          }`}
        >
          <Key size={13} /> Recovery
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <AnimatePresence mode="wait">

          {method === 'totp' && (
            <motion.div key="totp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
              <p className="text-white/70 text-sm text-center mb-4">
                Masukkan kode 6 digit dari aplikasi Authenticator Anda.
              </p>
              <label className="block text-[13px] font-medium text-white/90 mb-2 text-center tracking-wide">
                Kode Authenticator
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={6}
                minLength={6}
                pattern="\d{6}"
                value={totp}
                onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))}
                className={sharedInputClass}
                placeholder="——————"
                autoComplete="one-time-code"
                inputMode="numeric"
              />
            </motion.div>
          )}

          {method === 'email_otp' && (
            <motion.div key="email_otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }} className="space-y-4">
              <p className="text-white/70 text-sm text-center">
                Kirim kode verifikasi ke email<br />
                <span className="font-semibold text-white/90 font-mono">{maskedEmail}</span>
              </p>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp || cooldown > 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 py-2.5 text-sm font-medium text-white transition hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingOtp ? (
                  <><Loader2 size={15} className="animate-spin" /> Mengirim...</>
                ) : cooldown > 0 ? (
                  <><Clock size={15} /> Kirim ulang dalam {cooldown}d</>
                ) : (
                  <><Send size={15} /> {otpSent ? 'Kirim ulang kode' : 'Kirim kode verifikasi'}</>
                )}
              </button>

              {otpError && (
                <p className="text-red-300 text-xs text-center">{otpError}</p>
              )}

              {otpSent && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p className="text-green-300 text-xs text-center mb-3">
                    ✓ Kode dikirim ke {maskedEmail}. Berlaku 5 menit.
                  </p>
                  <label className="block text-[13px] font-medium text-white/90 mb-2 text-center tracking-wide">
                    Masukkan kode OTP
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    maxLength={6}
                    minLength={6}
                    pattern="\d{6}"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className={sharedInputClass}
                    placeholder="——————"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                  />
                </motion.div>
              )}
            </motion.div>
          )}

          {method === 'recovery' && (
            <motion.div key="recovery" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.2 }}>
              <p className="text-white/70 text-sm text-center mb-4">
                Masukkan salah satu kode pemulihan 10 karakter Anda.
              </p>
              <label className="block text-[13px] font-medium text-white/90 mb-2 text-center tracking-wide">
                Kode Pemulihan
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={10}
                minLength={10}
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.trim())}
                className={`${sharedInputClass} tracking-[0.2em] text-lg`}
                placeholder="A1B2C3D4E5"
                autoComplete="off"
              />
            </motion.div>
          )}

        </AnimatePresence>

        <div>
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative flex items-center pt-0.5">
              <input
                type="checkbox"
                checked={trustDevice}
                onChange={(e) => setTrustDevice(e.target.checked)}
                className="peer sr-only"
              />
              <div className="h-5 w-5 rounded-[6px] border-[1.5px] border-white/30 bg-white/5 transition-all group-hover:border-white/50 peer-checked:bg-white peer-checked:border-white peer-focus-visible:ring-2 peer-focus-visible:ring-white/50" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity peer-checked:opacity-100">
                <Check className="size-3.5 text-[#04357E]" strokeWidth={3} />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-medium text-white group-hover:text-white/90 transition-colors">
                Percayai perangkat ini selama 30 hari
              </span>
              <span className="text-[11px] text-white/50 mt-1 leading-tight">
                Login berikutnya dari perangkat ini tidak akan meminta MFA selama masih dipercaya.
              </span>
            </div>
          </label>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-400/30 bg-red-500/20 px-4 py-3 text-[13px] text-red-200 text-center"
          >
            {error}
          </motion.div>
        )}

        <button
          type="submit"
          disabled={isLoading || !isFormValid()}
          className="group relative flex w-full justify-center rounded-xl bg-white px-4 py-3.5 text-sm font-semibold text-[#04357E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-white/20 overflow-hidden"
        >
          <span className="relative z-10 flex items-center">
            {isLoading ? (
              <><Loader2 size={18} className="animate-spin mr-2" /> Memverifikasi...</>
            ) : (
              'Verifikasi dan Masuk'
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="w-full mt-1 flex justify-center py-2.5 px-4 text-[13px] font-medium text-white/50 hover:text-white transition-colors"
        >
          Batal
        </button>
      </form>
    </motion.div>
  );
}
