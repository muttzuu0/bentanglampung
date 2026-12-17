import type { CanonicalDataset, CanonicalIndicator } from '@/types';

export type ProdeskelCategoryKey =
  | 'KEPENDUDUKAN'
  | 'KESEHATAN'
  | 'PENDIDIKAN'
  | 'PRODUKSI'
  | 'PRASARANA'
  | 'LAHAN'
  | 'SOSBUDPAR'
  | 'PEMDES';

export interface ProdeskelCategoryMeta {
  key: ProdeskelCategoryKey;
  title: string;
  shortTitle: string;
  defaultColor: string;
}

export const PRODESKEL_CATEGORIES: ProdeskelCategoryMeta[] = [
  {
    key: 'KEPENDUDUKAN',
    title: 'Kependudukan & Kesejahteraan',
    shortTitle: 'PENDUDUK',
    defaultColor: 'blue',
  },
  {
    key: 'KESEHATAN',
    title: 'Kesehatan & Sanitasi',
    shortTitle: 'KESEHATAN',
    defaultColor: 'emerald',
  },
  {
    key: 'PENDIDIKAN',
    title: 'Pendidikan',
    shortTitle: 'PENDIDIKAN',
    defaultColor: 'indigo',
  },
  {
    key: 'PRODUKSI',
    title: 'Produksi & Ekonomi',
    shortTitle: 'PRODUKSI',
    defaultColor: 'amber',
  },
  {
    key: 'PRASARANA',
    title: 'Prasarana Wilayah',
    shortTitle: 'PRASARANA',
    defaultColor: 'teal',
  },
  {
    key: 'LAHAN',
    title: 'Tata Guna Lahan & Hutan',
    shortTitle: 'LAHAN',
    defaultColor: 'lime',
  },
  {
    key: 'SOSBUDPAR',
    title: 'Sosial, Budaya & Pariwisata',
    shortTitle: 'SOSBUDPAR',
    defaultColor: 'rose',
  },
  {
    key: 'PEMDES',
    title: 'Pemerintahan & Kelembagaan',
    shortTitle: 'PEMDES',
    defaultColor: 'purple',
  },
];

export const PRODESKEL_CATEGORY_MAP: Record<ProdeskelCategoryKey, ProdeskelCategoryMeta> =
  PRODESKEL_CATEGORIES.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
  }, {} as Record<ProdeskelCategoryKey, ProdeskelCategoryMeta>);

const DATASET_CATEGORY_OVERRIDES: Record<string, ProdeskelCategoryKey> = {
  kependudukan_penduduk_kk: 'KEPENDUDUKAN',
  kependudukan_kesejahteraan: 'KEPENDUDUKAN',
  kependudukan_mata_pencaharian: 'KEPENDUDUKAN',
  kependudukan_tenaga_kerja: 'KEPENDUDUKAN',
  kesehatan_prasarana: 'KESEHATAN',
  kesehatan_tenaga_medis: 'KESEHATAN',
  kesehatan_sanitasi: 'KESEHATAN',
  kesehatan_sumber_air: 'KESEHATAN',
  pendidikan_tingkat_pendidikan: 'PENDIDIKAN',
  pendidikan_sekolah: 'PENDIDIKAN',
  ekonomi_tanaman_pangan: 'PRODUKSI',
  ekonomi_perkebunan: 'PRODUKSI',
  ekonomi_peternakan: 'PRODUKSI',
  ekonomi_air_tawar: 'PRODUKSI',
  ekonomi_tangkapan: 'PRODUKSI',
  ekonomi_buah: 'PRODUKSI',
  ekonomi_hasil_hutan: 'PRODUKSI',
  ekonomi_bahan_galian: 'PRODUKSI',
  ekonomi_apotik_hidup: 'PRODUKSI',
  infrastruktur_transportasi: 'PRASARANA',
  infrastruktur_irigasi: 'PRASARANA',
  infrastruktur_energi: 'PRASARANA',
  infrastruktur_air_bersih: 'PRASARANA',
  infrastruktur_bangunan_publik: 'PRASARANA',
  infrastruktur_sampah: 'PRASARANA',
  tata_guna_lahan_jenis: 'LAHAN',
  tata_guna_lahan_hutan: 'LAHAN',
  sosial_budaya_partisipasi_politik: 'SOSBUDPAR',
  sosial_budaya_adat_istiadat: 'SOSBUDPAR',
  sosial_budaya_pariwisata: 'SOSBUDPAR',
  pemerintahan_lembaga_pemerintahan: 'PEMDES',
  pemerintahan_pendidikan_aparat: 'PEMDES',
  kelembagaan_lembaga_ekonomi: 'PEMDES',
  kelembagaan_lembaga_keamanan: 'PEMDES',
  kelembagaan_lembaga_kemasyarakatan: 'PEMDES',
};

