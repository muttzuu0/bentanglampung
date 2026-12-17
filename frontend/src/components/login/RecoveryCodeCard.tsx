import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Download, ShieldCheck } from 'lucide-react';

interface RecoveryCodeCardProps {
  recoveryCodes: string[];
  onContinue: (trustDevice: boolean) => void;
}

export function RecoveryCodeCard({ recoveryCodes, onContinue }: RecoveryCodeCardProps) {
  const [copied, setCopied] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [trustDevice, setTrustDevice] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(recoveryCodes.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([
      'BENTANG Lampung - Recovery Codes\n\n' + 
      'Simpan kode ini di tempat yang aman. Setiap kode hanya dapat digunakan satu kali.\n\n' + 
      recoveryCodes.join('\n')
    ], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = 'bentang_lampung_recovery_codes.txt';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      className="w-full max-w-[420px] rounded-[24px] border border-white/10 bg-[#04357E] px-8 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.36)]"
    >
      <div className="flex flex-col items-center mb-6">
        <div className="w-12 h-12 bg-green-400/20 rounded-full flex items-center justify-center mb-4">
          <ShieldCheck className="size-6 text-green-400" />
        </div>
        <h2 className="text-xl font-bold text-white tracking-wide">2FA Berhasil Diaktifkan</h2>
        <p className="text-sm text-center text-white/80 mt-2">
          Authenticator Anda sekarang terhubung dengan akun BENTANG Lampung.
        </p>
      </div>

      <div className="flex flex-col items-center mb-6">
        <div className="flex items-center gap-2 mb-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white/50">01</div>
          </div>
          <div className="w-8 h-[2px] bg-white/20"></div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold text-white/50">02</div>
          </div>
          <div className="w-8 h-[2px] bg-white/20"></div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-xs font-bold text-[#04357E]">03</div>
            <span className="text-xs font-medium text-white">Selesai</span>
          </div>
        </div>

        <div className="w-full bg-black/20 rounded-xl p-5 mb-6 border border-white/5">
          <p className="text-white/80 text-[13px] mb-4 leading-relaxed text-center">
            Simpan kode pemulihan ini di tempat yang aman. Jika Anda kehilangan perangkat, kode ini adalah satu-satunya cara untuk masuk.
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            {recoveryCodes.map((code, idx) => (
              <div key={idx} className="font-mono text-sm text-white/90 select-all tracking-wider text-center py-1.5 bg-white/5 rounded-lg border border-white/10">
                {code}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3 w-full mb-6">
          <button
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-sm text-white transition-colors"
          >
            {copied ? <Check className="size-4 text-green-400" /> : <Copy className="size-4" />}
            {copied ? 'Tersalin!' : 'Salin semua kode'}
          </button>
          
          <button
            onClick={handleDownload}
            className="flex-1 flex items-center justify-center gap-2 py-2 px-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-sm text-white transition-colors"
          >
            <Download className="size-4" />
            Download kode
          </button>
        </div>

        <label className="flex items-start gap-3 w-full mb-6 cursor-pointer group">
          <div className="relative flex items-center justify-center mt-0.5">
            <input 
              type="checkbox" 
              className="peer sr-only"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            <div className="w-5 h-5 rounded border-2 border-white/30 peer-checked:bg-white peer-checked:border-white transition-all group-hover:border-white/50"></div>
            <Check className="absolute size-3.5 text-[#04357E] opacity-0 peer-checked:opacity-100 transition-opacity" />
          </div>
          <span className="text-sm text-white/80 group-hover:text-white transition-colors">
            Saya sudah menyimpan kode pemulihan.
          </span>
        </label>

        <label className="flex items-start gap-3 w-full mb-6 cursor-pointer group">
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
              Pada perangkat ini, Anda tidak perlu memasukkan kode Authenticator saat login berikutnya selama perangkat masih dipercaya.
            </span>
          </div>
        </label>

        <button
          onClick={() => onContinue(trustDevice)}
          disabled={!acknowledged}
          className="group relative flex w-full justify-center rounded-xl bg-white px-4 py-3.5 text-sm font-semibold text-[#04357E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-70 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-white/20 overflow-hidden"
        >
          <span className="relative z-10 flex items-center">
            Lanjutkan
          </span>
          {acknowledged && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
          )}
        </button>
      </div>
    </motion.div>
  );
}
