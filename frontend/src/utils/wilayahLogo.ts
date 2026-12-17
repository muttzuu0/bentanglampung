import logoLampung from '@/assets/images/logo-lampung.png';
import logoBandarLampung from '@/assets/images/logo-bandarlampung.png';
import logoMetro from '@/assets/images/logo-metro.png';
import logoLampungSelatan from '@/assets/images/logo-lampungselatan.png';
import logoLampungTengah from '@/assets/images/logo-lampungtengah.png';
import logoLampungUtara from '@/assets/images/logo-lampungutara.png';
import logoLampungBarat from '@/assets/images/logo-lampungbarat.png';
import logoTulangBawang from '@/assets/images/logo-tulangbawang.png';
import logoTulangBawangBarat from '@/assets/images/logo-tulangbawangbarat.png';
import logoTanggamus from '@/assets/images/logo-tanggamus.png';
import logoWayKanan from '@/assets/images/logo-waykanan.png';
import logoPesawaran from '@/assets/images/logo-pesawaran.png';
import logoPringsewu from '@/assets/images/logo-pringsewu.png';
import logoMesuji from '@/assets/images/logo-mesuji.png';
import logoPesisirBarat from '@/assets/images/logo-pesisirbarat.png';
import logoLampungTimur from '@/assets/images/logo-lampungtimur.png';

const LOGO_REGISTRY: Record<string, string> = {
  'lampung': logoLampung,
  'provinsi-lampung': logoLampung,
  'provinsilampung': logoLampung,
  '18': logoLampung,

  'bandarlampung': logoBandarLampung,
  'bandar-lampung': logoBandarLampung,
  'kotabandarlampung': logoBandarLampung,
  '1871': logoBandarLampung,

  'metro': logoMetro,
  'kotametro': logoMetro,
  '1872': logoMetro,

  'lampungselatan': logoLampungSelatan,
  'lampung-selatan': logoLampungSelatan,
  'kabupatenlampungselatan': logoLampungSelatan,
  '1801': logoLampungSelatan,

  'lampungtengah': logoLampungTengah,
  'lampung-tengah': logoLampungTengah,
  'kabupatenlampungtengah': logoLampungTengah,
  '1802': logoLampungTengah,

  'lampungutara': logoLampungUtara,
  'lampung-utara': logoLampungUtara,
  'kabupatenlampungutara': logoLampungUtara,
  '1803': logoLampungUtara,

  'lampungbarat': logoLampungBarat,
  'lampung-barat': logoLampungBarat,
  'kabupatenlampungbarat': logoLampungBarat,
  '1804': logoLampungBarat,

  'tulangbawang': logoTulangBawang,
  'tulang-bawang': logoTulangBawang,
  'kabupatentulangbawang': logoTulangBawang,
  '1805': logoTulangBawang,

  'tanggamus': logoTanggamus,
  'kabupatentanggamus': logoTanggamus,
  '1806': logoTanggamus,

  'lampungtimur': logoLampungTimur,
  'lampung-timur': logoLampungTimur,
  'kabupatenlampungtimur': logoLampungTimur,
  '1807': logoLampungTimur,

  'waykanan': logoWayKanan,
  'way-kanan': logoWayKanan,
  'kabupatenwaykanan': logoWayKanan,
  '1808': logoWayKanan,

  'pesawaran': logoPesawaran,
  'kabupatenpesawaran': logoPesawaran,
  '1809': logoPesawaran,

  'pringsewu': logoPringsewu,
  'kabupatenpringsewu': logoPringsewu,
  '1810': logoPringsewu,

  'mesuji': logoMesuji,
  'kabupatenmesuji': logoMesuji,
  '1811': logoMesuji,

  'tulangbawangbarat': logoTulangBawangBarat,
  'tulang-bawang-barat': logoTulangBawangBarat,
  'kabupatentulangbawangbarat': logoTulangBawangBarat,
  '1812': logoTulangBawangBarat,

  'pesisirbarat': logoPesisirBarat,
  'pesisir-barat': logoPesisirBarat,
  'kabupatenpesisirbarat': logoPesisirBarat,
  '1813': logoPesisirBarat,
};

function normalizeLogoKey(key: string): string {
  return key
    .toLowerCase()
    .trim()
    .replace(/^(kabupaten|kota|provinsi)\s+/i, '')
    .replace(/[\s_.-]/g, '');
}

export function getWilayahLogo(level?: string, identifier?: string | null): string | null {
  if (!identifier) return null;

  const clean = identifier.trim().toLowerCase();
  
  if (LOGO_REGISTRY[clean]) {
    return LOGO_REGISTRY[clean];
  }

  const normalized = normalizeLogoKey(clean);
  if (LOGO_REGISTRY[normalized]) {
    return LOGO_REGISTRY[normalized];
  }

  if (clean.length > 4 && /^\d+$/.test(clean)) {
    const kabCode = clean.slice(0, 4);
    if (LOGO_REGISTRY[kabCode]) {
      return LOGO_REGISTRY[kabCode];
    }
  }

  if (level === 'provinsi') {
    return logoLampung;
  }

  return null;
}
