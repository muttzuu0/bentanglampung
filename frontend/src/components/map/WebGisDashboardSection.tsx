import { useEffect, useMemo, useState } from 'react';
import type { ThematicClassification, ThematicResult } from './ThematicEngine';
import type { CanonicalDesaProfileData, MapNavLevel } from '@/types';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  PieChart, Pie, LineChart, Line
} from 'recharts';
import {
  Search, Download, ChevronLeft, ChevronRight, MapPin, Eye, AlertCircle,
  RefreshCw, X, ArrowUpDown, BarChart3,
  FileSpreadsheet, Layers, Award, Calendar
} from 'lucide-react';
import { motion } from 'framer-motion';
import logoDiskominfotik from '@/assets/images/logo-diskominfotik.png';
import logoLampung from '@/assets/images/logo-lampung.png';
import logoBentang from '@/assets/images/logo-bentang.png';
import { escapeHtml } from '@/utils';

interface WebGisDashboardSectionProps {
  classification: ThematicClassification | null;
  results: ThematicResult[];
  datasetConfig?: any;
  datasetLabel?: string;
  categoryLabel?: string;
  indicatorKey?: string;
  indicatorLabel: string;
  indicatorUnit?: string;
  indicatorOrigin?: 'source' | 'derived' | string;
  snapshotDate?: string | null;
  observedVillages?: number;
  scopeVillages?: number;
  activeDimensions?: Record<string, string>;
  navLevel?: MapNavLevel;
  selectedDesaCode?: string;
  selectedDesaResult?: ThematicResult | null;
  desaProfile?: CanonicalDesaProfileData | null;
  isDesaProfileLoading?: boolean;
  parentHierarchyText?: string;
  onSelectIndicator?: (indicatorKey: string) => void;
  isDark: boolean;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  regionName?: string;
  onHighlightRegion?: (id: string) => void;
}

function getChildTypeName(regionName: string, navLevel?: MapNavLevel) {
  if (navLevel === 'provinsi') return 'Kabupaten/Kota';
  if (navLevel === 'kabupaten') return 'Kecamatan';
  if (navLevel === 'kecamatan') return 'Desa/Kelurahan';
  if (navLevel === 'desa') return 'Desa/Kelurahan';
  const name = regionName.toLowerCase();
  if (name.includes('provinsi')) return 'Kabupaten/Kota';
  if (name.includes('kabupaten') || name.includes('kota')) return 'Kecamatan';
  if (name.includes('kecamatan')) return 'Desa/Kelurahan';
  return 'Wilayah';
}

function getClassName(index: number, totalClasses: number) {
  if (totalClasses === 5) {
    return ['Sangat Rendah', 'Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi'][index] || `Kelas ${index + 1}`;
  }
  return `Tingkat ${index + 1}`;
}

function formatVal(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '-';
  if (typeof val === 'string' && !Number.isFinite(Number(val))) return val;
  const num = Number(val);
  if (!Number.isFinite(num)) return '-';
  const isInt = Math.abs(num - Math.round(num)) < 1e-6;
  return num.toLocaleString('id-ID', { maximumFractionDigits: isInt ? 0 : 2 });
}

