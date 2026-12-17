import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/client';
import { Pagination, EmptyState, LoadingState, ErrorState, SearchBox } from '@/components/ui';
import { Database } from 'lucide-react';
import type { BackendResponse, PaginatedData } from '@/services/dashboard.service';

export interface ColumnDef<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (row: T) => React.ReactNode;
}

interface DomainTableProps<T> {
  endpoint: string;
  columns: ColumnDef<T>[];
  title: string;
  onRowClick?: (row: T) => void;
}

export function DomainTable<T extends { id?: number | string }>({ endpoint, columns, title, onRowClick }: DomainTableProps<T>) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, error } = useQuery<BackendResponse<PaginatedData<T>>>({
    queryKey: ['domain-data', endpoint, page, search],
    queryFn: () => api.get<BackendResponse<PaginatedData<T>>>(endpoint, {
      params: { page, limit: 15, search: search || undefined }
    })
  });

  if (isLoading) return <LoadingState message="Memuat data operasional..." />;
  
  if (isError) {
    const err = error as any;
    if (err.response?.status === 404 || err.response?.status === 501) {
      return (
        <EmptyState
          icon={Database}
          title="Data Belum Tersedia"
          description="Endpoint untuk domain ini belum diimplementasikan atau data belum diisi (RAW_ONLY)."
        />
      );
    }
    return <ErrorState message={err.message || 'Terjadi kesalahan sistem'} onRetry={() => setPage(1)} />;
  }

  const items = data?.data?.data || [];
  const meta = data?.data?.meta;

  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <SearchBox value={search} onSearch={setSearch} placeholder="Cari data..." />
        </div>
        <EmptyState
          icon={Database}
          title="Tidak Ada Data"
          description="Belum ada rekaman untuk kriteria yang dipilih."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-semibold text-surface-900 dark:text-surface-100">{title}</h3>
          {meta && (
            <p className="text-sm text-surface-500 dark:text-surface-400 mt-1">
              Menampilkan <span className="font-medium text-surface-700 dark:text-surface-300">{items.length}</span> dari <span className="font-medium text-surface-700 dark:text-surface-300">{meta.total.toLocaleString('id-ID')}</span> baris
            </p>
          )}
        </div>
        <div className="w-full sm:w-72">
          <SearchBox value={search} onSearch={(val: string) => { setSearch(val); setPage(1); }} placeholder="Cari data..." />
        </div>
      </div>

      <div className="bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-50 dark:bg-surface-800 text-surface-500 dark:text-surface-400 font-medium border-b border-surface-200 dark:border-surface-700">
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx} className="px-4 py-3 whitespace-nowrap">
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
              {items.map((row, i) => (
                <tr 
                  key={row.id || i} 
                  className={`hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map((col, idx) => (
                    <td key={idx} className="px-4 py-3 text-surface-700 dark:text-surface-300">
                      {col.cell ? col.cell(row) : col.accessorKey ? String(row[col.accessorKey] ?? 'Tidak tersedia') : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {meta && meta.last_page > 1 && (
          <div className="p-4 border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
            <Pagination
              currentPage={meta.current_page}
              totalPages={meta.last_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
