

import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { EmptyState, Card, CardBody } from '@/components/ui';
import { Database, MapPin, Globe, Building } from 'lucide-react';

export function WilayahPage() {
  useDocumentTitle('Data Master Wilayah');

  return (
    <div>
      <PageHeader
        title="Data Master Wilayah"
        description="Kelola referensi wilayah administratif Provinsi Lampung (Kabupaten/Kota, Kecamatan, dan Desa/Kelurahan)"
        icon={Database}
        breadcrumbs={[{ label: 'Admin', path: '/admin/dashboard' }, { label: 'Data Master' }]}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {[
          { title: 'Kabupaten & Kota', count: '15 Wilayah', icon: Globe, desc: 'Batas wilayah tingkat II Provinsi Lampung' },
          { title: 'Kecamatan', count: '237 Wilayah', icon: Building, desc: 'Batas wilayah tingkat III / Kecamatan' },
          { title: 'Desa & Kelurahan', count: '2.653 Wilayah', icon: MapPin, desc: 'Batas wilayah administratif terkecil' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} padding="md">
              <div className="flex items-center gap-4 mb-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
                  <Icon size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-surface-900 dark:text-surface-100">{item.title}</h3>
                  <p className="text-sm font-semibold text-primary-600 dark:text-primary-400">{item.count}</p>
                </div>
              </div>
              <p className="text-xs text-surface-500 dark:text-surface-400">{item.desc}</p>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardBody>
          <EmptyState
            icon={Database}
            title="Manajemen Data Spasial & Referensi"
            description="Tabel pengelolaan data wilayah (CRUD) akan diintegrasikan dengan database PostGIS pada tahap implementasi berikutnya."
          />
        </CardBody>
      </Card>
    </div>
  );
}
