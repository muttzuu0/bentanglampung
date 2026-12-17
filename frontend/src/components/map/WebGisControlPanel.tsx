import React, { useState, useEffect, useMemo } from 'react';
import { ChevronRight, ChevronDown, Shield, Users, Stethoscope, BookOpen, Tractor, Home, Filter, X, Layers, CheckCircle2, Trees, Compass } from 'lucide-react';
import type { WilayahFeature } from '@/types';
import { SearchableCombobox } from './SearchableCombobox';
import { SearchComponent } from './SearchComponent';
import { pickPrimaryIndicator } from './ThematicEngine';
import { useCanonicalDatasets } from '@/services';
import {
  PRODESKEL_CATEGORIES,
  getFilterableDimensions,
  getVisibleWebGisIndicators,
  resolveProdeskelCategory,
} from '@/config/prodeskelTaxonomy';

type TabType = 'administrasi' | 'tematik';

interface WebGisControlPanelProps {
  isDark: boolean;
  onSearchSelect: (f: WilayahFeature) => void;
  activeDatasetId: string;
  activeIndicatorId: string;
  activeDimensions?: Record<string, string>;
  onApplyFilter: (datasetId: string, indicatorId: string, dimensions?: Record<string, string>) => void;
  activeKabCode: string;
  activeKecCode: string;
  activeDesaCode: string;
  onSelectKab: (code: string) => void;
  onSelectKec: (code: string) => void;
  onSelectDesa: (code: string) => void;
  factualKabOptions: { value: string; label: string }[];
  factualKecOptions: { value: string; label: string }[];
  factualDesaOptions: { value: string; label: string }[];
  availabilityMap?: Record<string, { has_data: boolean; row_count: number }>;
  selectedIndicators?: Array<{ datasetKey: string; indicatorKey: string }>;
  onSelectedIndicatorsChange?: (indicators: Array<{ datasetKey: string; indicatorKey: string }>) => void;
}

interface NormalizedIndicator {
  id: string;
  label: string;
  origin?: 'source' | 'derived';
  unit?: string;
}

interface NormalizedDataset {
  id: string;
  label: string;
  category: string;
  indicators: NormalizedIndicator[];
  dimensions?: Array<{ field: string; label: string; options: string[] }>;
  canonical_fact_rows?: number;
  period_options?: string[];
}

