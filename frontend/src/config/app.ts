

import { env } from './env';

export const appConfig = {
  name: env.APP_NAME,
  description: env.APP_DESCRIPTION,
  version: env.APP_VERSION,
  fullName: 'Basis Data, Eksplorasi, Navigasi, dan Analitik Terpadu Geospasial Lampung',
  organization: 'Pemerintah Provinsi Lampung',
  year: new Date().getFullYear(),
} as const;

export const mapConfig = {
  tileUrl: env.MAP_TILE_URL,
  tileAttribution: env.MAP_TILE_ATTRIBUTION,
  defaultCenter: [env.MAP_DEFAULT_CENTER_LAT, env.MAP_DEFAULT_CENTER_LNG] as [number, number],
  defaultZoom: env.MAP_DEFAULT_ZOOM,
  minZoom: env.MAP_MIN_ZOOM,
  maxZoom: env.MAP_MAX_ZOOM,
} as const;

export const apiConfig = {
  baseUrl: env.API_BASE_URL,
  timeout: env.API_TIMEOUT,
} as const;
