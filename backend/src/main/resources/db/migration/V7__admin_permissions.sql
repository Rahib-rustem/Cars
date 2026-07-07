-- Admin roles & permissions (mirrors realestate admin permission model)

CREATE TABLE admin_permissions (
    id          BIGSERIAL PRIMARY KEY,
    perm_key    VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE admin_roles (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255)
);

CREATE TABLE admin_role_permissions (
    role_id       BIGINT NOT NULL REFERENCES admin_roles(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES admin_permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE admin_profiles (
    user_id        BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    role_id        BIGINT REFERENCES admin_roles(id),
    is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMP DEFAULT NOW()
);

-- Permission keys — {resource}.{action}
INSERT INTO admin_permissions (perm_key, description) VALUES
    ('cars.read',           'View car listings'),
    ('cars.manage',         'Edit/delete any car listing'),
    ('dealers.read',        'View dealers'),
    ('dealers.manage',      'Verify/disable dealers'),
    ('users.read',          'View users'),
    ('users.manage',        'Enable/disable users'),
    ('moderation.read',     'View moderation queue'),
    ('moderation.manage',   'Approve/reject listings'),
    ('statistics.read',     'View statistics dashboard'),
    ('settings.manage',     'Manage platform settings'),
    ('admin_users.manage',  'Manage admin users'),
    ('roles.manage',        'Manage roles and permissions');

INSERT INTO admin_roles (name, description) VALUES
    ('Super Admin', 'Full platform access'),
    ('Moderator',   'Moderation and listings management'),
    ('Viewer',      'Read-only access');

-- Super Admin role gets all permissions
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT 1, id FROM admin_permissions;

-- Moderator role
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT 2, id FROM admin_permissions
WHERE perm_key IN ('cars.read', 'cars.manage', 'moderation.read', 'moderation.manage', 'dealers.read', 'statistics.read');

-- Viewer role
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT 3, id FROM admin_permissions
WHERE perm_key IN ('cars.read', 'dealers.read', 'users.read', 'moderation.read', 'statistics.read');

-- Password reset tokens
CREATE TABLE password_reset_tokens (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token      VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP    NOT NULL,
    used       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    DEFAULT NOW()
);

CREATE INDEX idx_password_reset_token ON password_reset_tokens(token);
