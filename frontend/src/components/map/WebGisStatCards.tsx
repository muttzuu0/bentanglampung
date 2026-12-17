import { useMemo } from 'react';
import { Map, TrendingUp, Layers, CheckCircle2, Award } from 'lucide-react';
import type { MapNavLevel } from '@/types';
import type { ThematicResult } from './ThematicEngine';

interface WebGisStatCardsProps {
  isDark?: boolean;
  navLevel?: MapNavLevel;
  indicatorLabel?: string;
  indicatorUnit?: string;
  indicatorOrigin?: 'source' | 'derived' | string;
  activeDatasetObj?: any;
  wilayahText: string;
  parentHierarchyText?: string;
  selectedDesaCode?: string;
  selectedDesaResult?: ThematicResult | null;
  validResults?: any[];
  allResults?: any[];
  temporalMode?: string;
  snapshotDate?: string | null;
  observedVillages?: number;
  scopeVillages?: number;
  activeDimensions?: Record<string, string>;
  canonicalSummary?: any;
}

function formatMetricNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  const isInt = Math.abs(val - Math.round(val)) < 1e-6;
  return val.toLocaleString('id-ID', {
    maximumFractionDigits: isInt ? 0 : 2,
  });
}

function formatSnapshotDate(raw?: string | null): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function WebGisStatCards({
  isDark = false,
  navLevel = 'provinsi',
  indicatorLabel,
  indicatorUnit = '',
  indicatorOrigin,
  activeDatasetObj,
  wilayahText,
  parentHierarchyText = '',
  selectedDesaCode = '',
  selectedDesaResult = null,
  validResults = [],
  allResults = [],
  snapshotDate = null,
  observedVillages = 0,
  scopeVillages = 0,
  activeDimensions = {},
  canonicalSummary = null,
}: WebGisStatCardsProps) {
  const isIndicatorActive = !!indicatorLabel;
  const isDesaFocus = navLevel === 'desa' && Boolean(selectedDesaCode);
  const activeCategory =
    activeDatasetObj?.presentation_category ||
    activeDatasetObj?.kategori ||
    'WEBGIS';
  const unitClean = (indicatorUnit || '').trim();
  const unitLower = unitClean.toLowerCase();

  const isNonAdditive = useMemo(() => {
    if (indicatorOrigin === 'derived') return true;
    return /(\/|%|persen|rasio|ratio|indeks|index|kepadatan|rata)/i.test(unitLower);
  }, [indicatorOrigin, unitLower]);

  const {
    numericValidData,
    allValidData,
    totalVal,
    avgVal,
    maxVal,
    maxRegion,
    maxDominantCategory,
    isCategorical,
    isQualitativeScalar,
    overallDominantCategory,
    overallDominantCount,
    desaRank,
  } = useMemo(() => {
    const allValid = validResults.filter(
      r =>
        Boolean(r.scalar_text) ||
        (r.value !== null && r.value !== undefined && Number.isFinite(Number(r.value)))
    );
    const numericValid = allValid.filter(
      r => r.value !== null && r.value !== undefined && Number.isFinite(Number(r.value))
    );
    const total = numericValid.reduce((acc, curr) => acc + Number(curr.value), 0);
    const avg = numericValid.length > 0 ? total / numericValid.length : 0;

    const sortedDesc = [...numericValid].sort((a, b) => Number(b.value) - Number(a.value));
    const max = sortedDesc.length > 0 ? Number(sortedDesc[0].value) : 0;
    const topRegion = sortedDesc.length > 0 ? (sortedDesc[0].name || sortedDesc[0].desaId || '') : '';
    const topCat = sortedDesc.length > 0 ? (sortedDesc[0].dominant_category || null) : null;

    let rank: number | null = null;
    if (isDesaFocus && selectedDesaCode) {
      const normTarget = selectedDesaCode.replace(/\./g, '').toLowerCase();
      const idx = sortedDesc.findIndex(
        r => String(r.desaId || '').replace(/\./g, '').toLowerCase() === normTarget
      );
      if (idx >= 0) rank = idx + 1;
    }

    const scalarItems = allValid.filter(r => Boolean(r.scalar_text));
    const categoricalItems = allValid.filter(r => Boolean(r.dominant_category || r.scalar_text));
    const hasCat = categoricalItems.length > 0 && numericValid.length === 0 || categoricalItems.some(r => Boolean(r.dominant_category));
    let domCat: string | null = null;
    let domCount = 0;
    if (hasCat) {
      const counts = new globalThis.Map<string, number>();
      categoricalItems.forEach(item => {
        const key = String(item.scalar_text || item.dominant_category);
        counts.set(key, (counts.get(key) || 0) + 1);
      });
      Array.from(counts.entries()).forEach(([k, v]) => {
        if (v > domCount) {
          domCat = k;
          domCount = v;
        }
      });
    }

    return {
      numericValidData: numericValid,
      allValidData: allValid,
      totalVal: total,
      avgVal: avg,
      maxVal: max,
      maxRegion: topRegion,
      maxDominantCategory: topCat,
      isCategorical: hasCat,
      isQualitativeScalar: scalarItems.length > 0 && numericValid.length === 0,
      overallDominantCategory: domCat,
      overallDominantCount: domCount,
      desaRank: rank,
    };
  }, [validResults, isDesaFocus, selectedDesaCode]);

  const activeDimEntries = Object.entries(activeDimensions || {}).filter(([, v]) => Boolean(v));

  if (isDesaFocus) {
    const desaHasScalarText = Boolean(selectedDesaResult?.scalar_text);
    const desaHasNumeric =
      selectedDesaResult?.value !== null &&
      selectedDesaResult?.value !== undefined &&
      Number.isFinite(Number(selectedDesaResult.value));
    const desaHasData = desaHasScalarText || desaHasNumeric;
    const desaNumericVal = desaHasNumeric ? Number(selectedDesaResult!.value) : null;
    const desaObsCount = selectedDesaResult?.observation_count ?? (desaHasData ? 1 : 0);
    const desaSnap = selectedDesaResult?.selected_max_snapshot_date || snapshotDate;

    const kecSharePct =
      !isNonAdditive && desaNumericVal !== null && totalVal > 0
        ? (desaNumericVal / totalVal) * 100
        : null;
    const diffVsAvg =
      desaNumericVal !== null && numericValidData.length > 0
        ? desaNumericVal - avgVal
        : null;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 w-full mt-1 shrink-0">
        <div className={isIndicatorActive
          ? 'group rounded-xl shadow-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#b45309] to-[#92400e] text-white shadow-amber-900/30 border border-amber-700/50'
          : `group rounded-xl shadow-xl p-4 flex flex-col min-h-[142px] border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
          <div className="relative flex flex-col h-full justify-between">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
                <Layers size={11} strokeWidth={2.5} />
                {String(activeCategory).toUpperCase()}
              </span>
              {indicatorOrigin === 'derived' && (
                <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-indigo-500/40 border border-white/20 text-white">
                  Turunan
                </span>
              )}
            </div>

            <h3 className="text-[12px] font-bold leading-snug line-clamp-2 text-white drop-shadow-sm mb-2">
              {indicatorLabel || 'Pilih Indikator Data'}
            </h3>

            <div className="mt-auto">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/75 mb-0.5">
                NILAI DI DESA INI
              </div>
              {desaHasScalarText ? (
                <div className="text-[18px] font-extrabold leading-tight text-white drop-shadow-sm truncate">
                  {selectedDesaResult!.scalar_text}
                </div>
              ) : desaNumericVal !== null ? (
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-[22px] font-extrabold leading-none tracking-tight text-white drop-shadow-sm">
                    {formatMetricNumber(desaNumericVal)}
                  </span>
                  {unitClean && (
                    <span className="text-[10px] font-semibold text-white/85">{unitClean}</span>
                  )}
                </div>
              ) : (
                <span className="text-[14px] font-bold text-amber-200">Belum ada data pada filter ini</span>
              )}
            </div>
          </div>
        </div>

        <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
          <div className="relative flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
                <Map size={11} strokeWidth={2.5} />
                DESA / KELURAHAN
              </span>
            </div>

            <div className="mb-1.5">
              <div className="text-[14px] font-extrabold leading-tight line-clamp-1 text-white" title={wilayahText}>
                {wilayahText}
              </div>
              {parentHierarchyText && (
                <div className="text-[10px] font-medium text-blue-200 truncate mt-0.5" title={parentHierarchyText}>
                  {parentHierarchyText}
                </div>
              )}
            </div>

            <div className="mt-auto pt-2 border-t border-white/15">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${desaHasData ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  {desaHasData ? 'Terdata (1/1)' : 'Kosong (0/1)'}
                </span>
                {desaRank !== null && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Award size={12} /> #{desaRank} dari {numericValidData.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
          <div className="relative flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
                <TrendingUp size={11} strokeWidth={2.5} />
                PEMBANDING KECAMATAN
              </span>
            </div>

            {isQualitativeScalar ? (
              <>
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                  MAYORITAS DI KECAMATAN
                </div>
                <div className="text-[16px] font-extrabold text-white truncate">
                  {overallDominantCategory || '-'}
                </div>
                <div className="text-[10px] text-blue-100 mt-auto">
                  {overallDominantCount} dari {allValidData.length} desa terdata
                </div>
              </>
            ) : (
              <>
                <div className="mb-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                    RATA-RATA ANTAR DESA SE-KEC.
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-[20px] font-extrabold leading-none text-white">
                      {numericValidData.length > 0 ? formatMetricNumber(avgVal) : '-'}
                    </span>
                    {unitClean && <span className="text-[10px] font-semibold text-white/80">{unitClean}</span>}
                  </div>
                </div>
                <div className="mt-auto pt-2 border-t border-white/15 text-[10px] font-semibold text-blue-100 flex items-center justify-between">
                  {kecSharePct !== null ? (
                    <span>Kontribusi ke Kec.: <strong className="text-amber-300">{kecSharePct.toFixed(1)}%</strong></span>
                  ) : diffVsAvg !== null ? (
                    <span>
                      Selisih rata-rata:{' '}
                      <strong className={diffVsAvg >= 0 ? 'text-emerald-300' : 'text-amber-300'}>
                        {diffVsAvg >= 0 ? '+' : ''}{formatMetricNumber(diffVsAvg)}
                      </strong>
                    </span>
                  ) : (
                    <span>Data pembanding {numericValidData.length} desa</span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
          <div className="relative flex flex-col h-full justify-between">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex w-fit items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
                <CheckCircle2 size={11} strokeWidth={2.5} />
                {formatSnapshotDate(desaSnap) ? 'PERIODE & OBSERVASI' : 'VALIDITAS OBSERVASI'}
              </span>
            </div>

            <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-[11px] leading-tight my-auto">
              {formatSnapshotDate(desaSnap) && (
                <>
                  <span className="text-blue-200 font-medium">Periode</span>
                  <span className="text-white font-bold truncate">{formatSnapshotDate(desaSnap)}</span>
                </>
              )}

              <span className="text-blue-200 font-medium">Status</span>
              <span className={`font-bold ${desaHasData ? 'text-emerald-300' : 'text-amber-300'}`}>
                {desaHasData ? `Terdata (${desaObsCount} baris)` : 'Belum ada data'}
              </span>

              <span className="text-blue-200 font-medium">Sumber</span>
              <span className="text-white font-semibold truncate">
                {indicatorOrigin === 'derived' ? 'Indikator Turunan' : 'Observasi Desa'}
              </span>

              {activeDimEntries.length > 0 && (
                <>
                  <span className="text-blue-200 font-medium">Dimensi</span>
                  <span className="text-white font-semibold truncate" title={activeDimEntries.map(([k, v]) => `${k}: ${v}`).join(', ')}>
                    {activeDimEntries.map(([k, v]) => `${k}: ${v}`).join(', ')}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const effectiveObserved = scopeVillages > 0 ? observedVillages : allValidData.length;
  const effectiveScope = scopeVillages > 0 ? scopeVillages : allResults.length;
  const computedCoveragePercent = effectiveScope > 0 ? (effectiveObserved / effectiveScope) * 100 : 0;

  const coverageRaw = canonicalSummary?.coverage?.coverage_percentage ?? computedCoveragePercent;
  const canonicalCoveragePercent = Math.round(coverageRaw * 10) / 10;
  const isCoverageComplete =
    canonicalSummary?.coverage?.is_complete_coverage ?? (effectiveScope > 0 && canonicalCoveragePercent >= 99.9);

  const primarySummaryLabel = isCategorical
    ? 'Kategori Dominan'
    : isNonAdditive
      ? `Rata-rata (${numericValidData.length} Wilayah)`
      : `Total ${unitClean || 'Nilai'}`;

  const primarySummaryNumber = isNonAdditive ? avgVal : totalVal;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5 w-full mt-1 shrink-0">

      <div className={isIndicatorActive
        ? 'group rounded-xl shadow-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#b45309] to-[#92400e] text-white shadow-amber-900/30 border border-amber-700/50'
        : `group rounded-xl shadow-xl p-4 flex flex-col min-h-[142px] border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
        <div className="relative flex flex-col h-full justify-between">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
              <Layers size={11} strokeWidth={2.5} />
              {String(activeCategory).toUpperCase()}
            </span>
            {indicatorOrigin === 'derived' && (
              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-indigo-500/40 border border-white/20 text-white">
                Turunan
              </span>
            )}
          </div>

          <h3 className="text-[12px] font-bold leading-snug line-clamp-2 whitespace-normal break-words text-white drop-shadow-sm mb-2">
            {indicatorLabel || 'Pilih Indikator Data'}
          </h3>

          <div className="mt-auto">
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/75 mb-0.5">
              {primarySummaryLabel}
            </div>
            {isCategorical && overallDominantCategory ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[16px] font-extrabold leading-tight text-white drop-shadow-sm truncate max-w-full">
                  {overallDominantCategory}
                </span>
                <span className="text-[10px] font-semibold text-amber-200">
                  ({overallDominantCount}/{allValidData.length} wilayah)
                </span>
              </div>
            ) : (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[22px] font-extrabold leading-none tracking-tight whitespace-nowrap text-white drop-shadow-sm">
                  {numericValidData.length > 0 ? formatMetricNumber(primarySummaryNumber) : '-'}
                </span>
                {unitClean && (
                  <span className="text-[10px] font-semibold text-white/85">
                    {unitClean}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
        <div className="relative flex flex-col h-full justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
              <Map size={11} strokeWidth={2.5} />
              CAKUPAN WILAYAH
            </span>
          </div>

          <div className="mb-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              WILAYAH TERPILIH
            </div>
            <div className="text-[13px] font-bold leading-tight line-clamp-1 text-white" title={wilayahText}>
              {wilayahText || 'Provinsi Lampung'}
            </div>
          </div>

          <div className="mt-auto pt-2 border-t border-white/15">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[22px] font-extrabold leading-none tracking-tight text-white">
                {canonicalCoveragePercent.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%
              </span>
              <span className="text-[10px] font-semibold text-blue-100">
                Sub-wilayah: {allValidData.length}/{allResults.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-blue-100 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isCoverageComplete ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              <span>
                {scopeVillages > 0
                  ? `${effectiveObserved.toLocaleString('id-ID')} / ${effectiveScope.toLocaleString('id-ID')} desa terdata`
                  : `${allValidData.length} / ${allResults.length} wilayah terdata`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
        <div className="relative flex flex-col h-full justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
              <TrendingUp size={11} strokeWidth={2.5} />
              WILAYAH UNGGULAN
            </span>
          </div>

          <div className="mb-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
              {isQualitativeScalar
                ? 'KATEGORI TERBANYAK'
                : isCategorical
                  ? 'KONSENTRASI DOMINAN TERTINGGI'
                  : 'NILAI TERTINGGI INDIKATOR'}
            </div>
            <h4 className="text-[13px] font-bold leading-tight line-clamp-2 text-white" title={isQualitativeScalar ? (overallDominantCategory || '-') : maxRegion}>
              {isQualitativeScalar ? (overallDominantCategory || '-') : (maxRegion || '-')}
            </h4>
          </div>

          <div className="mt-auto">
            {isQualitativeScalar && overallDominantCount > 0 ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[22px] font-extrabold leading-none tracking-tight text-white">
                  {overallDominantCount}
                </span>
                <span className="text-[10px] font-bold text-white/85">
                  dari {allValidData.length} wilayah
                </span>
              </div>
            ) : numericValidData.length > 0 ? (
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[22px] font-extrabold leading-none tracking-tight text-white">
                  {formatMetricNumber(maxVal)}
                </span>
                <span className="text-[10px] font-bold text-white/85">
                  {maxDominantCategory ? `% (${maxDominantCategory})` : unitClean}
                </span>
              </div>
            ) : (
              <span className="text-[14px] font-bold text-blue-200">Belum ada data</span>
            )}
          </div>
        </div>
      </div>

      <div className="group rounded-xl p-4 flex flex-col min-h-[142px] bg-gradient-to-br from-[#1e3a5f] to-[#1e40af] text-white shadow-xl shadow-blue-900/30 border border-blue-800/50">
        <div className="relative flex flex-col h-full justify-between">
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex w-fit items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-bold uppercase tracking-wider bg-white/15 border border-white/20 text-white shadow-sm">
              <CheckCircle2 size={11} strokeWidth={2.5} />
              {formatSnapshotDate(snapshotDate || canonicalSummary?.temporal?.selected_max_snapshot_date)
                ? 'PERIODE & VALIDITAS'
                : 'VALIDITAS DATA'}
            </span>
          </div>

          <div className="grid grid-cols-[76px_minmax(0,1fr)] gap-x-2 gap-y-1.5 text-[11px] leading-tight my-auto">
            {formatSnapshotDate(snapshotDate || canonicalSummary?.temporal?.selected_max_snapshot_date) && (
              <>
                <span className="text-blue-200 font-medium">Periode</span>
                <span className="text-white font-bold truncate">
                  {formatSnapshotDate(snapshotDate || canonicalSummary?.temporal?.selected_max_snapshot_date)}
                </span>
              </>
            )}

            <span className="text-blue-200 font-medium">Kelengkapan</span>
            <span className={`font-bold ${isCoverageComplete ? 'text-emerald-300' : 'text-amber-300'}`}>
              {isCoverageComplete ? 'Lengkap (100%)' : `Parsial (${canonicalCoveragePercent.toFixed(1)}%)`}
            </span>

            <span className="text-blue-200 font-medium">Sumber</span>
            <span className="text-white font-semibold truncate">
              {indicatorOrigin === 'derived' ? 'Indikator Turunan' : 'Basis Data Kanonik'}
            </span>

            {activeDimEntries.length > 0 && (
              <>
                <span className="text-blue-200 font-medium">Dimensi</span>
                <span className="text-white font-semibold truncate" title={activeDimEntries.map(([k, v]) => `${k}: ${v}`).join(', ')}>
                  {activeDimEntries.map(([k, v]) => `${k}: ${v}`).join(', ')}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}