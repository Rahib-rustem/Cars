-- CMS: info/static pages, revision history, platform settings

CREATE TABLE content_pages (
    id            BIGSERIAL PRIMARY KEY,
    page_id       VARCHAR(50)  NOT NULL,
    locale        VARCHAR(5)   NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'draft',
    content_json  JSONB        NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    published_at  TIMESTAMP,
    updated_by    BIGINT       REFERENCES users(id),
    CONSTRAINT uq_content_pages_page_locale UNIQUE (page_id, locale),
    CONSTRAINT chk_content_pages_status CHECK (status IN ('draft', 'published'))
);

CREATE INDEX idx_content_pages_status ON content_pages (status);
CREATE INDEX idx_content_pages_page_id ON content_pages (page_id);

CREATE TABLE content_page_revisions (
    id              BIGSERIAL PRIMARY KEY,
    content_page_id BIGINT       NOT NULL REFERENCES content_pages(id) ON DELETE CASCADE,
    content_json    JSONB        NOT NULL,
    revision_note   TEXT,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    created_by      BIGINT       REFERENCES users(id)
);

CREATE INDEX idx_content_page_revisions_page ON content_page_revisions (content_page_id, created_at DESC);

CREATE TABLE platform_settings (
    key         VARCHAR(100) PRIMARY KEY,
    value       VARCHAR(1000) NOT NULL,
    description TEXT,
    updated_at  TIMESTAMP     NOT NULL DEFAULT NOW(),
    updated_by  BIGINT        REFERENCES users(id)
);

INSERT INTO admin_permissions (perm_key, description) VALUES
    ('content.read',   'View CMS content pages'),
    ('content.manage', 'Create, edit, publish CMS content')
ON CONFLICT (perm_key) DO NOTHING;

INSERT INTO platform_settings (key, value, description) VALUES
    ('support_email',    'support@cars.az',              'Main support email'),
    ('abuse_email',      'abuse@cars.az',                'Abuse/report email'),
    ('dealers_email',    'dealers@cars.az',              'Dealer support email'),
    ('contact_phone',    '+994 XX XXX XX XX',            'Public contact phone'),
    ('support_hours_az', 'B.e.–C. 09:00–18:00',         'Support hours (AZ)'),
    ('support_hours_en', 'Mon–Fri 9:00–18:00',           'Support hours (EN)'),
    ('support_hours_ru', 'Пн–Пт 9:00–18:00',             'Support hours (RU)')
ON CONFLICT (key) DO NOTHING;