export function WebGisControlPanel({
  isDark,
  onSearchSelect,
  activeDatasetId,
  activeIndicatorId,
  activeDimensions = {},
  onApplyFilter,
  activeKabCode,
  activeKecCode,
  activeDesaCode,
  onSelectKab,
  onSelectKec,
  onSelectDesa,
  factualKabOptions,
  factualKecOptions,
  factualDesaOptions,
  availabilityMap,
}: WebGisControlPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('tematik');

  const { data: canonicalData, isLoading: isCanonicalLoading } = useCanonicalDatasets();

  const CATEGORY_STYLE_MAP: Record<string, {
    title: string;
    shortTitle: string;
    icon: React.ReactNode;
    color: string;
    activeBg: string;
  }> = {
    KEPENDUDUKAN: {
      title: 'Kependudukan & Kesejahteraan',
      shortTitle: 'PENDUDUK',
      icon: <Users size={18} strokeWidth={2.4} />,
      color: 'text-amber-500',
      activeBg: 'bg-[#003399]',
    },
    KESEHATAN: {
      title: 'Kesehatan & Sanitasi',
      shortTitle: 'KESEHATAN',
      icon: <Stethoscope size={18} strokeWidth={2.4} />,
      color: 'text-emerald-500',
      activeBg: 'bg-[#065f46]',
    },
    PENDIDIKAN: {
      title: 'Pendidikan',
      shortTitle: 'PENDIDIKAN',
      icon: <BookOpen size={18} strokeWidth={2.4} />,
      color: 'text-orange-500',
      activeBg: 'bg-[#9a3412]',
    },
    PRODUKSI: {
      title: 'Produksi & Ekonomi',
      shortTitle: 'PRODUKSI',
      icon: <Tractor size={18} strokeWidth={2.4} />,
      color: 'text-lime-500',
      activeBg: 'bg-[#3f6212]',
    },
    PRASARANA: {
      title: 'Prasarana Wilayah',
      shortTitle: 'PRASARANA',
      icon: <Home size={18} strokeWidth={2.4} />,
      color: 'text-teal-500',
      activeBg: 'bg-[#0f766e]',
    },
    LAHAN: {
      title: 'Tata Guna Lahan & Hutan',
      shortTitle: 'LAHAN',
      icon: <Trees size={18} strokeWidth={2.4} />,
      color: 'text-green-500',
      activeBg: 'bg-[#15803d]',
    },
    SOSBUDPAR: {
      title: 'Sosial, Budaya & Pariwisata',
      shortTitle: 'SOSBUDPAR',
      icon: <Compass size={18} strokeWidth={2.4} />,
      color: 'text-rose-500',
      activeBg: 'bg-[#9f1239]',
    },
    PEMDES: {
      title: 'Pemerintahan & Kelembagaan',
      shortTitle: 'PEMDES',
      icon: <Shield size={18} strokeWidth={2.4} />,
      color: 'text-indigo-500',
      activeBg: 'bg-[#3730a3]',
    },
  };

  const datasetList: NormalizedDataset[] = useMemo(() => {
    if (!canonicalData?.datasets) return [];
    return canonicalData.datasets.map(d => {
      const visibleInds = getVisibleWebGisIndicators(d);
      const mappedInds = visibleInds.map(i => ({
        id: i.indicator_key,
        label: i.indicator_label,
        origin: i.indicator_origin,
        unit: i.unit,
      }));
      const primaryInd = pickPrimaryIndicator(mappedInds);
      const orderedInds = primaryInd
        ? [primaryInd, ...mappedInds.filter(i => i.id !== primaryInd.id)]
        : mappedInds;
      return {
        id: d.dataset_key,
        label: d.display_name,
        category: resolveProdeskelCategory(d),
        indicators: orderedInds,
        dimensions: getFilterableDimensions(d),
        canonical_fact_rows: d.canonical_fact_rows,
        period_options: d.period_options,
      };
    });
  }, [canonicalData]);

  const categoryList = useMemo(() => {
    const presentKeys = new Set(datasetList.map(d => d.category));
    const orderedKeys = PRODESKEL_CATEGORIES.map(c => c.key).filter(
      k => presentKeys.size === 0 || presentKeys.has(k)
    );
    return orderedKeys.map(key => {
      const style = CATEGORY_STYLE_MAP[key] || {
        title: key,
        shortTitle: key,
        icon: <Layers size={18} strokeWidth={2.4} />,
        color: 'text-blue-500',
        activeBg: 'bg-blue-700',
      };
      return {
        id: key,
        title: style.title,
        shortTitle: style.shortTitle,
        icon: style.icon,
        color: style.color,
        activeBg: style.activeBg,
      };
    });
  }, [datasetList]);

  const defaultDatasetId = activeDatasetId || datasetList[0]?.id || '';
  const [selectedCatId, setSelectedCatId] = useState<string>(defaultDatasetId);
  const [expandedDatasetId, setExpandedDatasetId] = useState<string | null>(defaultDatasetId || null);
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>('');
  const [selectedDimensions, setSelectedDimensions] = useState<Record<string, string>>(activeDimensions);

  useEffect(() => {
    setSelectedDimensions(activeDimensions);
  }, [activeDimensions]);

  useEffect(() => {
    if (activeDatasetId && datasetList.length > 0) {
      setSelectedCatId(activeDatasetId);
      setExpandedDatasetId(activeDatasetId);
      const dataset = datasetList.find(item => item.id === activeDatasetId);
      if (dataset) setActiveCategoryKey(dataset.category);
      return;
    }
    if (!activeCategoryKey && categoryList[0]) {
      setActiveCategoryKey(categoryList[0].id);
    }
  }, [activeCategoryKey, activeDatasetId, categoryList, datasetList]);

  const activeCategory = categoryList.find(group => group.id === activeCategoryKey);
  const activeCategoryDatasets = useMemo(() => {
    const filtered = datasetList.filter(dataset => dataset.category === activeCategoryKey);
    if (!availabilityMap) return filtered;
    return [...filtered].sort((a, b) => {
      const aHas = availabilityMap[a.id]?.has_data !== false ? 1 : 0;
      const bHas = availabilityMap[b.id]?.has_data !== false ? 1 : 0;
      return bHas - aHas;
    });
  }, [datasetList, activeCategoryKey, availabilityMap]);

  const sanitizeDimensionsForDataset = (dataset: NormalizedDataset, dims: Record<string, string>) => {
    const allowed = new Set((dataset.dimensions || []).map(d => d.field));
    const next: Record<string, string> = {};
    Object.entries(dims || {}).forEach(([k, v]) => {
      if (allowed.has(k) && v) next[k] = v;
    });
    return next;
  };

  const handleSelectDatasetAndFirstIndicator = (dataset: NormalizedDataset) => {
    setSelectedCatId(dataset.id);
    const cleanDims = sanitizeDimensionsForDataset(dataset, selectedDimensions);
    setSelectedDimensions(cleanDims);
    if (dataset.indicators && dataset.indicators.length > 0) {
      const primary = pickPrimaryIndicator(dataset.indicators) || dataset.indicators[0];
      const targetIndicator =
        activeDatasetId === dataset.id && dataset.indicators.some(i => i.id === activeIndicatorId)
          ? activeIndicatorId
          : (primary?.id || '');
      if (targetIndicator) {
        onApplyFilter(dataset.id, targetIndicator, cleanDims);
      }
    }
  };

  const handleActivateIndicator = (dataset: NormalizedDataset, indId: string) => {
    setSelectedCatId(dataset.id);
    const cleanDims = sanitizeDimensionsForDataset(dataset, selectedDimensions);
    setSelectedDimensions(cleanDims);
    onApplyFilter(dataset.id, indId, cleanDims);
  };

  const activeWilayahLabel = useMemo(() => {
    if (activeDesaCode && factualDesaOptions.length > 0) {
      const match = factualDesaOptions.find(d => d.value === activeDesaCode);
      if (match) return `Desa ${match.label}`;
    }
    if (activeKecCode && factualKecOptions.length > 0) {
      const match = factualKecOptions.find(k => k.value === activeKecCode);
      if (match) return `Kecamatan ${match.label}`;
    }
    if (activeKabCode && factualKabOptions.length > 0) {
      const match = factualKabOptions.find(k => k.value === activeKabCode);
      if (match) return match.label;
    }
    return 'Seluruh Provinsi Lampung';
  }, [activeKabCode, activeKecCode, activeDesaCode, factualKabOptions, factualKecOptions, factualDesaOptions]);

  const activeDatasetMeta = useMemo(
    () => datasetList.find(d => d.id === activeDatasetId) || null,
    [datasetList, activeDatasetId]
  );

  const activeIndicatorMeta = useMemo(
    () => activeDatasetMeta?.indicators.find(i => i.id === activeIndicatorId) || null,
    [activeDatasetMeta, activeIndicatorId]
  );

  return (
    <div className={`flex flex-col w-full h-full ${isDark ? 'text-white' : 'text-slate-800'}`}>
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-amber-500/20">
          <div className="flex flex-col gap-2.5 p-3">
            <div className={`px-3 py-2 rounded-[10px] border text-[11px] leading-snug ${isDark ? 'bg-[#0F2040]/90 border-slate-700/70' : 'bg-blue-50/70 border-blue-200/80'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`font-[800] uppercase tracking-wider text-[9px] ${isDark ? 'text-amber-400' : 'text-blue-700'}`}>
                  Filter Aktif
                </span>
                <span className={`text-[10px] font-[700] truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {activeWilayahLabel}
                </span>
              </div>
              <div className={`font-[700] truncate mt-0.5 ${isDark ? 'text-white' : 'text-slate-800'}`} title={activeIndicatorMeta?.label || activeDatasetMeta?.label}>
                {activeIndicatorMeta?.label || activeDatasetMeta?.label || 'Memuat indikator...'}
              </div>
            </div>
            <div>
              {activeTab === 'administrasi' ? (
                <SearchComponent onSelect={onSearchSelect} isDark={isDark} />
              ) : (
                <DataSearchComponent
                  datasetList={datasetList}
                  onSelect={(d, i) => {
                    const found = datasetList.find(item => item.id === d);
                    const cleanDims = found ? sanitizeDimensionsForDataset(found, selectedDimensions) : {};
                    setSelectedDimensions(cleanDims);
                    onApplyFilter(d, i, cleanDims);
                    setSelectedCatId(d);
                    setExpandedDatasetId(d);
                    if (found) setActiveCategoryKey(found.category);
                  }}
                  isDark={isDark}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-[#0F2040] rounded-[12px] p-1 h-[46px] border border-slate-200 dark:border-slate-700/50">
              <button
                onClick={() => setActiveTab('administrasi')}
                className={`text-[13px] font-[700] rounded-[8px] transition-all flex items-center justify-center whitespace-nowrap leading-none ${activeTab === 'administrasi' ? 'bg-white dark:bg-[#1a365d] shadow text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                GEOGRAFI
              </button>
              <button
                onClick={() => setActiveTab('tematik')}
                className={`text-[13px] font-[700] rounded-[8px] transition-all flex items-center justify-center whitespace-nowrap leading-none ${activeTab === 'tematik' ? 'bg-white dark:bg-[#1a365d] shadow text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                KATEGORI DATA
              </button>
            </div>

            {activeTab === 'administrasi' && (
              <div className="flex flex-col gap-3 bg-slate-50 dark:bg-[#0F2040] p-3 rounded-[12px] border border-slate-200 dark:border-slate-700/50">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/50">
                  <span className="text-[10px] font-[800] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Cakupan Geografi
                  </span>
                  {(activeKabCode || activeKecCode || activeDesaCode) && (
                    <button
                      onClick={() => onSelectKab('')}
                      className="text-[10px] font-[700] text-amber-600 dark:text-amber-400 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div>
                  <label className={`block text-[10px] font-[700] uppercase tracking-wider mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Kabupaten / Kota</label>
                  <SearchableCombobox
                    value={activeKabCode}
                    onChange={onSelectKab}
                    isDark={isDark}
                    placeholder="Pilih Kab/Kota"
                    options={[
                      { value: '', label: 'Semua Kabupaten/Kota' },
                      ...factualKabOptions
                    ]}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] font-[700] uppercase tracking-wider mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Kecamatan</label>
                  <SearchableCombobox
                    value={activeKecCode}
                    onChange={onSelectKec}
                    isDark={isDark}
                    placeholder="Pilih Kecamatan"
                    disabled={!activeKabCode}
                    options={[
                      { value: '', label: 'Semua Kecamatan' },
                      ...factualKecOptions
                    ]}
                  />
                </div>
                <div>
                  <label className={`block text-[10px] font-[700] uppercase tracking-wider mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Desa / Kelurahan</label>
                  <SearchableCombobox
                    value={activeDesaCode}
                    onChange={onSelectDesa}
                    isDark={isDark}
                    placeholder="Pilih Desa/Kelurahan"
                    disabled={!activeKecCode}
                    options={[
                      { value: '', label: 'Semua Desa/Kelurahan' },
                      ...factualDesaOptions
                    ]}
                  />
                </div>

                <button
                  onClick={() => setActiveTab('tematik')}
                  className="w-full h-[40px] bg-[#003399] hover:bg-[#002266] text-white font-[700] text-[12px] rounded-[10px] shadow-md flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Lanjut ke Kategori Data</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            {activeTab === 'tematik' && (
              <div className="flex flex-col gap-3">
                <div className="px-3 py-2 rounded-[12px] bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <span className="text-[9px] font-[700] uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                      WILAYAH AKTIF
                    </span>
                    <span className="text-[13px] font-[800] truncate block text-slate-800 dark:text-white" title={activeWilayahLabel}>
                      {activeWilayahLabel}
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveTab('administrasi')}
                    className="text-[11px] font-[700] text-blue-600 dark:text-amber-400 hover:underline shrink-0 whitespace-nowrap"
                  >
                    Ubah
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {categoryList.map((group) => {
                    const isActive = activeCategoryKey === group.id;
                    const catDatasets = datasetList.filter(d => d.category === group.id);
                    const catHasData =
                      !availabilityMap ||
                      catDatasets.length === 0 ||
                      catDatasets.some(d => availabilityMap[d.id]?.has_data !== false);
                    return (
                      <button
                        key={group.id}
                        title={catHasData ? group.title : `${group.title} (Tidak ada data di wilayah ini)`}
                        onClick={() => {
                          setActiveCategoryKey(group.id);
                          const firstAvailable =
                            catDatasets.find(d => !availabilityMap || availabilityMap[d.id]?.has_data !== false) ||
                            catDatasets[0];
                          if (firstAvailable) {
                            setExpandedDatasetId(firstAvailable.id);
                            handleSelectDatasetAndFirstIndicator(firstAvailable);
                          }
                        }}
                        className={`flex flex-col items-center justify-center p-1.5 rounded-[10px] transition-all border shadow-sm h-[58px] ${isActive
                          ? `${group.activeBg} border-transparent text-white shadow-md`
                          : !catHasData
                            ? isDark
                              ? `bg-[#0F2040]/50 border-slate-800/60 text-slate-500 opacity-55`
                              : `bg-slate-50 border-slate-200/70 text-slate-400 opacity-60`
                            : isDark
                              ? `bg-[#142A55] border-slate-700/30 text-slate-300 hover:border-slate-600 hover:bg-[#1a365d]`
                              : `bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50`
                          }`}
                      >
                        <div className={`mb-1 transition-colors ${isActive ? 'text-white' : group.color}`}>
                          {group.icon}
                        </div>
                        <span className={`text-[9px] font-[800] text-center leading-[1.05] truncate w-full ${isActive ? 'text-white' : ''}`}>
                          {group.shortTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="text-[11px] font-[800] uppercase tracking-wider px-1 text-slate-500 dark:text-slate-400">
                  DATA {activeCategory ? activeCategory.title.toUpperCase() : ''}
                </div>

                {isCanonicalLoading && (
                  <div className="flex items-center justify-center py-4 text-xs text-slate-400">
                    <div className="w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mr-2" />
                    Memuat katalog...
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  {activeCategoryDatasets.map(dataset => {
                    const isExpanded = expandedDatasetId === dataset.id;
                    const isDatasetActive = selectedCatId === dataset.id;
                    const datasetIndicators = dataset.indicators;
                    const datasetDimensions = dataset.dimensions || [];
                    const hasDimensions = datasetDimensions.length > 0;
                    const regionAvail = availabilityMap?.[dataset.id];
                    const hasRegionData = regionAvail ? regionAvail.has_data : true;

                    return (
                      <div
                        key={dataset.id}
                        className={`flex flex-col shrink-0 rounded-[12px] transition-all border ${!hasRegionData
                          ? (isDark ? 'border-slate-800/60 bg-[#0F2040]/40 opacity-65' : 'border-slate-200/70 bg-slate-50/70 opacity-70')
                          : isExpanded
                            ? (isDark ? 'border-amber-500/50 bg-[#1a365d]/50 shadow-md' : 'border-amber-400 bg-white shadow-md')
                            : (isDatasetActive
                              ? (isDark ? 'border-amber-500/30 bg-[#1a365d] shadow-sm' : 'border-amber-300 bg-amber-50/50 shadow-sm')
                              : (isDark ? 'border-slate-800 bg-[#142A55] hover:bg-[#1a365d]/50' : 'border-slate-200 bg-white hover:bg-slate-50'))
                          }`}
                      >
                        <button
                          onClick={() => {
                            const newExpanded = isExpanded ? null : dataset.id;
                            setExpandedDatasetId(newExpanded);
                            if (newExpanded && hasRegionData) {
                              handleSelectDatasetAndFirstIndicator(dataset);
                            }
                          }}
                          className="w-full h-[48px] px-3 flex items-center justify-between text-left"
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <span className={`font-[700] text-[13px] leading-snug truncate ${isExpanded || isDatasetActive ? (isDark ? 'text-amber-400' : 'text-amber-700') : (isDark ? 'text-slate-200' : 'text-slate-800')}`}>
                              {dataset.label}
                            </span>
                            {!hasRegionData ? (
                              <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-[6px] bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-[700]">
                                Kosong
                              </span>
                            ) : (
                              typeof dataset.canonical_fact_rows === 'number' && dataset.canonical_fact_rows > 0 && (
                                <span className={`shrink-0 text-[9px] px-1.5 py-0.5 rounded-[6px] font-[700] ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                  {dataset.indicators.length} ind
                                </span>
                              )
                            )}
                            {hasDimensions && (
                              <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-[6px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-[700]">
                                Dimensi
                              </span>
                            )}
                          </div>
                          <div className={`p-1 rounded-full transition-transform duration-300 ${isExpanded ? 'rotate-180 bg-amber-500/10 text-amber-500' : (isDark ? 'text-slate-400' : 'text-slate-500')}`}>
                            <ChevronDown size={16} />
                          </div>
                        </button>

                        {isExpanded && (
                          <div className={`px-3 pb-3 pt-1 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                            {hasDimensions && (
                              <div className="my-2 p-2.5 rounded-[10px] bg-slate-100 dark:bg-[#0F2040] border border-slate-200 dark:border-slate-700/80 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-[700] uppercase tracking-wider flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                                    <Layers size={13} className="text-amber-500" />
                                    Filter Dimensi
                                  </span>
                                  {Object.keys(selectedDimensions).length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDimensions({});
                                        const targetInd =
                                          activeDatasetId === dataset.id && activeIndicatorId
                                            ? activeIndicatorId
                                            : (dataset.indicators[0]?.id || '');
                                        if (targetInd) onApplyFilter(dataset.id, targetInd, {});
                                      }}
                                      className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                                    >
                                      Reset Dimensi
                                    </button>
                                  )}
                                </div>
                                {datasetDimensions.map(({ field: dimField, label: dimLabel, options }) => {
                                  const currentVal = selectedDimensions[dimField] || '';
                                  return (
                                    <div key={dimField} className="flex flex-col gap-1">
                                      <label className="text-[10px] font-[700] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                        {dimLabel}
                                      </label>
                                      <select
                                        value={currentVal}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const nextDims = { ...selectedDimensions };
                                          if (val) {
                                            nextDims[dimField] = val;
                                          } else {
                                            delete nextDims[dimField];
                                          }
                                          setSelectedDimensions(nextDims);
                                          const targetInd =
                                            activeDatasetId === dataset.id && activeIndicatorId
                                              ? activeIndicatorId
                                              : (dataset.indicators[0]?.id || '');
                                          if (targetInd) {
                                            onApplyFilter(dataset.id, targetInd, nextDims);
                                          }
                                        }}
                                        className={`w-full h-[42px] px-3 text-[13px] rounded-[9px] border font-[600] focus:outline-none focus:ring-1 focus:ring-amber-400 ${isDark ? 'bg-[#142A55] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'
                                          }`}
                                      >
                                        <option value="">Semua (Agregasi)</option>
                                        {options.map((opt) => (
                                          <option key={opt} value={opt}>{opt}</option>
                                        ))}
                                      </select>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            <div className="mt-3 mb-1.5 flex items-center justify-between">
                              <span className="text-[10px] font-[700] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Pilih Indikator ({datasetIndicators.length})
                              </span>
                            </div>

                            <div className={`flex flex-col gap-1 p-2 rounded-[10px] border max-h-[240px] overflow-y-auto ${isDark
                              ? 'bg-[#0F2040]/50 border-slate-700/30'
                              : 'bg-slate-50 border-slate-200'
                              }`}>
                              {datasetIndicators.length > 0 ? (
                                datasetIndicators.map((ind) => {
                                  const isIndicatorActive = activeIndicatorId === ind.id && activeDatasetId === dataset.id;
                                  return (
                                    <button
                                      type="button"
                                      key={ind.id}
                                      onClick={() => handleActivateIndicator(dataset, ind.id)}
                                      className={`w-full text-left p-2.5 rounded-[8px] border transition-all flex items-start gap-2.5 ${isIndicatorActive
                                        ? `border-amber-500 shadow-sm ${isDark ? 'bg-amber-500/20 text-amber-200' : 'bg-amber-50 text-amber-950'}`
                                        : `border-transparent ${isDark ? 'hover:bg-slate-700/40 text-slate-300' : 'hover:bg-slate-100 text-slate-700'}`
                                        }`}
                                    >
                                      <span className="shrink-0 mt-0.5">
                                        {isIndicatorActive ? (
                                          <CheckCircle2 size={15} className="text-amber-500" />
                                        ) : (
                                          <span className={`block w-3.5 h-3.5 rounded-full border-2 mt-0.5 ${isDark ? 'border-slate-600' : 'border-slate-300'}`} />
                                        )}
                                      </span>
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span className="text-[12px] font-[600] leading-snug">
                                            {ind.label}
                                          </span>
                                          {isIndicatorActive && (
                                            <span className={`shrink-0 text-[9px] font-[800] uppercase px-1.5 py-0.5 rounded ${isDark ? 'bg-amber-500 text-slate-950' : 'bg-amber-500 text-white'}`}>
                                              Aktif
                                            </span>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                          {ind.unit && (
                                            <span className="text-[10px] font-[500] opacity-75">
                                              Satuan: {ind.unit}
                                            </span>
                                          )}
                                          {ind.origin === 'derived' && (
                                            <span className={`text-[9px] font-[700] px-1.5 py-0.2 rounded ${isDark ? 'bg-indigo-500/25 text-indigo-300' : 'bg-indigo-100 text-indigo-700'}`}>
                                              Turunan
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="text-[11px] text-slate-500 py-3 text-center">
                                  Tidak ada indikator
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DataSearchComponent({
  datasetList,
  onSelect,
  isDark = true
}: {
  datasetList: NormalizedDataset[];
  onSelect: (datasetId: string, indicatorId: string) => void;
  isDark?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ datasetId: string; datasetLabel: string; indicatorId: string; indicatorLabel: string; origin?: string }[]>([]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const searchTerms = query.toLowerCase().split(' ').filter(Boolean);
    const matches: { datasetId: string; datasetLabel: string; indicatorId: string; indicatorLabel: string; origin?: string }[] = [];

    for (const dataset of datasetList) {
      const indicators = dataset.indicators;
      if (!indicators) continue;

      const datasetText = dataset.label.toLowerCase();
      const kategoriText = dataset.category?.toLowerCase() || '';

      for (const ind of indicators) {
        const indText = ind.label.toLowerCase();

        const isMatch = searchTerms.every(term =>
          indText.includes(term) || datasetText.includes(term) || kategoriText.includes(term)
        );

        if (isMatch) {
          matches.push({
            datasetId: dataset.id,
            datasetLabel: dataset.label,
            indicatorId: ind.id,
            indicatorLabel: ind.label,
            origin: ind.origin,
          });
        }
      }
    }
    setResults(matches.slice(0, 10));
  }, [query, datasetList]);

  const handleSearchClick = () => {
    if (results && results.length > 0) {
      const first = results[0];
      if (first) {
        onSelect(first.datasetId, first.indicatorId);
      }
      setQuery('');
    }
  };

  return (
    <div className="relative z-50 w-full group">
      <div className={`flex items-center border rounded-[12px] px-3 py-2 h-[44px] focus-within:ring-2 focus-within:ring-amber-400 focus-within:border-amber-400 transition-all shadow-inner ${isDark ? 'bg-[#142A55] border-slate-700/50 shadow-black/20' : 'bg-white border-slate-200 shadow-slate-200/50'}`}>
        <Filter size={14} className={`${isDark ? 'text-slate-400' : 'text-slate-500'} mr-2 shrink-0`} />
        <input
          type="text"
          className={`bg-transparent border-none focus:outline-none text-[13px] w-full font-[600] ${isDark ? 'text-white placeholder-slate-500' : 'text-slate-800 placeholder-slate-400'} transition-all`}
          placeholder="Cari data, kategori, indikator..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearchClick()}
        />
        {query && <X size={14} className={`${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'} cursor-pointer mx-2 shrink-0`} onClick={() => setQuery('')} />}
        <button onClick={handleSearchClick} className={`ml-auto px-3 h-[32px] rounded-[8px] text-[11px] font-[700] transition-colors shrink-0 ${isDark ? 'bg-amber-500 text-[#142A55] hover:bg-amber-400' : 'bg-[#003399] text-white hover:bg-amber-500'} shadow-md`}>
          CARI
        </button>
      </div>
      {query.length >= 2 && results.length > 0 && (
        <div className={`absolute top-full left-0 mt-2 w-full backdrop-blur-md shadow-xl border rounded-[10px] max-h-64 overflow-y-auto ${isDark ? 'bg-[#142A55]/95 shadow-black/50 border-slate-700' : 'bg-white/95 shadow-slate-300/50 border-slate-200'}`}>
          {results.map((r, idx) => (
            <div
              key={`${r.datasetId}-${r.indicatorId}-${idx}`}
              className={`p-2.5 cursor-pointer text-sm border-b last:border-0 transition-colors flex items-center justify-between group/item ${isDark ? 'hover:bg-[#1a365d] border-slate-700/50' : 'hover:bg-slate-100 border-slate-100'}`}
              onClick={() => {
                onSelect(r.datasetId, r.indicatorId);
                setQuery('');
              }}
            >
              <div>
                <div className={`font-[700] text-[12px] flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-slate-800'}`}>
                  <span>{r.indicatorLabel}</span>
                  {r.origin === 'derived' && (
                    <span className="text-[8px] px-1 py-0.5 rounded-[4px] font-[700] bg-indigo-500/20 text-indigo-400">
                      Turunan
                    </span>
                  )}
                </div>
                <div className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Data {r.datasetLabel}
                </div>
              </div>
              <ChevronRight size={14} className={`opacity-0 group-hover/item:opacity-100 transition-all transform translate-x-[-10px] group-hover/item:translate-x-0 ${isDark ? 'text-amber-500' : 'text-amber-600'}`} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
