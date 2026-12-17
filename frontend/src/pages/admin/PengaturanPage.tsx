import { useState } from 'react';
import { useDocumentTitle } from '@/hooks';
import { Settings, Moon, Sun, Monitor, Info, Code2, Database, ShieldCheck } from 'lucide-react';

function SectionHeader({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30">
        <Icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
      </div>
      <div>
        <h2 className="text-base font-bold text-[#0F2040] dark:text-white">{title}</h2>
        {description && <p className="text-sm text-slate-500 mt-0.5">{description}</p>}
      </div>
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

type ThemeMode = 'light' | 'dark' | 'system';

export function PengaturanPage() {
  useDocumentTitle('Pengaturan Umum');

  const [theme, setTheme] = useState<ThemeMode>(() => {
    return (localStorage.getItem('bentang-theme') as ThemeMode) || 'light';
  });

  const handleThemeChange = (mode: ThemeMode) => {
    setTheme(mode);
    localStorage.setItem('bentang-theme', mode);
    if (mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    window.dispatchEvent(new Event('theme-changed'));
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2040] via-[#142A55] to-[#0F2040] border border-[#FFB200]/20 shadow-xl p-6">
        <div className="absolute inset-0 pointer-events-none opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #FFB200 1px, transparent 0)', backgroundSize: '26px 26px' }} />
        <div className="absolute -top-10 -right-10 w-80 h-80 rounded-full bg-amber-400/5 blur-3xl pointer-events-none" />
        <Settings size={200} strokeWidth={0.4} className="absolute -right-10 top-1/2 -translate-y-1/2 text-amber-400/[0.05] pointer-events-none" />

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Preferensi Sistem</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
              Pengaturan <span className="text-amber-400">Umum</span>
            </h1>
            <p className="mt-2 text-sm text-slate-400 max-w-lg">
              Kelola preferensi antarmuka pengguna dan lihat informasi sistem.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <SectionHeader
            icon={Monitor}
            title="Tampilan Antarmuka"
            description="Pilih tema aplikasi untuk kenyamanan visual Anda"
          />
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => handleThemeChange('light')}
              className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${theme === 'light' ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-[#0F2040] dark:text-amber-400' : 'border-slate-200 dark:border-slate-700 hover:border-amber-200 text-slate-500'}`}
            >
              <Sun size={24} />
              <span className="text-sm font-bold">Terang</span>
            </button>
            <button
              onClick={() => handleThemeChange('dark')}
              className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${theme === 'dark' ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-[#0F2040] dark:text-amber-400' : 'border-slate-200 dark:border-slate-700 hover:border-amber-200 text-slate-500'}`}
            >
              <Moon size={24} />
              <span className="text-sm font-bold">Gelap</span>
            </button>
            <button
              onClick={() => handleThemeChange('system')}
              className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${theme === 'system' ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-[#0F2040] dark:text-amber-400' : 'border-slate-200 dark:border-slate-700 hover:border-amber-200 text-slate-500'}`}
            >
              <Monitor size={24} />
              <span className="text-sm font-bold">Sistem</span>
            </button>
          </div>
        </Card>

        <Card>
          <SectionHeader
            icon={Info}
            title="Informasi Sistem"
            description="Detail versi aplikasi dan lingkungan BENTANG Lampung"
          />
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <Code2 size={18} className="text-slate-400" />
                <span className="text-sm font-bold text-[#0F2040] dark:text-slate-200">Versi Frontend</span>
              </div>
              <span className="text-sm font-mono font-medium text-slate-500">v1.2.0 (Stable)</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <Database size={18} className="text-slate-400" />
                <span className="text-sm font-bold text-[#0F2040] dark:text-slate-200">Versi API Backend</span>
              </div>
              <span className="text-sm font-mono font-medium text-slate-500">v1.1.5-laravel</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800/30">
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-emerald-500" />
                <span className="text-sm font-bold text-emerald-800 dark:text-emerald-400">Lingkungan</span>
              </div>
              <span className="px-2 py-1 bg-emerald-100 dark:bg-emerald-900 border border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400 text-xs font-black uppercase tracking-wider rounded-md">
                Production
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
