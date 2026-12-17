import { useState } from 'react';
import { DomainTable, type ColumnDef } from './DomainTable';
import { RecordDetailDialog } from './RecordDetailDialog';
import { Card, Button } from '@/components/ui';
import { Filter, X, Info } from 'lucide-react';

export function RecordExplorer() {
  const [domainFilter, setDomainFilter] = useState<string>('');
  const [hasJumlahFilter, setHasJumlahFilter] = useState<string>('');
  
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const buildEndpoint = () => {
    let url = '/operasional/produksi?';
    const params = new URLSearchParams();
    if (domainFilter) params.append('kategori', domainFilter);
    if (hasJumlahFilter) params.append('has_jumlah', hasJumlahFilter);
    return url + params.toString();
  };

  const columns: ColumnDef<any>[] = [
    { header: 'Domain', accessorKey: 'kategori' },
    { header: 'Kecamatan', accessorKey: 'desa.kecamatan.nama' },
    { header: 'Desa', accessorKey: 'desa.nama' },
    { header: 'Komoditas', accessorKey: 'komoditas' },
    { 
      header: 'Jumlah (Physical Metric)', 
      cell: (row: any) => row.jumlah !== null ? row.jumlah.toLocaleString('id-ID') : <span className="text-surface-400 italic font-mono text-xs">NULL</span>
    },
    { header: 'Satuan', accessorKey: 'satuan' },
  ];

  return (
    <div className="space-y-4">
      <Card className="p-4 bg-surface-50 dark:bg-surface-800/50">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider mb-2">
              Filter Domain (Kategori)
            </label>
            <select
              className="w-full px-3 py-2 border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              value={domainFilter}
              onChange={e => setDomainFilter(e.target.value)}
            >
              <option value="">Semua Domain</option>
              <option value="Tanaman Pangan">Tanaman Pangan</option>
              <option value="Perkebunan">Perkebunan</option>
              <option value="Apotik Hidup">Apotik Hidup</option>
              <option value="Buah Buahan">Buah Buahan</option>
              <option value="Budi Daya Air Tawar">Budi Daya Air Tawar</option>
              <option value="Hasil Tangkapan">Hasil Tangkapan</option>
              <option value="Hasil Hutan">Hasil Hutan</option>
              <option value="Peternakan">Peternakan</option>
              <option value="Bahan Galian">Bahan Galian</option>
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider mb-2">
              Filter Metric (Jumlah)
            </label>
            <select
              className="w-full px-3 py-2 border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              value={hasJumlahFilter}
              onChange={e => setHasJumlahFilter(e.target.value)}
            >
              <option value="">Semua Record</option>
              <option value="true">Hanya Non-NULL</option>
              <option value="false">Hanya NULL</option>
            </select>
          </div>

          <div>
            <Button 
              variant="outline" 
              onClick={() => {
                setDomainFilter('');
                setHasJumlahFilter('');
              }}
              className="gap-2"
            >
              <X size={16} /> Reset
            </Button>
          </div>
        </div>

        {(domainFilter || hasJumlahFilter) && (
          <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-700">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-surface-600 dark:text-surface-400 font-medium flex items-center gap-1">
                <Filter size={14} /> Active Filters:
              </span>
              
              {domainFilter && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-200 dark:bg-primary-900/30 dark:text-primary-300 dark:border-primary-800 text-xs font-medium">
                  Domain: {domainFilter}
                  <button onClick={() => setDomainFilter('')} className="hover:text-primary-900 dark:hover:text-primary-100">
                    <X size={12} />
                  </button>
                </div>
              )}

              {hasJumlahFilter && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-300 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-600 text-xs font-medium">
                  Metric: {hasJumlahFilter === 'true' ? 'Hanya Non-NULL' : 'Hanya NULL'}
                  <button onClick={() => setHasJumlahFilter('')} className="hover:text-neutral-900 dark:hover:text-neutral-100">
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
            
            {hasJumlahFilter === 'false' && (
              <div className="mt-3 flex items-start gap-2 text-xs text-surface-600 dark:text-surface-400 bg-surface-100 dark:bg-surface-800 p-2.5 rounded-lg border border-surface-200 dark:border-surface-700">
                <Info size={16} className="text-primary-500 shrink-0 mt-0.5" />
                <p>
                  <strong>Konteks NULL Metric:</strong> Filter ini menampilkan rekaman yang tidak memiliki nilai numerik fisik (kolom <code>jumlah</code>). 
                  Kondisi ini wajar dan tidak mengindikasikan data hilang (data loss), melainkan menandakan bahwa struktur metrik finansial pada record 
                  tersebut tidak dapat dikonversi dengan aman menjadi nilai tematik geografis.
                </p>
              </div>
            )}
          </div>
        )}
      </Card>

      <DomainTable 
        title="Universal Record Explorer"
        endpoint={buildEndpoint()}
        columns={columns} 
        onRowClick={(row) => {
          setSelectedRecord(row);
          setIsDialogOpen(true);
        }}
      />

      <RecordDetailDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        record={selectedRecord}
      />
    </div>
  );
}
