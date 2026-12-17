import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Building2 } from 'lucide-react';
import { DomainTable, type ColumnDef } from '@/components/domain';

const columns: ColumnDef<any>[] = [
  { header: 'Kecamatan', accessorKey: 'desa.kecamatan.nama' },
  { header: 'Desa', accessorKey: 'desa.nama' },
  { header: 'Jalan Aspal (km)', accessorKey: 'jalan_aspal_km' },
  { header: 'Jalan Makadam (km)', accessorKey: 'jalan_makadam_km' },
  { header: 'Jalan Tanah (km)', accessorKey: 'jalan_tanah_km' },
];

export function InfrastrukturPage() {
  useDocumentTitle('Infrastruktur Umum');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Infrastruktur Umum"
        description="Data operasional infrastruktur jalan bersumber dari Prodeskel"
        icon={Building2}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Infrastruktur', path: '/admin/infrastruktur/umum' },
          { label: 'Infrastruktur Umum' }
        ]}
      />
      <DomainTable 
        title="Infrastruktur Jalan"
        endpoint="/operasional/infrastruktur"
        columns={columns} 
      />
    </div>
  );
}
