import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Check, Loader2 } from 'lucide-react';

interface Setup2FACardProps {
  qrCodeUrl: string;
  secret: string;
  isLoading: boolean;
  error: string | null;
  onVerify: (totp: string, trustDevice: boolean) => void;
  onCancel: () => void;
}

export function Setup2FACard({ qrCodeUrl, secret, isLoading, error, onVerify, onCancel }: Setup2FACardProps) {
  const [totp, setTotp] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totp.length === 6) {
      onVerify(totp, false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const groupedSecret = secret.match(/.{1,4}/g)?.join(' ') || secret;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      className="w-full max-w-[420px] rounded-[24px] border border-white/10 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.36)]"
    >
      <div className="flex flex-col items-center mb-6">
        <h2 className="text-xl font-bold text-white tracking-wide">BENTANG Lampung</h2>
        <p className="text-sm font-medium text-white/60 uppercase tracking-widest mt-1">Administrator Security</p>
      </div>

      <div className="text-center mb-6">
        <h3 className="text-white text-lg font-medium">Amankan akun Anda</h3>
        <p className="text-white/80 text-sm mt-2">
          Tambahkan BENTANG Lampung ke aplikasi Authenticator.
        </p>
      </div>

      <div className="flex items-center justify-center gap-2 mb-8">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white/50">01</div>
        </div>
        <div className="w-8 h-[2px] bg-white/20"></div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-xs font-bold text-[#04357E]">02</div>
          <span className="text-xs font-medium text-white">Authenticator</span>
        </div>
        <div className="w-8 h-[2px] bg-white/20"></div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white/50">03</div>
        </div>
      </div>

      <div className="flex flex-col items-center mb-8">
        {qrCodeUrl ? (
          <div className="bg-white p-4 rounded-xl shadow-inner mb-4 transition-transform hover:scale-105 duration-300">
            <QRCodeSVG 
              value={qrCodeUrl} 
              size={240} 
              level="M" 
              marginSize={2}
              bgColor="#FFFFFF"
              fgColor="#000000"
              includeMargin={true}
            />
          </div>
        ) : (
          <div className="bg-white/10 p-6 rounded-xl border border-red-500/30 text-center mb-4 w-[240px] h-[240px] flex items-center justify-center">
            <p className="text-red-300 text-sm">QR Code tidak dapat dibuat.<br/>Silakan buat ulang konfigurasi 2FA.</p>
          </div>
        )}
        
        <p className="text-center text-xs text-white/70 max-w-[280px]">
          Buka Google Authenticator, Microsoft Authenticator, Authy, atau aplikasi TOTP lainnya. Scan QR Code untuk menambahkan akun secara otomatis.
        </p>
        
        <button
          type="button"
          onClick={() => setShowSecret(!showSecret)}
          className="text-xs text-white/60 hover:text-white transition-colors mt-4 bg-white/5 px-4 py-1.5 rounded-full"
        >
          {showSecret ? 'Sembunyikan pengaturan manual' : 'Tidak bisa scan QR? Atur secara manual'}
        </button>
        
        <AnimatePresence>
          {showSecret && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full overflow-hidden mt-4"
            >
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl w-full">
                <p className="text-[11px] text-white/60 font-medium mb-1">Kunci setup manual</p>
                <div className="flex items-center justify-between gap-3 bg-black/20 px-3 py-2 rounded-lg mb-3">
                  <p className="text-white font-mono text-sm tracking-wider select-all">{groupedSecret}</p>
                  <button 
                    onClick={handleCopy}
                    type="button"
                    className="text-white/60 hover:text-white transition-colors"
                  >
                    {copied ? <Check className="size-4 text-green-400" /> : <Copy className="size-4" />}
                  </button>
                </div>
                <p className="text-white/50 text-[10px] leading-relaxed">
                  Peringatan: Kunci ini bersifat rahasia. Jangan bagikan kepada siapa pun.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[13px] font-medium text-white/90 mb-3 text-center tracking-wide">
            Masukkan 6 digit kode Authenticator
          </label>
          <input
            type="text"
            required
            autoFocus
            maxLength={6}
            minLength={6}
            pattern="\d{6}"
            value={totp}
            onChange={(e) => {
              setTotp(e.target.value.replace(/\D/g, ''));
            }}
            className="block w-full rounded-xl border border-white/20 bg-white/10 text-white placeholder-white/20 focus:border-white focus:ring-2 focus:ring-white/50 sm:text-2xl p-3 text-center tracking-[0.5em] font-mono transition-all outline-none"
            placeholder="------"
            autoComplete="one-time-code"
            inputMode="numeric"
          />
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl border border-red-400/30 bg-red-500/20 px-4 py-3 text-[13px] text-red-200 text-center"
          >
            {error}
          </motion.div>
        )}

        <div className="flex flex-col space-y-3 mt-6">
          <button
            type="submit"
            disabled={isLoading || totp.length !== 6}
            className="group relative flex w-full justify-center rounded-xl bg-white px-4 py-3.5 text-sm font-semibold text-[#04357E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-white/20 overflow-hidden"
          >
            <span className="relative z-10 flex items-center">
              {isLoading ? (
                <>
                  <Loader2 size={18} className="animate-spin mr-2" />
                  Memverifikasi...
                </>
              ) : (
                'Aktifkan 2FA'
              )}
            </span>
            {!isLoading && totp.length === 6 && (
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
            )}
          </button>
          
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="w-full flex justify-center py-2.5 px-4 text-[13px] font-medium text-white/60 hover:text-white focus:outline-none transition-colors"
          >
            Batal
          </button>
        </div>
      </form>
    </motion.div>
  );
}
