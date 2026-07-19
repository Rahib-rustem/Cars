-- Grant CMS content permissions to Super Admin and roles that already manage content-like areas

INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Super Admin'
  AND p.perm_key IN ('content.read', 'content.manage')
ON CONFLICT DO NOTHING;

-- Roles with cars.manage (content editors often overlap) get content.read
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT DISTINCT rp.role_id, p_content.id
FROM admin_role_permissions rp
JOIN admin_permissions p_cars ON p_cars.id = rp.permission_id
    AND p_cars.perm_key = 'cars.manage'
JOIN admin_permissions p_content ON p_content.perm_key = 'content.read'
ON CONFLICT DO NOTHING;

-- Roles that already have content.read get content.manage if they have cars.manage
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT DISTINCT rp.role_id, p_manage.id
FROM admin_role_permissions rp
JOIN admin_permissions p_read ON p_read.id = rp.permission_id
    AND p_read.perm_key = 'content.read'
JOIN admin_role_permissions rp2 ON rp2.role_id = rp.role_id
JOIN admin_permissions p_cars ON p_cars.id = rp2.permission_id
    AND p_cars.perm_key = 'cars.manage'
JOIN admin_permissions p_manage ON p_manage.perm_key = 'content.manage'
ON CONFLICT DO NOTHING;
