import { createBrowserRouter, Navigate, useParams } from 'react-router';
import { ROUTES } from '@/constants';

import { PublicLayout, MapWithNavbarLayout, AdminLayout, AuthLayout } from '@/layouts';
import { AuthGuard } from '@/components/auth';
import { RouteErrorBoundary } from '@/components/ui/RouteErrorBoundary';

function KabupatenRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={`/wilayah/${id || ''}`} replace />;
}

import {
  LandingPage,
  LoginPage,
  AdminDashboardPage,
  PetaWilayahPage,
  PublicMapPage,
  PendudukKKPage,
  FasilitasKesehatanPage,
  InfrastrukturPage,
  ProduksiDashboardPage,
  ProduksiDomainDetailPage,
  WilayahPage,
  DataOperasionalPage,
  ETLPage,
  RiwayatImportPage,
  PengaturanPage,
  NotFoundPage,
  DataCatalogPage,
  DataUpdatePage,
  AuditLogPage,
  ExportPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  ProfilePage,
  WebGisExplorerPage,
  DatasetViewer,
  KabupatenInfoPage,
  AdminKabupatenInfoPage,
  ContactMessagesPage,
} from '@/pages';

export const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <LandingPage />,
    errorElement: <RouteErrorBoundary />,
  },
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: ROUTES.STATISTIK, element: <Navigate to={ROUTES.PETA_WEBGIS} replace /> },
      { path: '/dashboard', element: <Navigate to={ROUTES.PETA_WEBGIS} replace /> },
      { path: ROUTES.ABOUT, element: <Navigate to={ROUTES.HOME} replace /> },
      { path: '/tentang', element: <Navigate to={ROUTES.HOME} replace /> },
      { path: ROUTES.DOCUMENTATION, element: <Navigate to={ROUTES.PETA_WEBGIS} replace /> },
      { path: '/dokumentasi', element: <Navigate to={ROUTES.PETA_WEBGIS} replace /> },
      { path: ROUTES.CONTACT, element: <Navigate to={ROUTES.HOME} replace /> },
      { path: '/kontak', element: <Navigate to={ROUTES.HOME} replace /> },
      { path: ROUTES.MAP, element: <Navigate to={ROUTES.PETA_WILAYAH} replace /> },
    ],
  },

  { 
    path: '/wilayah/:id', 
    element: <KabupatenInfoPage />,
    errorElement: <RouteErrorBoundary />,
  },
  { 
    path: '/kabupaten/:id', 
    element: <KabupatenRedirect />,
    errorElement: <RouteErrorBoundary />,
  },

  {
    element: <MapWithNavbarLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: ROUTES.PETA_WILAYAH, element: <PublicMapPage mode="wilayah" /> },
      { path: ROUTES.PETA_WEBGIS, element: <PublicMapPage mode="webgis" /> },
    ],
  },

  {
    element: <AuthLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: ROUTES.LOGIN, element: <LoginPage /> },
      { path: ROUTES.ADMIN_LOGIN, element: <Navigate to={ROUTES.LOGIN} replace /> },
      { path: ROUTES.OPERATOR_LOGIN, element: <Navigate to={ROUTES.LOGIN} replace /> },
      { path: '/admin/login', element: <Navigate to={ROUTES.LOGIN} replace /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/admin/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      { path: '/admin/reset-password', element: <ResetPasswordPage /> },
    ],
  },

  {
    path: '/admin',
    errorElement: <RouteErrorBoundary />,
    element: (
      <AuthGuard requiredPermission="SUPER_ADMIN">
        <AdminLayout />
      </AuthGuard>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'data', element: <DataCatalogPage /> },
      { path: 'data/viewer/:tableName', element: <DatasetViewer /> },
      { path: 'pembaruan', element: <DataUpdatePage /> },
      { path: 'persetujuan', element: <Navigate to="/admin/pembaruan" replace /> },
      { path: 'persetujuan/:id', element: <Navigate to="/admin/pembaruan" replace /> },
      { path: 'pengguna', element: <Navigate to={ROUTES.ADMIN_DASHBOARD} replace /> },
      { path: 'pesan', element: <ContactMessagesPage /> },
      { path: 'audit-log', element: <AuditLogPage /> },
      { path: 'export', element: <ExportPage /> },
      { path: 'peta', element: <PetaWilayahPage /> },
      { path: 'webgis', element: <WebGisExplorerPage /> },
      { path: 'wilayah', element: <WilayahPage /> },
      { path: 'wilayah/:id', element: <AdminKabupatenInfoPage /> },
      { path: 'kependudukan/penduduk-kk', element: <PendudukKKPage /> },
      { path: 'kesehatan/fasilitas-kesehatan', element: <FasilitasKesehatanPage /> },
      { path: 'infrastruktur/umum', element: <InfrastrukturPage /> },
      { path: 'produksi', element: <ProduksiDashboardPage /> },
      { path: 'produksi/:domain', element: <ProduksiDomainDetailPage /> },
      { path: 'data-operasional', element: <DataOperasionalPage /> },
      { path: 'etl', element: <ETLPage /> },
      { path: 'riwayat-import', element: <RiwayatImportPage /> },
      { path: 'pengaturan', element: <PengaturanPage /> },
    ],
  },

  {
    path: '*',
    element: <PublicLayout />,
    children: [
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
