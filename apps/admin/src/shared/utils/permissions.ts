/** Permission keys used in sidebar + route guards — synced with backend admin_permissions seed */

const CRUD_MODULES = ['cars', 'dealers', 'users', 'moderation'] as const;
const CRUD_ACTIONS = ['read', 'create', 'update', 'delete'] as const;

const crudPermissions = CRUD_MODULES.flatMap((module) =>
  CRUD_ACTIONS.map((action) => `${module}.${action}`),
);

/** Super-admin-only keys (not assignable in role picker) */
export const SUPER_ADMIN_PERMISSIONS = [
  'settings.manage',
  'admin_users.manage',
  'roles.manage',
] as const;

export const SIDEBAR_PERMISSIONS = [
  'dashboard.read',
  ...crudPermissions,
  'statistics.read',
  'content.read',
  'content.manage',
  'ai.read',
  'ai.manage',
  ...SUPER_ADMIN_PERMISSIONS,
] as const;

export type SidebarPermission = (typeof SIDEBAR_PERMISSIONS)[number];