function formatDateId(raw?: string | null): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function toAbsAssetUrl(assetPath: string): string {
  if (typeof window === 'undefined') return assetPath;
  try {
    return new URL(assetPath, window.location.origin).href;
  } catch {
    return assetPath;
  }
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

export function WebGisDashboardSection({
  classification,
  results,
  datasetLabel = '',
  categoryLabel = '',
  indicatorKey = '',
  indicatorLabel,
  indicatorUnit = 'Nilai',
  indicatorOrigin,
  snapshotDate = null,
  observedVillages = 0,
  scopeVillages = 0,
  activeDimensions = {},
  navLevel,
  selectedDesaCode = '',
  selectedDesaResult = null,
  desaProfile = null,
  isDesaProfileLoading = false,
  parentHierarchyText = '',
  onSelectIndicator,
  isDark,
  isLoading = false,
  isError = false,
  onRetry,
  regionName = 'Provinsi Lampung',
  onHighlightRegion
}: WebGisDashboardSectionProps) {

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showClassDetails, setShowClassDetails] = useState(false);
  const [rankingMode, setRankingMode] = useState<'highest' | 'lowest'>('highest');
  const [sortBy, setSortBy] = useState<'value' | 'name' | 'coverage'>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [desaIndicatorSearch, setDesaIndicatorSearch] = useState('');
  const itemsPerPage = 10;

  useEffect(() => {
    setSearchTerm('');
    setSelectedClass('');
    setCurrentPage(1);
    setDesaIndicatorSearch('');
  }, [indicatorKey, datasetLabel, navLevel, regionName, selectedDesaCode]);

  const isDesaFocus = navLevel === 'desa' && Boolean(selectedDesaCode);
  const childType = getChildTypeName(regionName, navLevel);
  const activeDimEntries = Object.entries(activeDimensions || {}).filter(([, v]) => Boolean(v));
  const isCategoricalBreaks = Boolean(classification?.isCategorical);

  const numericValidResults = useMemo(() => {
    return results.filter(
      r => r.value !== null && r.value !== undefined && Number.isFinite(Number(r.value))
    ) as (ThematicResult & { value: number })[];
  }, [results]);

  const allValidResults = useMemo(() => {
    return results.filter(
      r =>
        Boolean(r.scalar_text) ||
        (r.value !== null && r.value !== undefined && Number.isFinite(Number(r.value)))
    );
  }, [results]);

  const missingResults = useMemo(() => {
    return results.filter(
      r =>
        !r.scalar_text &&
        (r.value === null || r.value === undefined || !Number.isFinite(Number(r.value)))
    );
  }, [results]);

  const pieData = useMemo(() => {
    if (!classification || classification.breaks.length === 0) return [];
    const totalBreaks = classification.breaks.length;
    if (classification.isCategorical) {
      return classification.breaks.map((b, idx) => {
        const label = b.categoryLabel || 'Lainnya';
        const classResults = allValidResults.filter(
          r => classification.getClassIndex(r.scalar_text ?? r.value) === idx
        );
        const count = classResults.length;
        return {
          name: label,
          value: count,
          sum: count,
          color: b.color,
          min: 0,
          max: 0,
          isCat: true,
          unit: 'Wilayah',
          percentage: allValidResults.length > 0 ? (count / allValidResults.length) * 100 : 0,
        };
      }).filter(d => d.value > 0);
    }

    return classification.breaks.map((b, i) => {
      const classResults = numericValidResults.filter(
        r => classification.getClassIndex(r.value) === i
      );
      const count = classResults.length;
      const sum = classResults.reduce((acc, curr) => acc + curr.value, 0);
      return {
        name: getClassName(i, totalBreaks),
        value: count,
        sum,
        color: b.color,
        min: b.min,
        max: b.max,
        isCat: false,
        unit: classification.unit || indicatorUnit || 'Unit',
        percentage: numericValidResults.length > 0 ? (count / numericValidResults.length) * 100 : 0
      };
    }).filter(d => d.value > 0).reverse();
  }, [classification, numericValidResults, allValidResults, indicatorUnit]);

  const resolveRowClass = (row: ThematicResult): { name: string; color: string } => {
    if (!classification || classification.breaks.length === 0) {
      return { name: 'Belum ada data', color: '#94a3b8' };
    }
    const idx = classification.getClassIndex(row.scalar_text ?? row.value);
    if (idx < 0 || idx >= classification.breaks.length) {
      return { name: 'Belum ada data', color: '#94a3b8' };
    }
    const brk = classification.breaks[idx]!;
    return {
      name: brk.categoryLabel || getClassName(idx, classification.breaks.length),
      color: brk.color,
    };
  };

  if (isLoading && !isDesaFocus) {
    return (
      <div className={`w-full min-h-[380px] mt-4 flex flex-col items-center justify-center p-10 ${isDark ? 'bg-[#071426]' : 'bg-slate-50'}`}>
        <div className="w-14 h-14 mb-5 rounded-full flex items-center justify-center border-4 border-amber-400/30 border-t-amber-500 animate-spin" />
        <h2 className="text-lg font-bold mb-1 text-blue-600 dark:text-blue-400">Memuat Detail Analisis Wilayah...</h2>
        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Menyinkronkan data kanonik untuk {regionName}</p>
      </div>
    );
  }

  if (isError && !isDesaFocus) {
    return (
      <div className={`w-full p-4 md:p-8 ${isDark ? 'bg-[#071426]' : 'bg-[#f8fafc]'}`}>
        <div className={`w-full min-h-[280px] flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed ${isDark ? 'bg-[#0f172a]/50 border-red-800/40' : 'bg-red-50/40 border-red-200'}`}>
          <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
          <h3 className={`text-lg font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>Gagal Memuat Detail Indikator</h3>
          <p className={`text-xs text-center max-w-md mb-5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Terjadi gangguan saat mengambil layer kanonik dari server. Pastikan backend berjalan lalu coba muat ulang.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-2"
            >
              <RefreshCw size={14} /> Muat Ulang Data
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isDesaFocus) {
    const desaName = desaProfile?.desa_nama || selectedDesaResult?.name || regionName;
    const areaKm2 = desaProfile?.administrative_area_km2;
    const normDesaTarget = selectedDesaCode.replace(/\./g, '').toLowerCase();

    const siblingSorted = [...numericValidResults].sort((a, b) => b.value - a.value);
    const desaRankIdx = siblingSorted.findIndex(
      r => String(r.desaId || '').replace(/\./g, '').toLowerCase() === normDesaTarget
    );
    const desaRank = desaRankIdx >= 0 ? desaRankIdx + 1 : null;
    const kecMean = numericValidResults.length > 0
      ? numericValidResults.reduce((acc, r) => acc + r.value, 0) / numericValidResults.length
      : null;
    const kecTop = siblingSorted[0] || null;
    const kecLow = siblingSorted[siblingSorted.length - 1] || null;

    const desaScalarVal =
      selectedDesaResult?.value !== null &&
      selectedDesaResult?.value !== undefined &&
      Number.isFinite(Number(selectedDesaResult.value))
        ? Number(selectedDesaResult.value)
        : null;

    const benchmarkChartData =
      desaScalarVal !== null && kecMean !== null
        ? [
            { name: desaName, value: desaScalarVal, isTarget: true, color: '#f59e0b' },
            { name: 'Rata-rata Kecamatan', value: Number(kecMean.toFixed(2)), isTarget: false, color: '#3b82f6' },
            ...(kecTop ? [{ name: `Tertinggi (${kecTop.name || kecTop.desaId})`, value: kecTop.value, isTarget: false, color: '#10b981' }] : []),
            ...(kecLow && kecLow.desaId !== kecTop?.desaId ? [{ name: `Terendah (${kecLow.name || kecLow.desaId})`, value: kecLow.value, isTarget: false, color: '#64748b' }] : []),
          ]
        : [];

    const siblingBarData = siblingSorted.slice(0, 12).map((r) => {
      const isCurrent = String(r.desaId || '').replace(/\./g, '').toLowerCase() === normDesaTarget;
      return {
        name: r.name || r.desaId,
        value: r.value,
        code: r.desaId,
        isCurrent,
      };
    });

    const dimBreakdownNumeric = (desaProfile?.dimension_breakdown || []).filter(
      d => d.value !== null && d.value !== undefined && Number.isFinite(Number(d.value))
    );
    const tsPoints = desaProfile?.timeseries_points || [];

    const allDesaIndicators = [...(desaProfile?.indicators || [])].sort((a, b) => {
      const aHas = a.value !== null && a.value !== undefined && a.value !== '' ? 1 : (a.distribution && a.distribution.length > 0 ? 1 : 0);
      const bHas = b.value !== null && b.value !== undefined && b.value !== '' ? 1 : (b.distribution && b.distribution.length > 0 ? 1 : 0);
      return bHas - aHas;
    });
    const filteredDesaIndicators = allDesaIndicators.filter((ind) => {
      if (!desaIndicatorSearch.trim()) return true;
      const q = desaIndicatorSearch.toLowerCase();
      return ind.indicator_label.toLowerCase().includes(q) || ind.indicator_key.toLowerCase().includes(q);
    });

    const hasRealDesaPeriod = Boolean(
      formatDateId(snapshotDate) || filteredDesaIndicators.some(i => Boolean(i.snapshot_date))
    );

    const exportDesaCsv = () => {
      const includeParent = Boolean(parentHierarchyText);
      const includeUnit = filteredDesaIndicators.some(i => Boolean(i.unit));
      const includeDom = filteredDesaIndicators.some(i => Boolean(i.distribution && i.distribution[0]));

      const header = [
        'No',
        'Kode Desa',
        'Nama Desa',
        ...(includeParent ? ['Wilayah Induk'] : []),
        'Dataset',
        'Indikator',
        'Nilai',
        ...(includeUnit ? ['Satuan'] : []),
        ...(includeDom ? ['Kategori Dominan'] : []),
        'Tipe Indikator',
        'Jumlah Observasi',
        ...(hasRealDesaPeriod ? ['Tanggal Snapshot'] : []),
      ];

      const lines = filteredDesaIndicators.map((ind, idx) => {
        const topCat = ind.distribution && ind.distribution[0]
          ? `${ind.distribution[0].category} (${ind.distribution[0].percentage}%)`
          : '';
        const rowSnap = ind.snapshot_date || snapshotDate || '';
        return [
          idx + 1,
          selectedDesaCode,
          desaName,
          ...(includeParent ? [parentHierarchyText] : []),
          datasetLabel || '-',
          ind.indicator_label,
          ind.value ?? '',
          ...(includeUnit ? [ind.unit || ''] : []),
          ...(includeDom ? [topCat] : []),
          ind.indicator_origin === 'derived' ? 'Turunan' : 'Sumber Asli',
          ind.observation_count,
          ...(hasRealDesaPeriod ? [rowSnap] : []),
        ];
      });

      const csv = '\uFEFF' + [header, ...lines].map(r => r.map(escapeCsvCell).join(',')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `profil-desa-${desaName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const openDesaReport = () => {
      const win = window.open('', '_blank');
      if (!win) return;
      const dLogo1 = toAbsAssetUrl(logoDiskominfotik);
      const dLogo2 = toAbsAssetUrl(logoLampung);
      const dLogo3 = toAbsAssetUrl(logoBentang);
      const snapHeader = formatDateId(snapshotDate);
      const rowsHtml = filteredDesaIndicators.map((ind, idx) => {
        const isCurrent = ind.indicator_key === indicatorKey;
        const distTop = ind.distribution && ind.distribution[0]
          ? `${ind.distribution[0].category} (${ind.distribution[0].percentage}%)`
          : null;
        const valDisplay = distTop
          ? distTop
          : ind.value !== null && ind.value !== undefined && ind.value !== ''
            ? `${formatVal(ind.value)} ${ind.unit || ''}`
            : 'Belum ada data';
        const rowSnap = formatDateId(ind.snapshot_date || snapshotDate);
        return `<tr class="${isCurrent ? 'highlight' : ''}">
          <td class="center">${idx + 1}</td>
          <td>${escapeHtml(ind.indicator_label)}${isCurrent ? ' <span class="badge">Indikator Aktif</span>' : ''}</td>
          <td class="number">${escapeHtml(valDisplay)}</td>
          <td class="center">${escapeHtml(ind.observation_count)}</td>
          ${hasRealDesaPeriod ? `<td>${escapeHtml(rowSnap || '-')}</td>` : ''}
        </tr>`;
      }).join('');
      win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Profil Data ${escapeHtml(desaName)}</title><style>
        @page{size:A4 portrait;margin:14mm 15mm}
        *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
        body{font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#1e293b;line-height:1.45;font-size:11px;margin:0}
        .kop{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;border-bottom:3px solid #0f2040;padding-bottom:10px;margin-bottom:16px}
        .logos-left{display:flex;gap:10px;align-items:center}.logos-right{display:flex;justify-content:flex-end}
        .kop img{height:38px;width:auto;object-fit:contain}
        .brand{text-align:center}.brand h1{margin:0;font-size:15px;letter-spacing:.12em;color:#0f2040;font-weight:800}.brand p{margin:2px 0 0;font-size:10px;color:#64748b}
        .doc-title{margin-bottom:14px}.doc-title h2{margin:0 0 4px;font-size:17px;color:#0f172a}.doc-title p{margin:0;color:#475569;font-size:11px}
        .meta-grid{display:grid;grid-template-columns:repeat(${snapHeader ? 4 : 3},1fr);gap:8px;margin-bottom:14px}
        .meta-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px}
        .meta-label{font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;letter-spacing:.05em}
        .meta-val{font-size:12px;font-weight:800;color:#0f172a;margin-top:2px}
        table{width:100%;border-collapse:collapse;margin-top:6px}
        thead{display:table-header-group}
        tr{break-inside:avoid}
        th{background:#0f2040;color:#fff;text-align:left;padding:8px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.04em}
        td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
        tbody tr:nth-child(even){background:#f8fafc}
        tbody tr.highlight{background:#fffbeb}
        .number{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.center{text-align:center}
        .badge{display:inline-block;background:#f59e0b;color:#0f172a;font-size:8px;font-weight:800;padding:1px 5px;border-radius:4px;margin-left:4px;text-transform:uppercase}
        .footer{margin-top:18px;padding-top:8px;border-top:1px solid #cbd5e1;font-size:9.5px;color:#64748b;display:flex;justify-content:space-between}
      </style></head><body>
        <div class="kop">
          <div class="logos-left"><img src="${escapeHtml(dLogo1)}" alt="Diskominfotik"/><img src="${escapeHtml(dLogo2)}" alt="Lampung"/></div>
          <div class="brand"><h1>BENTANG LAMPUNG</h1><p>Sistem Informasi Geografis Pemerintah Provinsi Lampung</p></div>
          <div class="logos-right"><img src="${escapeHtml(dLogo3)}" alt="Bentang Lampung"/></div>
        </div>
        <div class="doc-title">
          <h2>Profil Data Wilayah: ${escapeHtml(desaName)}</h2>
          <p>${parentHierarchyText ? `${escapeHtml(parentHierarchyText)} · ` : ''}Kode Wilayah: ${escapeHtml(selectedDesaCode)}</p>
        </div>
        <div class="meta-grid">
          <div class="meta-box"><div class="meta-label">Dataset</div><div class="meta-val">${escapeHtml(datasetLabel || '-')}</div></div>
          <div class="meta-box"><div class="meta-label">Indikator Utama</div><div class="meta-val">${escapeHtml(indicatorLabel)}</div></div>
          <div class="meta-box"><div class="meta-label">Peringkat Kecamatan</div><div class="meta-val">${desaRank !== null ? `#${desaRank} dari ${siblingSorted.length} desa` : '-'}</div></div>
          ${snapHeader ? `<div class="meta-box"><div class="meta-label">Periode Data</div><div class="meta-val">${escapeHtml(snapHeader)}</div></div>` : ''}
        </div>
        <table><thead><tr><th class="center">No</th><th>Indikator</th><th class="number">Nilai Riil</th><th class="center">Observasi</th>${hasRealDesaPeriod ? '<th>Snapshot</th>' : ''}</tr></thead><tbody>${rowsHtml}</tbody></table>
        <div class="footer"><span>Sumber: Basis Data Kanonik Terverifikasi BENTANG LAMPUNG</span><span>Dicetak: ${new Date().toLocaleDateString('id-ID')}</span></div>
        <script>window.onload=function(){window.print();}</script>
      </body></html>`);
      win.document.close();
    };

    return (
      <div className={`w-full px-4 py-6 md:px-6 md:py-8 space-y-5 overflow-hidden ${isDark ? 'bg-[#071426]' : 'bg-[#f8fafc]'}`}>
        <div className={`w-full rounded-2xl border p-5 shadow-sm ${isDark ? 'bg-[#0B192C]/90 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-1 bg-amber-500 text-slate-950 text-[11px] font-black rounded-md uppercase tracking-wider">
                  FOKUS DESA / KELURAHAN
                </span>
                <span className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded-md ${isDark ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                  Kode: {selectedDesaCode}
                </span>
                {categoryLabel && (
                  <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md uppercase tracking-wider ${isDark ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                    {categoryLabel}
                  </span>
                )}
                {activeDimEntries.map(([k, v]) => (
                  <span key={k} className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md ${isDark ? 'bg-slate-800 text-slate-200 border border-slate-700' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                    <Layers size={11} className="text-amber-500" /> {k.replace(/_/g, ' ')}: <strong>{v}</strong>
                  </span>
                ))}
              </div>
              <h2 className={`text-[20px] md:text-[22px] font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                Rincian Data {desaName}
              </h2>
              <p className={`text-xs md:text-sm font-medium mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {parentHierarchyText ? <>{parentHierarchyText} · </> : null}
                Dataset <strong>{datasetLabel || 'Aktif'}</strong>
                {areaKm2 ? <> · Luas Administratif <strong>{Number(areaKm2).toLocaleString('id-ID', { maximumFractionDigits: 2 })} km²</strong></> : null}
                {desaRank !== null ? <> · Peringkat <strong className="text-amber-500">#{desaRank} dari {siblingSorted.length} desa</strong> di kecamatan</> : null}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportDesaCsv}
                disabled={filteredDesaIndicators.length === 0}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-all disabled:opacity-40 ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border-slate-700' : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-300'}`}
              >
                <FileSpreadsheet size={14} /> Ekspor CSV Desa
              </button>
              <button
                type="button"
                onClick={openDesaReport}
                disabled={filteredDesaIndicators.length === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 border border-blue-500 shadow-sm disabled:opacity-40"
              >
                <Download size={14} /> Unduh PDF Desa
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className={`lg:col-span-6 p-5 rounded-[16px] border shadow-sm flex flex-col ${isDark ? 'bg-slate-900/80 border-slate-700/30' : 'bg-white border-slate-200'}`}>
            {dimBreakdownNumeric.length > 0 ? (
              <>
                <div className="mb-3">
                  <h3 className={`text-[15px] font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                    Rincian Berdasarkan Dimensi di {desaName}
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Distribusi nilai <strong>{indicatorLabel}</strong> per kategori dimensi dalam dataset
                  </p>
                </div>
                <div className="flex-1 min-h-[260px]">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart layout="vertical" data={dimBreakdownNumeric} margin={{ top: 4, right: 20, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="label" width={130} axisLine={false} tickLine={false} tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11, fontWeight: 700 }} />
                      <RechartsTooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                        formatter={(val: any) => [`${formatVal(Number(val))} ${indicatorUnit}`, indicatorLabel]}
                      />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={20} fill="#f59e0b" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : benchmarkChartData.length > 0 ? (
              <>
                <div className="mb-3">
                  <h3 className={`text-[15px] font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                    Pembanding Kecamatan — {indicatorLabel}
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Posisi riil {desaName} terhadap rata-rata & rentang desa sekecamatan
                  </p>
                </div>
                <div className="flex-1 min-h-[260px]">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart layout="vertical" data={benchmarkChartData} margin={{ top: 8, right: 24, left: 4, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={150} axisLine={false} tickLine={false} tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11, fontWeight: 700 }} />
                      <RechartsTooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                        formatter={(val: any) => [`${formatVal(Number(val))} ${indicatorUnit}`, indicatorLabel]}
                      />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                        {benchmarkChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
                <Award size={28} className="text-amber-500 mb-2" />
                <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                  Nilai Indikator di {desaName}
                </div>
                <div className="text-lg font-black text-amber-500 mt-1">
                  {selectedDesaResult?.scalar_text || (desaScalarVal !== null ? `${formatVal(desaScalarVal)} ${indicatorUnit}` : 'Belum ada data')}
                </div>
                <p className="text-xs text-slate-400 mt-2 max-w-sm">
                  {pieData.length > 0
                    ? `Di kecamatan ini terdata ${allValidResults.length} dari ${results.length} desa pada ${pieData.length} kategori.`
                    : 'Indikator ini berbentuk nilai kualitatif tunggal per desa.'}
                </p>
              </div>
            )}
          </div>

          <div className={`lg:col-span-6 p-5 rounded-[16px] border shadow-sm flex flex-col ${isDark ? 'bg-slate-900/80 border-slate-700/30' : 'bg-white border-slate-200'}`}>
            {tsPoints.length >= 2 ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className={`text-[15px] font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                      Riwayat Periode di {desaName}
                    </h3>
                    <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Perkembangan {indicatorLabel} antar snapshot di database
                    </p>
                  </div>
                  <Calendar size={16} className="text-blue-500" />
                </div>
                <div className="flex-1 min-h-[260px]">
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={tsPoints} margin={{ top: 10, right: 20, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis dataKey="snapshot_date" tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11 }} />
                      <YAxis tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11 }} />
                      <RechartsTooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                        formatter={(val: any) => [`${formatVal(Number(val))} ${indicatorUnit}`, indicatorLabel]}
                      />
                      <Line type="monotone" dataKey="value" stroke="#f59e0b" strokeWidth={3} dot={{ r: 5, fill: '#f59e0b' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : siblingBarData.length > 0 ? (
              <>
                <div className="mb-3">
                  <h3 className={`text-[15px] font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>
                    Posisi {desaName} di Kecamatan
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Desa terpilih disorot warna <strong className="text-amber-500">Emas</strong> · Klik batang untuk berpindah desa
                  </p>
                </div>
                <div className="flex-1 min-h-[260px]">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart layout="vertical" data={siblingBarData} margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#334155' : '#e2e8f0'} />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={125} axisLine={false} tickLine={false} tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 10, fontWeight: 700 }} />
                      <RechartsTooltip
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '11px', fontWeight: 'bold' }}
                        formatter={(val: any) => [`${formatVal(Number(val))} ${indicatorUnit}`, indicatorLabel]}
                      />
                      <Bar
                        dataKey="value"
                        radius={[0, 5, 5, 0]}
                        barSize={16}
                        style={{ cursor: 'pointer' }}
                        onClick={(entry: any) => {
                          if (entry?.code) onHighlightRegion?.(entry.code);
                        }}
                      >
                        {siblingBarData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.isCurrent ? '#f59e0b' : '#3b82f6'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-10 text-xs text-slate-400 text-center">
                Belum ada pembanding numerik untuk ditampilkan pada filter ini.
              </div>
            )}
          </div>
        </div>

        <div className={`w-full rounded-2xl border shadow-lg flex flex-col overflow-hidden ${isDark ? 'bg-[#0f172a] border-slate-700/50' : 'bg-white border-blue-100'}`}>
          <div className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b ${isDark ? 'bg-[#1e293b]/50 border-slate-700/50' : 'bg-blue-50/30 border-blue-100/50'}`}>
            <div className="flex items-center gap-3">
              <div className="w-2 h-8 bg-amber-400 rounded-full" />
              <div>
                <h3 className={`text-base font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                  Seluruh Indikator Dataset &ldquo;{datasetLabel || 'Aktif'}&rdquo; di {desaName} ({filteredDesaIndicators.length})
                </h3>
                <p className={`text-[11px] font-semibold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Data observasi kanonik asli khusus untuk desa terpilih · Klik indikator untuk mewarnai peta
                </p>
              </div>
            </div>
            <div className={`flex items-center px-3 py-2 rounded-lg border ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-white border-slate-300'}`}>
              <Search className={`w-4 h-4 mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
              <input
                type="text"
                placeholder="Cari indikator..."
                value={desaIndicatorSearch}
                onChange={e => setDesaIndicatorSearch(e.target.value)}
                className={`bg-transparent outline-none text-xs font-semibold w-44 ${isDark ? 'text-white placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-400'}`}
              />
            </div>
          </div>

          {isDesaProfileLoading ? (
            <div className="p-12 flex items-center justify-center gap-3 text-sm text-blue-500 font-bold">
              <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              Mengambil seluruh indikator riil untuk {desaName}...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b text-[11px] uppercase tracking-wider font-black ${isDark ? 'border-slate-700/50 text-slate-400 bg-[#1e293b]/30' : 'border-slate-200 text-slate-500 bg-slate-50'}`}>
                    <th className="p-3.5 pl-5 w-14 text-center">No</th>
                    <th className="p-3.5">Indikator</th>
                    <th className="p-3.5">Nilai Riil di {desaName}</th>
                    <th className="p-3.5">Asal</th>
                    <th className="p-3.5">Snapshot & Observasi</th>
                    <th className="p-3.5 text-center pr-5">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {filteredDesaIndicators.map((ind, idx) => {
                    const isCurrent = ind.indicator_key === indicatorKey;
                    const distTop = ind.distribution && ind.distribution[0] ? ind.distribution[0] : null;
                    const hasVal = ind.value !== null && ind.value !== undefined && ind.value !== '';
                    return (
                      <tr
                        key={ind.indicator_key}
                        className={`border-b last:border-0 transition-colors ${isCurrent ? (isDark ? 'bg-amber-500/10' : 'bg-amber-50/70') : 'hover:bg-blue-50/50 dark:hover:bg-slate-800/50'} ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-slate-100 text-slate-700'}`}
                      >
                        <td className="p-3.5 pl-5 text-center font-bold text-xs text-slate-400">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[14px]">{ind.indicator_label}</span>
                            {ind.indicator_origin === 'derived' && (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${isDark ? 'bg-indigo-500/20 text-indigo-300' : 'bg-indigo-50 text-indigo-700'}`}>
                                Turunan
                              </span>
                            )}
                            {isCurrent && (
                              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                                Aktif di Peta
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          {distTop ? (
                            <div>
                              <span className="font-black text-[14px]">{distTop.category}</span>
                              <span className="text-xs ml-1.5 opacity-75">({distTop.percentage}%)</span>
                            </div>
                          ) : hasVal ? (
                            <div>
                              <span className="font-black text-[15px]">{formatVal(ind.value)}</span>
                              {ind.unit && <span className="text-xs ml-1 font-semibold opacity-70">{ind.unit}</span>}
                            </div>
                          ) : (
                            <span className="text-xs italic text-slate-400">Belum ada data</span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ind.indicator_origin === 'derived' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'}`}>
                            {ind.indicator_origin === 'derived' ? 'Turunan' : 'Sumber Asli'}
                          </span>
                        </td>
                        <td className="p-3.5 text-xs">
                          {formatDateId(ind.snapshot_date) && (
                            <div className="font-semibold">{formatDateId(ind.snapshot_date)}</div>
                          )}
                          <div className="text-[11px] opacity-75">{ind.observation_count} baris observasi</div>
                        </td>
                        <td className="p-3.5 text-center pr-5">
                          {onSelectIndicator && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectIndicator(ind.indicator_key);
                                document.getElementById('webgis-map-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }}
                              disabled={isCurrent}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${isCurrent ? 'opacity-45 cursor-default bg-amber-500/20 text-amber-600' : isDark ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-700'}`}
                            >
                              <Eye size={12} /> {isCurrent ? 'Aktif' : 'Tampilkan'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredDesaIndicators.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-xs text-slate-400">
                        Tidak ada indikator yang cocok dengan pencarian Anda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className={`w-full p-4 md:p-8 space-y-6 overflow-hidden ${isDark ? 'bg-[#071426]' : 'bg-[#f8fafc]'}`}>
        <div className="w-full border-b pb-4 border-slate-200 dark:border-slate-800">
          <h2 className={`text-[20px] font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
            Detail Analisis Data Wilayah
          </h2>
          <p className={`text-[13px] font-medium mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Ringkasan distribusi dan perbandingan nilai {indicatorLabel} di {regionName}
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className={`w-full min-h-[320px] flex flex-col items-center justify-center p-10 rounded-2xl border-2 border-dashed ${isDark ? 'bg-[#0f172a]/50 border-slate-700/50' : 'bg-blue-50/30 border-blue-200/60'}`}
        >
          <div className={`w-20 h-20 mb-5 rounded-3xl flex items-center justify-center shadow-lg ${isDark ? 'bg-slate-800 text-amber-400' : 'bg-white text-amber-500'}`}>
            <AlertCircle className="w-9 h-9" />
          </div>
          <h2 className={`text-xl font-black mb-2 tracking-tight text-center ${isDark ? 'text-white' : 'text-slate-800'}`}>
            Belum Ada Observasi pada Filter Ini
          </h2>
          <p className={`text-center max-w-lg text-sm font-medium leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            Indikator <strong>{indicatorLabel}</strong> pada cakupan <strong>{regionName}</strong> belum memiliki observasi tercatat untuk kombinasi filter aktif.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="mt-6 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all hover:scale-105 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Pilih Indikator / Filter Lain
          </button>
        </motion.div>
      </div>
    );
  }

  const sortedValidDesc = [...numericValidResults].sort((a, b) => b.value - a.value);
  const top1 = sortedValidDesc[0];
  const bottom1 = sortedValidDesc[sortedValidDesc.length - 1];
  const meanValue = numericValidResults.length > 0
    ? numericValidResults.reduce((acc, r) => acc + r.value, 0) / numericValidResults.length
    : 0;
  const villageCoveragePct = scopeVillages > 0 ? (observedVillages / scopeVillages) * 100 : 0;

  const rankedData = rankingMode === 'highest' ? sortedValidDesc : [...sortedValidDesc].reverse();
  const top10 = rankedData.slice(0, 10);
  const barChartData = isCategoricalBreaks
    ? pieData.map(p => ({ name: p.name, value: p.value, code: '', dominant: p.name, color: p.color }))
    : top10.map((r) => ({
        name: r.name || r.desaId,
        value: r.value,
        code: r.desaId,
        dominant: r.dominant_category || null,
        color: classification ? classification.getColor(r.value) : '#3b82f6',
      }));

  const filteredResults = results.filter(r => {
    const searchLow = searchTerm.toLowerCase();
    const rName = (r.name || '').toLowerCase();
    const matchesSearch = rName.includes(searchLow) || r.desaId.toLowerCase().includes(searchLow);
    if (!matchesSearch) return false;
    if (!selectedClass) return true;
    const cls = resolveRowClass(r);
    return cls.name === selectedClass;
  });

  const sortedTableRows = [...filteredResults].sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'name') {
      cmp = (a.name || a.desaId).localeCompare(b.name || b.desaId);
    } else if (sortBy === 'coverage') {
      const ca = a.coverage?.coverage_percentage ?? -1;
      const cb = b.coverage?.coverage_percentage ?? -1;
      cmp = ca - cb;
    } else if (isCategoricalBreaks) {
      cmp = String(a.scalar_text || '').localeCompare(String(b.scalar_text || ''));
    } else {
      const va = a.value !== null && a.value !== undefined && Number.isFinite(Number(a.value)) ? Number(a.value) : -Infinity;
      const vb = b.value !== null && b.value !== undefined && Number.isFinite(Number(b.value)) ? Number(b.value) : -Infinity;
      cmp = va - vb;
    }
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const totalPages = Math.max(1, Math.ceil(sortedTableRows.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const currentTableData = sortedTableRows.slice((safePage - 1) * itemsPerPage, safePage * itemsPerPage);
  const metricLabel = indicatorLabel;

  const toggleSort = (col: 'value' | 'name' | 'coverage') => {
    if (sortBy === col) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'name' ? 'asc' : 'desc');
    }
    setCurrentPage(1);
  };

  const fadeInUp = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.45 } } };
  const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } };

  const exportCsv = () => {
    const includeParent = regionName && regionName !== 'Provinsi Lampung';
    const includeUnit = Boolean(indicatorUnit);
    const includeDom = sortedTableRows.some(r => Boolean(r.dominant_category));
    const includeCov = sortedTableRows.some(r => Boolean(r.coverage && r.coverage.scope_village_count > 0));
    const includeSnap = Boolean(
      snapshotDate || sortedTableRows.some(r => Boolean(r.selected_max_snapshot_date))
    );

    const header = [
      'No',
      'Kode Wilayah',
      'Nama Wilayah',
      'Tingkatan',
      ...(includeParent ? ['Wilayah Induk'] : []),
      'Dataset',
      'Indikator',
      'Nilai',
      ...(includeUnit ? ['Satuan'] : []),
      ...(includeDom ? ['Kategori Dominan'] : []),
      ...(includeCov ? ['Desa Terdata', 'Total Desa', 'Cakupan (%)'] : []),
      'Status Data',
      'Kelas Nilai',
      ...(includeSnap ? ['Tanggal Snapshot'] : []),
    ];

    const lines = sortedTableRows.map((row, index) => {
      const cls = resolveRowClass(row);
      const hasData =
        Boolean(row.scalar_text) ||
        (row.value !== null && row.value !== undefined && Number.isFinite(Number(row.value)));
      const valStr = row.scalar_text
        ? row.scalar_text
        : row.value !== null && row.value !== undefined && Number.isFinite(Number(row.value))
          ? String(row.value)
          : '';
      const obs = row.coverage?.observed_village_count ?? '';
      const scp = row.coverage?.scope_village_count ?? '';
      const pct = row.coverage ? row.coverage.coverage_percentage.toFixed(1) : '';
      const snap = row.selected_max_snapshot_date || snapshotDate || '';
      return [
        index + 1,
        row.desaId,
        row.name || row.desaId,
        childType,
        ...(includeParent ? [regionName] : []),
        datasetLabel || '-',
        indicatorLabel,
        valStr,
        ...(includeUnit ? [row.unit || indicatorUnit || ''] : []),
        ...(includeDom ? [row.dominant_category || ''] : []),
        ...(includeCov ? [obs, scp, pct] : []),
        hasData ? 'Terdata' : 'Belum Ada Data',
        cls.name,
        ...(includeSnap ? [snap] : []),
      ];
    });

    const csvContent = '\uFEFF' + [header, ...lines].map(r => r.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `webgis-${(datasetLabel || indicatorLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${regionName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openReport = () => {
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) return;
    const dLogo1 = toAbsAssetUrl(logoDiskominfotik);
    const dLogo2 = toAbsAssetUrl(logoLampung);
    const dLogo3 = toAbsAssetUrl(logoBentang);
    const snapHeader = formatDateId(snapshotDate);

    const reportRows = sortedTableRows.map((row, index) => {
      const cls = resolveRowClass(row);
      const valText = row.scalar_text
        ? row.scalar_text
        : row.value !== null && row.value !== undefined
          ? (row.dominant_category ? `${row.dominant_category} (${formatVal(row.value)}%)` : `${formatVal(row.value)} ${row.unit || indicatorUnit}`)
          : 'Belum ada data';
      const covText = row.coverage && row.coverage.scope_village_count > 0
        ? `${row.coverage.observed_village_count.toLocaleString('id-ID')}/${row.coverage.scope_village_count.toLocaleString('id-ID')} (${row.coverage.coverage_percentage.toFixed(0)}%)`
        : '-';
      return `<tr>
        <td class="center">${index + 1}</td>
        <td class="mono">${escapeHtml(row.desaId)}</td>
        <td><strong>${escapeHtml(row.name || row.desaId)}</strong></td>
        <td class="number">${escapeHtml(valText)}</td>
        <td class="number">${escapeHtml(covText)}</td>
        <td><span class="dot" style="background:${escapeHtml(cls.color)}"></span>${escapeHtml(cls.name)}</td>
      </tr>`;
    }).join('');

    reportWindow.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan ${escapeHtml(indicatorLabel)} - ${escapeHtml(regionName)}</title><style>
      @page{size:A4 portrait;margin:14mm 15mm}
      *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
      body{font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#1e293b;line-height:1.45;font-size:11px;margin:0}
      .kop{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;border-bottom:3px solid #0f2040;padding-bottom:10px;margin-bottom:16px}
      .logos-left{display:flex;gap:10px;align-items:center}.logos-right{display:flex;justify-content:flex-end}
      .kop img{height:38px;width:auto;object-fit:contain}
      .brand{text-align:center}.brand h1{margin:0;font-size:15px;letter-spacing:.12em;color:#0f2040;font-weight:800}.brand p{margin:2px 0 0;font-size:10px;color:#64748b}
      .doc-title{margin-bottom:14px}.doc-title h2{margin:0 0 4px;font-size:17px;color:#0f172a}.doc-title p{margin:0;color:#475569;font-size:11px}
      .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
      .kpi-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px}
      .kpi-label{font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;letter-spacing:.05em}
      .kpi-val{font-size:12px;font-weight:800;color:#0f172a;margin-top:2px}
      table{width:100%;border-collapse:collapse;margin-top:6px}
      thead{display:table-header-group}
      tr{break-inside:avoid}
      th{background:#0f2040;color:#fff;text-align:left;padding:8px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.04em}
      td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
      tbody tr:nth-child(even){background:#f8fafc}
      .number{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}.center{text-align:center}.mono{font-family:monospace;color:#64748b;font-size:10px}
      .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:middle}
      .footer{margin-top:18px;padding-top:8px;border-top:1px solid #cbd5e1;font-size:9.5px;color:#64748b;display:flex;justify-content:space-between}
    </style></head><body>
      <div class="kop">
        <div class="logos-left"><img src="${escapeHtml(dLogo1)}" alt="Diskominfotik"/><img src="${escapeHtml(dLogo2)}" alt="Lampung"/></div>
        <div class="brand"><h1>BENTANG LAMPUNG</h1><p>Sistem Informasi Geografis Pemerintah Provinsi Lampung</p></div>
        <div class="logos-right"><img src="${escapeHtml(dLogo3)}" alt="Bentang Lampung"/></div>
      </div>
      <div class="doc-title">
        <h2>Laporan Analisis WebGIS: ${escapeHtml(indicatorLabel)}</h2>
        <p>${datasetLabel ? `Dataset: ${escapeHtml(datasetLabel)} · ` : ''}Cakupan Wilayah: ${escapeHtml(regionName)} (${escapeHtml(childType)})${snapHeader ? ` · Periode: ${escapeHtml(snapHeader)}` : ''}</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Tertinggi</div><div class="kpi-val">${escapeHtml(top1 ? `${top1.name || top1.desaId} (${formatVal(top1.value)} ${indicatorUnit})` : (pieData[0]?.name || '-'))}</div></div>
        <div class="kpi-box"><div class="kpi-label">Rata-rata Wilayah</div><div class="kpi-val">${escapeHtml(numericValidResults.length > 0 ? `${formatVal(meanValue)} ${indicatorUnit}` : '-')}</div></div>
        <div class="kpi-box"><div class="kpi-label">Terendah</div><div class="kpi-val">${escapeHtml(bottom1 ? `${bottom1.name || bottom1.desaId} (${formatVal(bottom1.value)} ${indicatorUnit})` : '-')}</div></div>
        <div class="kpi-box"><div class="kpi-label">Cakupan Data</div><div class="kpi-val">${escapeHtml(`${allValidResults.length}/${results.length} ${childType}${scopeVillages > 0 ? ` (${villageCoveragePct.toFixed(1)}% desa)` : ''}`)}</div></div>
      </div>
      <table><thead><tr><th class="center">No</th><th>Kode</th><th>Nama ${escapeHtml(childType)}</th><th class="number">Nilai (${escapeHtml(indicatorUnit || '-')})</th><th class="number">Cakupan Desa</th><th>Kelas Nilai</th></tr></thead><tbody>${reportRows}</tbody></table>
      <div class="footer"><span>Sumber: Basis Data Kanonik Terverifikasi BENTANG LAMPUNG</span><span>Dicetak: ${new Date().toLocaleDateString('id-ID')}</span></div>
      <script>window.onload=function(){window.print();}</script>
    </body></html>`);
    reportWindow.document.close();
  };

  return (
    <div className={`w-full px-4 py-6 md:px-6 md:py-8 space-y-5 overflow-hidden ${isDark ? 'bg-[#071426]' : 'bg-[#f8fafc]'}`}>
      <style>{`.webgis-report-header { display: none; } @media print { body * { visibility: hidden !important; } #webgis-print-root, #webgis-print-root * { visibility: visible !important; } #webgis-print-root { position: absolute !important; inset: 0 !important; width: 100% !important; background: #fff !important; color: #0f172a !important; } .leaflet-control-container, button, input, select { visibility: hidden !important; } .webgis-report-header { display: flex !important; } }`}</style>
      <div className={`webgis-report-header items-center justify-between gap-4 border-b-2 border-blue-900 pb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
        <img src={logoDiskominfotik} alt="Diskominfotik Provinsi Lampung" className="h-12 w-auto object-contain" />
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-[0.24em] text-blue-700 dark:text-blue-300">BENTANG LAMPUNG</div>
          <h2 className="mt-1 text-xl font-black">Laporan WebGIS Tematik</h2>
          <p className="mt-1 text-xs text-slate-500">{regionName} | {indicatorLabel} | Satuan {indicatorUnit}</p>
        </div>
        <img src={logoLampung} alt="Provinsi Lampung" className="h-12 w-auto object-contain" />
      </div>

      <div className={`w-full rounded-2xl border p-5 shadow-sm ${isDark ? 'bg-[#0B192C]/90 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-md uppercase tracking-wider">
                {childType}
              </span>
              {categoryLabel && (
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md uppercase tracking-wider ${isDark ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  {categoryLabel}
                </span>
              )}
              {indicatorOrigin === 'derived' && (
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md ${isDark ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'}`}>
                  Indikator Turunan
                </span>
              )}
              {activeDimEntries.map(([k, v]) => (
                <span key={k} className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md ${isDark ? 'bg-slate-800 text-slate-200 border border-slate-700' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                  <Layers size={11} className="text-amber-500" /> {k.replace(/_/g, ' ')}: <strong>{v}</strong>
                </span>
              ))}
            </div>
            <h2 className={`text-[20px] md:text-[22px] font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
              Detail Analisis: {indicatorLabel}
            </h2>
            <p className={`text-xs md:text-sm font-medium mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {datasetLabel ? <>Dataset <strong>{datasetLabel}</strong> · </> : null}
              Cakupan <strong className="text-blue-600 dark:text-blue-400">{regionName}</strong>
              {indicatorUnit ? <> · Satuan <strong>{indicatorUnit}</strong></> : null}
              {snapshotDate ? <> · Periode <strong>{formatDateId(snapshotDate)}</strong></> : null}
            </p>
          </div>
          {pieData.length > 0 && !isCategoricalBreaks && (
            <button
              type="button"
              onClick={() => setShowClassDetails(true)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${isDark ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
            >
              <BarChart3 size={14} className="text-blue-500" />
              Rincian Interval Kelas
            </button>
          )}
        </div>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-4 w-full">

        <motion.div variants={fadeInUp} className={`lg:col-span-5 p-5 rounded-[16px] border shadow-sm flex flex-col ${isDark ? 'bg-slate-900/80 border-slate-700/30' : 'bg-white border-slate-200'}`}>
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className={`text-[15px] font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                {isCategoricalBreaks ? 'Komposisi Kategori Wilayah' : 'Distribusi Kelas Wilayah'}
              </h3>
              <p className={`text-[11px] font-medium mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Klik item di bawah untuk memfilter tabel</p>
            </div>
            {selectedClass && (
              <button
                type="button"
                onClick={() => { setSelectedClass(''); setCurrentPage(1); }}
                className="text-[11px] font-bold text-amber-500 hover:underline"
              >
                Reset Filter
              </button>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-center items-center min-h-[220px]">
            {pieData.length > 0 ? (
              <div className="w-full max-w-[230px] h-[220px] relative mx-auto">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%" cy="50%" innerRadius={56} outerRadius={86}
                      paddingAngle={3} dataKey="value" stroke="none"
                      style={{ cursor: 'pointer' }}
                      onClick={(entry: any) => {
                        if (entry?.name) {
                          setSelectedClass(prev => (prev === entry.name ? '' : entry.name));
                          setCurrentPage(1);
                        }
                      }}
                    >
                      {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '11px' }}
                      formatter={(val: any) => [`${val} ${childType}`, 'Jumlah']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-10 text-center">Belum ada kelas nilai terhitung</div>
            )}
          </div>

          <div className="mt-3 space-y-1.5">
            {pieData.map((item, i) => {
              const isSelected = selectedClass === item.name;
              return (
                <button
                  type="button"
                  key={i}
                  onClick={() => {
                    setSelectedClass(prev => (prev === item.name ? '' : item.name));
                    setCurrentPage(1);
                  }}
                  className={`w-full flex justify-between items-center p-2 rounded-lg transition-colors text-left ${isSelected ? (isDark ? 'bg-blue-500/20 ring-1 ring-blue-400' : 'bg-blue-50 ring-1 ring-blue-400') : 'hover:bg-slate-100/60 dark:hover:bg-white/5'}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className={`text-[11px] font-bold truncate ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{item.name}</span>
                    {!item.isCat && (
                      <span className={`text-[10px] hidden sm:inline ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        ({formatVal(item.min)}–{formatVal(item.max)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.value} {childType}</span>
                    <span className={`text-[11px] font-black ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{item.percentage.toFixed(0)}%</span>
                  </div>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSelectedClass(prev => (prev === 'Belum ada data' ? '' : 'Belum ada data'));
                setCurrentPage(1);
              }}
              className={`w-full flex justify-between items-center p-2 pt-2.5 border-t border-slate-200 dark:border-slate-700/30 rounded-b-lg text-left ${selectedClass === 'Belum ada data' ? (isDark ? 'bg-slate-800' : 'bg-slate-100') : 'hover:bg-slate-100/50 dark:hover:bg-white/5'}`}
            >
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0" />
                <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Belum ada data</span>
              </div>
              <span className={`text-[11px] font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {missingResults.length} {childType}
              </span>
            </button>
          </div>
        </motion.div>

        <motion.div variants={fadeInUp} className={`lg:col-span-7 p-5 rounded-[16px] border shadow-sm flex flex-col ${isDark ? 'bg-slate-900/80 border-slate-700/30' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h3 className={`text-[15px] font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                {isCategoricalBreaks
                  ? `Sebaran Kategori pada ${childType}`
                  : rankingMode === 'highest'
                    ? `10 ${childType} Nilai Tertinggi`
                    : `10 ${childType} Nilai Terendah`}
              </h3>
              <p className={`text-[11px] font-medium mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {isCategoricalBreaks
                  ? `Jumlah ${childType.toLowerCase()} per kategori ${indicatorLabel}`
                  : `Perbandingan wilayah berdasarkan ${indicatorLabel} (klik batang untuk menyorot di peta)`}
              </p>
            </div>
            {!isCategoricalBreaks && (
              <div className="flex shrink-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5">
                <button type="button" onClick={() => setRankingMode('highest')} className={`rounded-[6px] px-2.5 py-1 text-[11px] font-bold transition-colors ${rankingMode === 'highest' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Tertinggi</button>
                <button type="button" onClick={() => setRankingMode('lowest')} className={`rounded-[6px] px-2.5 py-1 text-[11px] font-bold transition-colors ${rankingMode === 'lowest' ? 'bg-amber-500 text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>Terendah</button>
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col justify-center min-h-[300px]">
            {barChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart layout="vertical" data={barChartData} margin={{ top: 4, right: 20, left: 4, bottom: 4 }} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={isDark ? '#334155' : '#e2e8f0'} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={125} axisLine={false} tickLine={false} tick={{ fill: isDark ? '#cbd5e1' : '#475569', fontSize: 11, fontWeight: 700 }} />
                  <RechartsTooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold', fontSize: '12px' }}
                    formatter={(value: any, _name: any, item: any) => [
                      isCategoricalBreaks
                        ? `${value} ${childType}`
                        : item?.payload?.dominant
                          ? `${item.payload.dominant} (${formatVal(Number(value))}%)`
                          : `${formatVal(Number(value ?? 0))} ${indicatorUnit}`,
                      indicatorLabel
                    ]}
                  />
                  <Bar
                    dataKey="value"
                    radius={[0, 6, 6, 0]}
                    barSize={18}
                    style={{ cursor: isCategoricalBreaks ? 'default' : 'pointer' }}
                    onClick={(entry: any) => {
                      if (!isCategoricalBreaks && entry?.code) onHighlightRegion?.(entry.code);
                    }}
                  >
                    {barChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-xs text-slate-400 text-center">Belum ada wilayah terukur untuk ditampilkan dalam grafik</div>
            )}
          </div>
        </motion.div>
      </motion.div>


      {showClassDetails && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className={`max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${isDark ? 'border-slate-700 bg-[#0f172a] text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-black">Distribusi Lengkap Wilayah</h3>
                <p className="mt-1 text-xs text-slate-500">Interval kelas nilai {indicatorLabel} di {regionName}</p>
              </div>
              <button type="button" onClick={() => setShowClassDetails(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Tutup"><X size={18} /></button>
            </div>
            <div className="max-h-[calc(85vh-90px)] space-y-2 overflow-y-auto p-5">
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {item.isCat
                        ? `${item.value} ${childType}`
                        : `Rentang: ${formatVal(item.min)} – ${formatVal(item.max)} ${indicatorUnit} · ${item.value} ${childType}`}
                    </div>
                  </div>
                  <strong className="text-sm text-blue-600 dark:text-blue-300">{item.percentage.toFixed(1)}%</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <motion.div variants={fadeInUp} initial="hidden" animate="visible" className={`w-full rounded-2xl border shadow-lg flex flex-col overflow-hidden ${isDark ? 'bg-[#0f172a] border-slate-700/50' : 'bg-white border-blue-100 shadow-blue-900/5'}`}>

        <div className={`p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b ${isDark ? 'bg-[#1e293b]/50 border-slate-700/50' : 'bg-blue-50/30 border-blue-100/50'}`}>
          <div className="flex items-center gap-3">
            <div className="w-2 h-8 bg-amber-400 rounded-full shadow-sm shadow-amber-400/20" />
            <div>
              <h3 className={`text-base font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>Daftar Rinci {childType} ({sortedTableRows.length})</h3>
              <p className={`text-[11px] font-semibold mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Data riil {indicatorLabel} di {regionName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className={`flex items-center px-3 py-2 rounded-lg border ${isDark ? 'bg-slate-900/80 border-slate-700' : 'bg-white border-slate-300'}`}>
              <Search className={`w-4 h-4 mr-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
              <input
                type="text"
                placeholder={`Cari nama / kode...`}
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className={`bg-transparent outline-none text-xs font-semibold w-36 md:w-48 ${isDark ? 'text-white placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-400'}`}
              />
            </div>
            <select
              value={selectedClass}
              onChange={(e) => { setSelectedClass(e.target.value); setCurrentPage(1); }}
              className={`px-3 py-2 rounded-lg text-xs font-bold border outline-none cursor-pointer ${isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`}
            >
              <option value="">Semua Kelas ({results.length})</option>
              {(classification?.breaks || []).map((b, i) => {
                const name = b.categoryLabel || getClassName(i, classification?.breaks.length || 0);
                return <option key={i} value={name}>{name}</option>;
              })}
              <option value="Belum ada data">Belum ada data ({missingResults.length})</option>
            </select>
            <button
              type="button"
              onClick={exportCsv}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-all ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border-slate-700' : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-300'}`}
            >
              <FileSpreadsheet className="w-4 h-4" /> Ekspor CSV
            </button>
            <button
              type="button"
              onClick={openReport}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white transition-all shadow-sm bg-blue-600 hover:bg-blue-700 border border-blue-500"
            >
              <Download className="w-4 h-4" /> Unduh PDF
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b text-[11px] uppercase tracking-wider font-black ${isDark ? 'border-slate-700/50 text-slate-400 bg-[#1e293b]/30' : 'border-slate-200 text-slate-500 bg-slate-50'}`}>
                <th className="p-3.5 pl-5 w-14 text-center">No</th>
                <th className="p-3.5">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-blue-500">
                    Nama {childType} <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="p-3.5">
                  <button type="button" onClick={() => toggleSort('value')} className="inline-flex items-center gap-1 hover:text-blue-500">
                    {metricLabel} <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="p-3.5">
                  <button type="button" onClick={() => toggleSort('coverage')} className="inline-flex items-center gap-1 hover:text-blue-500">
                    Cakupan Desa <ArrowUpDown size={12} />
                  </button>
                </th>
                <th className="p-3.5">Kelas Nilai</th>
                <th className="p-3.5 text-center pr-5">Tindakan</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {currentTableData.map((row, i) => {
                const cls = resolveRowClass(row);
                const hasScalar = Boolean(row.scalar_text);
                const hasVal = row.value !== null && row.value !== undefined && Number.isFinite(Number(row.value));
                const cov = row.coverage;
                return (
                  <tr key={row.desaId} className={`border-b last:border-0 hover:bg-blue-50/50 dark:hover:bg-slate-800/50 transition-colors ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-slate-100 text-slate-700'}`}>
                    <td className="p-3.5 pl-5 font-bold text-center text-slate-400 text-xs">
                      {String((safePage - 1) * itemsPerPage + i + 1).padStart(2, '0')}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-start gap-2">
                        <MapPin size={14} className="text-amber-500 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-[14px] leading-snug">{row.name || row.desaId}</div>
                          <div className="text-[11px] font-mono opacity-60">{row.desaId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      {hasScalar ? (
                        <span className="font-black text-[14px]">{row.scalar_text}</span>
                      ) : hasVal ? (
                        <div>
                          <span className="font-black text-[15px]">{formatVal(row.value)}</span>
                          <span className="text-xs ml-1 font-semibold opacity-70">
                            {row.dominant_category ? `% · Dominan: ${row.dominant_category}` : (row.unit || indicatorUnit)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs italic text-slate-400">Belum ada data</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      {cov && cov.scope_village_count > 0 ? (
                        <div className="min-w-[120px]">
                          <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                            <span>{cov.observed_village_count.toLocaleString('id-ID')}/{cov.scope_village_count.toLocaleString('id-ID')} desa</span>
                            <span className="font-bold">{cov.coverage_percentage.toFixed(0)}%</span>
                          </div>
                          <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                            <div
                              className={`h-full rounded-full ${cov.coverage_percentage >= 99.9 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, cov.coverage_percentage))}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full shadow-sm shrink-0" style={{ backgroundColor: cls.color }} />
                        <span
                          className="font-bold text-xs border px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap"
                          style={{ borderColor: cls.color, color: cls.color, backgroundColor: `${cls.color}15` }}
                        >
                          {cls.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 text-center pr-5">
                      <button
                        type="button"
                        onClick={() => onHighlightRegion?.(row.desaId)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:scale-105 active:scale-95 whitespace-nowrap ${isDark ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-700'}`}
                      >
                        <Eye size={12} /> Lihat di Peta
                      </button>
                    </td>
                  </tr>
                );
              })}

              {currentTableData.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-14 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <Search size={30} className="mb-3 opacity-50" />
                      <p className="font-bold text-sm">Tidak ada wilayah yang cocok dengan pencarian atau filter kelas.</p>
                      <p className="text-xs mt-1">Coba ubah kata kunci atau pilih "Semua Kelas".</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className={`p-4 flex items-center justify-between text-xs font-semibold border-t ${isDark ? 'bg-[#1e293b]/30 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}>
            <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
              Menampilkan {(safePage - 1) * itemsPerPage + 1} - {Math.min(safePage * itemsPerPage, sortedTableRows.length)} dari {sortedTableRows.length} data
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${isDark ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-200 text-slate-600'}`}
              >
                <ChevronLeft size={16} />
              </button>

              <div className="flex gap-1 px-2">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 5 && safePage > 3) {
                    pageNum = safePage - 2 + i;
                    if (pageNum > totalPages) pageNum = totalPages - 4 + i;
                  }

                  return (
                    <button
                      type="button"
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg font-bold flex items-center justify-center transition-all ${safePage === pageNum ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30' : isDark ? 'hover:bg-slate-700 text-slate-400' : 'hover:bg-slate-200 text-slate-600'}`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className={`p-2 rounded-lg transition-colors disabled:opacity-30 ${isDark ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-200 text-slate-600'}`}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}