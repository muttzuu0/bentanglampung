import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type {
  AtributDesa,
  WilayahFeature,
  CanonicalDataset,
  CanonicalDatasetsResponse,
  CanonicalAvailabilityResponse,
  CanonicalWebGisLayerResponse,
  CanonicalRegionSummaryResponse,
  CanonicalDashboardResponse,
  CanonicalQueryDataResponse,
  CanonicalDesaProfileData,
  CanonicalDesaIndicatorRow,
} from '@/types';
import { getVisibleWebGisIndicators } from '@/config/prodeskelTaxonomy';

export interface GeoJsonCollection<P = unknown> {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    id?: string | number;
    geometry: {
      type: string;
      coordinates: unknown[];
    };
    properties: P;
  }>;
}

const EMPTY_COLLECTION: GeoJsonCollection<any> = Object.freeze({
  type: 'FeatureCollection',
  features: [],
}) as GeoJsonCollection<any>;


export const mapService = {
  getProvinsiGeoJson: async (): Promise<GeoJsonCollection<any>> => {
    const data = await api.get<GeoJsonCollection<any>>(`/public/gis/provinsi`);
    return data && (data as any).features ? data : EMPTY_COLLECTION;
  },

  getKabupatenGeoJson: async (): Promise<GeoJsonCollection<any>> => {
    const data = await api.get<GeoJsonCollection<any>>(`/public/gis/kabupaten`);
    return data && (data as any).features ? data : EMPTY_COLLECTION;
  },

  getKecamatanGeoJson: async (kodeKabupaten?: string): Promise<GeoJsonCollection<any>> => {
    const data = await api.get<GeoJsonCollection<any>>(`/public/gis/kecamatan`, {
      params: kodeKabupaten ? { kode_kabupaten: kodeKabupaten, _display: 'v2' } : { _display: 'v2' },
    });
    return data && (data as any).features ? data : EMPTY_COLLECTION;
  },

  getDesaGeoJson: async (kode?: string, type: 'kabupaten' | 'kecamatan' = 'kecamatan'): Promise<GeoJsonCollection<AtributDesa>> => {
    const data = await api.get<GeoJsonCollection<AtributDesa>>(`/public/gis/desa`, {
      params: kode ? { [`kode_${type}`]: kode } : {}
    });
    return data && (data as any).features ? data : EMPTY_COLLECTION as GeoJsonCollection<AtributDesa>;
  },

  getTematikData: async (endpoint: string, kode: string, type: 'kabupaten' | 'kecamatan' = 'kecamatan'): Promise<GeoJsonCollection> => {
    const data = await api.get<GeoJsonCollection>(`/public/gis/tematik/${endpoint}`, {
      params: kode ? { [`kode_${type}`]: kode } : {}
    });
    return data && (data as any).features ? data : EMPTY_COLLECTION;
  },

  getCanonicalDatasets: async (): Promise<CanonicalDatasetsResponse> => {
    return await api.get<CanonicalDatasetsResponse>('/public/canonical/datasets');
  },

  getCanonicalAvailability: async (
    level: string = 'provinsi',
    kode: string = '18'
  ): Promise<CanonicalAvailabilityResponse> => {
    return await api.get<CanonicalAvailabilityResponse>('/public/canonical/availability', {
      params: { level, kode },
    });
  },

  getCanonicalWebGisLayer: async (params: {
    dataset: string;
    indicator: string;
    level?: string;
    parent_code?: string;
    temporal_mode?: string;
    as_of?: string;
    snapshot_date?: string;
    dimensions?: Record<string, string>;
  }): Promise<CanonicalWebGisLayerResponse> => {
    return await api.get<CanonicalWebGisLayerResponse>('/public/canonical/webgis/layer', {
      params,
    });
  },

  getCanonicalData: async (
    datasetKey: string,
    params: {
      indicator?: string;
      level?: string;
      kode?: string;
      temporal_mode?: string;
      as_of?: string;
      snapshot_date?: string;
      dimensions?: Record<string, string>;
      group_by_dimensions?: boolean;
    }
  ): Promise<CanonicalQueryDataResponse> => {
    return await api.get<CanonicalQueryDataResponse>(`/public/canonical/data/${datasetKey}`, {
      params,
    });
  },

  getCanonicalTimeseries: async (
    datasetKey: string,
    params: {
      indicator?: string;
      level?: string;
      kode?: string;
      dimensions?: Record<string, string>;
    }
  ): Promise<CanonicalQueryDataResponse> => {
    return await api.get<CanonicalQueryDataResponse>(`/public/canonical/timeseries/${datasetKey}`, {
      params,
    });
  },

  getCanonicalRegionSummary: async (
    level: string,
    kode?: string,
    params?: { temporal_mode?: string; as_of?: string }
  ): Promise<CanonicalRegionSummaryResponse> => {
    const targetKode = kode || '18';
    return await api.get<CanonicalRegionSummaryResponse>(
      `/public/canonical/wilayah/${level}/${targetKode}/summary`,
      { params }
    );
  },

  getCanonicalDashboard: async (
    level: string = 'provinsi',
    kode?: string,
    params?: { temporal_mode?: string; as_of?: string }
  ): Promise<CanonicalDashboardResponse> => {
    const targetKode = kode || '18';
    return await api.get<CanonicalDashboardResponse>(
      `/public/canonical/dashboard`,
      { params: { level, kode: targetKode, ...params } }
    );
  },

  searchWilayah: async (query: string): Promise<WilayahFeature[]> => {
    if (!query || query.trim().length < 2) return [];
    try {
      const response = await api.get<WilayahFeature[]>(`/public/gis/search?q=${encodeURIComponent(query)}`);
      return Array.isArray(response) ? response : [];
    } catch (e) {
      console.error('Search failed, returning empty:', e);
      return [];
    }
  },
} as const;

