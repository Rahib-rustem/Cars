import { describe, expect, it } from 'vitest';
import { canAccessAdminPath, getFirstAccessibleAdminPath } from './adminNav';

describe('admin-user/role management stays super-admin-only', () => {
  it('canAccessAdminPath denies /admin-users and /roles to a non-super-admin even with the matching permission key', () => {
    const permissions = ['admin_users.manage', 'roles.manage'];
    expect(canAccessAdminPath(permissions, '/admin-users', false)).toBe(false);
    expect(canAccessAdminPath(permissions, '/roles', false)).toBe(false);
  });

  it('canAccessAdminPath allows a super-admin regardless of their permission list', () => {
    expect(canAccessAdminPath([], '/admin-users', true)).toBe(true);
    expect(canAccessAdminPath([], '/roles', true)).toBe(true);
  });

  it('getFirstAccessibleAdminPath never lands a non-super-admin on /admin-users or /roles', () => {
    // Only superAdminOnly items match this permission set — landing must fall through
    // to the next real match (or the content.read/dashboard fallback), never these two.
    const landing = getFirstAccessibleAdminPath(['admin_users.manage', 'roles.manage'], false);
    expect(landing).not.toBe('/admin-users');
    expect(landing).not.toBe('/roles');
  });

  it('a non-super-admin with an ordinary permission still lands on the matching page', () => {
    expect(getFirstAccessibleAdminPath(['cars.read'], false)).toBe('/cars');
  });
});
