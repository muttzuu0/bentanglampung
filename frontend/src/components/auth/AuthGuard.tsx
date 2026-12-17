import { Navigate, useLocation } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { LoadingState } from '@/components/ui';

interface AuthGuardProps {
  children: React.ReactNode;
  requiredPermission?: string;
}

export function AuthGuard({ children, requiredPermission }: AuthGuardProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState message="Memverifikasi sesi..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const hasRequiredAccess = !requiredPermission
    || user.permission_codes?.includes(requiredPermission)
    || user.roles?.some((role: any) =>
      role.kode === requiredPermission || role.kode === 'SUPER_ADMIN' || role.kode === 'ADMIN'
    );

  if (!hasRequiredAccess) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
