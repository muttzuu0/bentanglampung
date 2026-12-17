import { api } from '@/services/client';
import type { ThematicDatasetConfig } from '@/config/thematicAllowlist';

export interface ThematicResult {
  desaId: string;
  name?: string;
  value: number | null;
  unit: string;
  bentangId?: string;
  distribution?:
    | Array<{ category: string; frequency?: number; percentage: number; count?: number }>
    | Record<string, number>
    | null;
  coverage?: {
    scope_village_count: number;
    observed_village_count: number;
    coverage_percentage: number;
    is_complete_coverage: boolean;
    administrative_area_km2?: number | null;
  } | null;
  indicator_origin?: string;
  observation_count?: number;
  selected_min_snapshot_date?: string | null;
  selected_max_snapshot_date?: string | null;
  no_data?: boolean;
  dominant_category?: string | null;
  dominant_percentage?: number | null;
  dominant_frequency?: number | null;
  scalar_text?: string | null;
}

export interface ClassBreak {
  min: number;
  max: number;
  color: string;
  categoryLabel?: string;
}

export interface ThematicClassification {
  breaks: ClassBreak[];
  getClassIndex: (val: number | string | null) => number;
  getColor: (val: number | string | null) => string;
  method: string;
  unit: string;
  isCategorical?: boolean;
}

export const THEMATIC_COLORS = {
  blue: ['#eff6ff', '#dbeafe', '#93c5fd', '#3b82f6', '#1d4ed8'],
  orange: ['#fff7ed', '#ffedd5', '#fdba74', '#f97316', '#c2410c'],
  green: ['#f0fdf4', '#dcfce7', '#86efac', '#22c55e', '#15803d'],
  default: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c']
};
export const MISSING_COLOR = '#cbd5e1';

const CACHE: Record<string, any[]> = {};

async function fetchPublicThematicData(datasetId: string, scopeKey: string, scopeValue: string): Promise<any[]> {
  const cacheKey = `${datasetId}|${scopeKey}|${scopeValue}`;
  if (CACHE[cacheKey]) {
    return CACHE[cacheKey];
  }

  try {
    const params: any = { include_geom: false };
    if (scopeKey) {
      params[scopeKey] = scopeValue;
    }

    const res: any = await api.get(`/public/gis/tematik/${datasetId}`, { 
      params 
    });
    
    const features = res?.features || res?.data?.features || [];
    
    const allData = features.map((f: any) => ({
      desa_id: f.id,
      ...f.properties
    }));

    CACHE[cacheKey] = allData;
    return allData;
  } catch (error) {
    console.error("Failed to fetch public thematic data:", error);
    return [];
  }
}

export async function getThematicData(
  config: ThematicDatasetConfig,
  indicatorId: string,
  scopeKey: string, // e.g. 'kode_kecamatan'
  scopeValue: string
): Promise<ThematicResult[]> {
  const rawData = await fetchPublicThematicData(config.id, scopeKey, scopeValue);

  let unit = '';
  if (config.type === 'flat' && config.flatMetrics) {
    const metric = config.flatMetrics.find(m => m.id === indicatorId);
    unit = metric?.unit || '';
  } else if (config.type === 'eav' && config.eavAllowlist) {
    const metric = config.eavAllowlist.find(m => m.id === indicatorId);
    unit = metric?.unit || '';
  }

  const results: ThematicResult[] = [];

  const aggregated = new Map<string, number>();

  rawData.forEach(record => {
    if (!record.desa_id) return;
    
    let val: number | null = null;
    
    if (config.type === 'flat') {
      const rawVal = record[indicatorId];
      if (rawVal !== null && rawVal !== undefined) {
        val = Number(rawVal);
      }
    } else if (config.type === 'eav' && config.eavKeyField && config.eavValueField) {
      const rawKey = record[config.eavKeyField];
      if (rawKey) {
        const normalizedKey = rawKey.toString().toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
        if (normalizedKey === indicatorId) {
          const rawVal = record[config.eavValueField];
          if (rawVal !== null && rawVal !== undefined) {
            val = Number(rawVal);
          }
        }
      }
    }

    if (val !== null && !isNaN(val)) {
      if (aggregated.has(record.desa_id)) {
        aggregated.set(record.desa_id, aggregated.get(record.desa_id)! + val);
      } else {
        aggregated.set(record.desa_id, val);
      }
    }
  });

  aggregated.forEach((val, desaId) => {
    results.push({ desaId, value: val, unit });
  });

  return results;
}

