

import type { ReactNode } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/utils';
import type { SortDirection } from '@/types';
import { LoadingState } from './LoadingState';
import { EmptyState } from './EmptyState';

interface TableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string | number;
  isLoading?: boolean;
  emptyMessage?: string;
  sortBy?: string;
  sortDirection?: SortDirection;
  onSort?: (key: string) => void;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'Tidak ada data',
  sortBy,
  sortDirection,
  onSort,
  className,
}: TableProps<T>) {
  if (isLoading) {
    return <LoadingState message="Memuat data..." className="py-12" />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyMessage} />;
  }

  const getSortIcon = (key: string) => {
    if (sortBy !== key) return <ArrowUpDown size={14} className="text-surface-300" />;
    return sortDirection === 'asc' ? (
      <ArrowUp size={14} className="text-primary-500" />
    ) : (
      <ArrowDown size={14} className="text-primary-500" />
    );
  };

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-surface-200 dark:border-surface-700', className)}>
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface-50 dark:bg-surface-800/50">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  'px-4 py-3 font-semibold text-surface-600 dark:text-surface-300',
                  col.align === 'center' && 'text-center',
                  col.align === 'right' && 'text-right',
                  !col.align && 'text-left',
                  col.sortable && 'cursor-pointer select-none hover:text-surface-900 dark:hover:text-surface-100',
                )}
                style={col.width ? { width: col.width } : undefined}
                onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
              >
                <span className="inline-flex items-center gap-1.5">
                  {col.label}
                  {col.sortable && getSortIcon(col.key)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-100 dark:divide-surface-700">
          {data.map((row) => (
            <tr
              key={keyExtractor(row)}
              className="bg-white dark:bg-surface-800 hover:bg-surface-50 dark:hover:bg-surface-700/50 transition-colors"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    'px-4 py-3 text-surface-700 dark:text-surface-300',
                    col.align === 'center' && 'text-center',
                    col.align === 'right' && 'text-right',
                  )}
                >
                  {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
