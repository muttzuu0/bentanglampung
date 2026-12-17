

import { GeoJSON, useMap } from 'react-leaflet';
import type { Layer, PathOptions } from 'leaflet';
import L from 'leaflet';
import type { GeoJsonStyleType, WilayahFeature } from '@/types';
import { useCallback, useMemo, useRef } from 'react';
import { getColor } from '@/utils';

interface GeoJsonLayerProps {
  data: unknown;
  layerId?: string;
  styleType?: GeoJsonStyleType;
  fillColor?: string;
  borderColor?: string;
  borderWidth?: number;
  fillOpacity?: number;
  interactive?: boolean;
  showPermanentLabels?: boolean;
  onSelectFeature?: (feature: WilayahFeature) => void;
  popupContentFn?: (feature: WilayahFeature) => string;
  customStyleFn?: (feature: WilayahFeature) => PathOptions;
  suppressPopup?: boolean;
}


function getStyleForFeature(feature: unknown, styleType: GeoJsonStyleType): PathOptions {
  const feat = feature as WilayahFeature;
  const props = (feat?.properties as Record<string, unknown>) || {};
  const ref = feat.properties.reference;
  const hier = feat.properties.hierarchy;

  switch (styleType) {
    case 'kabupaten':
      return {
        color: '#ffffff',
        weight: 2.5,
        opacity: 0.95,
        fillColor: getColor(ref.kode),
        fillOpacity: 0.30,
      };
    case 'kecamatan':
      return {
        color: '#f8fafc',
        weight: 1.5,
        dashArray: "5, 4",
        opacity: 0.85,
        fillColor: getColor(hier.kode_kabupaten || ref.kode),
        fillOpacity: 0.15,
      };
    case 'desa':
      return {
        color: '#0f766e', // premium teal treatment
        weight: 1,
        opacity: 0.8,
        fillColor: '#0f766e',
        fillOpacity: 0.05,
      };
    case 'batas':
      return {
        color: '#334155', // darker premium slate
        weight: 3.5,
        opacity: 0.95,
        dashArray: '8, 6',
        fillOpacity: 0,
        interactive: false,
      };
    case 'tematik-kesehatan': {
      const hasData = Array.isArray(props.data_kesehatan) && (props.data_kesehatan as unknown[]).length > 0;
      return {
        fillColor: hasData ? '#059669' : '#e2e8f0', // emerald
        weight: 1.5,
        opacity: 1,
        color: '#ffffff',
        fillOpacity: 0.65,
      };
    }
    case 'tematik-umum': {
      const hasAir = Array.isArray(props.data_air) && (props.data_air as unknown[]).length > 0;
      const hasSanitasi = Array.isArray(props.data_sanitasi) && (props.data_sanitasi as unknown[]).length > 0;
      const hasData = hasAir || hasSanitasi;
      const colorTheme = hasAir ? '#0891b2' : '#6d28d9';
      return {
        fillColor: hasData ? colorTheme : '#e2e8f0',
        weight: 1.5,
        opacity: 1,
        color: '#ffffff',
        fillOpacity: 0.65,
      };
    }
    case 'tematik-kependudukan': {
      const hasData = Array.isArray(props.data_kependudukan) && (props.data_kependudukan as unknown[]).length > 0;
      return {
        fillColor: hasData ? '#1e3a8a' : '#e2e8f0', // deep navy
        weight: 1.5,
        opacity: 1,
        color: '#ffffff',
        fillOpacity: 0.65,
      };
    }
    case 'tematik-produksi': {
      const listData = (props.data_apotik_hidup || props.list_tanaman || props.data_produksi || props.tanaman_obat || []) as unknown[];
      const hasData = listData.length > 0 || (props.total_jenis_tanaman && Number(props.total_jenis_tanaman) > 0);
      return {
        fillColor: hasData ? '#65a30d' : '#e2e8f0', // olive
        weight: 1.5,
        opacity: 1,
        color: '#ffffff',
        fillOpacity: 0.75,
      };
    }
    default:
      return {
        fillColor: '#475569',
        weight: 1.5,
        opacity: 0.9,
        color: '#ffffff',
        fillOpacity: 0.45,
      };
  }
}

function getHoverStyle(styleType: GeoJsonStyleType): PathOptions {
  switch (styleType) {
    case 'kabupaten':
      return { weight: 3.5, color: '#ffffff', fillOpacity: 0.45, opacity: 1 };
    case 'kecamatan':
      return { weight: 2.5, color: '#ffffff', fillOpacity: 0.25, opacity: 1 };
    case 'desa':
      return { weight: 2, color: '#0f766e', fillOpacity: 0.15, opacity: 1 };
    default:
      return { weight: 3, color: '#ffffff', fillOpacity: 0.5 };
  }
}

