-- Admin dashboard overview permission (separate from detailed statistics page)

INSERT INTO admin_permissions (perm_key, description) VALUES
    ('dashboard.read', 'View admin dashboard overview')
ON CONFLICT (perm_key) DO NOTHING;

-- Super Admin role
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT 1, id FROM admin_permissions WHERE perm_key = 'dashboard.read'
ON CONFLICT DO NOTHING;

-- Roles that can view statistics also get dashboard overview
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT DISTINCT rp.role_id, p_dash.id
FROM admin_role_permissions rp
JOIN admin_permissions p_stat ON p_stat.id = rp.permission_id
    AND p_stat.perm_key = 'statistics.read'
JOIN admin_permissions p_dash ON p_dash.perm_key = 'dashboard.read'
ON CONFLICT DO NOTHING;
