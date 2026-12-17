

import type { ReactNode, HTMLAttributes } from 'react';
import { cn } from '@/utils';

interface SectionProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  title?: string;
  description?: string;
  padding?: 'sm' | 'md' | 'lg';
}

const paddingStyles = {
  sm: 'py-8',
  md: 'py-12',
  lg: 'py-16',
};

export function Section({ children, title, description, padding = 'md', className, ...props }: SectionProps) {
  return (
    <section className={cn(paddingStyles[padding], className)} {...props}>
      {(title ?? description) && (
        <div className="mb-8">
          {title && (
            <h2 className="text-2xl font-bold text-surface-900 dark:text-surface-100">{title}</h2>
          )}
          {description && (
            <p className="mt-2 text-surface-500 dark:text-surface-400 max-w-2xl">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
