import {
  LayoutDashboard,
  Map,
  MapPin,
  Database,
  Mail,
  Activity,
  ShieldCheck,
  type LucideIcon,
  Home,
} from 'lucide-react';
import { ROUTES } from './routes';

export interface MenuItem {
  readonly label: string;
  readonly path?: string;
  readonly icon?: LucideIcon;
  readonly description?: string;
  readonly badge?: string;
  readonly subItems?: readonly MenuItem[];
}

export interface MenuGroup {
  readonly label: string;
  readonly items: readonly MenuItem[];
}

export const PUBLIC_NAV_ITEMS: readonly MenuItem[] = [
  { label: 'Beranda', path: ROUTES.HOME, icon: Home },
  { label: 'Peta Wilayah', path: ROUTES.PETA_WILAYAH, icon: Map },
  { label: 'Peta WebGIS', path: ROUTES.PETA_WEBGIS, icon: MapPin },
] as const;

export const ADMIN_MENU_GROUPS: readonly MenuGroup[] = [
  {
    label: 'UTAMA',
    items: [
      {
        label: 'Dashboard',
        path: ROUTES.ADMIN_DASHBOARD,
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: 'DATA & SPASIAL',
    items: [
      {
        label: 'Pengelolaan Data',
        icon: Database,
        subItems: [
          { label: 'Katalog Data', path: '/admin/data' },
          { label: 'Pembaruan & Import', path: '/admin/pembaruan' },
        ],
      },
      {
        label: 'Peta & WebGIS',
        icon: Map,
        subItems: [
          { label: 'Peta Wilayah', path: ROUTES.ADMIN_PETA },
          { label: 'WebGIS Explorer', path: '/admin/webgis' },
        ],
      },
    ],
  },
  {
    label: 'LAYANAN & SISTEM',
    items: [
      {
        label: 'Pesan Publik',
        path: ROUTES.ADMIN_CONTACTS,
        icon: Mail,
      },
      {
        label: 'Audit Log',
        path: '/admin/audit-log',
        icon: Activity,
      },
      {
        label: 'Profil & Keamanan',
        path: '/admin/profile',
        icon: ShieldCheck,
      },
    ],
  },
];
