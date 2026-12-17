interface AppEnv {
  readonly APP_NAME: string;
  readonly APP_DESCRIPTION: string;
  readonly APP_VERSION: string;
  readonly API_BASE_URL: string;
  readonly API_TIMEOUT: number;
  readonly MAP_TILE_URL: string;
  readonly MAP_TILE_ATTRIBUTION: string;
  readonly MAP_DEFAULT_CENTER_LAT: number;
  readonly MAP_DEFAULT_CENTER_LNG: number;
  readonly MAP_DEFAULT_ZOOM: number;
  readonly MAP_MIN_ZOOM: number;
  readonly MAP_MAX_ZOOM: number;
  readonly WEBGIS_CANONICAL_ENABLED: boolean;
  readonly PETA_WILAYAH_CANONICAL_ENABLED: boolean;
  readonly DASHBOARD_CANONICAL_ENABLED: boolean;
}

function getEnvString(key: string, fallback: string): string {
  return (import.meta.env[key] as string | undefined) ?? fallback;
}

function getEnvNumber(key: string, fallback: number): number {
  const value = import.meta.env[key] as string | undefined;
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function getEnvBoolean(key: string, fallback: boolean): boolean {
  const value = import.meta.env[key] as string | undefined;
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true' || value === '1';
}

export const env: AppEnv = {
  APP_NAME: getEnvString('VITE_APP_NAME', 'BENTANG Lampung'),
  APP_DESCRIPTION: getEnvString(
    'VITE_APP_DESCRIPTION',
    'Basis Data, Eksplorasi, Navigasi, dan Analitik Terpadu Geospasial Lampung',
  ),
  APP_VERSION: getEnvString('VITE_APP_VERSION', '1.0.0'),
  API_BASE_URL: getEnvString('VITE_API_BASE_URL', '/api/v1'),
  API_TIMEOUT: getEnvNumber('VITE_API_TIMEOUT', 30_000),
  MAP_TILE_URL: getEnvString(
    'VITE_MAP_TILE_URL',
    'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
  ),
  MAP_TILE_ATTRIBUTION: getEnvString(
    'VITE_MAP_TILE_ATTRIBUTION',
    '&copy; OpenStreetMap contributors',
  ),
  MAP_DEFAULT_CENTER_LAT: getEnvNumber('VITE_MAP_DEFAULT_CENTER_LAT', -4.85),
  MAP_DEFAULT_CENTER_LNG: getEnvNumber('VITE_MAP_DEFAULT_CENTER_LNG', 105.0),
  MAP_DEFAULT_ZOOM: getEnvNumber('VITE_MAP_DEFAULT_ZOOM', 9),
  MAP_MIN_ZOOM: getEnvNumber('VITE_MAP_MIN_ZOOM', 5),
  MAP_MAX_ZOOM: getEnvNumber('VITE_MAP_MAX_ZOOM', 18),
  WEBGIS_CANONICAL_ENABLED: getEnvBoolean('VITE_WEBGIS_CANONICAL_ENABLED', true),
  PETA_WILAYAH_CANONICAL_ENABLED: import.meta.env.VITE_PETA_WILAYAH_CANONICAL_ENABLED === 'true',
  DASHBOARD_CANONICAL_ENABLED: import.meta.env.VITE_DASHBOARD_CANONICAL_ENABLED === 'true',
} as const;
