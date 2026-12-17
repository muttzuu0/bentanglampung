export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  DOCUMENTATION: '/documentation',
  CONTACT: '/contact',
  MAP: '/map', // Legacy, keep if needed or remove. Let's just add the new ones below
  PETA_WILAYAH: '/peta/wilayah',
  PETA_WEBGIS: '/peta/webgis',
  STATISTIK: '/statistik',

  LOGIN: '/login',
  ADMIN_LOGIN: '/login/admin',
  OPERATOR_LOGIN: '/login/operator',

  ADMIN_ROOT: '/admin',
  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_PETA: '/admin/peta',
  ADMIN_DATA_DESA: '/admin/data-desa',
  ADMIN_PENDUDUK_KK: '/admin/kependudukan/penduduk-kk',
  ADMIN_KESEJAHTERAAN: '/admin/kependudukan/kesejahteraan',
  ADMIN_MATA_PENCAHARIAN: '/admin/kependudukan/mata-pencaharian',
  ADMIN_TENAGA_KERJA: '/admin/kependudukan/tenaga-kerja',
  ADMIN_TENAGA_MEDIS: '/admin/kesehatan/tenaga-medis',
  ADMIN_FAS_KESEHATAN: '/admin/kesehatan/fasilitas-kesehatan',
  ADMIN_SANITASI: '/admin/kesehatan/sanitasi',
  ADMIN_SUMBER_AIR: '/admin/kesehatan/sumber-air',
  ADMIN_INFRASTRUKTUR: '/admin/infrastruktur/umum',
  ADMIN_FAS_PENDIDIKAN: '/admin/infrastruktur/pendidikan',
  ADMIN_KELEMBAGAAN: '/admin/kelembagaan',
  ADMIN_PRODUKSI: '/admin/produksi',
  ADMIN_UPLOAD_DATA: '/admin/upload-data',
  ADMIN_CONTACTS: '/admin/pesan',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
