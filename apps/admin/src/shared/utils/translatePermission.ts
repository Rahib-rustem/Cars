import { t } from './t';

function toPascalCase(str: string): string {
  return str
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

function translateAction(actionPart: string): string {
  const actionKey = `admin.permissionAction${actionPart.charAt(0).toUpperCase()}${actionPart.slice(1)}`;
  const translated = t(actionKey as Parameters<typeof t>[0]);
  return translated === actionKey ? actionPart : translated;
}

/** Translate a permission action word (read, create, …) */
export function translatePermissionAction(action: string): string {
  return translateAction(action);
}

/** Translate module/resource name for permission group header */
export function translatePermissionModule(module: string): string {
  const resourceKey = `admin.permissionResource${toPascalCase(module)}`;
  const translated = t(resourceKey as Parameters<typeof t>[0]);
  if (translated !== resourceKey) return translated;
  return module.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Action only — use inside module group (PermissionPicker) */
export function translatePermission(permissionKey: string): string {
  const parts = permissionKey.split('.');
  if (parts.length !== 2) return permissionKey;
  return translateAction(parts[1]);
}

/** Full label: "Elanlar · Oxumaq" — use on role cards and tooltips */
export function translatePermissionFull(permissionKey: string): string {
  const parts = permissionKey.split('.');
  if (parts.length !== 2) return permissionKey;
  return `${translatePermissionModule(parts[0])} · ${translateAction(parts[1])}`;
}
