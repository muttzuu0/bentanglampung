

import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { EmptyState, Card, CardBody } from '@/components/ui';
import { Activity, BarChart2 } from 'lucide-react';

export function DataOperasionalPage() {
  useDocumentTitle('Data Operasional');

  return (
    <div>
      <PageHeader
        title="Data Operasional & Indikator"
        description="Kelola data statistik tematik, indikator pembangunan desa (Prodeskel), dan potensi wilayah"
        icon={Activity}
        breadcrumbs={[{ label: 'Admin', path: '/admin/dashboard' }, { label: 'Data Operasional' }]}
      />

      <Card>
        <CardBody>
          <EmptyState
            icon={BarChart2}
            title="Manajemen Indikator Statistik Wilayah"
            description="Modul pengelolaan data operasional seperti indikator demografi, infrastruktur desa, ekonomi, dan sosial akan terhubung dengan REST API pada tahap implementasi lanjutan."
          />
        </CardBody>
      </Card>
    </div>
  );
}
