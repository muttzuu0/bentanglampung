import { api } from './client';

export interface ExportDataset {
  id: string;
  name: string;
  table: string;
}

export interface PreviewResponse {
  total: number;
  data: Record<string, any>[];
}

export const exportService = {
  getDatasets: async (): Promise<ExportDataset[]> => {
    return api.get('/admin/export/datasets');
  },

  getPreview: async (datasetId: string, filters: Record<string, any> = {}): Promise<PreviewResponse> => {
    return api.get(`/admin/export/${datasetId}/preview`, { params: filters });
  },

  downloadExport: (datasetId: string, format: 'csv' | 'xlsx', filters: Record<string, any> = {}) => {
    const query = new URLSearchParams({
      format,
      ...filters,
    });
    
    
    return api.get(`/admin/export/${datasetId}?${query.toString()}`, {
      responseType: 'blob'
    }).then((response: any) => {
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${datasetId.toLowerCase()}_export.${format}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    });
  }
};
