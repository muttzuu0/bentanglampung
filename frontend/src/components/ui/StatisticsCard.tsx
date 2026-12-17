

import { TrendingUp, TrendingDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils';
import { formatNumber } from '@/utils';

interface StatisticsCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  change?: number;
  changeLabel?: string;
  className?: string;
}

export function StatisticsCard({
  label,
  value,
  icon: Icon,
  change,
  changeLabel,
  className,
}: StatisticsCardProps) {
  const isPositive = change !== undefined && change >= 0;
  const displayValue = typeof value === 'number' ? formatNumber(value) : value;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-surface-200 p-5 shadow-card',
        'dark:bg-surface-800 dark:border-surface-700',
        'transition-shadow duration-200 hover:shadow-elevated',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-surface-500 dark:text-surface-400 truncate">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-surface-900 dark:text-surface-100">
            {displayValue}
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
          <Icon size={22} />
        </div>
      </div>
      {change !== undefined && (
        <div className="mt-3 flex items-center gap-1.5">
          {isPositive ? (
            <TrendingUp size={14} className="text-success-500" />
          ) : (
            <TrendingDown size={14} className="text-error-500" />
          )}
          <span
            className={cn(
              'text-xs font-medium',
              isPositive ? 'text-success-500' : 'text-error-500',
            )}
          >
            {isPositive ? '+' : ''}{change}%
          </span>
          {changeLabel && (
            <span className="text-xs text-surface-400 dark:text-surface-500">
              {changeLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
