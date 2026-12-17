

export const MAP_LAYER_TYPES = {
  BASE: 'base',
  OVERLAY: 'overlay',
  VECTOR: 'vector',
  HEATMAP: 'heatmap',
  CHOROPLETH: 'choropleth',
} as const;

export const MAP_FEATURE_TYPES = {
  PROVINCE: 'province',
  REGENCY: 'regency',
  DISTRICT: 'district',
  VILLAGE: 'village',
  POINT: 'point',
} as const;

export type MapLayerType = (typeof MAP_LAYER_TYPES)[keyof typeof MAP_LAYER_TYPES];
export type MapFeatureType = (typeof MAP_FEATURE_TYPES)[keyof typeof MAP_FEATURE_TYPES];
