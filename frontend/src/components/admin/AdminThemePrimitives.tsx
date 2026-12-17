import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { CheckCircle2 } from 'lucide-react';

interface AdminPageHeaderProps {
  badge?: string;
  title: string;
  highlight?: string;
  description: string;
  syncBadge?: string;
  metaText?: string;
  actions?: ReactNode;
}

export function AdminPageHeader({
  badge,
  title,
  highlight,
  description,
  syncBadge,
  metaText,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0A2246] via-[#103B83] to-[#0D2E66] border border-[#1E4E9E]/50 shadow-lg">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#C98E10] via-[#F59E0B] to-[#C98E10]/20" />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.05]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #F59E0B 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="relative px-6 py-5 sm:px-7 sm:py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-widest text-amber-300">
                {badge}
              </span>
            )}
            {syncBadge && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/25 text-[10px] font-semibold text-emerald-200">
                <CheckCircle2 size={11} />
                {syncBadge}
              </span>
            )}
            {metaText && (
              <span className="text-[11px] font-mono text-slate-300/75 truncate max-w-xs">
                {metaText}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
            {title}
            {highlight && <span className="text-amber-400"> {highlight}</span>}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200/85 max-w-2xl leading-relaxed">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}

type StatTone = 'navy' | 'gold' | 'emerald' | 'slate';

const TONE_STYLES: Record<StatTone, { iconBg: string; bar: string }> = {
  navy: {
    iconBg: 'bg-[#103B83]/10 dark:bg-blue-400/15 text-[#103B83] dark:text-blue-300 border-[#103B83]/15 dark:border-blue-400/20',
    bar: 'bg-[#103B83]',
  },
  gold: {
    iconBg: 'bg-amber-500/10 dark:bg-amber-400/15 text-[#B47B09] dark:text-amber-300 border-amber-500/20 dark:border-amber-400/25',
    bar: 'bg-[#C98E10]',
  },
  emerald: {
    iconBg: 'bg-emerald-500/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/20 dark:border-emerald-400/25',
    bar: 'bg-emerald-600',
  },
  slate: {
    iconBg: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    bar: 'bg-slate-500',
  },
};

interface AdminStatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  tone?: StatTone;
  to?: string;
  onClick?: () => void;
}

export function AdminStatCard({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'navy',
  to,
  onClick,
}: AdminStatCardProps) {
  const style = TONE_STYLES[tone];
  const interactive = Boolean(to || onClick);

  const inner = (
    <div
      className={`relative overflow-hidden bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs transition-all h-full flex items-center justify-between gap-4 ${
        interactive
          ? 'hover:shadow-md hover:border-[#103B83]/35 dark:hover:border-amber-400/35 hover:-translate-y-0.5 cursor-pointer group'
          : ''
      }`}
    >
      <div className={`absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full ${style.bar} opacity-80`} />
      <div className="pl-2 min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 truncate">
          {label}
        </p>
        <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">
          {value}
        </p>
        {subtext && (
          <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
            {subtext}
          </p>
        )}
      </div>
      <div
        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform ${style.iconBg} ${
          interactive ? 'group-hover:scale-105' : ''
        }`}
      >
        <Icon size={20} strokeWidth={1.9} />
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full">
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full h-full text-left">
        {inner}
      </button>
    );
  }

  return inner;
}
