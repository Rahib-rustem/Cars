import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './shared/components/layouts/MainLayout';
import { ProtectedRoute } from './shared/components/ProtectedRoute';
import { AuthBootstrap } from './shared/components/AuthBootstrap';
import { OverlaysProvider } from './shared/components/OverlaysProvider';
import { useAuth, usePermissions } from './shared/hooks/usePermissions';
import { getFirstAccessibleAdminPath } from './shared/config/adminNav';
import { PageLoader } from '@cars/ui/components';
import { t } from './shared/utils/t';

const LoginView          = lazy(() => import('./modules/auth/views/LoginView').then(m => ({ default: m.LoginView })));
const RegisterView       = lazy(() => import('./modules/auth/views/RegisterView').then(m => ({ default: m.RegisterView })));
const ForgotPasswordView = lazy(() => import('./modules/auth/views/ForgotPasswordView').then(m => ({ default: m.ForgotPasswordView })));
const ResetPasswordView  = lazy(() => import('./modules/auth/views/ResetPasswordView').then(m => ({ default: m.ResetPasswordView })));
const DashboardView  = lazy(() => import('./modules/dashboard/views/DashboardView').then(m => ({ default: m.DashboardView })));
const CarsView       = lazy(() => import('./modules/cars/views/CarsView').then(m => ({ default: m.CarsView })));
const ModerationView = lazy(() => import('./modules/moderation/views/ModerationView').then(m => ({ default: m.ModerationView })));
const DealersView    = lazy(() => import('./modules/dealers/views/DealersView').then(m => ({ default: m.DealersView })));
const BusinessApplicationsView = lazy(() =>
  import('./modules/dealers/views/BusinessApplicationsView').then((m) => ({ default: m.BusinessApplicationsView })),
);
const ReportsView = lazy(() =>
  import('./modules/reports/views/ReportsView').then((m) => ({ default: m.ReportsView })),
);
const UsersView      = lazy(() => import('./modules/users/views/UsersView').then(m => ({ default: m.UsersView })));
const StatisticsView = lazy(() => import('./modules/statistics/views/StatisticsView').then(m => ({ default: m.StatisticsView })));
const RolesView        = lazy(() => import('./modules/roles/views/RolesView').then(m => ({ default: m.RolesView })));
const AdminUsersView   = lazy(() => import('./modules/admin-users/views/AdminUsersView').then(m => ({ default: m.AdminUsersView })));
const ContentPageManageView = lazy(() => import('./modules/content/views/ContentPageManageView').then(m => ({ default: m.ContentPageManageView })));
const PlatformSettingsView = lazy(() => import('./modules/settings/views/PlatformSettingsView').then(m => ({ default: m.PlatformSettingsView })));
const AiControlView = lazy(() => import('./modules/ai/views/AiControlView').then(m => ({ default: m.AiControlView })));
const VehicleCatalogView = lazy(() =>
  import('./modules/vehicleCatalog/views/VehicleCatalogView').then(m => ({ default: m.VehicleCatalogView }))
);

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isSuperAdmin } = useAuth();
  const { permissions, loading: permissionsLoading } = usePermissions();
  if (isLoading || (isAuthenticated && permissionsLoading && !isSuperAdmin)) {
    return <PageLoader text={t('admin.loading')} className="h-screen" />;
  }
  if (isAuthenticated) {
    return <Navigate to={getFirstAccessibleAdminPath(permissions, isSuperAdmin)} replace />;
  }
  return <>{children}</>;
}

function DefaultAdminRedirect() {
  const { isSuperAdmin } = useAuth();
  const { permissions } = usePermissions();
  return <Navigate to={getFirstAccessibleAdminPath(permissions, isSuperAdmin)} replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader text={t('admin.loading')} className="h-screen" />}>
      <Routes>
        <Route path="/login" element={<RedirectIfAuth><LoginView /></RedirectIfAuth>} />
        <Route path="/register" element={<RedirectIfAuth><RegisterView /></RedirectIfAuth>} />
        <Route path="/forgot-password" element={<RedirectIfAuth><ForgotPasswordView /></RedirectIfAuth>} />
        <Route path="/reset-password" element={<RedirectIfAuth><ResetPasswordView /></RedirectIfAuth>} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DefaultAdminRedirect />} />
          <Route
            path="dashboard"
            element={
              <ProtectedRoute requiredPermission="dashboard.read">
                <DashboardView />
              </ProtectedRoute>
            }
          />
          <Route path="cars"       element={<ProtectedRoute requiredPermission="cars.read"><CarsView /></ProtectedRoute>} />
          <Route path="vehicle-catalog" element={<ProtectedRoute requiredPermission="vehicle_catalog.read"><VehicleCatalogView /></ProtectedRoute>} />
          <Route path="moderation" element={<ProtectedRoute requiredPermission="moderation.read"><ModerationView /></ProtectedRoute>} />
          {/* Nav uses AZ path; keep /dealers as alias for bookmarks */}
          <Route
            path="avtosalonlar"
            element={
              <ProtectedRoute requiredPermission="dealers.read">
                <DealersView businessType="SHOWROOM" />
              </ProtectedRoute>
            }
          />
          <Route path="dealers" element={<Navigate to="/avtosalonlar" replace />} />
          <Route
            path="idxalcilar"
            element={
              <ProtectedRoute requiredPermission="dealers.read">
                <DealersView businessType="IMPORTER" />
              </ProtectedRoute>
            }
          />
          <Route
            path="business-applications"
            element={
              <ProtectedRoute requiredPermission="dealers.read">
                <BusinessApplicationsView />
              </ProtectedRoute>
            }
          />
          <Route
            path="reports"
            element={
              <ProtectedRoute requiredPermission="reports.read">
                <ReportsView />
              </ProtectedRoute>
            }
          />
          <Route path="users"      element={<ProtectedRoute requiredPermission="users.read"><UsersView /></ProtectedRoute>} />
          <Route path="admin-users" element={<ProtectedRoute requiredPermission="admin_users.manage"><AdminUsersView /></ProtectedRoute>} />
          <Route path="statistics" element={<ProtectedRoute requiredPermission="statistics.read"><StatisticsView /></ProtectedRoute>} />
          <Route path="content" element={<Navigate to="/content/faq" replace />} />
          <Route path="content/settings" element={<Navigate to="/settings" replace />} />
          <Route path="content/:pageId" element={<ProtectedRoute requiredPermission="content.read"><ContentPageManageView /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute requiredPermission="settings.manage"><PlatformSettingsView /></ProtectedRoute>} />
          <Route path="roles" element={<ProtectedRoute requiredPermission="roles.manage"><RolesView /></ProtectedRoute>} />
          <Route path="ai" element={<ProtectedRoute requiredPermission="ai.read"><AiControlView /></ProtectedRoute>} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <OverlaysProvider>
        <AuthBootstrap>
          <AppRoutes />
        </AuthBootstrap>
      </OverlaysProvider>
    </BrowserRouter>
  );
}
