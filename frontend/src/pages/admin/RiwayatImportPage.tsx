

import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { EmptyState, Card, CardBody } from '@/components/ui';
import { History, FileText } from 'lucide-react';

export function RiwayatImportPage() {
  useDocumentTitle('Riwayat Impor Data');

  return (
    <div>
      <PageHeader
        title="Riwayat Impor & Sinkronisasi"
        description="Audit log dan status pemrosesan file dataset yang diunggah ke dalam sistem"
        icon={History}
        breadcrumbs={[{ label: 'Admin', path: '/admin/dashboard' }, { label: 'Riwayat Impor' }]}
      />

      <Card>
        <CardBody>
          <EmptyState
            icon={FileText}
            title="Log Riwayat Belum Tersedia"
            description="Semua riwayat pemrosesan data, status validasi, dan log eksekusi ETL akan ditampilkan dalam tabel interaktif di sini."
          />
        </CardBody>
      </Card>
    </div>
  );
}
