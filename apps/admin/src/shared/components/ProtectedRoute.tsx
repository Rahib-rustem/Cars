import { createContext, useContext } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { PageLoader } from '@cars/ui/components';
import { useAuth, usePermissions } from '@/shared/hooks/usePermissions';
import { getFirstAccessibleAdminPath } from '@/shared/config/adminNav';
import { t } from '@/shared/utils/t';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireSuperAdmin?: boolean;
  requiredPermission?: string | string[];
}

interface RoutePermissionContextValue {
  requireSuperAdmin: boolean;
  requiredPermission?: string | string[];
}

const RoutePermissionContext = createContext<RoutePermissionContextValue | null>(null);

export function useRoutePermission() {
  return useContext(RoutePermissionContext);
}

export function ProtectedRoute({
  children,
  requireSuperAdmin = false,
  requiredPermission,
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, isSuperAdmin } = useAuth();
  const { hasPermission, permissions, loading: permissionsLoading } = usePermissions();
  const location = useLocation();

  if (isLoading) {
    return <PageLoader text={t('admin.loading')} className="h-screen" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredPermission && !isSuperAdmin && permissionsLoading) {
    return <PageLoader text={t('admin.loading')} className="h-screen" />;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="mb-2 text-2xl font-bold text-gray-900">{t('admin.access.denied')}</h1>
          <p className="text-gray-600">{t('admin.super.admin.required')}</p>
        </div>
      </div>
    );
  }

  if (requiredPermission) {
    const list = Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission];
    const allowed = list.some((p) => hasPermission(p));
    if (!allowed && !isSuperAdmin) {
      const fallback = getFirstAccessibleAdminPath(permissions, false);
      if (location.pathname !== fallback) {
        return <Navigate to={fallback} replace />;
      }
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">{t('admin.access.denied')}</h1>
            <p className="text-gray-600">{t('admin.permission.required')}</p>
          </div>
        </div>
      );
    }
  }

  return (
    <RoutePermissionContext.Provider value={{ requireSuperAdmin, requiredPermission }}>
      {children}
    </RoutePermissionContext.Provider>
  );
}
