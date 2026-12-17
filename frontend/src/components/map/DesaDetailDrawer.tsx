import { MapPin, Maximize2, Minimize2, X, Building2, Landmark, Pencil, ExternalLink } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { motion, AnimatePresence } from 'framer-motion';
import { env } from '@/config/env';
import { useCanonicalRegionSummary } from '@/services';
import { getWilayahLogo } from '@/utils/wilayahLogo';
import { resolveGeographyRouteId, KABUPATEN_KODE_TO_SLUG } from '@/utils/wilayahResolver';

interface DesaDetailDrawerProps {
  desaId: string;
  desaName: string;
  kodeDesa: string;
  kecamatanName: string;
  kabupatenName: string;
  statusDesa?: string;
  navLevel?: 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa';
  isDark?: boolean;
  isAdmin?: boolean;
  mapState?: {
    navLevel?: string;
    activeKabCode?: string;
    activeKecCode?: string;
    activeDesaCode?: string;
    selectedFeature?: any;
    center?: [number, number];
    zoom?: number;
    bounds?: any;
  };
  onClose: () => void;
  onMinimizeChange?: (isMinimized: boolean) => void;
}

export function DesaDetailDrawer({ 
  desaId, 
  desaName, 
  kodeDesa,
  kecamatanName,
  kabupatenName,
  statusDesa: _statusDesa,
  navLevel = 'desa',
  isDark = true,
  isAdmin = false,
  mapState,
  onClose,
  onMinimizeChange
}: DesaDetailDrawerProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [logoLoadError, setLogoLoadError] = useState(false);
  const [isGmapsHovered, setIsGmapsHovered] = useState(false);
  const [isProfileHovered, setIsProfileHovered] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const isCanonical = env.PETA_WILAYAH_CANONICAL_ENABLED;
  const targetKode = (kodeDesa || desaId || '').trim();

  const resolvedGeography = useMemo(() => {
    const featLevel = mapState?.selectedFeature?.properties?.reference?.level;
    if (featLevel === 'provinsi' || featLevel === 'kabupaten' || featLevel === 'kecamatan' || featLevel === 'desa') {
      return { level: featLevel, kode: targetKode };
    }

    if (targetKode === '18' || targetKode.toLowerCase() === 'lampung' || targetKode.toLowerCase() === 'provinsi-lampung') {
      return { level: 'provinsi' as const, kode: '18' };
    }
    if (/^\d{4}$/.test(targetKode)) {
      return { level: 'kabupaten' as const, kode: targetKode };
    }
    if (/^\d{6}$/.test(targetKode)) {
      return { level: 'kecamatan' as const, kode: targetKode };
    }
    if (/^\d{10}$/.test(targetKode)) {
      return { level: 'desa' as const, kode: targetKode };
    }

    const resolved = resolveGeographyRouteId(targetKode);
    if (resolved && resolved.level !== 'auto') {
      return { level: resolved.level, kode: resolved.queryIdentifier };
    }

    return { level: navLevel || 'desa', kode: targetKode };
  }, [targetKode, mapState?.selectedFeature, navLevel]);

  const { data: canonicalSummary, isLoading, isError } = useCanonicalRegionSummary(
    resolvedGeography.level,
    resolvedGeography.kode || targetKode,
    { enabled: isCanonical && Boolean(targetKode) }
  );

  const effectiveLevel = canonicalSummary?.geography?.level || resolvedGeography.level;

  const kabLogo = (kabupatenName || canonicalSummary?.geography?.nama || '')
    .toLowerCase()
    .replace(/^(kabupaten|kota)\s+/i, '')
    .replace(/[\s-]/g, '');

  const renderValue = (val: any) => {
    if (!val || val === 'null' || val === '-') {
      return <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Tidak tersedia</span>;
    }
    return val;
  };

  const displayName = (() => {
    if (effectiveLevel === 'provinsi') {
      return 'Provinsi Lampung';
    }
    if (effectiveLevel === 'kabupaten') {
      return canonicalSummary?.geography?.nama || kabupatenName || desaName;
    }
    if (effectiveLevel === 'kecamatan') {
      const name = canonicalSummary?.geography?.nama || kecamatanName || desaName;
      return name.toLowerCase().startsWith('kecamatan') || name.toLowerCase().startsWith('kec.') ? name : `Kecamatan ${name}`;
    }
    return canonicalSummary?.geography?.nama || desaName;
  })();

  const targetProfilePath = (() => {
    const authKode = canonicalSummary?.geography?.kode || targetKode;
    if (effectiveLevel === 'provinsi') {
      return '/wilayah/lampung';
    }
    if (effectiveLevel === 'kabupaten') {
      const canonicalSlug = KABUPATEN_KODE_TO_SLUG[authKode] || kabLogo || authKode;
      return `/wilayah/${canonicalSlug}`;
    }
    return `/wilayah/${authKode}`;
  })();

  const handleOpenProfile = () => {
    const authKode = canonicalSummary?.geography?.kode || targetKode;
    const dest = location.pathname.startsWith('/admin')
      ? `/admin/wilayah/${KABUPATEN_KODE_TO_SLUG[authKode] || kabLogo || authKode}`
      : targetProfilePath;

    let sanitizedFeature = null;
    if (mapState?.selectedFeature) {
      try {
        sanitizedFeature = JSON.parse(JSON.stringify({
          type: mapState.selectedFeature.type,
          id: mapState.selectedFeature.id,
          properties: mapState.selectedFeature.properties,
          geometry: mapState.selectedFeature.geometry
        }));
      } catch {
        sanitizedFeature = null;
      }
    }

    const hier = canonicalSummary?.geography?.hierarchy;
    const previousMapState = {
      selectedFeature: sanitizedFeature,
      activeLevel: effectiveLevel,
      kodeWilayah: authKode,
      activeKabCode: effectiveLevel === 'kabupaten' ? authKode : (mapState?.activeKabCode || hier?.kabupaten_kode || ''),
      activeKecCode: effectiveLevel === 'kecamatan' ? authKode : (mapState?.activeKecCode || hier?.kecamatan_kode || ''),
      activeDesaCode: effectiveLevel === 'desa' ? authKode : (mapState?.activeDesaCode || ''),
      center: mapState?.center,
      zoom: mapState?.zoom,
      bounds: mapState?.bounds
    };

    try {
      sessionStorage.setItem('bentang_last_map_state', JSON.stringify(previousMapState));
    } catch {
      // Ignore storage quota errors
    }

    navigate(dest, { state: { previousMapState } });
  };

  const profileButtonText = (() => {
    if (effectiveLevel === 'provinsi') return 'Lihat Profil Provinsi Lampung';
    if (effectiveLevel === 'kabupaten') return `Lihat Profil ${displayName}`;
    if (effectiveLevel === 'kecamatan') return `Lihat Profil ${displayName}`;
    const tipeLabel = canonicalSummary?.geography?.tipe || _statusDesa || 'Desa';
    const cleanTipe = tipeLabel.toLowerCase().includes('kelurahan') ? 'Kelurahan' : 'Desa';
    const lowerName = displayName.toLowerCase();
    if (lowerName.startsWith('desa ') || lowerName.startsWith('kelurahan ')) {
      return `Lihat Profil ${displayName}`;
    }
    return `Lihat Profil ${cleanTipe} ${displayName}`;
  })();

  const resolvedLogoUrl = getWilayahLogo(
    effectiveLevel,
    canonicalSummary?.geography?.kode || targetKode || canonicalSummary?.geography?.hierarchy?.kabupaten_kode || kabLogo || displayName
  );

  useEffect(() => {
    setLogoLoadError(false);
  }, [resolvedLogoUrl]);

  const levelBadge = (() => {
    switch (effectiveLevel) {
      case 'provinsi':
        return {
          label: 'Provinsi',
          icon: <Landmark size={12} />,
          bg: isDark ? 'rgba(139, 92, 246, 0.2)' : '#f3e8ff',
          text: isDark ? '#c084fc' : '#6d28d9',
          border: isDark ? 'rgba(139, 92, 246, 0.4)' : '#ddd6fe'
        };
      case 'kabupaten':
        return {
          label: canonicalSummary?.geography?.tipe || (displayName.toLowerCase().startsWith('kota') ? 'Kota' : 'Kabupaten'),
          icon: <Landmark size={12} />,
          bg: isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
          text: isDark ? '#fbbf24' : '#b45309',
          border: isDark ? 'rgba(245, 158, 11, 0.4)' : '#fde68a'
        };
      case 'kecamatan':
        return {
          label: 'Kecamatan',
          icon: <Building2 size={12} />,
          bg: isDark ? 'rgba(16, 185, 129, 0.2)' : '#d1fae5',
          text: isDark ? '#34d399' : '#047857',
          border: isDark ? 'rgba(16, 185, 129, 0.4)' : '#a7f3d0'
        };
      case 'desa':
      default:
        return {
          label: canonicalSummary?.geography?.tipe || 'Desa / Kelurahan',
          icon: <MapPin size={12} />,
          bg: isDark ? 'rgba(59, 130, 246, 0.2)' : '#eff6ff',
          text: isDark ? '#60a5fa' : '#1d4ed8',
          border: isDark ? 'rgba(59, 130, 246, 0.4)' : '#bfdbfe'
        };
    }
  })();

  const hierarchyKab = canonicalSummary?.geography?.hierarchy?.kabupaten_nama;
  const hierarchyKec = canonicalSummary?.geography?.hierarchy?.kecamatan_nama;

  return (
    <AnimatePresence mode="wait">
      {isMinimized ? (
        <motion.div
          key="drawer-minimized"
          initial={{ opacity: 0, y: -12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.92 }}
          transition={{ type: 'spring', damping: 24, stiffness: 280 }}
          style={{
            position: 'absolute',
            top: '80px',
            right: '24px',
            backgroundColor: isDark ? '#102a45' : '#ffffff',
            borderRadius: '12px',
            padding: '8px 12px',
            color: isDark ? 'white' : '#0f172a',
            boxShadow: isDark ? '0 10px 25px rgba(0,0,0,0.6)' : '0 8px 20px rgba(0,0,0,0.1)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            border: isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(226, 232, 240, 0.9)',
            backdropFilter: 'blur(12px)',
          }}
          onClick={() => {
            setIsMinimized(false);
            onMinimizeChange?.(false);
          }}
        >
          <MapPin size={14} color="#f59e0b" />
          <span style={{ fontWeight: 700, fontSize: 'clamp(10px, 0.75vw, 11px)', letterSpacing: '0.02em' }}>{displayName}</span>
          <Maximize2 size={11} style={{ marginLeft: '3px', opacity: 0.7 }} />
        </motion.div>
      ) : (
        <motion.div
          key="drawer-expanded"
          initial={{ opacity: 0, x: 48, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 48, scale: 0.96 }}
          transition={{ type: 'spring', damping: 25, stiffness: 250 }}
          style={{
            position: 'absolute',
            top: '80px',
            right: '24px',
            width: 'min(320px, calc(100vw - 36px))',
            maxHeight: 'calc(100vh - 100px)',
            backgroundColor: isDark ? 'rgba(11, 25, 44, 0.94)' : 'rgba(255, 255, 255, 0.97)',
            backdropFilter: 'blur(16px)',
            color: isDark ? 'white' : '#0f172a',
            borderRadius: '16px',
            boxShadow: isDark 
              ? '0 16px 36px -4px rgba(0,0,0,0.7), 0 0 0 1px rgba(245, 158, 11, 0.25)' 
              : '0 16px 36px -4px rgba(0,0,0,0.12), 0 0 0 1px rgba(226, 232, 240, 0.9)',
            zIndex: 3000,
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', system-ui, sans-serif",
            border: isDark ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(226, 232, 240, 0.9)',
            overflow: 'hidden',
          }}
        >
      <div 
        style={{
          padding: '8px 12px',
          background: isDark ? 'linear-gradient(135deg, rgba(16, 42, 69, 0.9) 0%, rgba(11, 25, 44, 0.95) 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
          borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(0, 0, 0, 0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <span style={{
          fontSize: 'clamp(9px, 0.7vw, 10px)',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: isDark ? '#f59e0b' : '#d97706',
          display: 'flex',
          alignItems: 'center',
          gap: '5px'
        }}>
          <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: '#f59e0b', display: 'inline-block' }} />
          DETAIL WILAYAH
        </span>

        <div style={{ display: 'flex', gap: '3px' }}>
          <button
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: isDark ? '#94a3b8' : '#64748b',
              padding: '4px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s'
            }}
            onClick={() => {
              setIsMinimized(true);
              onMinimizeChange?.(true);
            }}
            title="Kecilkan"
          >
            <Minimize2 size={13} />
          </button>
          <button
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: isDark ? '#94a3b8' : '#64748b',
              padding: '4px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.2s'
            }}
            onClick={onClose}
            title="Tutup"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div style={{ padding: '12px 14px', overflowY: 'auto', flex: 1 }}>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
            border: isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid #fde68a',
            boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.4)' : '0 2px 8px rgba(245, 158, 11, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '4px',
            flexShrink: 0
          }}>
            {resolvedLogoUrl && !logoLoadError ? (
              <img 
                src={resolvedLogoUrl} 
                alt={displayName} 
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={() => setLogoLoadError(true)}
              />
            ) : (
              <div style={{ color: '#f59e0b', display: 'flex' }}>
                {effectiveLevel === 'kabupaten' || effectiveLevel === 'provinsi' ? (
                  <Landmark size={20} />
                ) : effectiveLevel === 'kecamatan' ? (
                  <Building2 size={20} />
                ) : (
                  <MapPin size={20} />
                )}
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{
              fontSize: 'clamp(13px, 0.85vw, 14px)',
              fontWeight: 700,
              color: isDark ? '#ffffff' : '#0f172a',
              lineHeight: '1.2',
              margin: '0 0 3px 0',
              letterSpacing: '-0.01em',
              wordBreak: 'break-word'
            }}>
              {displayName}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '9px',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                padding: '2px 5px',
                borderRadius: '5px',
                backgroundColor: levelBadge.bg,
                color: levelBadge.text,
                border: `1px solid ${levelBadge.border}`
              }}>
                {levelBadge.icon}
                {levelBadge.label}
              </span>

              {(targetKode || effectiveLevel === 'provinsi') && (
                <span style={{
                  fontSize: '9px',
                  fontWeight: 700,
                  fontFamily: 'monospace',
                  padding: '2px 5px',
                  borderRadius: '5px',
                  backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
                  color: isDark ? '#cbd5e1' : '#475569',
                  border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(0, 0, 0, 0.05)'
                }}>
                  Kode: {effectiveLevel === 'provinsi' ? '18' : targetKode}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc',
          borderRadius: '10px',
          padding: '6px 9px',
          marginBottom: '10px',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid rgba(0, 0, 0, 0.06)',
          lineHeight: '1.4'
        }}>
          <div style={{
            fontSize: 'clamp(9px, 0.65vw, 9.5px)',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: isDark ? '#94a3b8' : '#64748b',
            marginBottom: '2px'
          }}>
            Induk Wilayah
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '4px',
            fontSize: 'clamp(10px, 0.75vw, 11px)',
            color: isDark ? '#cbd5e1' : '#334155',
            fontWeight: 600
          }}>
            {effectiveLevel === 'provinsi' ? (
              <span>Negara Kesatuan Republik Indonesia</span>
            ) : (
              <>
                <span>Provinsi Lampung</span>
                {(effectiveLevel === 'kecamatan' || effectiveLevel === 'desa') && (
                  <>
                    <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>›</span>
                    <span style={{ fontWeight: effectiveLevel === 'kecamatan' ? 700 : 600 }}>
                      {hierarchyKab || kabupatenName || 'Kabupaten'}
                    </span>
                  </>
                )}
                {effectiveLevel === 'desa' && (
                  <>
                    <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>›</span>
                    <span style={{ fontWeight: 700 }}>
                      {(() => {
                        const rawKec = hierarchyKec || kecamatanName;
                        if (!rawKec) return 'Kecamatan';
                        return rawKec.toLowerCase().startsWith('kec') ? rawKec : `Kec. ${rawKec}`;
                      })()}
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {isCanonical ? (
          <div style={{ marginBottom: '14px' }}>
            <div style={{
              fontSize: 'clamp(9.5px, 0.7vw, 10px)',
              color: isDark ? '#cbd5e1' : '#475569',
              marginBottom: '6px',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}>
              <span style={{ width: '3px', height: '10px', backgroundColor: '#f59e0b', borderRadius: '2px' }} />
              Ringkasan Administratif
            </div>

            {isLoading ? (
              <div style={{ padding: '10px 0', textAlign: 'center', fontSize: '10px', color: isDark ? '#94a3b8' : '#64748b' }}>
                Memuat data administratif...
              </div>
            ) : isError ? (
              <div style={{ padding: '10px 0', textAlign: 'center', fontSize: '10px', color: '#ef4444' }}>
                Gagal memuat data wilayah.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <div style={{
                  padding: '6px 8px',
                  borderRadius: '8px',
                  backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                  border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                }}>
                  <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                    Luas Wilayah
                  </div>
                  <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.85vw, 13px)', marginTop: '1px' }}>
                    {canonicalSummary?.geography?.administrative_area_km2 != null
                      ? `${new Intl.NumberFormat('id-ID', {
                          minimumFractionDigits: canonicalSummary.geography.administrative_area_km2 > 0 && canonicalSummary.geography.administrative_area_km2 < 0.01 ? 4 : 2,
                          maximumFractionDigits: canonicalSummary.geography.administrative_area_km2 > 0 && canonicalSummary.geography.administrative_area_km2 < 0.01 ? 4 : 2,
                        }).format(canonicalSummary.geography.administrative_area_km2)} km²`
                      : renderValue(null)}
                  </div>
                </div>

                <div style={{
                  padding: '6px 8px',
                  borderRadius: '8px',
                  backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                  border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                }}>
                  <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                    Penduduk
                  </div>
                  <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.85vw, 13px)', marginTop: '1px' }}>
                    {canonicalSummary?.metrics?.total_penduduk?.value != null
                      ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.metrics.total_penduduk.value)} jiwa`
                      : renderValue(null)}
                  </div>
                </div>

                {effectiveLevel === 'provinsi' ? (
                  <>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepala Keluarga
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.total_kk?.value != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.metrics.total_kk.value)} KK`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepadatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.kepadatan_penduduk?.value != null
                          ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(canonicalSummary.metrics.kepadatan_penduduk.value)} /km²`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kabupaten / Kota
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.kabupaten_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.kabupaten_count)} Wilayah`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kecamatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.kecamatan_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.kecamatan_count)} Kecamatan`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      gridColumn: '1 / -1',
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Desa / Kelurahan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.desa_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.desa_count)} Desa/Kel.`
                          : renderValue(null)}
                      </div>
                    </div>
                  </>
                ) : effectiveLevel === 'kabupaten' ? (
                  <>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepala Keluarga
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.total_kk?.value != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.metrics.total_kk.value)} KK`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepadatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.kepadatan_penduduk?.value != null
                          ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(canonicalSummary.metrics.kepadatan_penduduk.value)} /km²`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kecamatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.kecamatan_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.kecamatan_count)} Kecamatan`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Desa / Kelurahan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.desa_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.desa_count)} Desa/Kel.`
                          : renderValue(null)}
                      </div>
                    </div>
                  </>
                ) : effectiveLevel === 'kecamatan' ? (
                  <>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepala Keluarga
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.total_kk?.value != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.metrics.total_kk.value)} KK`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepadatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.kepadatan_penduduk?.value != null
                          ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(canonicalSummary.metrics.kepadatan_penduduk.value)} /km²`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      gridColumn: '1 / -1',
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Desa / Kelurahan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.geography?.child_counts?.desa_count != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.geography.child_counts.desa_count)} Desa/Kel.`
                          : renderValue(null)}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepala Keluarga
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.total_kk?.value != null
                          ? `${new Intl.NumberFormat('id-ID').format(canonicalSummary.metrics.total_kk.value)} KK`
                          : renderValue(null)}
                      </div>
                    </div>
                    <div style={{
                      padding: '7px 9px',
                      borderRadius: '9px',
                      backgroundColor: isDark ? '#0f2236' : '#f8fafc',
                      border: isDark ? '1px solid #1e3a8a' : '1px solid #e2e8f0'
                    }}>
                      <div style={{ fontSize: 'clamp(9px, 0.65vw, 9.5px)', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600, letterSpacing: '0.02em' }}>
                        Kepadatan
                      </div>
                      <div style={{ fontWeight: 700, color: isDark ? '#ffffff' : '#0f172a', fontSize: 'clamp(12px, 0.8vw, 12.5px)', marginTop: '1px' }}>
                        {canonicalSummary?.metrics?.kepadatan_penduduk?.value != null
                          ? `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(canonicalSummary.metrics.kepadatan_penduduk.value)} /km²`
                          : renderValue(null)}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ) : null}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          {isAdmin ? (
            <button
              onClick={() => {
                navigate(`/admin/wilayah/${kabLogo}`);
                onClose();
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'linear-gradient(135deg, #103B83 0%, #1468D6 100%)', color: '#ffffff',
                padding: '9px 14px', borderRadius: '9px',
                justifyContent: 'center', border: 'none', cursor: 'pointer',
                fontWeight: 700, fontSize: 'clamp(11px, 0.85vw, 12px)', transition: 'all 0.25s',
                boxShadow: '0 4px 12px rgba(16, 59, 131, 0.3)'
              }}
            >
              <Landmark size={14} /> Kelola Profil Wilayah
            </button>
          ) : (
            <button 
              onClick={handleOpenProfile}
              onMouseEnter={() => setIsProfileHovered(true)}
              onMouseLeave={() => setIsProfileHovered(false)}
              style={{ 
                display: 'flex',
                alignItems: 'center',
                gap: '6px', 
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', 
                color: '#0f172a',
                padding: '8px 12px',
                borderRadius: '9px', 
                justifyContent: 'center',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: 'clamp(10px, 0.75vw, 11px)',
                boxShadow: isProfileHovered 
                  ? '0 8px 20px -2px rgba(245, 158, 11, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.4) inset' 
                  : '0 3px 10px rgba(245, 158, 11, 0.3)',
                transform: isProfileHovered ? 'scale(1.02)' : 'scale(1)',
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
            >
              {location.pathname.startsWith('/admin') ? <Pencil size={12} /> : <Building2 size={12} />}
              <span>{profileButtonText}</span>
              <span style={{ 
                fontSize: '10.5px', 
                transform: isProfileHovered ? 'translateX(3px)' : 'translateX(0)',
                transition: 'transform 0.25s ease'
              }}>
                &rarr;
              </span>
            </button>
          )}

          <a 
            href={(() => {
              const cleanName = (displayName || '').trim();
              const parts: string[] = [];

              if (effectiveLevel === 'provinsi') {
                parts.push('Provinsi Lampung', 'Indonesia');
              } else if (effectiveLevel === 'kabupaten') {
                const lower = cleanName.toLowerCase();
                const kabFormatted = (lower.startsWith('kabupaten ') || lower.startsWith('kota '))
                  ? cleanName
                  : `Kabupaten ${cleanName}`;
                parts.push(kabFormatted, 'Lampung', 'Indonesia');
              } else if (effectiveLevel === 'kecamatan') {
                const lower = cleanName.toLowerCase();
                const kecFormatted = (lower.startsWith('kecamatan ') || lower.startsWith('kec.'))
                  ? cleanName
                  : `Kecamatan ${cleanName}`;
                parts.push(kecFormatted);
                const rawKab = (hierarchyKab || kabupatenName || '').trim();
                if (rawKab) {
                  const kabLower = rawKab.toLowerCase();
                  parts.push((kabLower.startsWith('kabupaten ') || kabLower.startsWith('kota ')) ? rawKab : `Kabupaten ${rawKab}`);
                }
                parts.push('Lampung', 'Indonesia');
              } else {
                const tipeLabel = (canonicalSummary?.geography?.tipe || _statusDesa || 'Desa').trim();
                const cleanTipe = tipeLabel.toLowerCase().includes('kelurahan') ? 'Kelurahan' : 'Desa';
                const lower = cleanName.toLowerCase();
                const hasVillagePrefix = /^(desa|kelurahan|pekon|tiyuh|kampung)\s+/i.test(lower);
                parts.push(hasVillagePrefix ? cleanName : `${cleanTipe} ${cleanName}`);

                const rawKec = (hierarchyKec || kecamatanName || '').trim();
                if (rawKec) {
                  parts.push(rawKec.toLowerCase().startsWith('kec') ? rawKec : `Kecamatan ${rawKec}`);
                }
                const rawKab = (hierarchyKab || kabupatenName || '').trim();
                if (rawKab) {
                  const kabLower = rawKab.toLowerCase();
                  parts.push((kabLower.startsWith('kabupaten ') || kabLower.startsWith('kota ')) ? rawKab : `Kabupaten ${rawKab}`);
                }
                parts.push('Lampung', 'Indonesia');
              }

              const uniqueParts = parts.filter((item, idx, arr) =>
                Boolean(item) && arr.findIndex((x) => x.toLowerCase() === item.toLowerCase()) === idx
              );
              return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(uniqueParts.join(', '))}`;
            })()}
            target="_blank"
            rel="noopener noreferrer"
            onMouseEnter={() => setIsGmapsHovered(true)}
            onMouseLeave={() => setIsGmapsHovered(false)}
            style={{ 
              display: 'flex',
              width: '100%',
              boxSizing: 'border-box',
              alignItems: 'center', 
              gap: '6px', 
              background: isGmapsHovered
                ? 'linear-gradient(135deg, #2563eb 0%, #0284c7 100%)'
                : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#ffffff'),
              color: isGmapsHovered
                ? '#ffffff'
                : (isDark ? '#e2e8f0' : '#334155'), 
              padding: '8px 12px', 
              borderRadius: '9px', 
              justifyContent: 'center', 
              border: isGmapsHovered
                ? '1px solid transparent'
                : (isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid #cbd5e1'),
              boxShadow: isGmapsHovered
                ? '0 6px 16px -2px rgba(37, 99, 235, 0.4)'
                : (isDark ? '0 2px 6px rgba(0,0,0,0.22)' : '0 1px 4px rgba(0,0,0,0.05)'),
              transform: isGmapsHovered ? 'scale(1.01)' : 'scale(1)',
              textDecoration: 'none', 
              fontWeight: 600, 
              fontSize: 'clamp(10px, 0.75vw, 11px)', 
              transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
          >
            <MapPin 
              size={13} 
              color={isGmapsHovered ? '#ffffff' : (isDark ? '#38bdf8' : '#0284c7')} 
              style={{
                flexShrink: 0,
                transform: isGmapsHovered ? 'scale(1.12)' : 'scale(1)',
                transition: 'transform 0.25s ease'
              }}
            /> 
            <span>Buka di Google Maps</span>
            <ExternalLink
              size={11}
              color={isGmapsHovered ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b')}
              style={{ flexShrink: 0, opacity: isGmapsHovered ? 1 : 0.8 }}
            />
          </a>
        </div>
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default DesaDetailDrawer;
