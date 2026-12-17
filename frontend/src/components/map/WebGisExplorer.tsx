import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { useDocumentTitle, useDarkMode } from '@/hooks';
import { Filter, Search, ChevronRight, X, Map as MapIcon, Moon, Sun, Globe, Maximize, Minimize, Minimize2, CheckCircle2, Layers, RefreshCw, MapPin } from 'lucide-react';
import { useSearchParams, useLocation, useNavigate } from 'react-router';
import { api } from '@/services/client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapContainer,
  ThematicLegend,
  classifyData,
  pickPrimaryIndicator,
  THEMATIC_COLORS,
  type ThematicResult,
  type ThematicClassification
} from '@/components/map';
import {
  useKabupatenLayer,
  useKecamatanLayer,
  useDesaLayer,
  useCanonicalDatasets,
  useCanonicalAvailability,
  useCanonicalWebGisLayer,
  useCanonicalDesaDatasetDetail,
} from '@/services';
import type { WilayahFeature, MapNavLevel, CanonicalDataset } from '@/types';
import { THEMATIC_DATASETS } from '@/config/thematicAllowlist';
import { useMap, TileLayer, ScaleControl, GeoJSON, Marker, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { mapConfig } from '@/config';
import { escapeHtml } from '@/utils';
import { DesaDetailDrawer } from './DesaDetailDrawer';
import { WebGisControlPanel } from './WebGisControlPanel';
import { SearchComponent } from './SearchComponent';
import { SearchableCombobox } from './SearchableCombobox';
import { WebGisDashboardSection } from './WebGisDashboardSection';
import { WebGisStatCards } from './WebGisStatCards';
import { stripInteriorRingsFromGeoJSON } from '@/utils';
import {
  PRODESKEL_CATEGORY_MAP,
  getProdeskelCategoryTitle,
  getVisibleWebGisIndicators,
  resolveProdeskelCategory,
} from '@/config/prodeskelTaxonomy';

const MapContainerSafe = MapContainer as any;

const THEMATIC_COLOR_SCALES: Record<string, string[]> = {
  blue: THEMATIC_COLORS.blue,
  amber: THEMATIC_COLORS.orange,
  orange: ['#fff7ed', '#fed7aa', '#fdba74', '#f97316', '#c2410c'],
  emerald: THEMATIC_COLORS.green,
  green: THEMATIC_COLORS.green,
  teal: ['#f0fdfa', '#99f6e4', '#5eead4', '#14b8a6', '#0f766e'],
  cyan: ['#ecfeff', '#a5f3fc', '#67e8f9', '#06b6d4', '#0e7490'],
  indigo: ['#eef2ff', '#c7d2fe', '#a5b4fc', '#6366f1', '#3730a3'],
  purple: ['#faf5ff', '#e9d5ff', '#d8b4fe', '#a855f7', '#6b21a8'],
  red: ['#fef2f2', '#fecaca', '#fca5a5', '#ef4444', '#b91c1c'],
  rose: ['#fff1f2', '#fecdd3', '#fda4af', '#f43f5e', '#be123c'],
  lime: ['#f7fee7', '#d9f99d', '#bef264', '#84cc16', '#3f6212'],
  yellow: ['#fefce8', '#fef08a', '#fde047', '#eab308', '#a16207'],
  slate: ['#f8fafc', '#cbd5e1', '#94a3b8', '#64748b', '#334155'],
  gray: ['#f9fafb', '#d1d5db', '#9ca3af', '#4b5563', '#1f2937'],
};

const CATEGORY_DEFAULT_COLORS: Record<string, string> = {
  SOSIAL: 'blue',
  KEPENDUDUKAN: 'blue',
  KESEHATAN: 'emerald',
  PENDIDIKAN: 'indigo',
  EKONOMI: 'amber',
  PRODUKSI: 'amber',
  PRASARANA: 'teal',
  LAHAN: 'lime',
  SOSBUDPAR: 'rose',
  PEMDES: 'purple',
};

const WEBGIS_COLORS_STORAGE_KEY = 'webgis_dataset_colors_v1';

function readSavedColorOverrides(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WEBGIS_COLORS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export interface WebGisExplorerProps {
  mode?: 'wilayah' | 'webgis' | 'thematic' | 'administrative';
  initialDatasetId?: string;
  initialIndicatorId?: string;
}

type BasemapType = 'satellite' | 'streets' | 'topo' | 'hybrid' | 'dark' | 'light';

const MAP_LABEL_CSS = `
.premium-desa-label {
  background: rgba(255, 255, 255, 0.95) !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 4px !important;
  padding: 3px 6px !important;
  font-weight: 600 !important;
  font-size: 10px !important;
  color: #334155 !important;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1) !important;
  text-shadow: 0 1px 1px rgba(255,255,255,0.8) !important;
  white-space: nowrap !important;
}
`;
if (typeof document !== 'undefined') {
  const existingStyle = document.getElementById('bentang-map-label-css');
  if (!existingStyle) {
    const style = document.createElement('style');
    style.id = 'bentang-map-label-css';
    style.textContent = MAP_LABEL_CSS;
    document.head.appendChild(style);
  }
}

function calculateBoundsFromGeoJson(geoJson: any): L.LatLngBounds | null {
  if (!geoJson || !geoJson.features || geoJson.features.length === 0) return null;
  try {
    const layer = L.geoJSON(geoJson);
    const bounds = layer.getBounds();
    return bounds.isValid() ? bounds : null;
  } catch {
    return null;
  }
}

function getFeatureCode(feature: any): string {
  if (!feature) return '';
  const raw = feature.properties?.reference?.kode || feature.properties?.bentang?.kode || feature.id || '';
  return String(raw).trim().replace(/^(desa|kec|kab)-/i, '');
}

interface MapCameraControllerProps {
  navLevel: MapNavLevel;
  resetTrigger: number;
  activeGeoJson: any;
  selectedFeature?: any;
  dynamicPadding?: boolean;
  isSearchOpen?: boolean;
  isInfoOpen?: boolean;
  isFullscreen?: boolean;
}

function MapCameraController({
  navLevel,
  resetTrigger,
  activeGeoJson,
  selectedFeature,
  dynamicPadding = false,
  isSearchOpen = false,
  isInfoOpen = false,
  isFullscreen = false,
}: MapCameraControllerProps) {
  const map = useMap();
  const hasInitializedRef = useRef(false);
  const lastSignatureRef = useRef('');
  const prevFullscreenRef = useRef(isFullscreen);

  useEffect(() => {
    if (!dynamicPadding) {
      if (selectedFeature) {
        const bounds = calculateBoundsFromGeoJson({ type: 'FeatureCollection', features: [selectedFeature] });
        if (bounds) {
          map.fitBounds(bounds, { padding: [12, 12], maxZoom: 13, animate: true, duration: 0.45 });
        }
      } else if (activeGeoJson && activeGeoJson.features && activeGeoJson.features.length > 0) {
        const bounds = calculateBoundsFromGeoJson(activeGeoJson);
        if (bounds) {
          map.fitBounds(bounds, { padding: [12, 12], maxZoom: 13, animate: true, duration: 0.45 });
        }
      } else {
        map.setView(mapConfig.defaultCenter as [number, number], mapConfig.defaultZoom, { animate: true, duration: 0.45 });
      }
      return;
    }

    const fullscreenChanged = prevFullscreenRef.current !== isFullscreen;
    prevFullscreenRef.current = isFullscreen;

    const runCameraUpdate = () => {
      try {
        map.invalidateSize({ animate: false });
        const mapSize = map.getSize();
        if (!mapSize || mapSize.x <= 0 || mapSize.y <= 0) return;

        let targetFeature = selectedFeature;
        if (selectedFeature && selectedFeature.geometry?.type === 'Point' && activeGeoJson?.features?.length > 0) {
          const targetCode = getFeatureCode(selectedFeature);
          const matchedPoly = activeGeoJson.features.find((f: any) => getFeatureCode(f) === targetCode);
          if (matchedPoly && matchedPoly.geometry && matchedPoly.geometry.type !== 'Point') {
            targetFeature = matchedPoly;
          }
        }

        let bounds: L.LatLngBounds | null = null;
        let targetId = 'default';

        if (targetFeature && targetFeature.geometry) {
          bounds = calculateBoundsFromGeoJson({ type: 'FeatureCollection', features: [targetFeature] });
          targetId = `feat:${getFeatureCode(targetFeature)}:${targetFeature.geometry.type}`;
        } else if (activeGeoJson && activeGeoJson.features && activeGeoJson.features.length > 0) {
          bounds = calculateBoundsFromGeoJson(activeGeoJson);
          const firstCode = getFeatureCode(activeGeoJson.features[0]);
          targetId = `layer:${navLevel}:${activeGeoJson.features.length}:${firstCode}`;
        }

        let padLeft = 28;
        let padRight = 28;
        let topPad = isFullscreen ? 72 : 108;
        let bottomPad = 52;

        if (mapSize.x < 768) {
          padLeft = 16;
          padRight = 16;
          topPad = isFullscreen ? 64 : 96;
          bottomPad = 48;
        } else {
          const leftOccupied = isSearchOpen && !isFullscreen ? 400 : 28;
          const rightOccupied = isInfoOpen ? 360 : 28;
          const minViewportWidth = 180;
          const maxTotalHorizontal = Math.max(56, mapSize.x - minViewportWidth);

          if (leftOccupied + rightOccupied > maxTotalHorizontal) {
            const scale = maxTotalHorizontal / (leftOccupied + rightOccupied);
            padLeft = Math.round(leftOccupied * scale);
            padRight = Math.round(rightOccupied * scale);
          } else {
            padLeft = leftOccupied;
            padRight = rightOccupied;
          }
        }

        const signature = `${targetId}|${padLeft}|${padRight}|${topPad}|${bottomPad}|${resetTrigger}|${isFullscreen}`;
        if (signature === lastSignatureRef.current && hasInitializedRef.current) {
          return;
        }
        lastSignatureRef.current = signature;

        const isInitial = !hasInitializedRef.current;
        if (bounds) {
          hasInitializedRef.current = true;
          const options: L.FitBoundsOptions = {
            paddingTopLeft: [padLeft, topPad],
            paddingBottomRight: [padRight, bottomPad],
            maxZoom: 13,
            animate: true,
            duration: isInitial ? 0.45 : 0.65,
            easeLinearity: 0.25,
          };

          if (isInitial) {
            map.fitBounds(bounds, options);
          } else {
            map.flyToBounds(bounds, options);
          }
        } else {
          if (isInitial) {
            map.setView(mapConfig.defaultCenter as [number, number], mapConfig.defaultZoom, { animate: false });
          } else {
            map.flyTo(mapConfig.defaultCenter as [number, number], mapConfig.defaultZoom, {
              animate: true,
              duration: 0.65,
              easeLinearity: 0.25,
            });
          }
        }
      } catch {
        // Ignore transient Leaflet animation errors during unmount/resize
      }
    };

    if (fullscreenChanged) {
      const timer = setTimeout(runCameraUpdate, 360);
      return () => clearTimeout(timer);
    }

    const frame = requestAnimationFrame(runCameraUpdate);
    return () => cancelAnimationFrame(frame);
  }, [
    navLevel,
    resetTrigger,
    activeGeoJson,
    selectedFeature,
    dynamicPadding,
    isSearchOpen,
    isInfoOpen,
    isFullscreen,
    map,
  ]);

  return null;
}

function MapResizer({ isFullscreen }: { isFullscreen: boolean }) {
  const map = useMap();
  useEffect(() => {
    const timeout = setTimeout(() => {
      map.invalidateSize();
    }, 500);
    return () => clearTimeout(timeout);
  }, [isFullscreen, map]);
  return null;
}



function BasemapSelector({ active, onChange, mode = 'wilayah' }: { active: BasemapType, onChange: (b: BasemapType) => void, mode?: 'webgis' | 'wilayah' }) {
  const [isOpen, setIsOpen] = useState(false);

  const basemaps: { id: BasemapType, label: string, icon: any, description: string }[] = [
    { id: 'light', label: 'Light', icon: Sun, description: 'Peta terang standar' },
    { id: 'dark', label: 'Dark', icon: Moon, description: 'Peta gelap untuk malam' },
    { id: 'satellite', label: 'Satelit', icon: Globe, description: 'Citra satelit resolusi tinggi' },
    { id: 'streets', label: 'Jalan', icon: MapPin, description: 'Peta jalan & transportasi' },
    { id: 'topo', label: 'Topografi', icon: MapPin, description: 'Kontur elevasi & bentang alam' },
  ];

  const isWebGIS = mode === 'webgis';

  if (isWebGIS) {
    return (
      <div className="absolute bottom-4 left-4 z-[1000]">
        <div className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Jenis peta"
            title="Jenis peta"
            className="w-[40px] h-[40px] rounded-[8px] bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/30 shadow-lg hover:shadow-xl hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center transition-all"
          >
            <Layers size={18} className="text-amber-500" />
          </button>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="absolute bottom-full left-0 mb-2 w-56 p-2 bg-white dark:bg-slate-900/95 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700/30 flex flex-col gap-1 z-[1001]"
              >
                <div className="flex items-center justify-between px-2 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-amber-400 flex items-center gap-1">
                    <Layers size={11} /> Jenis Peta
                  </span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
                {basemaps.map((b) => {
                  const Icon = b.icon;
                  const isActive = active === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onChange(b.id);
                        setIsOpen(false);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-[8px] transition-all text-left ${isActive
                        ? 'bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-transparent'
                        }`}
                    >
                      <Icon size={16} className={`shrink-0 ${isActive ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-bold leading-tight">{b.label}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{b.description}</div>
                      </div>
                      {isActive && (
                        <div className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400" />
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute bottom-8 left-4 z-[1000]">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-[115px] h-[48px] px-3 rounded-[10px] bg-white dark:bg-[#0B192C] border border-slate-200 dark:border-slate-700/30 shadow-md hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-600 flex items-center justify-center gap-2 transition-all"
        >
          <Layers size={16} className="text-amber-500" />
          <span className="text-[13px] font-bold text-slate-800 dark:text-slate-200">
            Jenis Peta
          </span>
        </button>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="absolute bottom-full left-0 mb-2 w-64 p-2 bg-white dark:bg-[#0B192C] rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700/30 flex flex-col gap-1 z-[1001]"
            >
              <div className="flex items-center justify-between px-3 py-2 mb-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Layers size={12} /> Jenis Peta
                </span>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
              {basemaps.map((b) => {
                const Icon = b.icon;
                const isActive = active === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onChange(b.id);
                      setIsOpen(false);
                    }}
                    className={`flex items-center gap-3 p-2.5 rounded-[8px] transition-all text-left ${isActive
                      ? 'bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300 border border-transparent'
                      }`}
                  >
                    <Icon size={18} className={`shrink-0 ${isActive ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] font-bold leading-tight">{b.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{b.description}</div>
                    </div>
                    {isActive && (
                      <div className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400" />
                    )}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function WebGisExplorer({ mode = 'wilayah', initialDatasetId, initialIndicatorId }: WebGisExplorerProps) {
  const { isDark } = useDarkMode();
  useDocumentTitle(mode === 'webgis' ? 'WebGIS Explorer' : 'Peta Wilayah Admin');

  const isWebGISMode = mode === 'webgis';

  const [navLevel, setNavLevel] = useState<MapNavLevel>('provinsi');
  const [activeKabCode, setActiveKabCode] = useState<string>('');
  const [activeKecCode, setActiveKecCode] = useState<string>('');
  const [activeDesaCode, setActiveDesaCode] = useState<string>('');
  const [resetTrigger, setResetTrigger] = useState(0);
  const [selectedFeature, setSelectedFeature] = useState<WilayahFeature | null>(null);
  const [isDrawerMinimized, setIsDrawerMinimized] = useState(false);

  const [isPanelOpen, setIsPanelOpen] = useState(mode === 'webgis');
  const [activeBasemap, setActiveBasemap] = useState<BasemapType>('satellite');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    setIsDrawerMinimized(false);
  }, [selectedFeature]);

  const location = useLocation();
  const navigate = useNavigate();
  const pendingRestoreRef = useRef<{ level: MapNavLevel; kode: string } | null>(null);

  const [searchParams] = useSearchParams();
  const initialDataset = initialDatasetId || searchParams.get('dataset') || '';
  const initialIndicator = initialIndicatorId || searchParams.get('indicator') || '';

  const [pendingDatasetId, setPendingDatasetId] = useState<string>(initialDataset);
  const [pendingIndicatorId, setPendingIndicatorId] = useState<string>(initialIndicator);

  const [activeDatasetId, setActiveDatasetId] = useState<string>(initialDataset);
  const [activeIndicatorId, setActiveIndicatorId] = useState<string>(initialIndicator);
  const [activeDimensions, setActiveDimensions] = useState<Record<string, string>>({});
  const [colorOverrides, setColorOverrides] = useState<Record<string, string>>(() => readSavedColorOverrides());

  const [thematicResults, setThematicResults] = useState<ThematicResult[]>([]);
  const [thematicClassification, setThematicClassification] = useState<ThematicClassification | null>(null);
  const [isThematicLoading, setIsThematicLoading] = useState(false);

  const { data: canonicalCatalog } = useCanonicalDatasets();
  const canonicalDatasets: CanonicalDataset[] = useMemo(
    () => canonicalCatalog?.datasets || [],
    [canonicalCatalog]
  );

  useEffect(() => {
    const syncColors = () => setColorOverrides(readSavedColorOverrides());
    window.addEventListener('webgis-datasets-updated', syncColors);
    window.addEventListener('storage', syncColors);
    return () => {
      window.removeEventListener('webgis-datasets-updated', syncColors);
      window.removeEventListener('storage', syncColors);
    };
  }, []);

  useEffect(() => {
    if (!isWebGISMode) return;
    if (initialDatasetId) {
      setActiveDatasetId(initialDatasetId);
      setActiveDimensions({});
      if (initialIndicatorId) {
        setActiveIndicatorId(initialIndicatorId);
      } else {
        const matchedDs = canonicalDatasets.find(d => d.dataset_key === initialDatasetId);
        const visibleInds = matchedDs ? getVisibleWebGisIndicators(matchedDs) : [];
        const primary = visibleInds.length > 0 ? pickPrimaryIndicator(visibleInds) : undefined;
        if (primary) {
          setActiveIndicatorId(primary.indicator_key);
        }
      }
    }
  }, [isWebGISMode, initialDatasetId, initialIndicatorId, canonicalDatasets]);

  useEffect(() => {
    if (!isWebGISMode || canonicalDatasets.length === 0) return;

    const currentDs = canonicalDatasets.find(d => d.dataset_key === activeDatasetId);
    const chosenDs =
      currentDs ||
      canonicalDatasets.find(d => d.dataset_key === 'kependudukan_penduduk_kk') ||
      canonicalDatasets[0];

    if (!chosenDs) return;

    const visibleInds = getVisibleWebGisIndicators(chosenDs);

    if (!activeDatasetId || !currentDs) {
      setActiveDatasetId(chosenDs.dataset_key);
      const primary = pickPrimaryIndicator(visibleInds);
      const nextInd = primary?.indicator_key || '';
      setActiveIndicatorId(nextInd);
      setActiveDimensions({});
      return;
    }

    const hasValidIndicator = visibleInds.some(i => i.indicator_key === activeIndicatorId);
    if (!activeIndicatorId || !hasValidIndicator) {
      const primary = pickPrimaryIndicator(visibleInds);
      const nextInd = primary?.indicator_key || '';
      if (nextInd) setActiveIndicatorId(nextInd);
    }
  }, [isWebGISMode, canonicalDatasets, activeDatasetId, activeIndicatorId]);

  const availLevel: 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa' =
    navLevel === 'desa' && activeDesaCode
      ? 'desa'
      : (navLevel === 'kecamatan' || navLevel === 'desa') && activeKecCode
        ? 'kecamatan'
        : navLevel === 'kabupaten' && activeKabCode
          ? 'kabupaten'
          : 'provinsi';
  const availKode =
    availLevel === 'desa'
      ? activeDesaCode
      : availLevel === 'kecamatan'
        ? activeKecCode
        : availLevel === 'kabupaten'
          ? activeKabCode
          : '18';

  const { data: canonicalAvailabilityData } = useCanonicalAvailability(
    availLevel,
    availKode,
    isWebGISMode
  );

  useEffect(() => {
    if (!isWebGISMode || !canonicalAvailabilityData?.availability || canonicalDatasets.length === 0) return;
    if (canonicalAvailabilityData.level !== availLevel || canonicalAvailabilityData.kode !== availKode) return;

    const availMap = canonicalAvailabilityData.availability;
    if (!activeDatasetId) return;
    const currentAvail = availMap[activeDatasetId];
    if (currentAvail && !currentAvail.has_data) {
      const currentDsObj = canonicalDatasets.find(d => d.dataset_key === activeDatasetId);
      const activeCat = currentDsObj ? resolveProdeskelCategory(currentDsObj) : null;
      const sameCatDs = activeCat
        ? canonicalDatasets.find(d => resolveProdeskelCategory(d) === activeCat && availMap[d.dataset_key]?.has_data)
        : undefined;
      const anyDs =
        sameCatDs ||
        canonicalDatasets.find(d => d.dataset_key === 'kependudukan_penduduk_kk' && availMap[d.dataset_key]?.has_data) ||
        canonicalDatasets.find(d => availMap[d.dataset_key]?.has_data);
      if (anyDs) {
        const nextInds = getVisibleWebGisIndicators(anyDs);
        const primary = pickPrimaryIndicator(nextInds) || nextInds[0];
        setActiveDatasetId(anyDs.dataset_key);
        setActiveIndicatorId(primary?.indicator_key || '');
        setActiveDimensions({});
      }
    }
  }, [isWebGISMode, canonicalAvailabilityData, availLevel, availKode, canonicalDatasets, activeDatasetId]);

  const canonicalTargetLevel: 'kabupaten' | 'kecamatan' | 'desa' =
    navLevel === 'provinsi' ? 'kabupaten' : navLevel === 'kabupaten' ? 'kecamatan' : 'desa';
  const canonicalParentCode =
    navLevel === 'kabupaten'
      ? activeKabCode || undefined
      : navLevel === 'kecamatan' || navLevel === 'desa'
        ? activeKecCode || undefined
        : undefined;

  const {
    data: canonicalLayerData,
    isLoading: isCanonicalLayerLoading,
    isFetching: isCanonicalLayerFetching,
    isError: isCanonicalLayerError,
    refetch: refetchCanonicalLayer,
  } = useCanonicalWebGisLayer({
    dataset: activeDatasetId,
    indicator: activeIndicatorId,
    level: canonicalTargetLevel,
    parent_code: canonicalParentCode,
    dimensions: activeDimensions,
    enabled: isWebGISMode && Boolean(activeDatasetId) && Boolean(activeIndicatorId),
  });
  const { data: geoKabupaten } = useKabupatenLayer();
  const { data: geoKecamatan } = useKecamatanLayer(activeKabCode);
  const { data: geoDesa } = useDesaLayer(activeKecCode, 'kecamatan');

  const cleanGeoKabupaten = useMemo(() => {
    return stripInteriorRingsFromGeoJSON(geoKabupaten);
  }, [geoKabupaten]);

  const cleanGeoKecamatan = useMemo(() => {
    return stripInteriorRingsFromGeoJSON(geoKecamatan);
  }, [geoKecamatan]);

  const cleanGeoDesa = useMemo(() => {
    return stripInteriorRingsFromGeoJSON(geoDesa);
  }, [geoDesa]);

  const kabupatenMarkers = useMemo(() => {
    if (!geoKabupaten?.features) return [];
    return geoKabupaten.features.map((f: any) => {
      const lat = f.properties?.latitude;
      const lng = f.properties?.longitude;
      if (lat === undefined || lng === undefined) return null;
      return { id: f.properties?.reference?.kode, nama: f.properties?.reference?.nama, center: [Number(lat), Number(lng)] };
    }).filter(Boolean);
  }, [geoKabupaten]);

  const kecamatanMarkers = useMemo(() => {
    if (!geoKecamatan?.features) return [];
    return geoKecamatan.features.map((f: any) => {
      const lat = f.properties?.latitude;
      const lng = f.properties?.longitude;
      if (lat === undefined || lng === undefined) return null;
      return { id: f.properties?.reference?.kode, nama: f.properties?.reference?.nama, center: [Number(lat), Number(lng)] };
    }).filter(Boolean);
  }, [geoKecamatan]);

  const desaMarkers = useMemo(() => {
    if (!geoDesa?.features) return [];
    return geoDesa.features.map((f: any) => {
      const lat = f.properties?.latitude;
      const lng = f.properties?.longitude;
      if (lat === undefined || lng === undefined) return null;
      return { id: f.properties?.reference?.kode, nama: f.properties?.reference?.nama, center: [Number(lat), Number(lng)] };
    }).filter(Boolean);
  }, [geoDesa]);

  const getCustomMarkerIcon = useCallback((isActive: boolean, type: 'kabupaten' | 'kecamatan' | 'desa', isFaded: boolean) => {
    let scale = 1;
    if (type === 'kecamatan') scale = 0.85;
    if (type === 'desa') scale = 0.7;
    const size = isActive ? 60 * scale : 44 * scale;
    const filter = isActive
      ? 'drop-shadow(0 0 16px rgba(245,158,11,0.9)) brightness(1.1)'
      : 'drop-shadow(0 4px 10px rgba(245,158,11,0.6))';
    const opacity = isFaded ? 0.2 : 1.0;
    return new L.DivIcon({
      className: 'custom-marker-icon',
      html: `
        <style>
          .marker-pop-${type}:hover {
             transform: scale(1.2) translateY(-4px) !important;
             filter: drop-shadow(0 0 20px rgba(245,158,11,1)) brightness(1.2) !important;
             opacity: 1 !important;
          }
        </style>
        <div class="marker-pop-${type}" style="width:${size}px;height:${size}px;transition:all 0.3s cubic-bezier(0.4, 0, 0.2, 1);cursor:pointer;filter:${filter};opacity:${opacity};transform-origin:bottom center;">
          <img src="/images/marker-gold.png" style="width:100%;height:100%;object-fit:contain;" alt="marker" />
        </div>
      `,
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      tooltipAnchor: [0, -size],
    });
  }, []);

  const getRegionName = useCallback((props: any) => {
    if (!props) return '';
    if (typeof props === 'string') return props;
    const directMatch = props.KAB_KOTA || props.WADMKK || props.NAME_2 ||
      props.KECAMATAN || props.WADMKC || props.NAME_3 ||
      props.DESA || props.WADMKD || props.NAME_4 ||
      props.NAMOBJ || props.nama || props.name || props.Nama || props.Desa || props.Kecamatan ||
      props.reference?.nama || props.reference?.nama_kecamatan || props.reference?.nama_desa;
    if (directMatch) return directMatch;

    for (const key of Object.keys(props)) {
      const val = props[key];
      if (typeof val === 'string' && val.length > 2 && val.length < 50 && !val.includes('-') && !/\d{4}/.test(val)) {
        return val;
      }
    }
    return '';
  }, []);

  const getRegionCode = useCallback((props: any, fallbackId?: any) => {
    return props?.KODE || props?.KDPPUM || props?.ID || props?.reference?.kode || (fallbackId ? fallbackId.toString().replace('desa-', '') : '');
  }, []);

  const normalizeRegionCode = useCallback((value: unknown) => String(value ?? '').trim().replace(/^(desa|kec|kab)-/i, ''), []);

  const factualKabOptions = useMemo(() => {
    if (!geoKabupaten?.features) return [];
    return geoKabupaten.features
      .map((f: any) => ({
        value: getRegionCode(f.properties, f.id),
        label: getRegionName(f.properties)
      }))
      .filter((opt: any) => opt.value !== '')
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
  }, [geoKabupaten, getRegionCode, getRegionName]);

  const factualKecOptions = useMemo(() => {
    if (!geoKecamatan?.features) return [];
    return geoKecamatan.features
      .map((f: any) => ({
        value: getRegionCode(f.properties, f.id),
        label: getRegionName(f.properties)
      }))
      .filter((opt: any) => opt.value !== '')
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
  }, [geoKecamatan, getRegionCode, getRegionName]);

  const factualDesaOptions = useMemo(() => {
    if (!geoDesa?.features) return [];
    return geoDesa.features
      .map((f: any) => ({
        value: getRegionCode(f.properties, f.id),
        label: getRegionName(f.properties)
      }))
      .filter((opt: any) => opt.value !== '')
      .sort((a: any, b: any) => a.label.localeCompare(b.label));
  }, [geoDesa, getRegionCode, getRegionName]);

  let activeGeoJson = cleanGeoKabupaten || geoKabupaten;
  if (navLevel === 'kabupaten') activeGeoJson = cleanGeoKecamatan || geoKecamatan;
  if (navLevel === 'kecamatan' || navLevel === 'desa') activeGeoJson = cleanGeoDesa || geoDesa;

  const focusedDesaGeoJson = useMemo(() => {
    const baseDesa = cleanGeoDesa || geoDesa;
    if (!baseDesa || !activeDesaCode) return baseDesa;
    return {
      ...baseDesa,
      features: baseDesa.features.filter((feature: any) =>
        normalizeRegionCode(feature.properties?.reference?.kode || feature.id) === normalizeRegionCode(activeDesaCode)
      ),
    };
  }, [cleanGeoDesa, geoDesa, activeDesaCode, normalizeRegionCode]);


  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        window.dispatchEvent(new CustomEvent('set-map-fullscreen', { detail: false }));
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isFullscreen]);

  const toggleFullscreen = (state: boolean) => {
    setIsFullscreen(state);
    window.dispatchEvent(new CustomEvent('set-map-fullscreen', { detail: state }));
  };

  const activeCanonicalDataset = useMemo(
    () => canonicalDatasets.find(d => d.dataset_key === activeDatasetId) || null,
    [canonicalDatasets, activeDatasetId]
  );

  const activeCanonicalIndicators = useMemo(
    () => (activeCanonicalDataset ? getVisibleWebGisIndicators(activeCanonicalDataset) : []),
    [activeCanonicalDataset]
  );

  const activeCanonicalIndicator = useMemo(
    () => activeCanonicalIndicators.find(i => i.indicator_key === activeIndicatorId) || null,
    [activeCanonicalIndicators, activeIndicatorId]
  );

  const activeColorScaleName = useMemo(() => {
    if (activeDatasetId && colorOverrides[activeDatasetId]) {
      return colorOverrides[activeDatasetId]!;
    }
    if (activeCanonicalDataset) {
      const prodeskelCat = resolveProdeskelCategory(activeCanonicalDataset);
      if (PRODESKEL_CATEGORY_MAP[prodeskelCat]?.defaultColor) {
        return PRODESKEL_CATEGORY_MAP[prodeskelCat].defaultColor;
      }
      const cat = activeCanonicalDataset.presentation_category;
      if (cat && CATEGORY_DEFAULT_COLORS[cat]) {
        return CATEGORY_DEFAULT_COLORS[cat]!;
      }
    }
    return 'blue';
  }, [activeDatasetId, colorOverrides, activeCanonicalDataset]);

  useEffect(() => {
    if (!isWebGISMode) return;

    setIsThematicLoading(isCanonicalLayerLoading || isCanonicalLayerFetching);

    if (!canonicalLayerData?.features) {
      if (!isCanonicalLayerLoading && !isCanonicalLayerFetching) {
        setThematicResults([]);
        setThematicClassification(null);
      }
      return;
    }

    const mappedResults: ThematicResult[] = canonicalLayerData.features.map((f) => {
      const props = f.properties;
      const refKode = normalizeRegionCode(props.kode || f.id);
      const distArray = Array.isArray(props.distribution) ? props.distribution : null;
      const sortedDist = distArray && distArray.length > 0
        ? [...distArray].sort((a, b) => (b.frequency ?? 0) - (a.frequency ?? 0))
        : null;
      const topDist = sortedDist?.[0] || null;

      const rawVal: unknown = props.value;
      const isNumericVal =
        rawVal !== undefined &&
        rawVal !== null &&
        rawVal !== '' &&
        typeof rawVal !== 'boolean' &&
        Number.isFinite(Number(rawVal));

      let resolvedValue: number | null = isNumericVal ? Number(rawVal) : null;
      const scalarText: string | null =
        !isNumericVal && typeof rawVal === 'string' && rawVal.trim() !== ''
          ? rawVal.trim()
          : null;

      if (resolvedValue === null && !scalarText && topDist && !props.no_data) {
        resolvedValue = Number(topDist.percentage ?? topDist.frequency ?? 0);
      }

      return {
        desaId: refKode,
        bentangId: refKode,
        name: props.nama || refKode,
        value: resolvedValue,
        scalar_text: scalarText,
        unit: props.unit || canonicalLayerData.metadata?.unit || activeCanonicalIndicator?.unit || 'Nilai',
        distribution: sortedDist,
        coverage: props.coverage || null,
        indicator_origin: props.indicator_origin || canonicalLayerData.metadata?.origin,
        observation_count: props.observation_count,
        selected_min_snapshot_date: props.selected_min_snapshot_date,
        selected_max_snapshot_date: props.selected_max_snapshot_date,
        no_data: props.no_data,
        dominant_category: topDist?.category ?? scalarText ?? null,
        dominant_frequency: topDist?.frequency ?? null,
        dominant_percentage: topDist?.percentage ?? null,
      };
    });

    setThematicResults(mappedResults);

    const validCount = mappedResults.filter(
      r =>
        Boolean(r.scalar_text) ||
        (r.value !== null && r.value !== undefined && Number.isFinite(r.value))
    ).length;
    if (validCount > 0) {
      const palette = THEMATIC_COLOR_SCALES[activeColorScaleName] || THEMATIC_COLORS.blue;
      setThematicClassification(classifyData(mappedResults, 5, palette));
    } else {
      setThematicClassification(null);
    }
  }, [
    isWebGISMode,
    canonicalLayerData,
    isCanonicalLayerLoading,
    isCanonicalLayerFetching,
    activeColorScaleName,
    activeCanonicalIndicator,
    normalizeRegionCode,
  ]);

  useEffect(() => {
    if (mode !== 'thematic' || !activeDatasetId || !activeIndicatorId) {
      if (mode === 'thematic') {
        setThematicResults([]);
        setThematicClassification(null);
      }
      return;
    }

    const config = THEMATIC_DATASETS.find(d => d.id === activeDatasetId);
    if (!config) return;

    setIsThematicLoading(true);
    let isMounted = true;

    const fetchData = async () => {
      let targetLevel = 'desa';
      let geoLayer = geoDesa;
      let scopeParams: Record<string, string> = {};

      if (navLevel === 'provinsi') {
        targetLevel = 'kabupaten';
        geoLayer = geoKabupaten;
      } else if (navLevel === 'kabupaten') {
        targetLevel = 'kecamatan';
        geoLayer = geoKecamatan;
        if (activeKabCode) scopeParams.kode_kabupaten = activeKabCode;
      } else if (navLevel === 'kecamatan') {
        targetLevel = 'desa';
        geoLayer = geoDesa;
        if (activeKecCode) scopeParams.kode_kecamatan = activeKecCode;
        if (activeKabCode) scopeParams.kode_kabupaten = activeKabCode;
      } else {
        targetLevel = 'desa';
        geoLayer = geoDesa;
        if (activeKecCode) scopeParams.kode_kecamatan = activeKecCode;
        if (activeKabCode) scopeParams.kode_kabupaten = activeKabCode;
      }

      if (!geoLayer?.features) {
        if (isMounted) {
          setThematicResults([]);
          setThematicClassification(null);
          setIsThematicLoading(false);
        }
        return;
      }

      try {
        const response: any = await api.get(`/public/gis/tematik/${activeDatasetId}`, {
          params: { level: targetLevel, indicator: activeIndicatorId, ...scopeParams }
        });

        if (!isMounted) return;

        const features = response?.features || [];
        let results: any[] = [];

        features.forEach((f: any) => {
          const props = f.properties || {};
          const val = props[activeIndicatorId];
          const refKode = normalizeRegionCode(props.reference?.kode || f.id);

          results.push({
            desaId: refKode,
            name: props.reference?.nama || refKode,
            value: val !== undefined && val !== null ? Number(val) : null,
            unit: ((config.type === 'flat' ? config.flatMetrics : config.eavAllowlist) || [])
              .find((metric: any) => metric.id === activeIndicatorId)?.unit || 'Nilai',
            bentangId: refKode
          });
        });

        results = results.map(r => {
          const feat = geoLayer.features.find((f: any) => {
            const id = normalizeRegionCode(f.properties?.reference?.kode || f.id);
            return id === normalizeRegionCode(r.desaId);
          });
          return {
            ...r,
            name: feat ? getRegionName(feat.properties) : r.desaId
          };
        });

        setThematicResults(results);

        const validCount = results.filter(r => r.value !== null && r.value !== undefined).length;
        if (validCount > 0) {
          const colorScale = THEMATIC_COLOR_SCALES[config.colorScale] || THEMATIC_COLORS.blue;
          setThematicClassification(classifyData(results, 5, colorScale));
        } else {
          setThematicClassification(null);
        }
      } catch (err) {
        console.error("Failed to fetch thematic data", err);
        if (isMounted) {
          setThematicResults([]);
          setThematicClassification(null);
        }
      } finally {
        if (isMounted) setIsThematicLoading(false);
      }
    };

    fetchData();

    return () => { isMounted = false; };
  }, [activeDatasetId, activeIndicatorId, navLevel, activeKabCode, activeKecCode, geoDesa, geoKecamatan, geoKabupaten, normalizeRegionCode]);

  const handleApplyFilter = () => {
    setActiveDatasetId(pendingDatasetId);
    setActiveIndicatorId(pendingIndicatorId);
  };

  const handleSelectKabupaten = useCallback((kode: string, feature?: any) => {
    setActiveKabCode(kode);
    setActiveKecCode('');
    setActiveDesaCode('');
    if (feature) {
      setSelectedFeature(feature);
    } else if (kode) {
      const matched = (cleanGeoKabupaten || geoKabupaten)?.features?.find(
        (f: any) => normalizeRegionCode(f.properties?.reference?.kode || f.id) === normalizeRegionCode(kode)
      );
      setSelectedFeature((matched as unknown as WilayahFeature) || null);
    } else {
      setSelectedFeature(null);
    }

    if (kode) {
      setNavLevel('kabupaten');
    } else {
      setNavLevel('provinsi');
      setResetTrigger(p => p + 1);
    }
  }, [cleanGeoKabupaten, geoKabupaten, normalizeRegionCode]);

  const handleSelectKecamatan = useCallback((payload: string | { kode: string, feature?: any }) => {
    const kode = typeof payload === 'string' ? payload : payload.kode;
    const incomingFeature = typeof payload === 'string' ? null : payload.feature;

    setActiveKecCode(kode);
    setActiveDesaCode('');
    if (incomingFeature) setSelectedFeature(incomingFeature);
    else setSelectedFeature(null);

    if (kode) {
      setNavLevel('kecamatan');
      if (incomingFeature) {
        setSelectedFeature(incomingFeature as unknown as WilayahFeature);
      } else {
        const feature = geoKecamatan?.features?.find((f: any) => (f.properties.reference?.kode || f.id?.toString()) === kode);
        if (feature) setSelectedFeature(feature as unknown as WilayahFeature);
      }
    } else {
      setNavLevel('kabupaten');
      setSelectedFeature(null);
    }
  }, [geoKecamatan]);

  const handleSelectDesa = useCallback((payload: string | { kode: string, feature?: any }) => {
    const kode = typeof payload === 'string' ? payload : payload.kode;
    const incomingFeature = typeof payload === 'string' ? null : payload.feature;

    setActiveDesaCode(kode);
    if (kode) {
      setNavLevel('desa');
      if (incomingFeature) {
        setSelectedFeature(incomingFeature as unknown as WilayahFeature);
      } else {
        const feature = geoDesa?.features?.find((f: any) => (f.properties.reference?.kode || f.id?.toString().replace('desa-', '')) === kode);
        if (feature) setSelectedFeature(feature as unknown as WilayahFeature);
      }
    } else {
      setNavLevel('kecamatan');
      setSelectedFeature(null);
    }
  }, [geoDesa]);

  useEffect(() => {
    if (isWebGISMode) return;
    const restore = (location.state as any)?.restoreMapState;
    if (!restore) return;

    const level = (restore.activeLevel || restore.navLevel || 'provinsi') as MapNavLevel;
    const kabCode = restore.activeKabCode || (level === 'kabupaten' ? restore.kodeWilayah : '') || '';
    const kecCode = restore.activeKecCode || (level === 'kecamatan' ? restore.kodeWilayah : '') || '';
    const desaCode = restore.activeDesaCode || (level === 'desa' ? restore.kodeWilayah : '') || '';
    const targetKode =
      level === 'desa' ? desaCode :
        level === 'kecamatan' ? kecCode :
          level === 'kabupaten' ? kabCode :
            (restore.kodeWilayah || '18');

    setNavLevel(level);
    setActiveKabCode(kabCode);
    setActiveKecCode(kecCode);
    setActiveDesaCode(desaCode);

    if (restore.selectedFeature) {
      setSelectedFeature(restore.selectedFeature);
      pendingRestoreRef.current = null;
    } else if (level !== 'provinsi' && targetKode) {
      setSelectedFeature(null);
      pendingRestoreRef.current = { level, kode: targetKode };
    } else {
      setSelectedFeature(null);
      pendingRestoreRef.current = null;
    }
    setResetTrigger(p => p + 1);

    navigate(location.pathname + location.search, { replace: true, state: {} });
  }, [isWebGISMode, location.pathname, location.search, location.state, navigate]);

  useEffect(() => {
    if (isWebGISMode || !pendingRestoreRef.current) return;
    const { level, kode } = pendingRestoreRef.current;
    const normTarget = normalizeRegionCode(kode);
    const sourceCollection =
      level === 'kabupaten' ? cleanGeoKabupaten :
        level === 'kecamatan' ? cleanGeoKecamatan :
          level === 'desa' ? cleanGeoDesa : null;

    const matched = sourceCollection?.features?.find(
      (f: any) => normalizeRegionCode(f.properties?.reference?.kode || f.id) === normTarget
    );
    if (matched) {
      setSelectedFeature(matched as unknown as WilayahFeature);
      pendingRestoreRef.current = null;
    }
  }, [isWebGISMode, cleanGeoKabupaten, cleanGeoKecamatan, cleanGeoDesa, normalizeRegionCode]);

  useEffect(() => {
    const handleOpenPanel = () => setIsPanelOpen(true);
    const handleSelectKab = (e: Event) => handleSelectKabupaten((e as CustomEvent<string>).detail);
    const handleSelectKec = (e: Event) => handleSelectKecamatan((e as CustomEvent<string>).detail);
    const handleSelectDs = (e: Event) => handleSelectDesa((e as CustomEvent<string>).detail);
    const handleResetMap = () => {
      setNavLevel('provinsi');
      setActiveKabCode('');
      setActiveKecCode('');
      setActiveDesaCode('');
      setSelectedFeature(null);
      setResetTrigger(p => p + 1);
      try {
        sessionStorage.removeItem('bentang_last_map_state');
      } catch {
        // Ignore storage error
      }
    };

    window.addEventListener('open-webgis-panel', handleOpenPanel);
    window.addEventListener('select-kabupaten', handleSelectKab);
    window.addEventListener('select-kecamatan', handleSelectKec);
    window.addEventListener('select-desa', handleSelectDs);
    window.addEventListener('reset-webgis-map', handleResetMap);

    return () => {
      window.removeEventListener('open-webgis-panel', handleOpenPanel);
      window.removeEventListener('select-kabupaten', handleSelectKab);
      window.removeEventListener('select-kecamatan', handleSelectKec);
      window.removeEventListener('select-desa', handleSelectDs);
      window.removeEventListener('reset-webgis-map', handleResetMap);
    };
  }, [handleSelectKabupaten, handleSelectKecamatan, handleSelectDesa]);

  const handleDesaPolygonClick = useCallback((feature: WilayahFeature) => {
    const props = feature.properties;
    let id = props.reference?.kode || '';
    if (!id && feature.id) id = feature.id.toString().replace('desa-', '');
    if (id) {
      setNavLevel('desa');
      setActiveDesaCode(id);
    }
    setSelectedFeature(feature);
    setResetTrigger(p => p + 1);
  }, []);

  const handleKabupatenPolygonClick = useCallback((feature: WilayahFeature) => {
    handleSelectKabupaten(feature.properties.reference?.kode || '', feature);
  }, [handleSelectKabupaten]);

  const handleKecamatanPolygonClick = useCallback((feature: WilayahFeature) => {
    handleSelectKecamatan({ kode: feature.properties.reference?.kode || '', feature });
  }, [handleSelectKecamatan]);

  const handleSearchResultSelect = useCallback((feature: WilayahFeature) => {
    const props = feature.properties;
    const ref = props.reference;
    const hier = props.hierarchy;

    if (ref?.level === 'kabupaten') {
      const matched = (cleanGeoKabupaten || geoKabupaten)?.features?.find(
        (f: any) => normalizeRegionCode(f.properties?.reference?.kode || f.id) === normalizeRegionCode(ref.kode)
      );
      handleSelectKabupaten(ref.kode, matched || feature);
    } else if (ref?.level === 'kecamatan') {
      setActiveKabCode(hier?.kode_kabupaten || '');
      setActiveKecCode(ref.kode);
      setActiveDesaCode('');
      setNavLevel('kecamatan');
      setSelectedFeature(feature);
    } else if (ref?.level === 'desa') {
      setActiveKabCode(hier?.kode_kabupaten || '');
      setActiveKecCode(hier?.kode_kecamatan || '');
      setActiveDesaCode(ref.kode);
      setNavLevel('desa');
      setSelectedFeature(feature);
    }

    if (window.innerWidth < 1024) setIsPanelOpen(false);
  }, [cleanGeoKabupaten, geoKabupaten, handleSelectKabupaten, normalizeRegionCode]);

  const breadcrumb = [
    {
      label: 'Provinsi Lampung',
      level: 'provinsi',
      onClick: () => {
        setNavLevel('provinsi');
        setActiveKabCode('');
        setActiveKecCode('');
        setActiveDesaCode('');
        setSelectedFeature(null);
        try {
          sessionStorage.removeItem('bentang_last_map_state');
        } catch {
          // Ignore storage error
        }
      },
    },
  ];

  if (activeKabCode && geoKabupaten?.features) {
    const normKab = normalizeRegionCode(activeKabCode);
    const kabFeature = geoKabupaten.features.find(
      f => normalizeRegionCode(f.properties.reference?.kode || f.id) === normKab
    );
    const kabName = kabFeature?.properties.reference?.nama || 'Kabupaten';
    breadcrumb.push({ label: kabName, level: 'kabupaten', onClick: () => { handleSelectKabupaten(activeKabCode); } });
  }

  if (activeKecCode && geoKecamatan?.features) {
    const normKec = normalizeRegionCode(activeKecCode);
    const kecFeature = geoKecamatan.features.find(
      (f: any) => normalizeRegionCode(f.properties.reference?.kode || f.id) === normKec
    );
    const kecName = kecFeature?.properties.reference?.nama || 'Kecamatan';
    breadcrumb.push({ label: kecName, level: 'kecamatan', onClick: () => handleSelectKecamatan(activeKecCode) });
  }

  if (activeDesaCode && geoDesa?.features) {
    const normDesa = normalizeRegionCode(activeDesaCode);
    const desaFeature = geoDesa.features.find(
      (f: any) => normalizeRegionCode(f.properties.reference?.kode || f.id) === normDesa
    );
    const desaName = (desaFeature?.properties as any)?.reference?.nama || 'Desa/Kelurahan';
    breadcrumb.push({ label: desaName, level: 'desa', onClick: () => handleSelectDesa(activeDesaCode) });
  }

  const thematicResultMap = useMemo(() => {
    const map = new Map<string, ThematicResult>();
    thematicResults.forEach((r) => {
      const id1 = normalizeRegionCode((r as any).bentangId || r.desaId);
      if (id1) {
        map.set(id1, r);
        map.set(id1.replace(/\./g, ''), r);
      }
    });
    return map;
  }, [thematicResults, normalizeRegionCode]);

  const {
    data: desaProfileData,
    isLoading: isDesaProfileLoading,
    isFetching: isDesaProfileFetching,
  } = useCanonicalDesaDatasetDetail({
    dataset: activeCanonicalDataset,
    desaCode: activeDesaCode,
    activeIndicatorKey: activeIndicatorId,
    dimensions: activeDimensions,
    enabled: isWebGISMode && navLevel === 'desa' && Boolean(activeCanonicalDataset) && Boolean(activeDesaCode),
  });

  const selectedDesaResult = useMemo(() => {
    if (!activeDesaCode) return null;
    const norm = normalizeRegionCode(activeDesaCode);
    return thematicResultMap.get(norm) || thematicResultMap.get(norm.replace(/\./g, '')) || null;
  }, [activeDesaCode, thematicResultMap, normalizeRegionCode]);

  const findThematicResult = useCallback((feature: any): ThematicResult | undefined => {
    const rawId = normalizeRegionCode(feature?.properties?.reference?.kode || feature?.properties?.bentang?.kode || feature?.id);
    if (!rawId) return undefined;
    return thematicResultMap.get(rawId) || thematicResultMap.get(rawId.replace(/\./g, ''));
  }, [thematicResultMap, normalizeRegionCode]);

  const thematicStyleFn = useCallback((feature: WilayahFeature) => {
    const result = findThematicResult(feature);
    const lookupVal = result ? (result.scalar_text ?? result.value) : null;

    if (
      !thematicClassification ||
      !result ||
      lookupVal === null ||
      lookupVal === undefined ||
      (typeof lookupVal === 'number' && !Number.isFinite(lookupVal))
    ) {
      return {
        fillColor: '#cbd5e1',
        fillOpacity: 0.52,
        color: '#475569',
        weight: 1.2,
        opacity: 0.65
      };
    }

    return {
      fillColor: thematicClassification.getColor(lookupVal),
      fillOpacity: 0.86,
      color: '#1e293b',
      weight: 1.4,
      opacity: 0.65
    };
  }, [thematicClassification, findThematicResult]);

  const isThematicActive = isWebGISMode && activeDatasetId !== '' && activeIndicatorId !== '';

  const activeDatasetObj = isWebGISMode
    ? activeCanonicalDataset
    : THEMATIC_DATASETS.find(d => d.id === activeDatasetId);
  const activeIndicatorObj = isWebGISMode
    ? (activeCanonicalIndicator
      ? {
        id: activeCanonicalIndicator.indicator_key,
        label: activeCanonicalIndicator.indicator_label,
        unit: activeCanonicalIndicator.unit,
        origin: activeCanonicalIndicator.indicator_origin,
      }
      : undefined)
    : (() => {
      const ds = THEMATIC_DATASETS.find(d => d.id === activeDatasetId);
      return ds ? ((ds.type === 'flat' ? ds.flatMetrics : ds.eavAllowlist) || []).find(i => i.id === activeIndicatorId) : undefined;
    })();
  const legendLabel = activeIndicatorObj ? activeIndicatorObj.label : 'Legenda';

  const pendingDatasetObj = THEMATIC_DATASETS.find(d => d.id === pendingDatasetId);
  const pendingIndicatorOptions = pendingDatasetObj ? (pendingDatasetObj.type === 'flat' ? pendingDatasetObj.flatMetrics : pendingDatasetObj.eavAllowlist) || [] : [];
  const canApply = Boolean(pendingDatasetId) && (pendingDatasetId !== activeDatasetId || pendingIndicatorId !== activeIndicatorId);

  const validResults = useMemo(
    () =>
      thematicResults.filter(
        r =>
          Boolean(r.scalar_text) ||
          (r.value !== null && r.value !== undefined && Number.isFinite(r.value))
      ),
    [thematicResults]
  );

  const webgisSnapshotDate = useMemo(() => {
    if (canonicalLayerData?.metadata?.snapshot_date) return canonicalLayerData.metadata.snapshot_date;
    const dates = thematicResults
      .map(r => r.selected_max_snapshot_date)
      .filter((d): d is string => Boolean(d))
      .sort();
    return dates.length > 0 ? dates[dates.length - 1]! : null;
  }, [canonicalLayerData, thematicResults]);

  const { observedVillagesTotal, scopeVillagesTotal } = useMemo(() => {
    let observed = 0;
    let scope = 0;
    thematicResults.forEach(r => {
      if (r.coverage) {
        observed += r.coverage.observed_village_count || 0;
        scope += r.coverage.scope_village_count || 0;
      }
    });
    return { observedVillagesTotal: observed, scopeVillagesTotal: scope };
  }, [thematicResults]);

  const buildWebGisTooltipHtml = useCallback((name: string, feature: any, fallbackUnit = '') => {
    const safeName = escapeHtml(name);
    const res = findThematicResult(feature);
    const hasScalarText = Boolean(res?.scalar_text);
    const hasNumeric = res && res.value !== null && res.value !== undefined && Number.isFinite(res.value);
    if (!res || (!hasScalarText && !hasNumeric)) {
      return `
        <div class="px-1.5 py-1">
          <div class="font-bold text-[13px] leading-tight">${safeName}</div>
          <div class="text-[11px] opacity-75 mt-0.5">Belum ada data pada filter ini</div>
        </div>
      `;
    }
    const unitText = escapeHtml(res.unit || fallbackUnit);
    const valueLine = res.scalar_text
      ? `Status/Nilai: <strong>${escapeHtml(res.scalar_text)}</strong>`
      : res.dominant_category
        ? `Dominan: <strong>${escapeHtml(res.dominant_category)}</strong> (${Number(res.dominant_percentage ?? res.value).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%)`
        : `<strong>${Number(res.value).toLocaleString('id-ID', { maximumFractionDigits: 2 })}</strong> ${unitText}`;
    const coverageLine = res.coverage && res.coverage.scope_village_count > 0
      ? `<div class="text-[10px] opacity-75 mt-0.5">Cakupan desa: ${res.coverage.observed_village_count.toLocaleString('id-ID')}/${res.coverage.scope_village_count.toLocaleString('id-ID')} (${res.coverage.coverage_percentage.toFixed(0)}%)</div>`
      : '';
    return `
      <div class="px-1.5 py-1">
        <div class="font-bold text-[13px] leading-tight">${safeName}</div>
        <div class="text-[12px] mt-0.5">${valueLine}</div>
        ${coverageLine}
      </div>
    `;
  }, [findThematicResult]);

  const choroplethRenderKey = `${activeDatasetId}-${activeIndicatorId}-${activeColorScaleName}-${JSON.stringify(activeDimensions)}-${thematicResults.length}-${thematicClassification?.breaks?.length ?? 0}-${navLevel}`;

  const renderWebGISLayout = () => (
    <div id="webgis-print-root" className={`flex flex-col h-full ${isDark ? 'bg-[#071426]' : 'bg-slate-50'} ${isFullscreen ? 'fixed inset-0 z-[9999] w-screen h-screen m-0 p-0 overflow-hidden' : ''}`}>
      <div className={`flex ${isFullscreen ? 'h-full w-full p-0 gap-0' : 'min-h-[680px] h-[calc(100vh-84px)] pt-12 px-6 pb-6 gap-6'}`}>

        <div className={`
          ${isFullscreen
            ? `absolute top-0 left-0 z-[1001] h-full w-[400px] flex flex-col rounded-r-[1.5rem] shadow-[20px_0_50px_rgba(0,0,0,0.5)] border-r transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`
            : 'w-[400px] flex-shrink-0 flex flex-col rounded-[1.5rem] shadow-xl overflow-hidden border'
          }
          ${isDark ? 'bg-[#0B192C]/95 backdrop-blur-2xl border-slate-800' : 'bg-white/95 backdrop-blur-2xl border-slate-200'}
        `}>
          <div className={`px-6 py-4 border-b flex items-center justify-between ${isDark ? 'border-slate-800 bg-[#0f2236]/80' : 'border-slate-100 bg-slate-50/80'}`}>
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-5 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-full" />
              <h2 className={`text-sm font-black uppercase tracking-[0.2em] ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                Panel Kontrol
              </h2>
            </div>
            {isFullscreen && (
              <button onClick={() => setIsSidebarOpen(false)} className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}>
                <X size={18} />
              </button>
            )}
          </div>

          <div className={`flex-1 overflow-y-auto p-3 scrollbar-thin ${isDark ? 'scrollbar-thumb-slate-700' : 'scrollbar-thumb-slate-200'}`}>
            <WebGisControlPanel
              isDark={isDark}
              onSearchSelect={handleSearchResultSelect}
              activeDatasetId={activeDatasetId}
              activeIndicatorId={activeIndicatorId}
              activeDimensions={activeDimensions}
              onApplyFilter={(ds: string, ind: string, dims?: Record<string, string>) => {
                setActiveDatasetId(ds);
                setActiveIndicatorId(ind);
                setActiveDimensions(dims || {});
              }}
              activeKabCode={activeKabCode}
              activeKecCode={activeKecCode}
              activeDesaCode={activeDesaCode}
              factualKabOptions={factualKabOptions}
              factualKecOptions={factualKecOptions}
              factualDesaOptions={factualDesaOptions}
              availabilityMap={canonicalAvailabilityData?.availability}
              onSelectKab={handleSelectKabupaten}
              onSelectKec={handleSelectKecamatan}
              onSelectDesa={handleSelectDesa}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-3 min-w-0 h-full relative">

          <div id="webgis-map-stage" className={`relative flex-1 min-h-[380px] ${isFullscreen ? 'rounded-none border-0' : 'rounded-[1.5rem] shadow-xl border'} overflow-hidden ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
            <MapContainerSafe
              className="w-full h-full"
              style={{ width: '100%', height: '100%' }}
              center={mapConfig.defaultCenter}
              zoom={mapConfig.defaultZoom}
              scrollWheelZoom={!isWebGISMode}
              zoomControl={false}
              {...(isWebGISMode ? {
                maxBounds: [[-6.0, 103.8], [-3.9, 105.9]] as L.LatLngBoundsExpression,
                maxBoundsViscosity: 1.0,
                minZoom: 8,
                maxZoom: 16,
                preferCanvas: true
              } : {})}
            >
              <MapResizer isFullscreen={isFullscreen} />
              <MapCameraController
                navLevel={navLevel}
                resetTrigger={resetTrigger}
                activeGeoJson={navLevel === 'desa' ? focusedDesaGeoJson : activeGeoJson}
                selectedFeature={selectedFeature}
              />
              <ScaleControl position="bottomleft" imperial={false} />

              {activeBasemap === 'light' && (
                <TileLayer key="light" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
              )}
              {activeBasemap === 'dark' && (
                <TileLayer key="dark" url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap contributors &copy; CARTO" />
              )}
              {activeBasemap === 'satellite' && (
                <TileLayer key="satellite" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
              )}
              {activeBasemap === 'streets' && (
                <TileLayer key="streets" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
              )}
              {activeBasemap === 'topo' && (
                <TileLayer key="topo" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
              )}
              {activeBasemap === 'hybrid' && (
                <>
                  <TileLayer key="hybrid-base" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
                  <TileLayer key="hybrid-labels" url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
                </>
              )}

              {navLevel === 'provinsi' && (cleanGeoKabupaten || geoKabupaten)?.features?.length > 0 && (
                <GeoJSON
                  key={`kab-${(cleanGeoKabupaten || geoKabupaten).features.length}-${choroplethRenderKey}`}
                  data={(cleanGeoKabupaten || geoKabupaten) as any}
                  style={(feature: any) => isThematicActive ? thematicStyleFn(feature) : ({ color: '#F59E0B', weight: 1.5, opacity: 0.8, fillColor: '#F59E0B', fillOpacity: 0.1 })}
                  onEachFeature={(feature: any, layer: any) => {
                    const name = getRegionName(feature.properties);
                    const baseStyle = isThematicActive ? thematicStyleFn(feature) : { color: '#F59E0B', weight: 1.5, opacity: 0.8, fillColor: '#F59E0B', fillOpacity: 0.1 };
                    layer.bindTooltip(buildWebGisTooltipHtml(name, feature, activeIndicatorObj?.unit || ''), { sticky: true, className: 'premium-tooltip' });
                    layer.on({
                      mouseover: (e: any) => {
                        e.target.setStyle({ ...baseStyle, color: '#f59e0b', opacity: 1, weight: 2.8, fillOpacity: Math.min(0.96, (baseStyle.fillOpacity ?? 0.8) + 0.1) });
                        e.target.bringToFront();
                      },
                      mouseout: (e: any) => {
                        e.target.setStyle(baseStyle);
                      },
                      click: () => handleKabupatenPolygonClick(feature)
                    });
                  }}
                />
              )}

              {navLevel === 'provinsi' && kabupatenMarkers.map((marker: any) => (
                <Marker
                  key={`kab-marker-${marker.id}`}
                  position={marker.center as [number, number]}
                  icon={getCustomMarkerIcon(marker.id === activeKabCode, 'kabupaten', false)}
                  eventHandlers={{
                    click: () => {
                      const feature = (cleanGeoKabupaten || geoKabupaten)?.features?.find((f: any) => f.properties?.reference?.kode === marker.id);
                      if (feature) handleKabupatenPolygonClick(feature);
                    }
                  }}
                >
                  <Tooltip direction="top" offset={[0, -25]} className="font-bold px-2 py-0.5 rounded shadow text-xs bg-white text-slate-800 border">
                    {marker.nama}
                  </Tooltip>
                </Marker>
              ))}

              {navLevel === 'kabupaten' && kecamatanMarkers.map((marker: any) => (
                <Marker
                  key={`kec-marker-${marker.id}`}
                  position={marker.center as [number, number]}
                  icon={getCustomMarkerIcon(false, 'kecamatan', false)}
                  eventHandlers={{
                    click: () => {
                      const feature = (cleanGeoKecamatan || geoKecamatan)?.features?.find((f: any) => f.properties?.reference?.kode === marker.id);
                      if (feature) handleKecamatanPolygonClick(feature);
                    }
                  }}
                >
                  <Tooltip direction="top" offset={[0, -20]} className="font-bold px-1 py-0.5 rounded shadow text-[10px] bg-white text-emerald-800 border">
                    {marker.nama}
                  </Tooltip>
                </Marker>
              ))}

              {(navLevel === 'kecamatan' || navLevel === 'desa') && desaMarkers.filter((marker: any) => !activeDesaCode || marker.id === activeDesaCode).map((marker: any) => {
                return (
                  <Marker
                    key={`desa-marker-${marker.id}`}
                    position={marker.center as [number, number]}
                    icon={getCustomMarkerIcon(marker.id === activeDesaCode, 'desa', false)}
                    eventHandlers={{
                      click: () => {
                        const feature = (cleanGeoDesa || geoDesa)?.features?.find((f: any) => (f.properties?.reference?.kode === marker.id || f.id?.toString().replace('desa-', '') === marker.id));
                        if (feature) handleDesaPolygonClick(feature as unknown as WilayahFeature);
                      }
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -15]} className="font-semibold px-1 rounded shadow text-[9px] bg-white/90 text-blue-800 border">
                      {marker.nama}
                    </Tooltip>
                  </Marker>
                );
              })}

              {navLevel === 'kabupaten' && (cleanGeoKecamatan || geoKecamatan)?.features?.length > 0 && (
                <GeoJSON
                  key={`kec-${activeKabCode}-${(cleanGeoKecamatan || geoKecamatan).features.length}-${choroplethRenderKey}`}
                  data={(cleanGeoKecamatan || geoKecamatan) as any}
                  style={(feature: any) => {
                    if (isThematicActive) return thematicStyleFn(feature);
                    return { color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.15 };
                  }}
                  onEachFeature={(feature: any, layer: any) => {
                    const name = getRegionName(feature.properties);
                    const baseStyle = isThematicActive ? thematicStyleFn(feature) : { color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.15 };
                    layer.bindTooltip(buildWebGisTooltipHtml(name, feature, activeIndicatorObj?.unit || ''), { sticky: true, className: 'premium-tooltip' });
                    layer.on({
                      mouseover: (e: any) => {
                        e.target.setStyle({ ...baseStyle, color: '#f59e0b', opacity: 1, weight: 3, fillOpacity: Math.min(0.96, (baseStyle.fillOpacity ?? 0.8) + 0.1) });
                        e.target.bringToFront();
                      },
                      mouseout: (e: any) => {
                        e.target.setStyle(baseStyle);
                      },
                      click: () => handleKecamatanPolygonClick(feature)
                    });
                  }}
                />
              )}

              {(navLevel === 'kecamatan' || navLevel === 'desa') && (cleanGeoDesa || geoDesa)?.features?.length > 0 && (
                <GeoJSON
                  key={`desa-${activeKecCode}-${activeDesaCode}-${focusedDesaGeoJson?.features?.length ?? 0}-${choroplethRenderKey}`}
                  data={focusedDesaGeoJson as any}
                  style={(feature: any) => {
                    if (isThematicActive) return thematicStyleFn(feature);
                    return { color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.2 };
                  }}
                  onEachFeature={(feature: any, layer: any) => {
                    const name = getRegionName(feature.properties);
                    const baseStyle = isThematicActive ? thematicStyleFn(feature) : { color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.2 };
                    layer.bindTooltip(buildWebGisTooltipHtml(name, feature, activeIndicatorObj?.unit || ''), { sticky: true, className: 'premium-tooltip' });
                    layer.on({
                      mouseover: (e: any) => {
                        e.target.setStyle({ ...baseStyle, weight: 3, fillOpacity: Math.min(1, (baseStyle.fillOpacity ?? 0.8) + 0.1) });
                        e.target.bringToFront();
                      },
                      mouseout: (e: any) => {
                        e.target.setStyle(baseStyle);
                      },
                      click: () => handleDesaPolygonClick(feature)
                    });
                  }}
                />
              )}

              {isThematicActive && thematicClassification && (
                <ThematicLegend mode="webgis" classification={thematicClassification} label={legendLabel} />
              )}
            </MapContainerSafe>

            {isFullscreen && (
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className={`absolute top-4 left-4 z-[1000] p-3 rounded-xl shadow-lg transition-transform hover:scale-105 backdrop-blur-md ${isDark ? 'bg-slate-900/90 text-amber-400 border border-amber-500/30' : 'bg-white/90 text-amber-600 border border-slate-200'}`}
              >
                <Filter size={20} />
              </button>
            )}

            <div className={`absolute top-4 ${isFullscreen ? 'left-20' : 'left-4'} z-[1000] pointer-events-none transition-all duration-500 max-w-[calc(100%-130px)]`}>
              <div className={`pointer-events-auto backdrop-blur-xl px-4 py-2 rounded-full shadow-2xl flex items-center gap-1.5 text-xs md:text-sm font-semibold overflow-x-auto ${isDark ? 'bg-[#0B192C]/90 shadow-black/40 border border-[#F59E0B]/30' : 'bg-white/95 shadow-slate-300 border border-slate-200'}`}>
                {breadcrumb.map((b, i) => (
                  <React.Fragment key={b.level}>
                    <span
                      className={`cursor-pointer whitespace-nowrap transition-colors ${i === breadcrumb.length - 1 ? (isDark ? 'text-[#F59E0B] drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'text-amber-600') : (isDark ? 'text-slate-300 hover:text-amber-400' : 'text-slate-600 hover:text-amber-500')}`}
                      onClick={b.onClick}
                    >
                      {b.label}
                    </span>
                    {i < breadcrumb.length - 1 && <ChevronRight size={15} className={`${isDark ? 'text-[#F59E0B]/50' : 'text-slate-400'} flex-shrink-0`} />}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {(isThematicLoading || isCanonicalLayerError) && (
              <div className="absolute top-16 left-4 z-[1000]">
                {isThematicLoading ? (
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg backdrop-blur-md border ${isDark ? 'bg-slate-900/90 text-amber-300 border-amber-500/30' : 'bg-white/95 text-blue-700 border-blue-200'}`}>
                    <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Memuat visualisasi data...
                  </div>
                ) : isCanonicalLayerError ? (
                  <button
                    type="button"
                    onClick={() => refetchCanonicalLayer()}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold shadow-lg bg-red-600 hover:bg-red-700 text-white"
                  >
                    <RefreshCw size={12} /> Gagal memuat layer — Muat Ulang
                  </button>
                ) : null}
              </div>
            )}

            <div className="absolute top-4 right-4 z-[1000] flex items-center gap-2">
              <button
                onClick={() => {
                  setResetTrigger(prev => prev + 1);
                }}
                title="Pusatkan Peta (Zoom ke Wilayah Terpilih)"
                className={`p-2.5 rounded-xl shadow-lg transition-transform hover:scale-105 backdrop-blur-md ${isDark ? 'bg-slate-900/90 text-white border border-slate-700 hover:bg-slate-800' : 'bg-white/90 text-slate-900 border border-slate-200 hover:bg-white'}`}
              >
                <RefreshCw size={18} />
              </button>
              <button
                onClick={() => toggleFullscreen(!isFullscreen)}
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                className={`p-2.5 rounded-xl shadow-lg transition-transform hover:scale-105 backdrop-blur-md ${isDark ? 'bg-slate-900/90 text-amber-400 border border-slate-700' : 'bg-white/90 text-slate-900 border border-slate-200'}`}
              >
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>

            <div className="absolute bottom-8 left-3 z-[1000]">
              <BasemapSelector mode="webgis" active={activeBasemap} onChange={setActiveBasemap} />
            </div>
          </div>

          <div className="mt-2">
            <WebGisStatCards
              isDark={isDark}
              navLevel={navLevel}
              indicatorLabel={activeIndicatorObj?.label}
              indicatorUnit={activeIndicatorObj?.unit}
              indicatorOrigin={activeCanonicalIndicator?.indicator_origin}
              activeDatasetObj={activeDatasetObj}
              wilayahText={breadcrumb[breadcrumb.length - 1]?.label || 'Provinsi Lampung'}
              parentHierarchyText={breadcrumb.slice(1, -1).map(b => b.label).join(' · ')}
              selectedDesaCode={activeDesaCode}
              selectedDesaResult={selectedDesaResult}
              validResults={validResults}
              allResults={thematicResults}
              snapshotDate={webgisSnapshotDate}
              observedVillages={observedVillagesTotal}
              scopeVillages={scopeVillagesTotal}
              activeDimensions={activeDimensions}
            />
          </div>

        </div>
      </div>

      {!isFullscreen && (
        <div id="webgis-dashboard">
          <WebGisDashboardSection
            classification={thematicClassification}
            results={thematicResults}
            datasetConfig={activeDatasetObj || null}
            datasetLabel={activeCanonicalDataset?.display_name || ''}
            categoryLabel={
              activeCanonicalDataset
                ? getProdeskelCategoryTitle(resolveProdeskelCategory(activeCanonicalDataset))
                : ''
            }
            indicatorKey={activeIndicatorId}
            indicatorLabel={activeIndicatorObj?.label || 'Indikator'}
            indicatorUnit={activeIndicatorObj?.unit}
            indicatorOrigin={activeCanonicalIndicator?.indicator_origin}
            snapshotDate={webgisSnapshotDate}
            observedVillages={observedVillagesTotal}
            scopeVillages={scopeVillagesTotal}
            activeDimensions={activeDimensions}
            navLevel={navLevel}
            selectedDesaCode={activeDesaCode}
            selectedDesaResult={selectedDesaResult}
            desaProfile={desaProfileData || null}
            isDesaProfileLoading={isDesaProfileLoading || isDesaProfileFetching}
            parentHierarchyText={breadcrumb.slice(1, -1).map(b => b.label).join(' · ')}
            onSelectIndicator={(indKey: string) => setActiveIndicatorId(indKey)}
            isDark={isDark}
            isLoading={isThematicLoading}
            isError={isCanonicalLayerError}
            onRetry={() => refetchCanonicalLayer()}
            regionName={breadcrumb[breadcrumb.length - 1]?.label || 'Provinsi Lampung'}
            onHighlightRegion={(id) => {
              const normalizedId = normalizeRegionCode(id);
              const searchPool = (navLevel === 'kecamatan' || navLevel === 'desa')
                ? (cleanGeoDesa || geoDesa)
                : activeGeoJson;
              const feature = searchPool?.features?.find((candidate: any) =>
                normalizeRegionCode(candidate.properties?.reference?.kode || candidate.id) === normalizedId
              );
              if (feature) {
                const featureLevel = feature.properties?.reference?.level;
                if (featureLevel === 'desa' || navLevel === 'kecamatan' || navLevel === 'desa') {
                  setActiveDesaCode(normalizedId);
                  setNavLevel('desa');
                } else if (featureLevel === 'kecamatan') {
                  setActiveKecCode(normalizedId);
                  setNavLevel('kecamatan');
                } else if (featureLevel === 'kabupaten') {
                  setActiveKabCode(normalizedId);
                  setNavLevel('kabupaten');
                }
                setSelectedFeature(feature as unknown as WilayahFeature);
                setResetTrigger(previous => previous + 1);
                document.getElementById('webgis-map-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }}
          />
        </div>
      )}
    </div>
  );

  if (isWebGISMode) {
    return renderWebGISLayout();
  }

  return (
    <div className={`flex flex-col w-full transition-all duration-500 ${isFullscreen ? 'fixed inset-0 z-[9999] w-screen h-screen m-0 p-0 flex bg-slate-50' : 'flex-1 min-h-0 h-full relative overflow-hidden bg-slate-200'}`}>

      <div className="absolute inset-0 z-0 w-full h-full">
        <MapContainerSafe
          className="w-full h-full"
          style={{ width: '100%', height: '100%' }}
          center={mapConfig.defaultCenter}
          zoom={mapConfig.defaultZoom}
          zoomControl={false}
        >
          <MapResizer isFullscreen={isFullscreen} />
          <MapCameraController
            navLevel={navLevel}
            resetTrigger={resetTrigger}
            activeGeoJson={activeGeoJson}
            selectedFeature={selectedFeature}
            dynamicPadding
            isSearchOpen={isPanelOpen && !isFullscreen}
            isInfoOpen={Boolean(selectedFeature) && !isDrawerMinimized}
            isFullscreen={isFullscreen}
          />
          <ScaleControl position="bottomleft" imperial={false} />

          {activeBasemap === 'light' && (
            <TileLayer key="light" url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap contributors &copy; CARTO" />
          )}
          {activeBasemap === 'dark' && (
            <TileLayer key="dark" url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
          )}
          {activeBasemap === 'satellite' && (
            <TileLayer key="satellite" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
          )}
          {activeBasemap === 'streets' && (
            <TileLayer key="streets" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
          )}
          {activeBasemap === 'topo' && (
            <TileLayer key="topo" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
          )}
          {activeBasemap === 'hybrid' && (
            <TileLayer key="hybrid" url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles &copy; Esri" />
          )}

          {navLevel === 'provinsi' && cleanGeoKabupaten && Array.isArray(cleanGeoKabupaten.features) && cleanGeoKabupaten.features.length > 0 && (
            <GeoJSON
              key={`kab-${cleanGeoKabupaten.features.length}`}
              data={cleanGeoKabupaten as any}
              style={{ color: '#F59E0B', weight: 1.5, opacity: 0.8, fillColor: '#F59E0B', fillOpacity: 0.1 }}
              onEachFeature={(feature: any, layer: any) => {
                const name = escapeHtml(getRegionName(feature.properties));
                layer.bindTooltip(`<div class="font-bold text-base px-1">${name}</div>`, { sticky: true, className: 'premium-tooltip' });
                layer.on({
                  mouseover: (e: any) => { e.target.setStyle({ weight: 3, fillOpacity: 0.3 }); e.target.bringToFront(); },
                  mouseout: (e: any) => { e.target.setStyle({ weight: 1.5, fillOpacity: 0.1 }); },
                  click: () => handleKabupatenPolygonClick(feature)
                });
              }}
            />
          )}

          {kabupatenMarkers.map((marker: any) => (
            <Marker
              key={`kab-${marker.id}`}
              position={marker.center as [number, number]}
              icon={getCustomMarkerIcon(marker.id === activeKabCode, 'kabupaten', navLevel !== 'provinsi')}
              eventHandlers={{
                click: () => {
                  const feature = (cleanGeoKabupaten || geoKabupaten)?.features?.find((f: any) => f.properties?.reference?.kode === marker.id);
                  if (feature) handleKabupatenPolygonClick(feature);
                }
              }}
            >
              <Tooltip direction="top" offset={[0, -40]} className="font-bold px-3 py-1 rounded-md border-2 border-[#F59E0B] shadow-xl text-[#003399]">
                {marker.nama}
              </Tooltip>
            </Marker>
          ))}

          {navLevel === 'kabupaten' && kecamatanMarkers.map((marker: any) => (
            <Marker
              key={`kec-marker-${marker.id}`}
              position={marker.center as [number, number]}
              icon={getCustomMarkerIcon(marker.id === activeKecCode, 'kecamatan', false)}
              eventHandlers={{
                click: () => {
                  const feature = (cleanGeoKecamatan || geoKecamatan)?.features?.find((f: any) => f.properties?.reference?.kode === marker.id);
                  if (feature) handleKecamatanPolygonClick(feature);
                }
              }}
            >
              <Tooltip direction="top" offset={[0, -20]} className="font-bold px-1 py-0.5 rounded shadow text-[10px] bg-white text-emerald-800 border">
                {marker.nama}
              </Tooltip>
            </Marker>
          ))}

          {(navLevel === 'kecamatan' || navLevel === 'desa') && desaMarkers.map((marker: any) => {
            const faded = Boolean(activeDesaCode && marker.id !== activeDesaCode);
            return (
              <Marker
                key={`desa-marker-${marker.id}`}
                position={marker.center as [number, number]}
                icon={getCustomMarkerIcon(marker.id === activeDesaCode, 'desa', faded)}
                eventHandlers={{
                  click: () => {
                    const feature = (cleanGeoDesa || geoDesa)?.features?.find((f: any) => (f.properties?.reference?.kode === marker.id || f.id?.toString().replace('desa-', '') === marker.id));
                    if (feature) handleDesaPolygonClick(feature as unknown as WilayahFeature);
                  }
                }}
              >
                <Tooltip direction="top" offset={[0, -15]} className="font-semibold px-1 rounded shadow text-[9px] bg-white/90 text-blue-800 border">
                  {marker.nama}
                </Tooltip>
              </Marker>
            );
          })}

          {navLevel === 'kabupaten' && cleanGeoKecamatan && Array.isArray(cleanGeoKecamatan.features) && cleanGeoKecamatan.features.length > 0 && (
            <GeoJSON
              key={`kec-${activeKabCode}-${cleanGeoKecamatan.features.length}`}
              data={cleanGeoKecamatan as any}
              style={(feature: any) => isThematicActive ? thematicStyleFn(feature) : ({ color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.15 })}
              onEachFeature={(feature: any, layer: any) => {
                const name = escapeHtml(getRegionName(feature.properties));
                layer.bindTooltip(`<div class="font-semibold px-1">${name}</div>`, { sticky: true, className: 'premium-tooltip' });
                layer.on({
                  mouseover: (e: any) => { e.target.setStyle({ weight: 3, fillOpacity: 0.3 }); e.target.bringToFront(); },
                  mouseout: (e: any) => { e.target.setStyle({ weight: 1.5, fillOpacity: 0.15 }); },
                  click: () => handleKecamatanPolygonClick(feature)
                });
              }}
            />
          )}

          {(navLevel === 'kecamatan' || navLevel === 'desa') && cleanGeoDesa && Array.isArray(cleanGeoDesa.features) && cleanGeoDesa.features.length > 0 && (
            <GeoJSON
              key={`desa-${activeKecCode}-${cleanGeoDesa.features.length}-${isThematicActive ? 'thematic' : 'normal'}`}
              data={cleanGeoDesa as any}
              style={(feature: any) => {
                const isSelected = activeDesaCode ? (feature.properties.reference?.kode === activeDesaCode || feature.id?.toString().replace('desa-', '') === activeDesaCode) : false;
                if (activeDesaCode && !isSelected) {
                  return { color: '#F59E0B', weight: 0.5, opacity: 0.1, fillColor: '#F59E0B', fillOpacity: 0.05 };
                }
                return isThematicActive ? thematicStyleFn(feature) : { color: '#F59E0B', weight: 1.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.2 };
              }}
              onEachFeature={(feature: any, layer: any) => {
                const name = escapeHtml(getRegionName(feature.properties));
                const tooltipContent = `<div class="font-semibold px-1">${name}</div>`;
                layer.bindTooltip(tooltipContent, { sticky: true, className: 'premium-tooltip' });
                layer.on({
                  mouseover: (e: any) => {
                    if (activeDesaCode && (feature.properties.reference?.kode !== activeDesaCode && feature.id?.toString().replace('desa-', '') !== activeDesaCode)) return;
                    e.target.setStyle({ weight: isThematicActive ? 2.5 : 2 });
                    e.target.bringToFront();
                  },
                  mouseout: (e: any) => {
                    if (activeDesaCode && (feature.properties.reference?.kode !== activeDesaCode && feature.id?.toString().replace('desa-', '') !== activeDesaCode)) return;
                    e.target.setStyle(isThematicActive ? thematicStyleFn(feature) : { weight: 1.5, fillOpacity: 0.2 });
                  },
                  click: () => handleDesaPolygonClick(feature)
                });
              }}
            />
          )}
        </MapContainerSafe>
      </div>


      <div className={isWebGISMode && !isFullscreen ? 'absolute bottom-12 left-[450px] z-[1000]' : ''}>
        <BasemapSelector active={activeBasemap} onChange={setActiveBasemap} />
      </div>

      <div className={isWebGISMode && !isFullscreen ? 'absolute bottom-12 right-[450px] z-[1000]' : 'absolute bottom-6 right-6 z-[1000] flex items-center gap-3 transition-all duration-500'}>
        <button
          onClick={() => toggleFullscreen(!isFullscreen)}
          className={`w-12 h-12 rounded-xl backdrop-blur-md shadow-xl flex items-center justify-center transition-all ${isDark ? 'bg-slate-800 text-slate-300 hover:text-amber-400 border border-slate-700' : 'bg-white/95 text-slate-700 hover:text-amber-500 border border-slate-200'}`}
          title={isFullscreen ? "Keluar Fullscreen" : "Fullscreen Mode"}
        >
          {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
        </button>
      </div>

      <div className={`absolute left-1/2 -translate-x-1/2 z-[1000] pointer-events-none transition-all duration-500 ${isFullscreen ? 'top-6' : isWebGISMode ? 'top-6' : 'top-20'}`}>
        <div className={`pointer-events-auto backdrop-blur-xl px-5 py-2.5 rounded-full shadow-2xl flex items-center gap-2 text-sm font-semibold ${isDark ? 'bg-[#0B192C]/90 shadow-black/40 border border-[#F59E0B]/30' : 'bg-white/95 shadow-slate-300 border border-slate-200'}`}>
          {breadcrumb.map((b, i) => (
            <React.Fragment key={b.level}>
              <span
                className={`cursor-pointer whitespace-nowrap transition-colors ${i === breadcrumb.length - 1 ? (isDark ? 'text-[#F59E0B] drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'text-amber-600') : (isDark ? 'text-slate-300 hover:text-amber-400' : 'text-slate-600 hover:text-amber-500')}`}
                onClick={b.onClick}
              >
                {b.label}
              </span>
              {i < breadcrumb.length - 1 && <ChevronRight size={16} className={`${isDark ? 'text-[#F59E0B]/50' : 'text-slate-400'} flex-shrink-0`} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className={`absolute left-6 z-[1000] flex items-center gap-3 transition-all duration-500 ${isFullscreen ? 'top-6' : 'top-28'}`}>
        <AnimatePresence>
          {!isPanelOpen && !isFullscreen && (
            <motion.button
              key="search-toggle-pill"
              initial={{ x: -24, opacity: 0, scale: 0.92 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: -24, opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', damping: 24, stiffness: 260 }}
              onClick={() => setIsPanelOpen(true)}
              className={`px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 font-bold hover:-translate-y-0.5 hover:shadow-2xl transition-all ${isDark ? 'bg-gradient-to-br from-[#0B192C] to-[#162840] text-white shadow-slate-900/20 border border-[#FFB200]/20' : 'bg-white text-slate-800 shadow-slate-200 border border-slate-200'}`}
              title="Buka Panel Pencarian"
            >
              <Search size={16} className={`${isDark ? 'text-amber-400' : 'text-amber-500'}`} />
              Pencarian
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isPanelOpen && !isFullscreen && (
          <motion.div
            initial={{ x: '-100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '-100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`absolute left-6 w-[360px] z-[2000] backdrop-blur-xl rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-500 bottom-24 max-h-[calc(100vh-220px)] top-28 ${isDark ? 'bg-[#0B192C]/95 border border-[#FFB200]/20' : 'bg-white/95 border border-slate-200'}`}
          >
            <div className={`px-5 py-4 flex items-center justify-between border-b flex-shrink-0 ${isDark ? 'border-slate-700/50 bg-[#0f2236]/80' : 'border-slate-100 bg-slate-50'}`}>
              <h2 className={`text-sm font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-800'}`}>
                <Search size={16} className={`${isDark ? 'text-amber-400' : 'text-amber-500'}`} /> Pencarian
              </h2>
              <button
                onClick={() => setIsPanelOpen(false)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700' : 'bg-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-300'}`}
                title="Kecilkan Panel"
              >
                <Minimize2 size={16} />
              </button>
            </div>

            <div className={`flex-1 flex flex-col overflow-y-auto p-5 scrollbar-thin ${isDark ? 'scrollbar-thumb-slate-700' : 'scrollbar-thumb-slate-300'} scrollbar-track-transparent`}>

              <div className="flex-shrink-0">
                <SearchComponent onSelect={handleSearchResultSelect} isDark={isDark} />
                <div className="space-y-4 mb-6">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Wilayah Kabupaten</label>
                    <SearchableCombobox
                      value={activeKabCode}
                      onChange={handleSelectKabupaten}
                      isDark={isDark}
                      placeholder="Semua Kabupaten/Kota"
                      options={[
                        { value: '', label: 'Semua Kabupaten/Kota' },
                        ...factualKabOptions
                      ]}
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Kecamatan</label>
                    <SearchableCombobox
                      value={activeKecCode}
                      onChange={handleSelectKecamatan}
                      isDark={isDark}
                      placeholder="Semua Kecamatan"
                      disabled={!activeKabCode}
                      options={[
                        { value: '', label: 'Semua Kecamatan' },
                        ...factualKecOptions
                      ]}
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Desa / Kelurahan</label>
                    <SearchableCombobox
                      value={activeDesaCode}
                      onChange={handleSelectDesa}
                      isDark={isDark}
                      placeholder="Semua Desa/Kelurahan"
                      disabled={!activeKecCode}
                      options={[
                        { value: '', label: 'Semua Desa/Kelurahan' },
                        ...factualDesaOptions
                      ]}
                    />
                  </div>
                </div>
              </div>

              {mode === 'thematic' && (
                <div className={`pt-4 border-t flex flex-col flex-1 ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
                  <div className="flex items-center gap-2 mb-4">
                    <MapIcon size={14} className={`${isDark ? 'text-amber-400' : 'text-amber-500'}`} />
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-slate-800'}`}>Pemetaan Tematik (Choropleth)</h3>
                  </div>

                  <div className="space-y-4 flex-shrink-0">
                    <div>
                      <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Kategori Dataset</label>
                      <select
                        className={`w-full px-3 py-2 border rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-400 ${isDark ? 'bg-[#0f2236] border-amber-400/30 text-amber-400' : 'bg-white border-slate-300 text-slate-800'}`}
                        value={pendingDatasetId}
                        onChange={(e) => {
                          setPendingDatasetId(e.target.value);
                          setPendingIndicatorId('');
                        }}
                      >
                        <option value="">Pilih Dataset (Nonaktif)</option>
                        {THEMATIC_DATASETS.map((d) => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Indikator Sektoral</label>
                      <select
                        className={`w-full px-3 py-2 border rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 ${isDark ? 'bg-[#0f2236] border-slate-700/50 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                        value={pendingIndicatorId}
                        onChange={(e) => setPendingIndicatorId(e.target.value)}
                      >
                        <option value="">Semua Indikator (Agregasi)</option>
                        {pendingIndicatorOptions.map((ind) => (
                          <option key={ind.id} value={ind.id}>{ind.label}</option>
                        ))}
                      </select>
                    </div>

                    <button
                      onClick={handleApplyFilter}
                      disabled={!canApply}
                      className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${canApply
                        ? 'bg-amber-400 text-[#0B192C] hover:bg-amber-300 shadow-lg shadow-amber-400/20'
                        : (isDark ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed')
                        }`}
                    >
                      <CheckCircle2 size={16} /> Terapkan Filter
                    </button>
                  </div>

                  {isThematicLoading && (
                    <div className="flex items-center justify-center py-4 text-amber-500 text-sm font-bold gap-2 mt-4">
                      <div className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                      Memuat Data...
                    </div>
                  )}


                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {selectedFeature && (
        <DesaDetailDrawer
          key={selectedFeature.properties?.reference?.kode || selectedFeature.id || 'drawer'}
          desaId={selectedFeature.properties?.bentang?.id || selectedFeature.properties?.reference?.kode || ''}
          desaName={selectedFeature.properties?.reference?.nama || ''}
          kodeDesa={selectedFeature.properties?.reference?.kode || ''}
          kecamatanName={selectedFeature.properties?.hierarchy?.nama_kecamatan || (selectedFeature.properties?.reference?.level === 'kecamatan' ? selectedFeature.properties?.reference?.nama : '')}
          kabupatenName={selectedFeature.properties?.hierarchy?.nama_kabupaten || (selectedFeature.properties?.reference?.level === 'kabupaten' ? selectedFeature.properties?.reference?.nama : '')}
          statusDesa={selectedFeature.properties?.bentang?.status || 'Desa'}
          navLevel={navLevel}
          isDark={isDark}
          mapState={{
            navLevel,
            activeKabCode,
            activeKecCode,
            activeDesaCode,
            selectedFeature,
          }}
          onMinimizeChange={setIsDrawerMinimized}
          onClose={() => {
            setIsDrawerMinimized(false);
            setSelectedFeature(null);
          }}
        />
      )}
    </div>
  );
}
