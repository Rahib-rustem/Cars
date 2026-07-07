import { useAppSelector } from '@/store/hooks';
import { hasPermissionKey } from '@/shared/utils/hasPermissionKey';
import {
  selectAuthLoading,
  selectIsAuthenticated,
  selectIsSuperAdmin,
  selectPermissions,
} from '@/store/slices/authSlice';

export function usePermissions() {
  const isSuperAdmin = useAppSelector(selectIsSuperAdmin);
  const permissions  = useAppSelector(selectPermissions);
  const loading      = useAppSelector(selectAuthLoading);

  const hasPermission = (permission: string): boolean => {
    if (isSuperAdmin) return true;
    return hasPermissionKey(permissions, permission);
  };

  const hasAnyPermission = (permissionList: string[]): boolean => {
    if (isSuperAdmin) return true;
    return permissionList.some((p) => hasPermission(p));
  };

  return { permissions, hasPermission, hasAnyPermission, loading, isSuperAdmin };
}

/** Convenience selectors mirroring realestate useAuth() */
export function useAuth() {
  const user            = useAppSelector((s) => s.auth.user);
  const isLoading       = useAppSelector(selectAuthLoading);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isSuperAdmin    = useAppSelector(selectIsSuperAdmin);
  const isAdmin         = isAuthenticated;

  return { user, isLoading, isAuthenticated, isSuperAdmin, isAdmin };
}
