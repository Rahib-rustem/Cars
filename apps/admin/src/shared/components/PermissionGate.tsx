import type { ReactNode } from 'react';
import { useAuth, usePermissions } from '@/shared/hooks/usePermissions';

interface PermissionGateProps {
  permission: string | string[];
  children: ReactNode;
  fallback?: ReactNode;
}

/** Renders children only when the current admin has the required permission(s). */
export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
  const { isSuperAdmin } = useAuth();
  const { hasPermission, hasAnyPermission } = usePermissions();

  if (isSuperAdmin) return <>{children}</>;

  const allowed = Array.isArray(permission)
    ? hasAnyPermission(permission)
    : hasPermission(permission);

  return allowed ? <>{children}</> : <>{fallback}</>;
}
