export interface PenggunaAdmin {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  lastLogin?: string;
  createdAt: string;
}

export type UserRole = 'super_admin' | 'admin' | 'operator' | 'viewer';

export interface LogSistem {
  id: number;
  action: string;
  module: string;
  userId: number;
  userName: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface RiwayatImport {
  id: number;
  datasetName: string;
  fileName: string;
  status: StatusImport;
  totalRows: number;
  processedRows: number;
  errorRows: number;
  startedAt: string;
  completedAt?: string;
  userId: number;
  userName: string;
}

export type StatusImport = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface StatistikIndikator {
  label: string;
  value: number | string;
  change?: number;
  changeLabel?: string;
  icon: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    currentPage: number;
    lastPage: number;
    perPage: number;
    total: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
  statusCode: number;
}

export type SortDirection = 'asc' | 'desc';

export interface QueryParams {
  page?: number;
  perPage?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: SortDirection;
  filters?: Record<string, string | number | boolean>;
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export interface SelectOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface TableColumn<T> {
  key: keyof T & string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

import type { LatLngExpression } from 'leaflet';

export interface MapViewport {
  center: LatLngExpression;
  zoom: number;
}

export interface MapLayer {
  id: string;
  name: string;
  type: 'base' | 'overlay' | 'vector' | 'heatmap' | 'choropleth';
  visible: boolean;
  opacity: number;
  url?: string;
  attribution?: string;
  zIndex?: number;
}

export interface MapLegendItem {
  label: string;
  color: string;
  value?: string | number;
  icon?: string;
}

export interface MapLegendGroup {
  title: string;
  items: MapLegendItem[];
}

export interface MapCoordinate {
  lat: number;
  lng: number;
}

export interface MapFeatureProperties {
  id: string | number;
  name: string;
  type: string;
  [key: string]: unknown;
}

export interface MapPopupData {
  title: string;
  properties: Record<string, string | number>;
  coordinates: MapCoordinate;
}

export interface MapFilterOption {
  id: string;
  label: string;
  field: string;
  type: 'select' | 'range' | 'checkbox';
  options?: Array<{ label: string; value: string }>;
}


export type MapNavLevel = 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa';

export interface MapNavigationState {
  level: MapNavLevel;
  activeKabCode?: string;
  activeKecCode?: string;
  activeDesaCode?: string;
  activeName?: string;
}

export interface WilayahKabupaten {
  kode_kabupaten: string;
  kode_kab?: string;
  kode?: string;
  nama: string;
  nama_kab?: string;
  luas_wilayah?: number;
  jumlah_penduduk?: number;
  jumlah_kecamatan?: number;
  jumlah_desa?: number;
}

export interface WilayahKecamatan {
  kode_kecamatan: string;
  kode_kec?: string;
  kode?: string;
  kode_kabupaten: string;
  kode_kab?: string;
  nama: string;
  nama_kec?: string;
  luas_wilayah?: number;
  jumlah_penduduk?: number;
  jumlah_desa?: number;
}

export interface AtributDesa {
  kode_desa: string;
  kode?: string;
  kode_kecamatan: string;
  kode_kec?: string;
  kode_kabupaten: string;
  kode_kab?: string;
  nama: string;
  nama_desa?: string;
  klasifikasi_prodeskel?: 'Swadaya' | 'Swakarya' | 'Swasembada';
  luas_wilayah?: number;
  jumlah_penduduk?: number;
  jumlah_kk?: number;
  indeks_pembangunan?: number;
}

export interface WilayahProperties {
  reference: {
    kode: string;
    nama: string;
    level: string;
  };
  hierarchy: {
    kode_kabupaten: string;
    nama_kabupaten: string;
    kode_kecamatan: string | null;
    nama_kecamatan: string | null;
  };
  bentang: {
    matched: boolean;
    id: string | null;
    kode: string | null;
    nama: string | null;
    status: string | null;
  };
  [key: string]: unknown;
}

export interface WilayahFeature {
  type: 'Feature';
  id?: string | number;
  geometry: {
    type: string;
    coordinates: unknown[];
  };
  properties: WilayahProperties;
}


export type GeoJsonStyleType = 'kabupaten' | 'kecamatan' | 'desa' | 'tematik-kesehatan' | 'tematik-kependudukan' | 'tematik-produksi' | 'tematik-umum' | 'batas';

export interface TematikKesehatanItem {
  jenis_tenaga_medis: string;
  status: string;
  jumlah_personil: number;
}

export interface TematikAirBersihItem {
  jenis_sumber_air: string;
  jumlah_unit: number;
  kondisi: string;
}

export interface TematikSanitasiItem {
  jamban_leher_angsa: number;
  jamban_non_leher_angsa: number;
}

export interface TematikKependudukanPendudukKK {
  total_penduduk: number;
  laki_laki?: number;
  perempuan?: number;
  jumlah_kk?: number;
  total_kk?: number;
}

export interface TematikKependudukanKesejahteraan {
  keluarga_sejahtera?: number;
  keluarga_prasejahtera?: number;
  ks_1?: number;
  ks_2?: number;
  ks_3?: number;
  ks_3_plus?: number;
  pra_ks?: number;
  total_kk?: number;
}

export interface TematikKependudukanMataPencaharian {
  sektor_pekerjaan: string;
  pria?: number;
  wanita?: number;
  total?: number;
}

export interface TematikKependudukanTenagaKerja {
  kategori_kerja: string;
  pria?: number;
  wanita?: number;
  total?: number;
}

export interface TematikKependudukanPendidikan {
  jenjang?: string;
  jenjang_pendidikan?: string;
  kategori?: string;
  status_jenjang?: string;
  pria?: number;
  wanita?: number;
  total?: number;
}

export interface TematikProduksiItem {
  nama_tanaman?: string;
  nama_komoditas?: string;
  luas_lahan?: number;
  luas?: number;
  hasil_panen?: number;
  hasil?: number;
}

export interface TematikCategory {
  id: string;
  label: string;
  icon: string;
  submenu: TematikSubmenuItem[];
}

export interface TematikSubmenuItem {
  id: string;
  label: string;
  icon: string;
  action: string;
  externalUrl?: string;
}


export interface CanonicalIndicator {
  indicator_key: string;
  indicator_label: string;
  indicator_origin: 'source' | 'derived';
  unit: string;
  data_type: string;
  aggregation_semantics: string;
  visualization_roles?: string[];
  is_raw_source?: boolean;
  is_map_indicator?: boolean;
}

export interface CanonicalAttribute {
  attribute_key: string;
  attribute_label: string;
  attribute_type: string;
  canonical_field?: string;
  data_type?: string;
  unit?: string | null;
  role?: string;
}

export interface CanonicalAvailabilityResponse {
  status: string;
  active_publication_run_id: string;
  level: string;
  kode: string;
  availability: Record<string, { has_data: boolean; row_count: number }>;
}

export interface CanonicalDataset {
  dataset_key: string;
  display_name: string;
  canonical_domain: string;
  presentation_category: 'SOSIAL' | 'KESEHATAN' | 'PENDIDIKAN' | 'EKONOMI' | 'PRASARANA' | 'PEMDES';
  presentation_order: number;
  structure_type: string;
  temporal_type: string;
  temporal_field: string;
  period_options?: string[];
  grain: string;
  canonical_target_table: string;
  natural_key: string[];
  logical_series_components: string[];
  dimension_fields: string[];
  filterable_dimension_fields?: string[];
  dimension_labels?: Record<string, string>;
  dimension_options?: Record<string, string[]>;
  indicators: CanonicalIndicator[];
  attributes: CanonicalAttribute[];
  canonical_fact_rows: number;
  candidate_rows: number;
  duplicate_rows_collapsed: number;
}

export interface CanonicalDatasetsResponse {
  status: string;
  active_publication_run_id: string;
  total_datasets: number;
  presentation_categories: Record<string, string> | Array<'SOSIAL' | 'KESEHATAN' | 'PENDIDIKAN' | 'EKONOMI' | 'PRASARANA' | 'PEMDES'>;
  datasets: CanonicalDataset[];
}

export interface CanonicalWebGisCoverage {
  level: string;
  kode: string;
  nama: string;
  scope_village_count: number;
  observed_village_count: number;
  coverage_percentage: number;
  is_complete_coverage: boolean;
  administrative_area_km2?: number | null;
}

export interface CanonicalWebGisFeatureProperties {
  kode: string;
  nama: string;
  latitude: number | null;
  longitude: number | null;
  value: number | string | null;
  distribution: Array<{ category: string; frequency: number; percentage: number }> | null;
  unit: string;
  indicator_origin: 'source' | 'derived';
  coverage: CanonicalWebGisCoverage;
  selected_min_snapshot_date: string | null;
  selected_max_snapshot_date: string | null;
  observation_count: number;
  no_data: boolean;
}

export interface CanonicalWebGisLayerResponse {
  type: 'FeatureCollection';
  metadata: {
    dataset: string;
    dataset_name: string;
    presentation_category: string;
    indicator: string;
    indicator_label: string;
    origin: 'source' | 'derived';
    unit: string;
    temporal_mode: string;
    as_of: string | null;
    snapshot_date: string | null;
    dimensions: Record<string, string>;
    active_publication_run: string;
    level: 'kabupaten' | 'kecamatan' | 'desa';
    parent_code: string | null;
    feature_count: number;
  };
  features: Array<{
    type: 'Feature';
    id: string;
    geometry: {
      type: string;
      coordinates: any[];
    };
    properties: CanonicalWebGisFeatureProperties;
  }>;
}

export interface CanonicalQueryDataResponse {
  status: string;
  metadata: {
    dataset_key: string;
    dataset_name: string;
    presentation_category: string;
    indicator_key: string;
    indicator_label: string;
    indicator_origin: 'source' | 'derived';
    unit: string;
    data_type: string;
    active_publication_run_id: string;
    grain: string;
  };
  geography: {
    level: string;
    kode: string;
    nama: string;
    hierarchy?: any;
    scope_village_count: number;
    observed_village_count?: number;
    coverage_percentage?: number;
    is_complete_coverage?: boolean;
    administrative_area_km2?: number | null;
  };
  temporal: {
    temporal_mode?: string;
    selected_min_snapshot_date?: string | null;
    selected_max_snapshot_date?: string | null;
    observation_count?: number;
  };
  data: {
    value?: number | string | null;
    is_scalar?: boolean;
    is_empty?: boolean;
    is_distribution?: boolean;
    is_grouped?: boolean;
    aggregation_method?: string;
    observation_count?: number;
    distribution?: Array<{ category: string; frequency: number; percentage: number }>;
    grouped_by?: string[];
    breakdown?: Array<{
      dimensions: Record<string, string>;
      value?: number | null;
      distribution?: Array<{ category: string; frequency: number; percentage: number }>;
      observation_count: number;
    }>;
    points?: Array<{
      snapshot_date: string;
      value: number | string | null;
      observation_count: number;
      observed_village_count: number;
      scope_village_count: number;
      coverage_percentage: number;
    }>;
  };
}

export interface CanonicalDesaIndicatorRow {
  indicator_key: string;
  indicator_label: string;
  indicator_origin: 'source' | 'derived';
  unit: string;
  data_type: string;
  value: number | string | null;
  is_scalar?: boolean;
  distribution?: Array<{ category: string; frequency: number; percentage: number }> | null;
  observation_count: number;
  snapshot_date: string | null;
}

export interface CanonicalDesaProfileData {
  desa_kode: string;
  desa_nama: string;
  hierarchy?: any;
  administrative_area_km2?: number | null;
  indicators: CanonicalDesaIndicatorRow[];
  dimension_breakdown: Array<{
    dimensions: Record<string, string>;
    label: string;
    value?: number | null;
    distribution?: Array<{ category: string; frequency: number; percentage: number }>;
    observation_count: number;
  }>;
  timeseries_points: Array<{
    snapshot_date: string;
    value: number | null;
    observation_count: number;
  }>;
}


export interface CanonicalChildCounts {
  kabupaten_count?: number;
  kecamatan_count?: number;
  desa_count?: number;
}

export interface CanonicalGeographySummary {
  level: 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa';
  kode: string;
  id?: string | null;
  nama: string;
  tipe?: string | null;
  hierarchy: {
    provinsi_kode: string | null;
    provinsi_nama: string | null;
    kabupaten_kode: string | null;
    kabupaten_nama: string | null;
    kecamatan_kode: string | null;
    kecamatan_nama: string | null;
    desa_kode: string | null;
    desa_nama: string | null;
  };
  scope_village_count: number;
  child_counts: CanonicalChildCounts;
  administrative_area_km2: number;
}

export interface CanonicalSummaryMetric {
  summary_key: string;
  label: string;
  category: string;
  dataset_key: string;
  indicator_key: string;
  unit: string;
  value: number | null;
  temporal?: {
    mode: string;
    selected_min_snapshot_date: string | null;
    selected_max_snapshot_date: string | null;
    observation_count: number;
  };
  coverage?: {
    scope_village_count: number;
    observed_village_count: number;
    coverage_percentage: number;
    is_complete: boolean;
  };
  error?: string;
}

export interface CanonicalRegionSummaryResponse {
  geography: CanonicalGeographySummary;
  metrics: Record<string, CanonicalSummaryMetric>;
}

export interface CanonicalDashboardCard {
  card_key: string;
  label: string;
  source_type: 'master' | 'canonical';
  value: number | null;
  unit: string;
  origin?: string;
  category?: string;
  dataset_key?: string;
  indicator_key?: string;
  temporal?: {
    mode: string;
    selected_min_snapshot_date: string | null;
    selected_max_snapshot_date: string | null;
    observation_count: number;
  };
  coverage?: {
    scope_village_count: number;
    observed_village_count: number;
    coverage_percentage: number;
    is_complete: boolean;
  };
}

export interface CanonicalRegionalDemographyItem {
  kode: string;
  nama: string;
  short_name: string;
  tipe: 'Kabupaten' | 'Kota';
  value: number | null;
  unit: string;
  coverage?: any;
}

export interface CanonicalGenderCompositionItem {
  label: string;
  indicator_key: string;
  value: number;
  unit: string;
  percentage: number;
}

export interface CanonicalDimensionChartItem {
  dimension_key: string;
  dimension_value: string;
  label: string;
  value: number;
  unit: string;
}

export interface CanonicalTimeseriesPoint {
  snapshot_date: string;
  value: number | null;
  observation_count: number;
  observed_village_count?: number;
  scope_village_count?: number;
  coverage_percentage: number;
}

export interface CanonicalDashboardCharts {
  demografi_regional?: {
    chart_key: string;
    title: string;
    dataset_key: string;
    indicator_key: string;
    unit: string;
    items: CanonicalRegionalDemographyItem[];
  };
  gender_composition: {
    chart_key: string;
    title: string;
    dataset_key: string;
    indicators: string[];
    unit: string;
    items: CanonicalGenderCompositionItem[];
    total: number;
  };
  pendidikan_jenjang: {
    chart_key: string;
    title: string;
    dataset_key: string;
    indicator_key: string;
    dimension_key: string;
    unit: string;
    items: CanonicalDimensionChartItem[];
  };
  kesehatan_tenaga: {
    chart_key: string;
    title: string;
    dataset_key: string;
    indicator_key: string;
    dimension_key: string;
    unit: string;
    items: CanonicalDimensionChartItem[];
  };
  demografi_timeseries: {
    chart_key: string;
    title: string;
    dataset_key: string;
    indicator_key: string;
    unit: string;
    temporal_mode: string;
    points: CanonicalTimeseriesPoint[];
  };
}

export interface CanonicalDashboardResponse {
  status: string;
  metadata: {
    active_publication_run_id: string;
    content_fingerprint: string;
    generated_at: string;
  };
  geography: CanonicalGeographySummary;
  temporal: {
    mode: string;
    selected_min_snapshot_date: string | null;
    selected_max_snapshot_date: string | null;
    observation_count: number;
  };
  coverage: {
    scope_village_count: number;
    observed_village_count: number;
    coverage_percentage: number;
    is_complete: boolean;
  };
  cards: Record<string, CanonicalDashboardCard>;
  charts: CanonicalDashboardCharts;
}


