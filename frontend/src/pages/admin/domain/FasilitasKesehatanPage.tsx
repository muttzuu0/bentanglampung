import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Building2 } from 'lucide-react';
import { DomainTable, type ColumnDef } from '@/components/domain';

const columns: ColumnDef<any>[] = [
  { header: 'Kecamatan', accessorKey: 'desa.kecamatan.nama' },
  { header: 'Desa', accessorKey: 'desa.nama' },
  { header: 'Puskesmas', accessorKey: 'puskesmas' },
  { header: 'Rumah Sakit', accessorKey: 'rumah_sakit' },
  { header: 'Poliklinik', accessorKey: 'poliklinik' },
];

export function FasilitasKesehatanPage() {
  useDocumentTitle('Fasilitas Kesehatan');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fasilitas Kesehatan"
        description="Data operasional fasilitas kesehatan bersumber dari Prodeskel"
        icon={Building2}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Kesehatan', path: '/admin/kesehatan/fasilitas-kesehatan' },
          { label: 'Fasilitas Kesehatan' }
        ]}
      />
      <DomainTable 
        title="Fasilitas Kesehatan"
        endpoint="/operasional/fasilitas_kesehatan"
        columns={columns} 
      />
    </div>
  );
}