export const QUERY_KEYS = {
  KABUPATEN: ['master', 'kabupaten'] as const,
  KECAMATAN: (kodeKab?: string) => ['master', 'kecamatan', kodeKab] as const,
  DESA: (kodeKec?: string) => ['master', 'desa', kodeKec] as const,
  PROVINSI_GEOJSON: ['map', 'provinsi'] as const,
  KABUPATEN_GEOJSON: ['map', 'kabupaten'] as const,
  KECAMATAN_GEOJSON: (kodeKab?: string) => ['map', 'kecamatan', kodeKab] as const,
  DESA_GEOJSON: (kode?: string, type?: string) => ['map', 'desa', kode, type] as const,
  TEMATIK: (endpoint: string, kode: string, type: string) => ['map', 'tematik', endpoint, kode, type] as const,
  CANONICAL_DATASETS: ['canonical', 'datasets'] as const,
  CANONICAL_AVAILABILITY: (level: string, kode: string) => ['canonical', 'availability', level, kode] as const,
  CANONICAL_WEBGIS_LAYER: (params: Record<string, any>) => ['canonical', 'webgis', 'layer', params] as const,
  CANONICAL_DESA_DETAIL: (
    datasetKey: string,
    desaCode: string,
    indicatorKey: string,
    dimensions: Record<string, string>
  ) => ['canonical', 'desa-detail', datasetKey, desaCode, indicatorKey, dimensions] as const,
  CANONICAL_SUMMARY: (level: string, kode?: string, temporalMode?: string) =>
    ['canonical', 'summary', level, kode || '18', temporalMode || 'latest'] as const,
  CANONICAL_DASHBOARD: (level: string, kode?: string, temporalMode?: string) =>
    ['canonical', 'dashboard', level, kode || '18', temporalMode || 'latest'] as const,
  SEARCH_WILAYAH: (query: string) => ['map', 'search', query] as const,
} as const;

