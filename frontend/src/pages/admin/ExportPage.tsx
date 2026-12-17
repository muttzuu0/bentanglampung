import { useState, useEffect } from 'react';
import { DownloadCloud, Database, Calendar, AlertCircle } from 'lucide-react';
import { Card, Button, EmptyState, Badge } from '@/components/ui';
import { exportService, type ExportDataset, type PreviewResponse } from '@/services/export';
import { cn } from '@/utils';

export function ExportPage() {
  const [datasets, setDatasets] = useState<ExportDataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx'>('csv');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    exportService.getDatasets()
      .then(data => {
        setDatasets(data);
        if (data.length > 0 && data[0]) {
          setSelectedDatasetId(data[0].id);
        }
      })
      .catch(err => {
        console.error('Failed to load export datasets', err);
        setError('Gagal memuat daftar dataset yang dapat diekspor.');
      });
  }, []);

  useEffect(() => {
    if (!selectedDatasetId) return;

    setIsLoadingPreview(true);
    setError(null);
    exportService.getPreview(selectedDatasetId)
      .then(setPreviewData)
      .catch(err => {
        console.error('Failed to load preview', err);
        setError('Gagal memuat preview data.');
        setPreviewData(null);
      })
      .finally(() => {
        setIsLoadingPreview(false);
      });
  }, [selectedDatasetId]);

  const handleExport = async () => {
    if (!selectedDatasetId || (previewData?.total === 0)) return;

    setIsExporting(true);
    setError(null);
    
    try {
      await exportService.downloadExport(selectedDatasetId, exportFormat);
    } catch (err) {
      console.error('Failed to export', err);
      setError('Terjadi kesalahan saat mengunduh data.');
    } finally {
      setIsExporting(false);
    }
  };

  const selectedDataset = datasets.find(d => d.id === selectedDatasetId);
  const hasData = previewData && previewData.total > 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 dark:text-surface-50">Ekspor Data</h1>
          <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
            Unduh data resmi BENTANG Lampung dari database operasional.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-400 flex items-center gap-3">
          <AlertCircle size={20} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-5">
            <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-4 flex items-center gap-2">
              <Database size={18} className="text-primary-600" />
              Pilih Dataset
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
                  Dataset Operasional
                </label>
                <select 
                  className={cn(
                    'w-full rounded-lg border border-surface-300 bg-white px-3 py-2 text-sm',
                    'focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500',
                    'dark:border-surface-600 dark:bg-surface-800 dark:text-white'
                  )}
                  value={selectedDatasetId}
                  onChange={(e) => setSelectedDatasetId(e.target.value)}
                  disabled={datasets.length === 0}
                >
                  {datasets.length === 0 && <option value="">Tidak ada dataset tersedia</option>}
                  {datasets.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {selectedDataset && previewData && (
                <div className="bg-surface-50 dark:bg-surface-900/50 rounded-lg p-3 border border-surface-200 dark:border-surface-700">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-surface-500 dark:text-surface-400">Total Baris:</span>
                    <Badge variant={hasData ? 'success' : 'error'}>
                      {previewData.total.toLocaleString('id-ID')} data
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-surface-500 dark:text-surface-400">Tabel Sumber:</span>
                    <span className="text-xs font-mono text-surface-700 dark:text-surface-300">{selectedDataset.table}</span>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-4 flex items-center gap-2">
              <DownloadCloud size={18} className="text-primary-600" />
              Format Unduhan
            </h3>
            
            <div className="space-y-4">
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-3 p-3 border border-surface-200 dark:border-surface-700 rounded-lg cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-700 transition-colors">
                  <input 
                    type="radio" 
                    name="format" 
                    value="csv" 
                    checked={exportFormat === 'csv'}
                    onChange={() => setExportFormat('csv')}
                    className="text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-surface-900 dark:text-surface-100">CSV (Comma Separated Values)</p>
                    <p className="text-xs text-surface-500 dark:text-surface-400">Cepat dan ringan, ideal untuk pengolahan data mentah.</p>
                  </div>
                </label>
                
                <label className="flex items-center gap-3 p-3 border border-surface-200 dark:border-surface-700 rounded-lg cursor-pointer hover:bg-surface-50 dark:hover:bg-surface-700 transition-colors">
                  <input 
                    type="radio" 
                    name="format" 
                    value="xlsx" 
                    checked={exportFormat === 'xlsx'}
                    onChange={() => setExportFormat('xlsx')}
                    className="text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-surface-900 dark:text-surface-100">XLSX (Microsoft Excel)</p>
                    <p className="text-xs text-surface-500 dark:text-surface-400">Format spreadsheet standar dengan kolom yang rapi.</p>
                  </div>
                </label>
              </div>

              <Button 
                onClick={handleExport}
                isLoading={isExporting}
                disabled={!hasData || isExporting || !selectedDatasetId}
                className="w-full"
                leftIcon={DownloadCloud}
              >
                {isExporting ? 'Mempersiapkan ekspor...' : 'Ekspor Data'}
              </Button>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full flex flex-col">
            <div className="p-5 border-b border-surface-100 dark:border-surface-700 flex justify-between items-center">
              <h3 className="font-semibold text-surface-900 dark:text-surface-100 flex items-center gap-2">
                <Calendar size={18} className="text-primary-600" />
                Preview Data (10 Baris Pertama)
              </h3>
            </div>
            
            <div className="flex-1 p-0 overflow-hidden">
              {isLoadingPreview ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
                </div>
              ) : !hasData ? (
                <div className="p-12">
                  <EmptyState
                    icon={Database}
                    title="Tidak Ada Data"
                    description="Dataset ini belum memiliki data operasional yang dapat diekspor."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-surface-50 text-surface-500 dark:bg-surface-800 dark:text-surface-400">
                      <tr>
                        {Object.keys(previewData.data[0] || {}).filter(k => k !== 'id' && !k.endsWith('_id')).map(key => (
                          <th key={key} className="px-4 py-3 font-medium uppercase text-xs">
                            {key.replace(/_/g, ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                      {previewData.data.map((row, idx) => (
                        <tr key={row.id || idx} className="hover:bg-surface-50 dark:hover:bg-surface-800/50">
                          {Object.entries(row).filter(([k]) => k !== 'id' && !k.endsWith('_id')).map(([key, value]) => (
                            <td key={key} className="px-4 py-3 text-surface-700 dark:text-surface-300">
                              {value === null ? '-' : String(value)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
