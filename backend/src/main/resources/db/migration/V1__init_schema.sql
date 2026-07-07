-- V1__init_schema.sql
-- Users
CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    first_name  VARCHAR(100) NOT NULL,
    last_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    phone       VARCHAR(50)  NOT NULL,
    role        VARCHAR(20)  NOT NULL DEFAULT 'BUYER',
    enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP,
    updated_at  TIMESTAMP
);

-- Dealers
CREATE TABLE dealers (
    id           BIGSERIAL PRIMARY KEY,
    company_name VARCHAR(255) NOT NULL,
    description  VARCHAR(1000),
    logo_url     VARCHAR(500),
    website      VARCHAR(255),
    address      VARCHAR(500),
    city         VARCHAR(100),
    country      VARCHAR(100),
    phone        VARCHAR(50),
    verified     BOOLEAN      NOT NULL DEFAULT FALSE,
    user_id      BIGINT       NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    created_at   TIMESTAMP,
    updated_at   TIMESTAMP
);

-- Cars
CREATE TABLE cars (
    id           BIGSERIAL PRIMARY KEY,
    make         VARCHAR(100)   NOT NULL,
    model        VARCHAR(100)   NOT NULL,
    year         INTEGER        NOT NULL,
    price        NUMERIC(12, 2) NOT NULL,
    mileage      INTEGER        NOT NULL,
    color        VARCHAR(50)    NOT NULL,
    fuel_type    VARCHAR(30)    NOT NULL,
    transmission VARCHAR(30)    NOT NULL,
    condition    VARCHAR(30)    NOT NULL,
    status       VARCHAR(30)    NOT NULL DEFAULT 'PENDING_REVIEW',
    body_type    VARCHAR(50),
    engine_size  INTEGER,
    horsepower   INTEGER,
    doors        INTEGER,
    seats        INTEGER,
    description  TEXT,
    vin          VARCHAR(17),
    location     VARCHAR(255),
    country      VARCHAR(100),
    view_count   INTEGER        NOT NULL DEFAULT 0,
    dealer_id    BIGINT         NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    created_at   TIMESTAMP,
    updated_at   TIMESTAMP
);

CREATE INDEX idx_cars_make ON cars(make);
CREATE INDEX idx_cars_model ON cars(model);
CREATE INDEX idx_cars_year ON cars(year);
CREATE INDEX idx_cars_price ON cars(price);
CREATE INDEX idx_cars_status ON cars(status);
CREATE INDEX idx_cars_dealer_id ON cars(dealer_id);

-- Car Media
CREATE TABLE car_media (
    id              BIGSERIAL PRIMARY KEY,
    url             VARCHAR(1000) NOT NULL,
    s3_key          VARCHAR(1000) NOT NULL,
    media_type      VARCHAR(20)   NOT NULL,
    is_primary      BOOLEAN       NOT NULL DEFAULT FALSE,
    display_order   INTEGER       NOT NULL DEFAULT 0,
    file_size_bytes BIGINT,
    content_type    VARCHAR(100),
    car_id          BIGINT        NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    created_at      TIMESTAMP
);

CREATE INDEX idx_car_media_car_id ON car_media(car_id);

-- Inquiries
CREATE TABLE inquiries (
    id            BIGSERIAL PRIMARY KEY,
    message       TEXT         NOT NULL,
    contact_name  VARCHAR(100) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(50),
    read          BOOLEAN      NOT NULL DEFAULT FALSE,
    car_id        BIGINT       NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    buyer_id      BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMP
);

CREATE INDEX idx_inquiries_car_id ON inquiries(car_id);
CREATE INDEX idx_inquiries_buyer_id ON inquiries(buyer_id);
