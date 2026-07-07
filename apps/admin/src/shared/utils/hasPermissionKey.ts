const MANAGE_IMPLIES = new Set(['read', 'create', 'update', 'delete', 'write']);

/** Match backend AdminPermissionService.hasPermissionKey (incl. legacy *.manage). */
export function hasPermissionKey(permissions: string[], permissionKey: string): boolean {
  const normalized = permissions.map((p) => p.toLowerCase().trim());
  const key = permissionKey.toLowerCase().trim();

  if (normalized.includes('*') || normalized.includes(key)) {
    return true;
  }

  const dot = key.lastIndexOf('.');
  if (dot <= 0) return false;

  const module = key.slice(0, dot);
  const action = key.slice(dot + 1);

  if (!normalized.includes(`${module}.manage`)) {
    return false;
  }

  return MANAGE_IMPLIES.has(action);
}
