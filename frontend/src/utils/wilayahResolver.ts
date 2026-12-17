export const KABUPATEN_SLUG_TO_KODE: Record<string, string> = Object.freeze({
  bandarlampung: '1871',
  metro: '1872',
  lampungselatan: '1801',
  lampungtengah: '1802',
  lampungutara: '1803',
  lampungbarat: '1804',
  tulangbawang: '1805',
  tanggamus: '1806',
  lampungtimur: '1807',
  waykanan: '1808',
  pesawaran: '1809',
  pringsewu: '1810',
  mesuji: '1811',
  tulangbawangbarat: '1812',
  pesisirbarat: '1813',
});

export const KABUPATEN_KODE_TO_SLUG: Record<string, string> = Object.freeze({
  '1871': 'bandarlampung',
  '1872': 'metro',
  '1801': 'lampungselatan',
  '1802': 'lampungtengah',
  '1803': 'lampungutara',
  '1804': 'lampungbarat',
  '1805': 'tulangbawang',
  '1806': 'tanggamus',
  '1807': 'lampungtimur',
  '1808': 'waykanan',
  '1809': 'pesawaran',
  '1810': 'pringsewu',
  '1811': 'mesuji',
  '1812': 'tulangbawangbarat',
  '1813': 'pesisirbarat',
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ADM_CODE_REGEX = /^\d+$/;
const SLUG_REGEX = /^[a-z0-9_-]+$/;

export type GeographyLevel = 'provinsi' | 'kabupaten' | 'kecamatan' | 'desa' | 'auto';

export interface ResolvedGeographyIdentity {
  queryIdentifier: string;
  presentationSlug: string;
  level: GeographyLevel;
  isValidFormat: boolean;
}

export type ResolvedKabupatenIdentity = ResolvedGeographyIdentity;

export function resolveGeographyRouteId(id: string | undefined): ResolvedGeographyIdentity | null {
  if (!id) return null;
  const cleanId = id.trim().toLowerCase();

  if (ADM_CODE_REGEX.test(cleanId)) {
    const len = cleanId.length;
    if (len === 2) {
      return {
        queryIdentifier: cleanId,
        presentationSlug: 'lampung',
        level: 'provinsi',
        isValidFormat: true,
      };
    }
    if (len === 4) {
      const slug = KABUPATEN_KODE_TO_SLUG[cleanId] || cleanId;
      return {
        queryIdentifier: cleanId,
        presentationSlug: slug,
        level: 'kabupaten',
        isValidFormat: true,
      };
    }
    if (len === 6) {
      return {
        queryIdentifier: cleanId,
        presentationSlug: cleanId,
        level: 'kecamatan',
        isValidFormat: true,
      };
    }
    if (len === 10) {
      return {
        queryIdentifier: cleanId,
        presentationSlug: cleanId,
        level: 'desa',
        isValidFormat: true,
      };
    }
    return {
      queryIdentifier: cleanId,
      presentationSlug: cleanId,
      level: 'auto',
      isValidFormat: true,
    };
  }

  if (UUID_REGEX.test(cleanId)) {
    return {
      queryIdentifier: cleanId,
      presentationSlug: cleanId,
      level: 'auto',
      isValidFormat: true,
    };
  }

  if (cleanId === 'lampung' || cleanId === 'provinsi-lampung' || cleanId === 'provinsilampung') {
    return {
      queryIdentifier: '18',
      presentationSlug: 'lampung',
      level: 'provinsi',
      isValidFormat: true,
    };
  }

  if (KABUPATEN_SLUG_TO_KODE[cleanId]) {
    const kode = KABUPATEN_SLUG_TO_KODE[cleanId];
    return {
      queryIdentifier: kode,
      presentationSlug: cleanId,
      level: 'kabupaten',
      isValidFormat: true,
    };
  }

  if (SLUG_REGEX.test(cleanId)) {
    return {
      queryIdentifier: cleanId,
      presentationSlug: cleanId,
      level: 'auto',
      isValidFormat: true,
    };
  }

  return null;
}

export function resolveKabupatenRouteId(id: string | undefined): ResolvedKabupatenIdentity | null {
  return resolveGeographyRouteId(id);
}