export function pickPrimaryIndicator<
  T extends {
    indicator_key?: string;
    id?: string;
    indicator_label?: string;
    label?: string;
    indicator_origin?: string;
    origin?: string;
  }
>(indicators: T[]): T | undefined {
  if (!indicators || indicators.length === 0) return undefined;
  if (indicators.length === 1) return indicators[0];

  const scoreIndicator = (item: T): number => {
    const key = String(item.indicator_key ?? item.id ?? '').toLowerCase();
    const label = String(item.indicator_label ?? item.label ?? '').toLowerCase();
    let score = 0;

    if (
      /^(total_penduduk|jumlah_penduduk|jumlah_kk|total_kk|total_desa|jumlah_desa|jumlah_fasilitas|total_fasilitas|jumlah_umkm|total_usaha|jumlah_sekolah|total_sekolah|total_luas_ha|luas_hutan_ha|luas_perkebunan_ha)$/.test(
        key
      )
    ) {
      score += 100;
    }
    if (/^(total|jumlah|jumlah_total|jumlah_keseluruhan|skor_|indeks_|produksi_ton)/.test(key) || /\b(total|keseluruhan|seluruh)\b/.test(label)) {
      score += 50;
    }
    if (/^(jumlah_|banyaknya_)/.test(key)) {
      score += 20;
    }
    if (key.endsWith('_sumber') || /(rasio_|tingkat_partisipasi|rusak_persen|kepadatan)/.test(key)) {
      score -= 40;
    }
    const origin = item.indicator_origin ?? item.origin;
    if (origin === 'derived') {
      score -= 10;
    }
    if (
      /(laki|perempuan|pria|wanita|male|female|rusak_berat|rusak_sedang|putus|meninggal|kurang_gizi|gizi_buruk)/.test(
        key
      ) ||
      /\b(laki-laki|perempuan|pria|wanita)\b/.test(label)
    ) {
      score -= 60;
    }
    return score;
  };

  let best = indicators[0]!;
  let bestScore = scoreIndicator(best);
  for (let i = 1; i < indicators.length; i += 1) {
    const candidate = indicators[i]!;
    const s = scoreIndicator(candidate);
    if (s > bestScore) {
      best = candidate;
      bestScore = s;
    }
  }
  return best;
}

