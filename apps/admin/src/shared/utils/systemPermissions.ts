import { SIDEBAR_PERMISSIONS } from './permissions';
import { translatePermissionAction } from './translatePermission';

export interface SystemPermission {
  key: string;
  id: number | string;
  description: string;
  existsInDb: boolean;
}

/** Merge sidebar permission keys with DB permissions (realestate pattern) */
export function getAllSystemPermissions(
  dbPermissions: Array<{ key: string; id?: number; description?: string | null }> | null | undefined,
): SystemPermission[] {
  const list = Array.isArray(dbPermissions) ? dbPermissions : [];
  const dbMap = new Map(list.map((p) => [p.key, p]));

  const all: SystemPermission[] = SIDEBAR_PERMISSIONS.map((key) => {
    const db = dbMap.get(key);
    return {
      key,
      id: db?.id ?? `virtual-${key}`,
      description: db?.description ?? `Permission for ${key}`,
      existsInDb: !!db,
    };
  });

  list.forEach((perm) => {
    if (!(SIDEBAR_PERMISSIONS as readonly string[]).includes(perm.key)) {
      all.push({
        key: perm.key,
        id: perm.id ?? `virtual-${perm.key}`,
        description: perm.description ?? `Permission for ${perm.key}`,
        existsInDb: true,
      });
    }
  });

  return all;
}

/** Super-admin-only modules — excluded from role assignment UI */
export const SUPER_ADMIN_ONLY_MODULES = new Set(['settings', 'roles', 'admin_users']);

export function groupPermissionsByModule(permissions: SystemPermission[]) {
  return permissions.reduce<Record<string, SystemPermission[]>>((acc, perm) => {
    const [module] = perm.key.split('.');
    if (SUPER_ADMIN_ONLY_MODULES.has(module)) return acc;
    if (!acc[module]) acc[module] = [];
    acc[module].push(perm);
    return acc;
  }, {});
}

/** Group assigned role permissions for card display (module → permissions) */
export function groupRolePermissionsByModule<T extends { key: string }>(
  permissions: T[],
): Record<string, T[]> {
  return permissions.reduce<Record<string, T[]>>((acc, perm) => {
    const [module] = perm.key.split('.');
    if (!acc[module]) acc[module] = [];
    acc[module].push(perm);
    return acc;
  }, {});
}

/** Sort CRUD actions in a consistent order within each module */
export const PERMISSION_ACTION_ORDER = ['read', 'create', 'update', 'delete', 'manage', 'write'] as const;

export function sortPermissionsByAction<T extends { key: string }>(permissions: T[]): T[] {
  return [...permissions].sort((a, b) => {
    const actionA = a.key.split('.')[1] ?? '';
    const actionB = b.key.split('.')[1] ?? '';
    const idxA = PERMISSION_ACTION_ORDER.indexOf(actionA as (typeof PERMISSION_ACTION_ORDER)[number]);
    const idxB = PERMISSION_ACTION_ORDER.indexOf(actionB as (typeof PERMISSION_ACTION_ORDER)[number]);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

const MANAGE_WRITE_ACTIONS = ['create', 'update', 'delete'] as const;

/**
 * Human-readable action labels for a module.
 * Legacy *.manage is shown as Yaratmaq/Yeniləmək/Silmək (not duplicate İdarə etmək).
 */
export function formatModulePermissionLabels(modulePerms: { key: string }[]): string[] {
  const actions = new Set(modulePerms.map((p) => p.key.split('.')[1] ?? ''));
  const labels: string[] = [];

  const push = (action: string) => {
    labels.push(translatePermissionAction(action));
  };

  // Super-admin-only modules: single manage key
  if (actions.has('manage') && !actions.has('read') && !MANAGE_WRITE_ACTIONS.some((a) => actions.has(a))) {
    push('manage');
    return labels;
  }

  if (actions.has('read')) push('read');

  const hasExplicitCrud = MANAGE_WRITE_ACTIONS.some((a) => actions.has(a));
  if (hasExplicitCrud) {
    for (const action of MANAGE_WRITE_ACTIONS) {
      if (actions.has(action)) push(action);
    }
  } else if (actions.has('manage')) {
    for (const action of MANAGE_WRITE_ACTIONS) {
      push(action);
    }
  }

  if (actions.has('write')) push('write');

  return labels;
}

/** Count displayable permission actions (after manage → CRUD normalization). */
export function countDisplayablePermissions(permissions: { key: string }[]): number {
  return Object.values(groupRolePermissionsByModule(permissions)).reduce(
    (sum, modulePerms) => sum + formatModulePermissionLabels(modulePerms).length,
    0,
  );
}

const MODULE_DISPLAY_ORDER = [
  'dashboard',
  'cars',
  'dealers',
  'users',
  'moderation',
  'statistics',
  'ai',
  'admin_users',
  'roles',
  'settings',
] as const;

export function sortModulesForDisplay(modules: string[]): string[] {
  return [...modules].sort((a, b) => {
    const idxA = MODULE_DISPLAY_ORDER.indexOf(a as (typeof MODULE_DISPLAY_ORDER)[number]);
    const idxB = MODULE_DISPLAY_ORDER.indexOf(b as (typeof MODULE_DISPLAY_ORDER)[number]);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

export function resolveDbPermissionIds(
  permissionIds: Array<number | string>,
  dbPermissions: Array<{ key: string; id: number }> | null | undefined,
): number[] {
  const list = Array.isArray(dbPermissions) ? dbPermissions : [];
  return permissionIds
    .map((id) => {
      if (typeof id === 'string' && id.startsWith('virtual-')) {
        const key = id.replace('virtual-', '');
        return list.find((p) => p.key === key)?.id;
      }
      return typeof id === 'number' ? id : Number(id);
    })
    .filter((id): id is number => typeof id === 'number' && !Number.isNaN(id));
}

export function virtualPermissionKeys(permissionIds: Array<number | string>): string[] {
  return permissionIds
    .filter((id): id is string => typeof id === 'string' && id.startsWith('virtual-'))
    .map((id) => id.replace('virtual-', ''));
}

/** Map UI selection → API payload (IDs + keys fallback — realestate pattern) */
export function preparePermissionsForSave(
  selectedIds: Array<number | string>,
  systemPermissions: SystemPermission[],
): { permissionIds: number[]; permissionKeys: string[] } {
  const permissionKeys = [
    ...new Set(
      selectedIds
        .map((sel) => {
          if (typeof sel === 'string' && sel.startsWith('virtual-')) {
            return sel.replace('virtual-', '');
          }
          const sys = systemPermissions.find((p) => String(p.id) === String(sel));
          return sys?.key;
        })
        .filter((k): k is string => !!k),
    ),
  ];

  const dbList = systemPermissions
    .filter((p): p is SystemPermission & { id: number } => typeof p.id === 'number')
    .map((p) => ({ key: p.key, id: p.id }));

  const permissionIds = [...new Set(resolveDbPermissionIds(selectedIds, dbList))];

  return { permissionIds, permissionKeys };
}

export function countSelectedPermissions(selectedIds: Array<number | string>): number {
  return selectedIds.length;
}