export function resolveProdeskelCategory(ds: Pick<CanonicalDataset, 'dataset_key' | 'canonical_domain' | 'presentation_category'>): ProdeskelCategoryKey {
  if (DATASET_CATEGORY_OVERRIDES[ds.dataset_key]) {
    return DATASET_CATEGORY_OVERRIDES[ds.dataset_key]!;
  }
  if (ds.canonical_domain === 'tata_guna_lahan') return 'LAHAN';
  if (ds.canonical_domain === 'sosial_budaya') return 'SOSBUDPAR';
  switch (ds.presentation_category) {
    case 'SOSIAL':
      return 'KEPENDUDUKAN';
    case 'EKONOMI':
      return 'PRODUKSI';
    case 'KESEHATAN':
    case 'PENDIDIKAN':
    case 'PRASARANA':
    case 'PEMDES':
      return ds.presentation_category;
    default:
      return 'KEPENDUDUKAN';
  }
}

export function getProdeskelCategoryTitle(catKey: string): string {
  return (PRODESKEL_CATEGORY_MAP as Record<string, ProdeskelCategoryMeta | undefined>)[catKey]?.title || catKey;
}

export function formatRawIndicatorLabel(label: string): string {
  return String(label || '')
    .replace(/\s*\(Observasi Prodeskel\)\s*$/i, '')
    .trim();
}

export function getVisibleWebGisIndicators(
  datasetOrIndicators: CanonicalDataset | CanonicalIndicator[] = []
): CanonicalIndicator[] {
  const rawIndicators = Array.isArray(datasetOrIndicators)
    ? datasetOrIndicators
    : datasetOrIndicators.indicators || [];
  const rawAttributes = Array.isArray(datasetOrIndicators)
    ? []
    : datasetOrIndicators.attributes || [];

  const sourceOnly = rawIndicators
    .filter((ind) => ind.indicator_origin === 'source' && ind.is_raw_source !== false)
    .map((ind) => ({
      ...ind,
      indicator_label: formatRawIndicatorLabel(ind.indicator_label),
    }));

  const seenKeys = new Set(sourceOnly.map((i) => i.indicator_key));

  for (const attr of rawAttributes) {
    const key = attr.canonical_field || attr.attribute_key;
    if (!key || seenKeys.has(key)) continue;
    const dataType = attr.data_type || attr.attribute_type || 'string';
    const isNumeric = ['integer', 'bigint', 'float', 'decimal', 'numeric'].includes(dataType);
    seenKeys.add(key);
    sourceOnly.push({
      indicator_key: key,
      indicator_label: formatRawIndicatorLabel(attr.attribute_label || key),
      indicator_origin: 'source',
      unit: attr.unit || (isNumeric ? 'unit' : ''),
      data_type: dataType,
      aggregation_semantics: isNumeric ? 'sum' : 'none',
      is_raw_source: true,
      is_map_indicator: true,
    });
  }

  return sourceOnly.length > 0 ? sourceOnly : rawIndicators;
}

const FALLBACK_NON_FILTERABLE_DIMS: Record<string, string[]> = {
  sosial_budaya_partisipasi_politik: ['tingkat_partisipasi'],
  kelembagaan_lembaga_ekonomi: ['status_aktif'],
};

const FALLBACK_DIMENSION_LABELS: Record<string, Record<string, string>> = {
  ekonomi_peternakan: { jenis_ternak: 'Komoditas / Hasil Ternak' },
  ekonomi_air_tawar: { jenis_ikan: 'Wadah / Sarana Budidaya' },
  ekonomi_tangkapan: { sarana: 'Jenis Ikan / Komoditas' },
  infrastruktur_transportasi: {
    kategori: 'Kategori Prasarana & Sarana',
    jenis_prasarana: 'Jenis Jalan / Sarana',
  },
  kelembagaan_lembaga_ekonomi: { kategori: 'Jenis Lembaga Ekonomi' },
};

export function getFilterableDimensions(ds: CanonicalDataset): Array<{ field: string; label: string; options: string[] }> {
  const fields =
    ds.filterable_dimension_fields && ds.filterable_dimension_fields.length >= 0
      ? ds.filterable_dimension_fields
      : (ds.dimension_fields || []).filter(
          (f) => !(FALLBACK_NON_FILTERABLE_DIMS[ds.dataset_key] || []).includes(f)
        );

  return fields.map((field) => {
    const label =
      ds.dimension_labels?.[field] ||
      FALLBACK_DIMENSION_LABELS[ds.dataset_key]?.[field] ||
      field.replace(/_/g, ' ');
    return {
      field,
      label,
      options: ds.dimension_options?.[field] || [],
    };
  });
}