export function useMasterKabupaten() {
  return useQuery({
    queryKey: QUERY_KEYS.KABUPATEN,
    queryFn: async () => {
      const res = await api.get('/master/kabupaten');
      return (res as any).data || res;
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useMasterKecamatan(kodeKabupaten?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.KECAMATAN(kodeKabupaten),
    queryFn: async () => {
      const params = kodeKabupaten ? { kode_kabupaten: kodeKabupaten } : undefined;
      const res = await api.get('/master/kecamatan', { params });
      return (res as any).data || res;
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useMasterDesa(kodeKecamatan?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.DESA(kodeKecamatan),
    queryFn: async () => {
      const params = kodeKecamatan ? { kode_kecamatan: kodeKecamatan } : undefined;
      const res = await api.get('/master/desa', { params });
      return (res as any).data || res;
    },
    staleTime: 1000 * 60 * 60,
  });
}

export function useKabupatenLayer() {
  return useQuery({
    queryKey: QUERY_KEYS.KABUPATEN_GEOJSON,
    queryFn: () => mapService.getKabupatenGeoJson(),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
    placeholderData: EMPTY_COLLECTION,
  });
}

export function useProvinsiLayer() {
  return useQuery({
    queryKey: QUERY_KEYS.PROVINSI_GEOJSON,
    queryFn: () => mapService.getProvinsiGeoJson(),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
    placeholderData: EMPTY_COLLECTION,
  });
}

export function useKecamatanLayer(kodeKabupaten?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.KECAMATAN_GEOJSON(kodeKabupaten),
    queryFn: () => mapService.getKecamatanGeoJson(kodeKabupaten),
    enabled: Boolean(kodeKabupaten),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
    placeholderData: EMPTY_COLLECTION,
  });
}

export function useDesaLayer(kode?: string, type: 'kabupaten' | 'kecamatan' = 'kecamatan') {
  return useQuery({
    queryKey: QUERY_KEYS.DESA_GEOJSON(kode, type),
    queryFn: () => mapService.getDesaGeoJson(kode, type),
    enabled: Boolean(kode),
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
    refetchOnWindowFocus: false,
    placeholderData: EMPTY_COLLECTION as GeoJsonCollection<AtributDesa>,
  });
}

export function useTematikData(endpoint: string, kode?: string, type: 'kabupaten' | 'kecamatan' = 'kecamatan') {
  return useQuery({
    queryKey: QUERY_KEYS.TEMATIK(endpoint, kode || '', type),
    queryFn: () => mapService.getTematikData(endpoint, kode!, type),
    enabled: Boolean(kode && endpoint),
    staleTime: 1000 * 60 * 10,
    placeholderData: EMPTY_COLLECTION,
  });
}

export function useSearchWilayah(query: string) {
  return useQuery({
    queryKey: QUERY_KEYS.SEARCH_WILAYAH(query),
    queryFn: () => mapService.searchWilayah(query),
    enabled: Boolean(query && query.trim().length >= 2),
    staleTime: 1000 * 60 * 5,
  });
}

export function useCanonicalDatasets() {
  return useQuery({
    queryKey: QUERY_KEYS.CANONICAL_DATASETS,
    queryFn: () => mapService.getCanonicalDatasets(),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
  });
}

export function useCanonicalAvailability(level: string, kode: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.CANONICAL_AVAILABILITY(level, kode),
    queryFn: () => mapService.getCanonicalAvailability(level, kode),
    enabled: enabled && Boolean(level) && Boolean(kode),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
  });
}

export function useCanonicalWebGisLayer(params: {
  dataset: string;
  indicator: string;
  level?: string;
  parent_code?: string;
  temporal_mode?: string;
  as_of?: string;
  snapshot_date?: string;
  dimensions?: Record<string, string>;
  enabled?: boolean;
}) {
  const { enabled = true, ...queryParams } = params;
  return useQuery({
    queryKey: QUERY_KEYS.CANONICAL_WEBGIS_LAYER(queryParams),
    queryFn: () => mapService.getCanonicalWebGisLayer(queryParams),
    enabled: enabled && Boolean(queryParams.dataset && queryParams.indicator),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });
}

