import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Card, LoadingState, ErrorState, Button } from '@/components/ui';
import { Wheat, Database, BarChart2, ShieldAlert, CheckCircle, Search, ExternalLink, Info } from 'lucide-react';
import { api } from '@/services/client';
import { RecordExplorer, StatusBadge } from '@/components/domain';

export interface ProduksiDomainSummary {
  domain: string;
  total_records: number;
  total_null: number;
  status: string;
  primary_metric: string;
  unit: string;
  thematic: string;
  data_quality: string;
}

export function ProduksiDashboardPage() {
  useDocumentTitle('Produksi Sektoral Overview');
  const navigate = useNavigate();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await api.get<any>('/admin/produksi/overview');
      setData(res.data);
    } catch (err: any) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) return <LoadingState message="Memuat Produksi Overview..." />;
  if (error) return <ErrorState message={error.message} onRetry={fetchOverview} />;

  const { summary, domains } = data;
  
  const filteredDomains = domains.filter((d: ProduksiDomainSummary) => 
    d.domain.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Produksi Sektoral"
        description="Manajemen seluruh domain operasional Produksi Sektoral"
        icon={Wheat}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Produksi Data Quality Center' }
        ]}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary-50 dark:bg-primary-900/20 text-primary-600 rounded-lg">
              <Database size={20} />
            </div>
            <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider">Total Rows</p>
          </div>
          <p className="text-3xl font-bold text-surface-900 dark:text-surface-50">{summary.total_records.toLocaleString('id-ID')}</p>
        </Card>
        
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-surface-100 dark:bg-surface-800 text-surface-600 rounded-lg">
              <Wheat size={20} />
            </div>
            <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider">Total Domains</p>
          </div>
          <p className="text-3xl font-bold text-surface-900 dark:text-surface-50">{summary.total_domains}</p>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-success-50 dark:bg-success-900/20 text-success-600 rounded-lg">
              <BarChart2 size={20} />
            </div>
            <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider">Thematic Enabled</p>
          </div>
          <p className="text-3xl font-bold text-success-600 dark:text-success-400">{summary.thematic_enabled}</p>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-warning-50 dark:bg-warning-900/20 text-warning-600 rounded-lg">
              <ShieldAlert size={20} />
            </div>
            <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider">Attribute-Only</p>
          </div>
          <p className="text-3xl font-bold text-warning-600 dark:text-warning-400">{summary.attribute_only}</p>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 rounded-lg">
              <Database size={20} />
            </div>
            <p className="text-sm font-semibold text-surface-600 dark:text-surface-400 uppercase tracking-wider">NULL Metrics</p>
          </div>
          <p className="text-3xl font-bold text-neutral-600 dark:text-neutral-400">
            {domains.reduce((acc: number, curr: ProduksiDomainSummary) => acc + curr.total_null, 0).toLocaleString('id-ID')}
          </p>
        </Card>
      </div>

      <div className="flex justify-between items-center text-sm bg-primary-50 dark:bg-primary-900/20 p-4 rounded-lg border border-primary-200 dark:border-primary-800">
         <span className="flex items-center gap-3 text-primary-800 dark:text-primary-200">
           <Info className="text-primary-600 dark:text-primary-400" size={20} />
           <span>
            <strong>Penting: Data Visibility vs Thematic Eligibility.</strong> "DATA AVAILABLE" tidak berarti "THEMATIC ENABLED". 
            Semua data operasional yang ada di database bersifat terbuka untuk eksplorasi tabel, namun hanya domain yang telah lolos 
            uji semantik dan telah ditetapkan statusnya yang diizinkan untuk dipetakan secara spasial pada WebGIS.
           </span>
         </span>
      </div>

      <div className="flex justify-end items-center text-sm">
         <span className="flex items-center gap-2 text-success-600 font-medium bg-success-50 dark:bg-success-900/20 px-3 py-1.5 rounded-full border border-success-200 dark:border-success-800/30">
           <CheckCircle size={16} /> Global Financial Leakage Audited: {summary.financial_leakage} anomalies detected
         </span>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-surface-200 dark:border-surface-700 flex flex-col sm:flex-row gap-4 justify-between items-center bg-surface-50 dark:bg-surface-800/50">
          <h3 className="font-semibold text-lg text-surface-900 dark:text-surface-100">Domain Quality & Semantic Governance</h3>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-surface-400" size={18} />
            <input 
              type="text" 
              placeholder="Cari domain..." 
              className="w-full pl-10 pr-4 py-2 border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-900 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400 font-medium border-b border-surface-200 dark:border-surface-700">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Domain</th>
                <th className="px-4 py-3 whitespace-nowrap">Total Records</th>
                <th className="px-4 py-3 whitespace-nowrap">NULL Records</th>
                <th className="px-4 py-3 whitespace-nowrap">Semantic Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Primary Metric</th>
                <th className="px-4 py-3 whitespace-nowrap">Unit</th>
                <th className="px-4 py-3 whitespace-nowrap">Thematic Status</th>
                <th className="px-4 py-3 whitespace-nowrap">Data Quality</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
              {filteredDomains.map((d: ProduksiDomainSummary) => (
                <tr key={d.domain} className="hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-surface-900 dark:text-surface-100">{d.domain}</td>
                  <td className="px-4 py-3 text-surface-700 dark:text-surface-300">{d.total_records.toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3 text-surface-700 dark:text-surface-300">{d.total_null.toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.status} type="domain_status" />
                  </td>
                  <td className="px-4 py-3 text-surface-700 dark:text-surface-300 font-mono text-xs">{d.primary_metric}</td>
                  <td className="px-4 py-3 text-surface-700 dark:text-surface-300">{d.unit}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.thematic} type="thematic_status" />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={d.data_quality} type="data_quality" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => navigate(`/admin/produksi/${encodeURIComponent(d.domain)}`)}
                      className="gap-2"
                    >
                      <span>Detail</span>
                      <ExternalLink size={14} />
                    </Button>
                  </td>
                </tr>
              ))}
              {filteredDomains.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-surface-500">
                    Tidak ada domain yang cocok dengan pencarian "{searchTerm}"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-8 pt-8 border-t border-surface-200 dark:border-surface-700">
        <h2 className="text-xl font-bold text-surface-900 dark:text-surface-100 mb-6">Semantic Record Explorer</h2>
        <RecordExplorer />
      </div>
    </div>
  );
}
