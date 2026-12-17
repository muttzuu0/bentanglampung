import { api } from './client';

export interface BackendResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface DashboardKpi {
  total_kabupaten: number;
  total_kecamatan: number;
  total_desa: number;
  dataset_total: number;
  dataset_ready: number;
  dataset_blocked: number;
  total_fact_rows?: number;
  total_indicators?: number;
  submission_ready: number;
  submission_approved: number;
  submission_rejected: number;
  unread_contacts?: number;
  total_contacts?: number;
  total_audit_logs: number;
}

export interface DashboardChartData {
  day: string;
  date?: string;
  value: number;
}

export interface DashboardActivity {
  id: string | number;
  event: string;
  target_type: string;
  created_at: string;
  user?: { nama_lengkap: string; username?: string };
}

export interface DashboardSubmission {
  id: string | number;
  dataset_identifier: string;
  status: string;
  submitted_at: string;
}

export interface DashboardContact {
  id: number;
  name: string;
  email: string;
  subject?: string | null;
  status: string;
  created_at: string;
}

export interface DashboardResponse {
  active_publication_run_id?: string | null;
  kpi: DashboardKpi;
  chart_data: DashboardChartData[];
  recent_activities: DashboardActivity[];
  recent_submissions: DashboardSubmission[];
  recent_contacts?: DashboardContact[];
}

export const dashboardService = {
  getDashboard: async () => api.get<DashboardResponse>('/admin/dashboard'),
  getTotalDesa: async () => api.get<BackendResponse<PaginatedData<any>>>('/master/desa', { params: { limit: 1 } }),
  getTotalPendudukKK: async () => api.get<BackendResponse<PaginatedData<any>>>('/operasional/statistik_penduduk', { params: { limit: 1 } }),
  getTotalMataPencaharian: async () => api.get<BackendResponse<PaginatedData<any>>>('/operasional/mata_pencaharian', { params: { limit: 1 } }),
  getTotalProduksi: async () => api.get<BackendResponse<PaginatedData<any>>>('/operasional/produksi', { params: { limit: 1 } }),
};