export function classifyData(data: ThematicResult[], numClasses = 5, colorScale: string[] = THEMATIC_COLORS.default): ThematicClassification {
  const validValues = data
    .map(d => d.value)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const unit = data.length > 0 ? data[0]!.unit : '';

  if (validValues.length === 0) {
    const distinctCategories = Array.from(
      new Set(
        data
          .map(d => d.scalar_text)
          .filter((s): s is string => typeof s === 'string' && s.trim() !== '')
      )
    ).sort((a, b) => a.localeCompare(b));

    if (distinctCategories.length > 0) {
      const catPalette = ['#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
      const colorMap = new Map<string, string>();
      const indexMap = new Map<string, number>();
      const catBreaks: ClassBreak[] = distinctCategories.map((cat, idx) => {
        const col = catPalette[idx % catPalette.length]!;
        colorMap.set(cat, col);
        indexMap.set(cat, idx);
        return { min: idx, max: idx, color: col, categoryLabel: cat };
      });
      const getClassIndex = (val: number | string | null) => {
        if (typeof val === 'string' && indexMap.has(val)) return indexMap.get(val)!;
        return -1;
      };
      return {
        breaks: catBreaks,
        getClassIndex,
        getColor: (val: number | string | null) => {
          if (typeof val === 'string' && colorMap.has(val)) return colorMap.get(val)!;
          return MISSING_COLOR;
        },
        method: 'Categorical',
        unit,
        isCategorical: true,
      };
    }

    return {
      breaks: [],
      getClassIndex: () => -1,
      getColor: () => MISSING_COLOR,
      method: 'No Data',
      unit
    };
  }

  const uniqueSorted = Array.from(new Set(validValues)).sort((a, b) => a - b);
  const sortedValues = [...validValues].sort((a, b) => a - b);

  if (uniqueSorted.length === 1) {
    const v = uniqueSorted[0]!;
    const singleColor = colorScale[Math.min(3, colorScale.length - 1)] || colorScale[colorScale.length - 1]!;
    const singleBreak: ClassBreak = { min: v, max: v, color: singleColor };
    const getClassIndex = (val: number | string | null) =>
      typeof val === 'number' && Number.isFinite(val) ? 0 : -1;
    return {
      breaks: [singleBreak],
      getClassIndex,
      getColor: (val) => (getClassIndex(val) === 0 ? singleColor : MISSING_COLOR),
      method: 'Single Value',
      unit,
    };
  }

  if (uniqueSorted.length <= numClasses) {
    const k = uniqueSorted.length;
    const palette = colorScale.slice(-k);
    const discreteBreaks: ClassBreak[] = uniqueSorted.map((u, i) => ({
      min: u,
      max: u,
      color: palette[i] || colorScale[colorScale.length - 1]!,
    }));
    const getClassIndex = (val: number | string | null) => {
      if (val === null || val === undefined || typeof val === 'string' || !Number.isFinite(val)) return -1;
      let exactIdx = discreteBreaks.findIndex(b => Math.abs(val - b.min) < 1e-9);
      if (exactIdx >= 0) return exactIdx;
      let bestIdx = 0;
      let bestDist = Infinity;
      discreteBreaks.forEach((b, idx) => {
        const d = Math.abs(val - b.min);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      return bestIdx;
    };
    return {
      breaks: discreteBreaks,
      getClassIndex,
      getColor: (val) => {
        const idx = getClassIndex(val);
        return idx >= 0 ? discreteBreaks[idx]!.color : MISSING_COLOR;
      },
      method: 'Discrete Values',
      unit,
    };
  }

  const quantile = (q: number) => {
    const index = (sortedValues.length - 1) * q;
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    if (lower === upper) return sortedValues[lower]!;
    return sortedValues[lower]! + (sortedValues[upper]! - sortedValues[lower]!) * (index - lower);
  };

  const min = sortedValues[0]!;
  const max = sortedValues[sortedValues.length - 1]!;
  const rawBounds = [min];
  for (let i = 1; i < numClasses; i += 1) {
    const t = quantile(i / numClasses);
    if (t > rawBounds[rawBounds.length - 1]! + 1e-9 && t < max - 1e-9) {
      rawBounds.push(t);
    }
  }
  rawBounds.push(max);

  let finalBounds = rawBounds;
  if (finalBounds.length - 1 < 2) {
    finalBounds = [min];
    const step = (uniqueSorted.length - 1) / Math.min(numClasses, uniqueSorted.length);
    for (let i = 1; i < Math.min(numClasses, uniqueSorted.length); i += 1) {
      const candidate = uniqueSorted[Math.round(i * step)]!;
      if (candidate > finalBounds[finalBounds.length - 1]! + 1e-9 && candidate < max - 1e-9) {
        finalBounds.push(candidate);
      }
    }
    finalBounds.push(max);
  }

  const classes = Math.max(1, finalBounds.length - 1);
  const palette = colorScale.slice(-classes);
  const breaks: ClassBreak[] = [];
  for (let i = 0; i < classes; i += 1) {
    breaks.push({
      min: finalBounds[i]!,
      max: finalBounds[i + 1]!,
      color: palette[i] || colorScale[colorScale.length - 1]!,
    });
  }

  const getClassIndex = (val: number | string | null) => {
    if (val === null || val === undefined || typeof val === 'string' || !Number.isFinite(val)) return -1;
    if (breaks.length === 0) return -1;
    if (val <= breaks[0]!.min) return 0;
    for (let i = 0; i < breaks.length; i += 1) {
      if (i === breaks.length - 1) {
        return i;
      }
      if (val < breaks[i + 1]!.min) {
        return i;
      }
    }
    return breaks.length - 1;
  };

  const getColor = (val: number | string | null) => {
    const idx = getClassIndex(val);
    return idx >= 0 ? breaks[idx]!.color : MISSING_COLOR;
  };

  return {
    breaks,
    getClassIndex,
    getColor,
    method: 'Quantile Breaks',
    unit
  };
}
