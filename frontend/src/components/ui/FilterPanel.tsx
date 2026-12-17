

import { useState, type ReactNode } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { cn } from '@/utils';
import { Button } from './Button';

interface FilterGroupProps {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

interface FilterPanelProps {
  children: ReactNode;
  onReset?: () => void;
  className?: string;
}

export function FilterGroup({ label, children, defaultOpen = true }: FilterGroupProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-surface-100 dark:border-surface-700 last:border-b-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-3 text-sm font-medium text-surface-700 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100 transition-colors"
      >
        {label}
        <ChevronDown
          size={16}
          className={cn('transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>
      {isOpen && <div className="pb-3 space-y-2">{children}</div>}
    </div>
  );
}

export function FilterPanel({ children, onReset, className }: FilterPanelProps) {
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
          Filter
        </h3>
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset} leftIcon={RotateCcw}>
            Reset
          </Button>
        )}
      </div>
      {children}
    </div>
  );
}
