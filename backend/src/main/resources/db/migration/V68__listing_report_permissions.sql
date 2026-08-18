-- Admin review queue for listing reports (docs/REPORTS.md §4, MASTER.md TODO-15).

INSERT INTO admin_permissions (perm_key, description) VALUES
    ('reports.read',   'View listing reports'),
    ('reports.delete', 'Dismiss listing reports')
ON CONFLICT (perm_key) DO NOTHING;

-- Super Admin (all permissions, by name so this survives a deleted/recreated system role).
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Super Admin'
  AND p.perm_key IN ('reports.read', 'reports.delete')
ON CONFLICT DO NOTHING;

-- Moderator: reviewing reported listings is a moderation task.
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Moderator'
  AND p.perm_key IN ('reports.read', 'reports.delete')
ON CONFLICT DO NOTHING;
