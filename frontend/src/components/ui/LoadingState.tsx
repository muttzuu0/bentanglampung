

import { Loader2 } from 'lucide-react';
import { cn } from '@/utils';

interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeMap = { sm: 20, md: 32, lg: 48 };

export function LoadingState({ message = 'Memuat...', size = 'md', className }: LoadingStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
      <Loader2 size={sizeMap[size]} className="animate-spin text-primary-500" />
      {message && (
        <p className="text-sm text-surface-500 dark:text-surface-400">{message}</p>
      )}
    </div>
  );
}
