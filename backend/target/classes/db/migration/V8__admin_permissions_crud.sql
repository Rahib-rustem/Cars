-- Expand admin permissions to CRUD (read, create, update, delete) per module.
-- Legacy *.manage keys are kept for backward compatibility.

INSERT INTO admin_permissions (perm_key, description) VALUES
    ('cars.create',       'Create car listings'),
    ('cars.update',       'Update car listings'),
    ('cars.delete',       'Delete car listings'),
    ('dealers.create',    'Create dealers'),
    ('dealers.update',    'Update dealers'),
    ('dealers.delete',    'Delete dealers'),
    ('users.create',      'Create users'),
    ('users.update',      'Update users'),
    ('users.delete',      'Delete users'),
    ('moderation.create', 'Create moderation actions'),
    ('moderation.update', 'Approve/reject listings'),
    ('moderation.delete', 'Remove from moderation queue')
ON CONFLICT (perm_key) DO NOTHING;

-- Roles with *.manage also get explicit CRUD siblings.
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT DISTINCT rp.role_id, p_crud.id
FROM admin_role_permissions rp
JOIN admin_permissions p_manage ON p_manage.id = rp.permission_id
    AND p_manage.perm_key IN ('cars.manage', 'dealers.manage', 'users.manage', 'moderation.manage')
JOIN admin_permissions p_crud ON p_crud.perm_key IN (
    REPLACE(p_manage.perm_key, '.manage', '.create'),
    REPLACE(p_manage.perm_key, '.manage', '.update'),
    REPLACE(p_manage.perm_key, '.manage', '.delete')
)
ON CONFLICT DO NOTHING;

-- Moderator role: explicit CRUD permissions (drop legacy manage to avoid duplicates in UI).
-- Uses role name so migration survives deleted/recreated system roles.
DELETE FROM admin_role_permissions rp
USING admin_roles r, admin_permissions p
WHERE rp.role_id = r.id
  AND r.name = 'Moderator'
  AND rp.permission_id = p.id
  AND p.perm_key IN ('cars.manage', 'moderation.manage');

INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Moderator'
  AND p.perm_key IN (
    'cars.read', 'cars.create', 'cars.update', 'cars.delete',
    'moderation.read', 'moderation.create', 'moderation.update', 'moderation.delete',
    'dealers.read', 'statistics.read'
)
ON CONFLICT DO NOTHING;
