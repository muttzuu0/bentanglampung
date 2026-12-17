import { Modal } from '@/components/ui';
import { Badge } from '@/components/ui';
import { AlertTriangle } from 'lucide-react';

interface RecordDetailDialogProps {
  isOpen: boolean;
  onClose: () => void;
  record: any | null;
}

export function RecordDetailDialog({ isOpen, onClose, record }: RecordDetailDialogProps) {
  if (!record) return null;

  const rawMetrics = typeof record.metrics === 'string' ? JSON.parse(record.metrics) : (record.metrics || {});

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" title="Detail Record Operasional">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">UUID / ID</p>
            <p className="text-sm font-mono text-surface-900 dark:text-surface-100">{record.id}</p>
          </div>
          <div>
            <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">Kategori Domain</p>
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100">{record.kategori}</p>
          </div>
          <div>
            <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">Komoditas</p>
            <p className="text-sm font-medium text-surface-900 dark:text-surface-100">{record.komoditas || '-'}</p>
          </div>
          <div>
            <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">Lokasi</p>
            <p className="text-sm text-surface-900 dark:text-surface-100">
              Desa {record.desa?.nama}, Kec. {record.desa?.kecamatan?.nama}
            </p>
          </div>
        </div>

        <div className="bg-surface-50 dark:bg-surface-800/50 border border-surface-200 dark:border-surface-700 rounded-xl p-4">
          <h4 className="text-sm font-semibold text-surface-900 dark:text-surface-100 mb-4 border-b border-surface-200 dark:border-surface-700 pb-2">
            Thematic Semantic Fields
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">Jumlah</p>
              <p className="text-lg font-bold text-surface-900 dark:text-surface-100">
                {record.jumlah !== null ? record.jumlah.toLocaleString('id-ID') : <span className="text-surface-400 font-normal italic">NULL</span>}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-surface-500 uppercase tracking-wider font-semibold mb-1">Satuan</p>
              <p className="text-sm font-medium text-surface-900 dark:text-surface-100">{record.satuan || '-'}</p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 text-[11px] text-surface-500">
            <AlertTriangle size={14} className="text-warning-500 shrink-0 mt-0.5" />
            <p>Field ini digunakan langsung oleh WebGIS Choropleth (jika domain di-izinkan). Pastikan nilainya merepresentasikan physical production.</p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-semibold text-surface-900 dark:text-surface-100">Raw Source Evidence (JSONB)</h4>
            <Badge variant="default">Financial Isolated</Badge>
          </div>
          <div className="bg-surface-900 rounded-xl p-4 overflow-x-auto">
            <pre className="text-xs text-primary-300 font-mono">
              {JSON.stringify(rawMetrics, null, 2)}
            </pre>
          </div>
          <p className="text-[11px] text-surface-500 mt-2">
            Nilai mentah dari source ingestion. Field finansial (misal col_13, col_14) aman tertahan di sini dan tidak akan bocor ke peta tematik.
          </p>
        </div>
      </div>
    </Modal>
  );
}
