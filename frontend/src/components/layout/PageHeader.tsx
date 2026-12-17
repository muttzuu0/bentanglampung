

import type { ReactNode } from 'react';
import { type LucideIcon } from 'lucide-react';
import { cn } from '@/utils';
import { Breadcrumb } from './Breadcrumb';
import type { BreadcrumbItem } from '@/types';

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  icon: Icon,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('mb-6', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumb items={breadcrumbs} className="mb-4" />
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
              <Icon size={22} />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-100">
              {title}
            </h1>
            {description && (
              <p className="mt-0.5 text-sm text-surface-500 dark:text-surface-400">
                {description}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
