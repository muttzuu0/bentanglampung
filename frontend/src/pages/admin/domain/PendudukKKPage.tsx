import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Users } from 'lucide-react';
import { DomainTable, type ColumnDef } from '@/components/domain';

const columns: ColumnDef<any>[] = [
  { header: 'Kecamatan', accessorKey: 'desa.kecamatan.nama' },
  { header: 'Desa', accessorKey: 'desa.nama' },
  { header: 'Jumlah KK', accessorKey: 'jumlah_kk' },
  { header: 'Total Penduduk', accessorKey: 'jumlah_penduduk' },
  { header: 'Laki-laki', accessorKey: 'laki_laki' },
  { header: 'Perempuan', accessorKey: 'perempuan' },
];

export function PendudukKKPage() {
  useDocumentTitle('Penduduk & KK');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penduduk & Kepala Keluarga (KK)"
        description="Data operasional kependudukan bersumber dari Prodeskel"
        icon={Users}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Kependudukan', path: '/admin/kependudukan/penduduk-kk' },
          { label: 'Penduduk & KK' }
        ]}
      />
      <DomainTable 
        title="Data Penduduk"
        endpoint="/operasional/statistik_penduduk"
        columns={columns} 
      />
    </div>
  );
}
