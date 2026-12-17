import { useState } from 'react';
import { useDocumentTitle } from '@/hooks';
import { PageHeader } from '@/components/layout';
import { Upload, FileUp, CheckCircle, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardBody, Button, LoadingState } from '@/components/ui';
import { api } from '@/services/client';

export function ETLPage() {
  useDocumentTitle('ETL Pipeline & Upload Data');
  
  const [file, setFile] = useState<File | null>(null);
  const [domain, setDomain] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0] || null);
      setResult(null);
      setError(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !domain) return;

    setIsUploading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('domain', domain);

    try {
      const res = await api.post('/etl/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Data & Proses ETL"
        description="Impor dataset Prodeskel untuk memperbarui data operasional"
        icon={Upload}
        breadcrumbs={[
          { label: 'Admin', path: '/admin/dashboard' },
          { label: 'Manajemen Data' },
          { label: 'Upload Data' }
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <h3 className="font-semibold text-surface-900 dark:text-surface-100">Form Upload</h3>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Domain Data
                </label>
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-surface-300 dark:border-surface-600 rounded-lg bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100"
                >
                  <option value="" disabled>Pilih Domain...</option>
                  <option value="penduduk">Penduduk & KK</option>
                  <option value="kesehatan">Kesehatan</option>
                  <option value="infrastruktur">Infrastruktur</option>
                  <option value="kelembagaan">Kelembagaan</option>
                  <option value="produksi">Produksi</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  File Dataset (CSV/XLS/XLSX)
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-surface-300 dark:border-surface-600 border-dashed rounded-lg hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors">
                  <div className="space-y-1 text-center">
                    <FileUp className="mx-auto h-12 w-12 text-surface-400" />
                    <div className="flex text-sm text-surface-600 dark:text-surface-400">
                      <label className="relative cursor-pointer bg-transparent rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500">
                        <span>Pilih file</span>
                        <input type="file" className="sr-only" accept=".csv, .xls, .xlsx" onChange={handleFileChange} />
                      </label>
                      <p className="pl-1">atau seret ke sini</p>
                    </div>
                    <p className="text-xs text-surface-500">{file ? file.name : 'CSV, XLS, XLSX hingga 10MB'}</p>
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={!file || !domain || isUploading} className="w-full justify-center">
                {isUploading ? 'Memproses...' : 'Mulai Upload & Proses'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <h3 className="font-semibold text-surface-900 dark:text-surface-100">Status Proses ETL</h3>
          </CardHeader>
          <CardBody>
            {isUploading && (
              <LoadingState message="Backend memproses dataset. Harap tunggu..." />
            )}

            {!isUploading && !result && !error && (
              <div className="text-center py-12 text-surface-500">
                <AlertCircle className="mx-auto h-12 w-12 text-surface-300 mb-4" />
                <p>Belum ada proses yang dijalankan.</p>
              </div>
            )}

            {error && (
              <div className="bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 p-4 rounded-lg">
                <div className="flex items-center gap-3 text-error-700 dark:text-error-400 mb-2">
                  <AlertCircle size={20} />
                  <h4 className="font-semibold">Proses Gagal</h4>
                </div>
                <p className="text-sm text-error-600 dark:text-error-500 whitespace-pre-wrap">{error}</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 p-4 rounded-lg">
                  <div className="flex items-center gap-3 text-success-700 dark:text-success-400">
                    <CheckCircle size={20} />
                    <h4 className="font-semibold">Proses Selesai</h4>
                  </div>
                  <p className="text-sm text-success-600 dark:text-success-500 mt-1">{result.message}</p>
                </div>
                
                {result.output && (
                  <div className="mt-4">
                    <h5 className="text-sm font-semibold text-surface-700 dark:text-surface-300 mb-2">Output ETL</h5>
                    <pre className="bg-surface-900 text-surface-50 p-4 rounded-lg text-xs overflow-x-auto whitespace-pre-wrap font-mono">
                      {result.output}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
