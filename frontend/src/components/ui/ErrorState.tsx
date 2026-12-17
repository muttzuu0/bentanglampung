

import { AlertTriangle } from 'lucide-react';
import { cn } from '@/utils';
import { Button } from './Button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Terjadi Kesalahan',
  message = 'Terjadi kesalahan saat memuat data. Silakan coba lagi.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 px-6 text-center', className)}>
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-error-500/10 text-error-500 mb-4">
        <AlertTriangle size={32} />
      </div>
      <h3 className="text-lg font-semibold text-surface-900 dark:text-surface-100">{title}</h3>
      <p className="mt-2 text-sm text-surface-500 dark:text-surface-400 max-w-sm">{message}</p>
      {onRetry && (
        <div className="mt-6">
          <Button variant="outline" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      )}
    </div>
  );
}
