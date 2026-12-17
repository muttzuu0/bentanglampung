import { useState, useEffect } from 'react';
import { useParams } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Wheat, AlertTriangle, ShieldCheck, HelpCircle, Info } from 'lucide-react';
import { DomainTable, type ColumnDef, RecordDetailDialog, StatusBadge } from '@/components/domain';
import { Card, Badge, LoadingState, ErrorState } from '@/components/ui';
import { api } from '@/services/client';
import type { ProduksiDomainSummary } from './ProduksiDashboardPage';

export function ProduksiDomainDetailPage() {
  const { domain } = useParams<{ domain: string }>();
  const decodedDomain = domain ? decodeURIComponent(domain) : '';
  
  useDocumentTitle(`Domain Produksi - ${decodedDomain}`);

  const [domainConfig, setDomainConfig] = useState<ProduksiDomainSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        const res = await api.get<any>('/admin/produksi/overview');
        const found = res.data.domains.find((d: ProduksiDomainSummary) => d.domain === decodedDomain);
        if (found) {
          setDomainConfig(found);
        } else {
          throw new Error('Domain tidak ditemukan');
        }
      } catch (err: any) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, [decodedDomain]);

  if (loading) return <LoadingState message="Memuat detail domain..." />;
  if (error || !domainConfig) return <ErrorState message={error?.message || 'Domain tidak ditemukan'} />;

  const isThematicEnabled = domainConfig.thematic === 'ENABLED';

  const columns: ColumnDef<any>[] = [
    { header: 'Kecamatan', accessorKey: 'desa.kecamatan.nama' },
    { header: 'Desa', accessorKey: 'desa.nama' },
    { header: 'Komoditas', accessorKey: 'komoditas' },
    { 
      header: isThematicEnabled ? 'Jumlah (Thematic)' : 'Jumlah (Disabled)', 
      cell: (row: any) => row.jumlah !== null ? row.jumlah.toLocaleString('id-ID') : <span className="text-surface-400 italic">NULL</span>
    },
    { header: 'Satuan', accessorKey: 'satuan' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Domain: ${decodedDomain}`}
        description={`Manajemen record operasional untuk kategori ${decodedDomain}`}
        icon={Wheat}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Produksi', path: '/admin/produksi' },
          { label: decodedDomain }
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100 uppercase tracking-wider mb-4 border-b border-surface-200 dark:border-surface-700 pb-2">
            Semantic Contract
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold">Status:</span>
              <StatusBadge status={domainConfig.status} type="domain_status" />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold">Primary Metric:</span>
              <span className="text-sm font-mono bg-surface-100 dark:bg-surface-800 px-2 py-1 rounded">{domainConfig.primary_metric}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold">Unit:</span>
              <span className="text-sm font-medium text-surface-900 dark:text-surface-100">{domainConfig.unit}</span>
            </div>
            <div className="flex justify-between items-center border-t border-surface-200 dark:border-surface-700 pt-3">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold flex items-center gap-2">
                <ShieldCheck size={16} className="text-success-500" /> Financial Fields
              </span>
              <Badge variant="success">ISOLATED</Badge>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-surface-900 dark:text-surface-100 uppercase tracking-wider mb-4 border-b border-surface-200 dark:border-surface-700 pb-2">
            Thematic & Quality Control
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold">Data Quality:</span>
              <StatusBadge status={domainConfig.data_quality} type="data_quality" />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-surface-600 dark:text-surface-400 font-semibold">Thematic Aggregation:</span>
              <StatusBadge status={domainConfig.thematic} type="thematic_status" />
            </div>
            {!isThematicEnabled && domainConfig.status === 'BUSINESS-DECISION-REQUIRED' && (
              <div className="mt-4 p-3 bg-warning-50 dark:bg-warning-900/20 text-warning-700 dark:text-warning-400 rounded-lg text-xs flex gap-3 border border-warning-200 dark:border-warning-800">
                <AlertTriangle size={16} className="shrink-0" />
                <div>
                  <strong className="block mb-1">Kenapa integrasi WebGIS ditahan?</strong>
                  Domain ini terdeteksi memiliki unit produksi campuran (Mixed Unit ambiguity, misal Kg vs Pohon). 
                  Aktivasi tematik ditahan sepenuhnya hingga memperoleh Business Owner Approval mengenai resolusi semantik.
                </div>
              </div>
            )}
            {!isThematicEnabled && domainConfig.status === 'ATTRIBUTE-ONLY' && (
              <div className="mt-4 p-3 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 rounded-lg text-xs flex gap-3 border border-surface-200 dark:border-surface-700">
                <Info size={16} className="shrink-0" />
                <div>
                  <strong className="block mb-1">Informasi: Attribute-Only Domain</strong>
                  Tidak ada kandidat metrik fisik yang disetujui untuk visualisasi spasial tematik. 
                  Domain ini berfungsi murni sebagai tabel pelengkap atribut data.
                </div>
              </div>
            )}
            {isThematicEnabled && (
              <div className="mt-4 p-3 bg-success-50 dark:bg-success-900/20 text-success-700 dark:text-success-400 rounded-lg text-xs flex gap-3 border border-success-200 dark:border-success-800">
                <ShieldCheck size={16} className="shrink-0" />
                <p>
                  <strong>WebGIS Thematic aktif.</strong> Semantic metric aman untuk diagregasi dan ditampilkan di peta choropleth.
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="mt-8">
        <div className="flex items-center gap-2 mb-4 text-surface-600 dark:text-surface-400">
          <HelpCircle size={16} />
          <span className="text-sm">Klik baris tabel untuk melihat raw evidence dan detail record.</span>
        </div>
        <DomainTable 
          title={`Data Rekaman: ${decodedDomain}`}
          endpoint={`/operasional/produksi?kategori=${encodeURIComponent(decodedDomain)}`}
          columns={columns} 
          onRowClick={(row) => {
            setSelectedRecord(row);
            setIsDialogOpen(true);
          }}
        />
      </div>

      <RecordDetailDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        record={selectedRecord}
      />
    </div>
  );
}