export function GeoJsonLayer({
  data,
  layerId = 'default-layer',
  styleType = 'kabupaten',
  interactive = true,
  showPermanentLabels = false,
  onSelectFeature,
  popupContentFn,
  customStyleFn,
  suppressPopup = false,
}: GeoJsonLayerProps) {
  const map = useMap();
  const geoJsonRef = useRef<L.GeoJSON | null>(null);

  const styleFn = useCallback(
    (feature: unknown) => {
      if (customStyleFn) return customStyleFn(feature as WilayahFeature);
      return getStyleForFeature(feature, styleType);
    },
    [styleType, customStyleFn],
  );

  const handleEachFeature = useCallback(
    (feature: unknown, layer: Layer) => {
      if (!interactive && styleType !== 'batas') return;
      if (styleType === 'batas') return;

      const wilFeature = feature as WilayahFeature;

      const ref = wilFeature.properties.reference;
      const wilName = ref?.nama || 'Wilayah';

      if (styleType === 'desa' || showPermanentLabels) {
        if (styleType === 'desa') {
          layer.bindTooltip(wilName, {
            permanent: true,
            direction: 'center',
            className: 'premium-desa-label',
          });
        } else if (styleType === 'kecamatan') {
          layer.bindTooltip(`<div class="font-semibold px-1">${wilName}</div>`, {
            sticky: true,
            className: 'premium-tooltip',
          });
        } else if (styleType === 'kabupaten') {
          layer.bindTooltip(`<div class="font-bold text-base px-1">${wilName}</div>`, {
            sticky: true,
            className: 'premium-tooltip',
          });
        }
      } else if (styleType.startsWith('tematik')) {
        layer.bindTooltip(wilName, {
          permanent: true,
          direction: 'center',
          className: 'premium-desa-label',
        });
      }

      layer.on({
        mouseover: (e) => {
          const target = e.target;
          target.setStyle(getHoverStyle(styleType));
          target.bringToFront();
        },
        mouseout: (e) => {
          const target = e.target;
          target.setStyle(customStyleFn ? customStyleFn(feature as WilayahFeature) : getStyleForFeature(feature, styleType));
        },
        click: (e) => {
          const target = e.target;

          if (target && typeof target.getBounds === 'function') {
            const bounds = target.getBounds();
            if (bounds && bounds.isValid()) {
              try {
                map.fitBounds(bounds, { padding: [40, 40], animate: true });
              } catch (err) {
                console.warn('Gagal memfokuskan zoom ke wilayah:', err);
              }
            }
          }

          if (popupContentFn) {
            const content = popupContentFn(wilFeature);
            if (content && !suppressPopup) {
              layer.bindPopup(content, { maxWidth: 350, className: 'premium-popup' }).openPopup();
            }
          } else if (styleType === 'desa' && !suppressPopup) {
            const ref = wilFeature.properties.reference;
            const hier = wilFeature.properties.hierarchy;
            const bentang = wilFeature.properties.bentang;
            
            const isMatched = bentang && bentang.matched;
            
            const kode = isMatched && bentang.kode ? bentang.kode : ref.kode;
            const nama = isMatched && bentang.nama ? bentang.nama : ref.nama;
            const status = isMatched && bentang.status ? bentang.status : 'Desa';
            const namaKec = hier.nama_kecamatan || '-';
            const namaKab = hier.nama_kabupaten || '-';
            
            const badgeHtml = isMatched 
              ? `<span style="background: #059669; color: white; padding: 3px 8px; border-radius: 9999px; font-size: 10px; font-weight: 600; letter-spacing: 0.05em;">TERVERIFIKASI BENTANG</span>`
              : `<span style="background: #ea580c; color: white; padding: 3px 8px; border-radius: 9999px; font-size: 10px; font-weight: 600; letter-spacing: 0.05em;">REFERENSI SPASIAL</span>`;

            const popupContent = `
              <div style="font-family: 'Inter', system-ui, sans-serif; padding: 4px; min-width: 220px;">
                  <div style="text-align: center; margin-bottom: 12px;">${badgeHtml}</div>
                  <h4 style="margin: 0 0 4px 0; color: #0f172a; font-size: 16px; font-weight: 700; text-align: center; letter-spacing: -0.01em;">${nama}</h4>
                  <p style="margin: 0; font-size: 12px; color: #64748b; text-align: center; font-variant-numeric: tabular-nums;">Kode Desa ${kode}</p>
                  
                  <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 12px 0;">
                  
                  <div style="display: flex; flex-direction: column; gap: 8px;">
                    <div>
                      <div style="font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Kecamatan</div>
                      <div style="font-size: 13px; color: #334155; font-weight: 500;">${namaKec}</div>
                    </div>
                    <div>
                      <div style="font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Kabupaten/Kota</div>
                      <div style="font-size: 13px; color: #334155; font-weight: 500;">${namaKab}</div>
                    </div>
                    <div>
                      <div style="font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Status</div>
                      <div style="font-size: 13px; color: #334155; font-weight: 500;">${status}</div>
                    </div>
                  </div>
              </div>
            `;
            layer.bindPopup(popupContent, { maxWidth: 350 }).openPopup();
          }

          if (onSelectFeature) {
            onSelectFeature(wilFeature);
          }
        },
      });
    },
    [interactive, styleType, showPermanentLabels, onSelectFeature, popupContentFn, map, customStyleFn],
  );

  const key = useMemo(() => `${layerId}-${styleType}-${Date.now()}`, [layerId, styleType, data]);

  if (!data) return null;

  return (
    <GeoJSON
      key={key}
      ref={(ref) => { geoJsonRef.current = ref; }}
      data={data as GeoJSON.FeatureCollection}
      style={styleFn as never}
      onEachFeature={handleEachFeature}
    />
  );
}
