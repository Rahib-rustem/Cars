import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

type ApiErrorBody = {
  message?: string;
  errors?: Record<string, string>;
};

const AUTH_MESSAGE_KEYS: Record<string, string> = {
  'Email already in use': 'auth.error.duplicate',
  'Invalid credentials': 'auth.error.invalid.credentials',
  'Role name already exists': 'admin.roles.duplicate',
  'Cannot assign Super Admin role': 'admin.staff.cannotAssignSuperAdmin',
  'Cannot delete Super Admin': 'admin.staff.cannotDeleteSuperAdmin',
  'Admin user not found': 'admin.staff.notFound',
  'Role not found': 'admin.roles.notFound',
  'roles.manage required': 'admin.roles.accessDenied',
  'admin_users.manage required': 'admin.staff.accessDenied',
};

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
  translate: (key: string) => string,
): string {
  if (!error || typeof error !== 'object' || !('data' in error)) {
    return fallback;
  }

  const data = (error as FetchBaseQueryError).data;
  if (!data || typeof data !== 'object') {
    return fallback;
  }

  const body = data as ApiErrorBody;
  if (body.message) {
    const assignedMatch = body.message.match(
      /Cannot delete role because it is assigned to (\d+) admin user\(s\)(?:: (.+))?$/,
    );
    if (assignedMatch) {
      const users = assignedMatch[2] ? ` (${assignedMatch[2]})` : '';
      return translate('admin.roles.cannotDeleteAssigned', {
        count: assignedMatch[1],
        users,
      });
    }

    const key = AUTH_MESSAGE_KEYS[body.message];
    return key ? translate(key) : body.message;
  }

  return fallback;
}
