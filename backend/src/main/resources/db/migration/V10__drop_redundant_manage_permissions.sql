-- Drop legacy *.manage assignments when explicit CRUD permissions exist on the same role.
-- Keeps manage on Super Admin (role 1) and roles that only have manage (no CRUD siblings).

DELETE FROM admin_role_permissions rp
USING admin_permissions p_manage
WHERE rp.permission_id = p_manage.id
  AND p_manage.perm_key IN ('cars.manage', 'dealers.manage', 'users.manage', 'moderation.manage')
  AND NOT EXISTS (
      SELECT 1 FROM admin_roles r
      WHERE r.id = rp.role_id AND r.name = 'Super Admin'
  )
  AND EXISTS (
      SELECT 1
      FROM admin_role_permissions rp2
      JOIN admin_permissions p_crud ON p_crud.id = rp2.permission_id
      WHERE rp2.role_id = rp.role_id
        AND p_crud.perm_key IN (
            REPLACE(p_manage.perm_key, '.manage', '.create'),
            REPLACE(p_manage.perm_key, '.manage', '.update'),
            REPLACE(p_manage.perm_key, '.manage', '.delete')
        )
  );
