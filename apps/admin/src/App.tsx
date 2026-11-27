import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './shared/components/layouts/MainLayout';
import { ProtectedRoute } from './shared/components/ProtectedRoute';
import { AuthBootstrap } from './shared/components/AuthBootstrap';
import { OverlaysProvider } from './shared/components/OverlaysProvider';
import { useAuth, usePermissions } from './shared/hooks/usePermissions';
import { getFirstAccessibleAdminPath } from './shared/config/adminNav';
import { PageLoader } from '@cars/ui/components';
import { t } from './shared/utils/t';

// Not code-split (React.lazy) on purpose: this is an internal, staff-only tool, not a
// public/SEO-sensitive site, so a larger upfront bundle is the right trade for the UX it buys —
// every route used to show a generic Suspense-fallback skeleton (briefly, wrong-shaped) *before*
// the view's own correctly-shaped data-loading skeleton, on every first navigation to that
// route this session. With eager imports there is nothing left to suspend on, so only the
// view's own skeleton ever shows.
import { LoginView } from './modules/auth/views/LoginView';
import { RegisterView } from './modules/auth/views/RegisterView';
import { ForgotPasswordView } from './modules/auth/views/ForgotPasswordView';
import { ResetPasswordView } from './modules/auth/views/ResetPasswordView';
import { DashboardView } from './modules/dashboard/views/DashboardView';
import { CarsView } from './modules/cars/views/CarsView';
import { AdminCreateListingView } from './modules/cars/views/AdminCreateListingView';
import { AdminEditListingView } from './modules/cars/views/AdminEditListingView';
import { ModerationView } from './modules/moderation/views/ModerationView';
import { DealersView } from './modules/dealers/views/DealersView';
import { BusinessApplicationsView } from './modules/dealers/views/BusinessApplicationsView';
import { ReportsView } from './modules/reports/views/ReportsView';
import { UsersView } from './modules/users/views/UsersView';
import { StatisticsView } from './modules/statistics/views/StatisticsView';
import { RolesView } from './modules/roles/views/RolesView';
import { AdminUsersView } from './modules/admin-users/views/AdminUsersView';
import { ContentPageManageView } from './modules/content/views/ContentPageManageView';
import { PlatformSettingsView } from './modules/settings/views/PlatformSettingsView';
import { AiControlView } from './modules/ai/views/AiControlView';
import { VehicleCatalogView } from './modules/vehicleCatalog/views/VehicleCatalogView';

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isSuperAdmin } = useAuth();
  const { permissions, loading: permissionsLoading } = usePermissions();
  if (isLoading || (isAuthenticated && permissionsLoading && !isSuperAdmin)) {
    // variant="auth": this gate wraps /login, /register etc. — the login-form-shaped skeleton
    // is correct here (checking "already signed in?" right before the form would render).
    return <PageLoader text={t('admin.loading')} className="h-screen" variant="auth" />;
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
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfAuth>
            <LoginView />
          </RedirectIfAuth>
        }
      />
      <Route
        path="/register"
        element={
          <RedirectIfAuth>
            <RegisterView />
          </RedirectIfAuth>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <RedirectIfAuth>
            <ForgotPasswordView />
          </RedirectIfAuth>
        }
      />
      <Route
        path="/reset-password"
        element={
          <RedirectIfAuth>
            <ResetPasswordView />
          </RedirectIfAuth>
        }
      />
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
        <Route
          path="cars"
          element={
            <ProtectedRoute requiredPermission="cars.read">
              <CarsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="cars/new"
          element={
            <ProtectedRoute requiredPermission="cars.create">
              <AdminCreateListingView />
            </ProtectedRoute>
          }
        />
        <Route
          path="cars/:id/edit"
          element={
            <ProtectedRoute requiredPermission="cars.update">
              <AdminEditListingView />
            </ProtectedRoute>
          }
        />
        <Route
          path="vehicle-catalog"
          element={
            <ProtectedRoute requiredPermission="vehicle_catalog.read">
              <VehicleCatalogView />
            </ProtectedRoute>
          }
        />
        <Route
          path="moderation"
          element={
            <ProtectedRoute requiredPermission="moderation.read">
              <ModerationView />
            </ProtectedRoute>
          }
        />
        {/* Nav uses AZ path; keep /dealers as alias for bookmarks */}
        <Route
          path="avtosalonlar"
          element={
            <ProtectedRoute requiredPermission="dealers.read">
              <DealersView />
            </ProtectedRoute>
          }
        />
        <Route path="dealers" element={<Navigate to="/avtosalonlar" replace />} />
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
        <Route
          path="users"
          element={
            <ProtectedRoute requiredPermission="users.read">
              <UsersView />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin-users"
          element={
            <ProtectedRoute requireSuperAdmin>
              <AdminUsersView />
            </ProtectedRoute>
          }
        />
        <Route
          path="statistics"
          element={
            <ProtectedRoute requiredPermission="statistics.read">
              <StatisticsView />
            </ProtectedRoute>
          }
        />
        <Route path="content" element={<Navigate to="/content/faq" replace />} />
        <Route path="content/settings" element={<Navigate to="/settings" replace />} />
        <Route
          path="content/:pageId"
          element={
            <ProtectedRoute requiredPermission="content.read">
              <ContentPageManageView />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute requiredPermission="settings.manage">
              <PlatformSettingsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="roles"
          element={
            <ProtectedRoute requireSuperAdmin>
              <RolesView />
            </ProtectedRoute>
          }
        />
        <Route
          path="ai"
          element={
            <ProtectedRoute requiredPermission="ai.read">
              <AiControlView />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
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