export function useCanonicalDesaDatasetDetail(params: {
  dataset: CanonicalDataset | null;
  desaCode: string;
  activeIndicatorKey: string;
  dimensions?: Record<string, string>;
  enabled?: boolean;
}) {
  const { dataset, desaCode, activeIndicatorKey, dimensions = {}, enabled = true } = params;
  const datasetKey = dataset?.dataset_key || '';

  return useQuery<CanonicalDesaProfileData>({
    queryKey: QUERY_KEYS.CANONICAL_DESA_DETAIL(datasetKey, desaCode, activeIndicatorKey, dimensions),
    enabled: enabled && Boolean(dataset && datasetKey && desaCode),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (!dataset || !desaCode) {
        return {
          desa_kode: desaCode,
          desa_nama: desaCode,
          indicators: [],
          dimension_breakdown: [],
          timeseries_points: [],
        };
      }

      const indicatorDefs = getVisibleWebGisIndicators(dataset);
      const indicatorRows: CanonicalDesaIndicatorRow[] = [];
      let desaNama = desaCode;
      let hierarchy: any = null;
      let areaKm2: number | null = null;

      for (let i = 0; i < indicatorDefs.length; i += 4) {
        const chunk = indicatorDefs.slice(i, i + 4);
        const settled = await Promise.allSettled(
          chunk.map(ind =>
            mapService.getCanonicalData(dataset.dataset_key, {
              indicator: ind.indicator_key,
              level: 'desa',
              kode: desaCode,
              dimensions,
            })
          )
        );

        settled.forEach((res, idx) => {
          const ind = chunk[idx]!;
          if (res.status === 'fulfilled' && res.value) {
            const payload = res.value;
            if (payload.geography?.nama) desaNama = payload.geography.nama;
            if (payload.geography?.hierarchy) hierarchy = payload.geography.hierarchy;
            if (payload.geography?.administrative_area_km2 !== undefined) {
              areaKm2 = payload.geography.administrative_area_km2;
            }
            indicatorRows.push({
              indicator_key: ind.indicator_key,
              indicator_label: ind.indicator_label,
              indicator_origin: ind.indicator_origin,
              unit: payload.metadata?.unit ?? ind.unit ?? '',
              data_type: payload.metadata?.data_type ?? ind.data_type ?? 'integer',
              value: payload.data?.value ?? null,
              is_scalar: payload.data?.is_scalar,
              distribution: Array.isArray(payload.data?.distribution) ? payload.data.distribution : null,
              observation_count: payload.temporal?.observation_count ?? payload.data?.observation_count ?? 0,
              snapshot_date: payload.temporal?.selected_max_snapshot_date ?? null,
            });
          } else {
            indicatorRows.push({
              indicator_key: ind.indicator_key,
              indicator_label: ind.indicator_label,
              indicator_origin: ind.indicator_origin,
              unit: ind.unit ?? '',
              data_type: ind.data_type ?? 'integer',
              value: null,
              observation_count: 0,
              snapshot_date: null,
            });
          }
        });
      }

      const hasDimensions = (dataset.dimension_fields?.length || 0) > 0;
      const hasMultiPeriods = (dataset.period_options?.length || 0) > 1;
      const targetIndicator = activeIndicatorKey || indicatorDefs[0]?.indicator_key || '';

      const [dimRes, tsRes] = await Promise.allSettled([
        hasDimensions && targetIndicator
          ? mapService.getCanonicalData(dataset.dataset_key, {
              indicator: targetIndicator,
              level: 'desa',
              kode: desaCode,
              group_by_dimensions: true,
            })
          : Promise.resolve(null),
        hasMultiPeriods && targetIndicator
          ? mapService.getCanonicalTimeseries(dataset.dataset_key, {
              indicator: targetIndicator,
              level: 'desa',
              kode: desaCode,
              dimensions,
            })
          : Promise.resolve(null),
      ]);

      const dimensionBreakdown =
        dimRes.status === 'fulfilled' && dimRes.value?.data?.breakdown
          ? dimRes.value.data.breakdown.map((b) => ({
              dimensions: b.dimensions || {},
              label: Object.values(b.dimensions || {}).filter(Boolean).join(' · ') || 'Utama',
              value: b.value ?? null,
              distribution: b.distribution,
              observation_count: b.observation_count ?? 0,
            }))
          : [];

      const timeseriesPoints =
        tsRes.status === 'fulfilled' && Array.isArray(tsRes.value?.data?.points)
          ? tsRes.value.data.points
              .map((p) => {
                const num = p.value !== null && p.value !== undefined && Number.isFinite(Number(p.value))
                  ? Number(p.value)
                  : null;
                return {
                  snapshot_date: p.snapshot_date,
                  value: num,
                  observation_count: p.observation_count ?? 0,
                };
              })
              .filter((p) => p.value !== null)
          : [];

      return {
        desa_kode: desaCode,
        desa_nama: desaNama,
        hierarchy,
        administrative_area_km2: areaKm2,
        indicators: indicatorRows,
        dimension_breakdown: dimensionBreakdown,
        timeseries_points: timeseriesPoints,
      };
    },
  });
}

export function useCanonicalRegionSummary(
  level: string,
  kode?: string,
  options?: {
    temporalMode?: string;
    asOf?: string;
    enabled?: boolean;
  }
) {
  const temporalMode = options?.temporalMode || 'latest';
  const enabled = options?.enabled !== false && Boolean(level);

  return useQuery({
    queryKey: QUERY_KEYS.CANONICAL_SUMMARY(level, kode, temporalMode),
    queryFn: () =>
      mapService.getCanonicalRegionSummary(level, kode, {
        temporal_mode: temporalMode,
        as_of: options?.asOf,
      }),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnWindowFocus: false,
  });
}

export function useCanonicalDashboard(
  level: string = 'provinsi',
  kode?: string,
  options?: {
    temporalMode?: string;
    asOf?: string;
    enabled?: boolean;
  }
) {
  const temporalMode = options?.temporalMode || 'latest';
  const enabled = options?.enabled !== false;

  return useQuery({
    queryKey: QUERY_KEYS.CANONICAL_DASHBOARD(level, kode, temporalMode),
    queryFn: () =>
      mapService.getCanonicalDashboard(level, kode, {
        temporal_mode: temporalMode,
        as_of: options?.asOf,
      }),
    enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
    refetchOnWindowFocus: false,
  });
}


