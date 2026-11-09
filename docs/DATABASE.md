# Database — Tam Sxem Arayışı (Bütün Cədvəllər, Sahələr, Relasiyalar)

> **Mənbə:** canlı DB-nin özü (`psql -h localhost -p 5432 -U postgres -d carsdb`, 2026-08-09),
> `\d <table>` çıxışı hər cədvəl üçün bir-bir yoxlanılıb — Flyway fayllarından deyil, DB-nin
> faktiki, bütün miqrasiyalardan sonrakı son vəziyyətindən. **34 cədvəl** (`flyway_schema_history`
> xaric). Biznes məntiqi üçün hər bölmədə müvafiq flow sənədinə keçid verilib — bu sənəd yalnız
> **strukturu** (sxem) sənədləşdirir, "niyə"ni yox.
>
> Sütun tiplərində `character varying(N)` → `VARCHAR(N)`, `timestamp without time zone` →
> `TIMESTAMP` qısaldılıb, oxunaqlılıq üçün.

---

## İçindəkilər

1. [Auth / İstifadəçi](#1-auth--istifadəçi)
2. [Admin (icazə/rol)](#2-admin-icazərol)
3. [Elanlar (Cars)](#3-elanlar-cars)
4. [Dealer / Salon / İdxalçı](#4-dealer--salon--idxalçı)
5. [Inquiry (mesajlaşma)](#5-inquiry-mesajlaşma)
6. [Favorites](#6-favorites)
7. [Reports](#7-reports)
8. [Notifications](#8-notifications)
9. [Content (CMS)](#9-content-cms)
10. [AI](#10-ai)
11. [Vehicle Catalog](#11-vehicle-catalog)
12. [Location](#12-location)
13. [Tam ER-relasiya xülasəsi](#13-tam-er-relasiya-xülasəsi)

---

## 1. Auth / İstifadəçi

*(Biznes məntiqi: [`AUTH.md`](./AUTH.md), [`ACCOUNT.md`](./ACCOUNT.md), [`TELEGRAM.md`](./TELEGRAM.md))*

### `users` — sistemin mərkəzi cədvəli, demək olar hər cədvəl buna FK ilə bağlıdır

| Sütun | Tip | Null | Default | Mənası |
|---|---|---|---|---|
| `id` | BIGINT PK | not null | seq | |
| `first_name`, `last_name` | VARCHAR(100) | not null | | |
| `email` | VARCHAR(255) | not null | | **Unikal.** Login kimliyi — heç vaxt Salon email-inə fallback etmir (bax `DEALERS.md` §3) |
| `password` | VARCHAR(255) | not null | | Hash-lənmiş; buyer-lər üçün boş sətir ola bilər (OTP-only login) |
| `phone` | VARCHAR(50) | not null | | Login kimliyi, OTP kanalı |
| `role` | VARCHAR(20) | not null | `BUYER` | `BUYER`/`DEALER`/`ADMIN` |
| `enabled` | BOOLEAN | not null | `true` | Admin tərəfindən söndürülə bilər |
| `phone_verified`, `email_verified` | BOOLEAN | not null | `false` | |
| `disabled` | BOOLEAN | not null | `false` | **Sui-istifadə** bayrağı (`enabled`-dən ayrı) — `ListingAbuseGuard` strike-larından sonra qoyulur, bax `LISTINGS.md` §9 |
| `listing_trust` | VARCHAR(20) | not null | `UNTRUSTED` | `UNTRUSTED`/`TRUSTED` — AI moderasiyanın avto-dərc qapısı, bax `LISTINGS.md` §4 |
| `listing_trust_updated_at`/`_by` | TIMESTAMP / BIGINT FK→users | | | Kim/nə vaxt trust statusunu dəyişib |
| `telegram_chat_id` | VARCHAR(64) | | | **Unikal** (qismən indeks, NULL-lar xaric) — bax `TELEGRAM.md` |

**Gələn FK-lar (kim `users`-a istinad edir):** demək olar bütün cədvəllər — `admin_profiles`,
`ai_billing_accounts`, `ai_moderation_events`, `ai_settings`, `ai_usage_log`, `cars.owner_id`,
`content_page_revisions.created_by`, `content_pages.updated_by`,
`dealer_brand_authorizations.reviewed_by`, `dealer_overrides.set_by`,
`dealer_verification_requests.reviewed_by`, `dealers.user_id`/`verified_by`, `favorites.user_id`,
`importer_applications.user_id`/`reviewed_by`, `inquiries.buyer_id`, `listing_reports.reporter_id`,
`notifications.user_id`, `password_reset_tokens.user_id`, `platform_settings.updated_by`,
`refresh_tokens.user_id`, `users.listing_trust_updated_by` (özünə-istinad).

### `refresh_tokens`

| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK, `user_id` FK→users CASCADE | | |
| `token_hash` | VARCHAR(64), **unikal** | Xam token deyil, hash saxlanılır |
| `expires_at`, `revoked_at` | TIMESTAMP | `revoked_at` NULL-dursa aktivdir |
| `created_at` | | |

### `otp_codes`

| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK | | |
| `phone` | VARCHAR(20) | FK yoxdur — telefon hələ `users`-da olmaya bilər (ilk OTP) |
| `code` | VARCHAR(64) | Hash-lənmiş kod |
| `expires_at`, `attempts`, `used` | | Cəhd sayğacı + təkrar-istifadə qoruması |

### `password_reset_tokens`

| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK, `user_id` FK→users CASCADE | | |
| `token` | VARCHAR(255), **unikal** | |
| `expires_at`, `used` | | |

---

## 2. Admin (icazə/rol)

*(Biznes məntiqi: [`ADMIN.md`](./ADMIN.md) §1-4)*

### `admin_permissions`
| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK | | |
| `perm_key` | VARCHAR(100), **unikal** | Məs. `cars.read`, `dealers.manage` — bax `ADMIN.md` §1-dəki tam kataloq |
| `description` | VARCHAR(255) | |

### `admin_roles`
| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK | | id `1` = **Super Admin**, kod-səviyyəsində sabit qorunur (DB bayrağı yoxdur) |
| `name` | VARCHAR(100), **unikal** | |
| `description` | | |

### `admin_role_permissions` — çox-çoxa körpü cədvəli
| Sütun | Tip | Mənası |
|---|---|---|
| `role_id` FK→admin_roles CASCADE, `permission_id` FK→admin_permissions CASCADE | | Birgə PK `(role_id, permission_id)` |

### `admin_profiles` — `users`-un admin-spesifik uzantısı (1-1)
| Sütun | Tip | Mənası |
|---|---|---|
| `user_id` PK, FK→users CASCADE | | Eyni zamanda PK — hər admin-in yalnız BİR profili ola bilər |
| `role_id` | FK→admin_roles (nullable) | Rol silinərsə `NULL` qala bilər |
| `is_super_admin` | BOOLEAN, default `false` | |
| `created_at` | | |

---

## 3. Elanlar (Cars)

*(Biznes məntiqi: [`LISTINGS.md`](./LISTINGS.md))*

### `cars` — platformanın ən böyük/mərkəzi cədvəli (60+ sütun)

| Qrup | Sütunlar |
|---|---|
| Əsas | `id` PK, `make`/`model` VARCHAR(100) not null, `year` INT not null, `price` NUMERIC(12,2) not null, `price_currency` VARCHAR(3) default `AZN`, `mileage` INT not null, `mileage_unit` VARCHAR(2) default `km`, `color`/`fuel_type`/`transmission`/`condition` VARCHAR not null |
| Status | `status` VARCHAR(30) default `PENDING_REVIEW` |
| Spesifikasiya | `body_type`, `engine_size`, `horsepower`, `doors`, `seats`, `generation_id`, `modification_id`, `drivetrain`, `market_id` (hamısı `vehicle_*` cədvəllərinə **soft-link**, real FK YOXDUR — string ID kimi saxlanılır), `extras` TEXT, `description` TEXT, `vin` VARCHAR(17), `location`, `country` |
| Əlaqə | `contact_name`/`contact_phone`/`contact_email` — hesabdan müstəqil |
| Sahiblik | `dealer_id` FK→dealers CASCADE (nullable), `owner_id` FK→users SET NULL (nullable) — ikisindən yalnız biri dolu olur |
| Görüntü/Bump | `view_count` INT default 0, `bumped_at` TIMESTAMP nullable |
| Nişanlar | `is_official`, `has_showroom`, `vin_verified`, `available_by_order`, `credit_available`, `credit_rate` NUMERIC(4,1), `barter_possible` |
| Tarixçə | `has_hit`, `painted`, `for_parts` |
| Qiymət intellekti (**ölü**, bax `LISTINGS.md` §15) | `price_badge`, `estimated_fair_price`, `price_badge_updated_at` |
| SEO/moderasiya | `slug` VARCHAR(100) **unikal**, `rejection_reason` VARCHAR(500) |
| Moderasiya audit | `moderation_decision` (CHECK: `APPROVE`/`REJECT`/`REVIEW`/`FAILED`), `moderation_provider`, `moderation_confidence` NUMERIC(4,3), `moderation_checked_at`, `moderation_raw_json` JSONB |
| | `created_at`, `updated_at` |

**Indeks-lər:** `make`, `model`, `year`, `price`, `status`, `dealer_id`, `owner_id` üzrə btree;
`slug` üzrə unikal.

**Gələn FK-lar:** `ai_moderation_events.car_id` (SET NULL), `car_media.car_id` (CASCADE),
`favorites.car_id` (CASCADE), `inquiries.car_id` (CASCADE), `listing_reports.car_id` (CASCADE).

### `car_media`
| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK, `car_id` FK→cars CASCADE | | |
| `url`, `s3_key` | VARCHAR(1000) not null | |
| `media_type` | VARCHAR(20) | `PHOTO`/`VIDEO` (kod-səviyyəli enum, DB CHECK yoxdur) |
| `is_primary` | BOOLEAN | Əsas şəkil |
| `display_order` | INT | Sürükləyib-sıralama nəticəsi (bax `MASTER.md` §9, `@dnd-kit`) |
| `file_size_bytes`, `content_type`, `width`, `height` | | |

### `ai_moderation_events` — hər moderasiya qərarının audit izi

| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK | | |
| `car_id` FK→cars SET NULL, `user_id` FK→users SET NULL | | Elan silinsə/istifadəçi silinsə belə audit sətri qalır (yalnız FK `NULL` olur) |
| `stage` | VARCHAR(30) | `RULES`/`SAFETY`/`POLICY`/`TRUST_GATE`/`ADMIN` — bax `LISTINGS.md` §4, `ADMIN.md` §2 |
| `decision` | VARCHAR(20) | `APPROVE`/`REJECT`/`REVIEW`/`FAILED` |
| `provider`, `tokens_in`, `tokens_out`, `cost_usd`, `latency_ms` | | AI çağırışının xərc/performans metadata-sı |
| `reason_codes` JSONB, `message`, `raw_json` JSONB | | |

---

## 4. Dealer / Salon / İdxalçı

*(Biznes məntiqi: [`DEALERS.md`](./DEALERS.md) — bu bölmə yalnız sxemi təkrarlayır, tam izah ordadır)*

### `dealers`

| Qrup | Sütunlar |
|---|---|
| Kimlik | `id` PK, `user_id` FK→users CASCADE **unikal** (1-1), `company_name` not null |
| Salon profili | `description`, `logo_url`, `cover_photo_url`, `cover_photo_urls` JSONB, `website`, `address`, `city`, `country`, `addresses` JSONB (çox-ünvan dəstəyi), `working_hours` |
| Kontakt (login-dən ayrı, bax `DEALERS.md` §3) | `phone`, `whatsapp`, `email` |
| Xidmətlər | `offers_financing`, `offers_trade_in`, `offers_warranty`, `offers_test_drive` |
| Status | `business_type` default `SHOWROOM`, `salon_status` default `NONE`, `verified` default `false`, `verified_at`, `verified_by` FK→users, `tier` default `TIER_1` |
| Profil-dəyişiklik axını | `pending_profile` JSONB, `profile_change_status` default `NONE`, `profile_reject_reason` |
| SEO | `slug` VARCHAR(100) **unikal** |

**Gələn FK-lar:** `cars.dealer_id` (CASCADE), `dealer_brand_authorizations.dealer_id` (CASCADE),
`dealer_overrides.dealer_id` (CASCADE), `dealer_verification_requests.dealer_id` (CASCADE),
`importer_applications.dealer_id` (CASCADE).

### `importer_applications`
`id` PK, `user_id` FK→users, `dealer_id` FK→dealers CASCADE (nullable — təsdiqlənməmiş
ərizələrdə hələ dealer yoxdur), `company_name`, `tax_id`, `business_reg_no`, `makes` JSONB
not null, `documents` JSONB not null, `status` default `PENDING`, `review_note`, `reviewed_by`
FK→users, `reviewed_at`, `business_type` default `IMPORTER`, `city`, `address`, `website`,
`contact_person_name`, `notes`.

### `dealer_brand_authorizations` ("Rəsmi" nişanı — flag-lərdən tam ayrı, bax `MASTER.md` §14)
`id` PK, `dealer_id` FK→dealers CASCADE, `make`, `status` default `PENDING`,
`authorization_type` default `OFFICIAL_REPRESENTATIVE` (digər dəyər: `ORDER_LISTING`),
`documents`, `notes`, `reviewed_by` FK→users, `reviewed_at`. Unikal `(dealer_id, make,
authorization_type)`.

### `dealer_verification_requests` — **legacy, aktiv istifadədə deyil** (`DEALERS.md`-də qeyd olunub)
`id` PK, `dealer_id` FK→dealers CASCADE, `status` default `PENDING`, `business_reg_no`, `tax_id`,
`showroom_address`, `documents` JSONB, `rejection_reason`, `reviewed_by`, `reviewed_at`.

### `dealer_overrides` — **DB-də var, sıfır Java kodu** (bax `MASTER.md` §16 TODO-14)
`dealer_id` PK, FK→dealers CASCADE, `max_active_listings`, `max_daily_listings`,
`ai_search_daily` (hamısı nullable INT — override limitləri), `reason` not null, `set_by`
FK→users, `set_at`. **Heç bir backend kodu bu cədvələ yazmır/oxumur** — tam passiv.

---

## 5. Inquiry (mesajlaşma)

*(Biznes məntiqi: [`INQUIRY.md`](./INQUIRY.md))*

### `inquiries` — thread, `(car_id, buyer_id)` üzrə unikal

| Sütun | Tip | Mənası |
|---|---|---|
| `id` PK | | |
| `car_id` FK→cars CASCADE, `buyer_id` FK→users SET NULL | | Alıcı hesabı silinsə thread qalır, `buyer_id` `NULL` olur |
| `message`, `contact_name`, `contact_email` | not null | **Yaradılma anının snapshot-u** — canlı profil `INQUIRY.md` §1-dəki qeydə görə üstün gəlir |
| `contact_phone` | nullable | |
| `read` | BOOLEAN default `false` | Satıcı-tərəfli oxunmamış bayrağı |
| `buyer_read` | BOOLEAN default `true` | Alıcı-tərəfli (V60-da əlavə edilib) |
| `last_message_at`, `last_sender` | | Siyahı sıralaması üçün |

Unikal qismən indeks: `(car_id, buyer_id) WHERE buyer_id IS NOT NULL`.

### `inquiry_messages`
`id` PK, `inquiry_id` FK→inquiries CASCADE, `sender` VARCHAR(16) CHECK
(`BUYER`/`SELLER`), `body` TEXT not null, `created_at`.

---

## 6. Favorites

*(Biznes məntiqi: [`FAVORITES.md`](./FAVORITES.md))*

### `favorites`
`id` PK, `user_id` FK→users CASCADE, `car_id` FK→cars CASCADE, `created_at`. Unikal
`(user_id, car_id)`. **Anonim istifadəçilər üçün DB sətri YARADILMIR** — tam `localStorage`-da
qalır (bax `FAVORITES.md` §3).

---

## 7. Reports

*(Biznes məntiqi: [`REPORTS.md`](./REPORTS.md))*

### `listing_reports`
`id` PK, `car_id` FK→cars CASCADE, `reporter_id` FK→users CASCADE, `message` VARCHAR(1000) not
null, `created_at`. **Status/nəzərdən-keçirilmə sütunu YOXDUR** — admin baxış axını backend-də
tam yoxdur (`REPORTS.md` §3, `MASTER.md` TODO-15).

---

## 8. Notifications

*(Biznes məntiqi: [`NOTIFICATIONS.md`](./NOTIFICATIONS.md), [`REALTIME.md`](./REALTIME.md))*

### `notifications`
| Sütun | Tip | Mənası |
|---|---|---|
| `id` | **UUID** PK, `gen_random_uuid()` | Yeganə UUID-PK cədvəl bütün sxemdə |
| `user_id` FK→users CASCADE | | |
| `type` | VARCHAR(30) | `INFO`/`SUCCESS`/`WARNING`/`ERROR` |
| `category` | VARCHAR(30) | Məs. `INQUIRY_RECEIVED`, `INQUIRY_REPLIED` — bax `INQUIRY.md` §4 |
| `title`, `message` | not null | AZ-only hardcode mətn (i18n hələ yoxdur) |
| `link` | VARCHAR(500) | Kliklənəndə gedəcək daxili path |
| `metadata` | JSONB | Əlavə kontekst (məs. `{inquiryId}`) |
| `read` | BOOLEAN default `false` | |

Qismən indeks `(user_id, read) WHERE read=false` — oxunmamışları sürətli saymaq üçün.

### `notification_preferences` (V116, 2026-11-05)
`user_id` FK→users CASCADE, `category` VARCHAR(40), `enabled` BOOLEAN, `updated_at`; PK `(user_id, category)`.
Sətir yoxdursa kateqoriya **açıqdır**. Yalnız `NotificationPreferenceService.CONFIGURABLE` kateqoriyaları
yazıla bilər (hazırda yalnız dilerin `WEEKLY_REPORT`-u).

### `dealer_weekly_reports` (V116)
`dealer_id` FK→dealers CASCADE, `week_start` DATE, `sent_at`; PK `(dealer_id, week_start)` — həftəlik
hesabatın bir dilerə həftədə bir dəfə getməsi üçün (bir neçə backend instansı eyni anda işləsə də).

### `dealer_operators` / `dealer_invitations` (V119, 2026-11-05)
Salonun komandası (MANAGER/STAFF; sahib `dealers.user_id` olaraq qalır) və telefonla dəvətlər. Aktiv
üzvlük istifadəçi başına bir (`uq_dealer_operators_one_salon`), açıq dəvət salon+nömrə başına bir.
`cars.created_by_user_id`, `inquiry_messages.sent_by_user_id` — komandada kim yaratdı / kim yazdı.
Bax [`flows/dealer-team/FLOW.md`](./flows/dealer-team/FLOW.md).

### `inquiries` — salon sahələri (V118, 2026-11-05)
`dealer_status` VARCHAR(20) default `NEW` (NEW/CONTACTED/NEGOTIATING/SOLD/CLOSED), `dealer_note` ≤ 2000,
`dealer_status_changed_at`; indeks `dealer_status`. Yalnız salona görünür.

### `dealer_reply_templates` (V118)
`id`, `dealer_id` FK→dealers CASCADE, `title` ≤ 60, `body` ≤ 1000, `sort_order`, `created_at`, `updated_at`; salon başına ≤ 20.

### `listing_import_previews` (V117)
`token` UUID PK, `user_id` FK→users CASCADE, `rows_json` JSONB, `created_at`, `committed_at`, `result_json` JSONB — toplu idxalın yoxlanmış sətirləri (30 dəq).

### `listing_daily_stats` (V115, 2026-11-05)
`car_id` FK→cars CASCADE, `day` DATE (Asia/Baku günü), `views`, `phone_reveals` INT; PK `(car_id, day)`,
indeks `day`. Dilerin analitikası üçün — bax [`flows/dealer-analytics/FLOW.md`](./flows/dealer-analytics/FLOW.md).
Sevimli və sorğu burada saxlanmır (öz cədvəllərindən sayılır).

---

## 9. Content (CMS)

*(Biznes məntiqi: [`CONTENT.md`](./CONTENT.md))*

### `content_pages`
`id` PK, `page_id` VARCHAR(50), `locale` VARCHAR(5), `status` default `DRAFT` (CHECK:
`DRAFT`/`PUBLISHED`), `content_json` JSONB not null, `created_at`, `updated_at`,
`published_at`, `updated_by` FK→users. Unikal `(page_id, locale)`.

### `content_page_revisions`
`id` PK, `content_page_id` FK→content_pages CASCADE, `content_json` JSONB not null,
`revision_note`, `created_at`, `created_by` FK→users. Son 20-si saxlanılır (kod-səviyyəli limit,
DB-də sərt limit yoxdur).

### `platform_settings`
`key` PK (VARCHAR(100)), `value` VARCHAR(1000) not null, `description`, `updated_at`,
`updated_by` FK→users. Yalnız ictimai əlaqə məlumatı + `content.seed.applied_hash`
bookkeeping sətri üçün istifadə olunur (bax `CONTENT.md` §2).

---

## 10. AI

*(Biznes məntiqi: [`AI.md`](./AI.md), moderasiya pipeline-ının istifadə etdiyi ayarlar üçün
[`LISTINGS.md`](./LISTINGS.md) §4)*

### `ai_settings` — key-value konfiqurasiya
`key` PK, `value` VARCHAR(500) not null, `description`, `updated_at`, `updated_by` FK→users.
Məs. `ai_moderation_enabled`, `moderation_auto_publish_trusted`, `openai_fallback_enabled`,
`gemini_model` açarları buradan oxunur (`LISTINGS.md` §4-də istinad edilib).

### `ai_billing_accounts` — AI provayder hesab statusu
`provider` PK (VARCHAR(40)), `display_name`, `status` default `UNKNOWN` (CHECK:
`ACTIVE`/`PAST_DUE`/`DISABLED`/`UNKNOWN`), `last_payment_at`, `next_payment_at`,
`billing_portal_url`, `notes`, `updated_at`, `updated_by` FK→users.

### `ai_usage_log` — token/xərc izləməsi
`id` PK, `service`, `feature` VARCHAR(50) not null, `user_id` FK→users SET NULL, `tokens_used`
INT, `cost_usd` NUMERIC(10,6), `success` BOOLEAN default `true`, `created_at`.

---

## 11. Vehicle Catalog

*(Biznes məntiqi: [`VEHICLE_CATALOG.md`](./VEHICLE_CATALOG.md))*

Bu 7 cədvəl JSON fayllardan DB-yə köçürülmüş kataloq strukturunu təşkil edir — hər birində
`legacy_source_id` (mənbə sistemin öz ID-si, unikal) idempotent re-import üçün saxlanılır.

| Cədvəl | Əsas sütunlar | Relasiya |
|---|---|---|
| `vehicle_makes` | `name`, `slug`, `logo_url`, `ad_count`, `popular`, `sort_order` | Kök səviyyə |
| `vehicle_model_groups` | `make_id`, `name` | → `vehicle_makes` CASCADE |
| `vehicle_models` | `make_id`, `model_group_id` (nullable), `name` | → `vehicle_makes` CASCADE, → `vehicle_model_groups` SET NULL |
| `vehicle_generations` | `model_id`, `name`, `years_label`, `year_from`/`year_to`, `photo_url`/`thumbnail_url` | → `vehicle_models` CASCADE |
| `vehicle_categories` | `name`, `icon_url` | Kök səviyyə (ban növləri) |
| `vehicle_modifications` | `generation_id`, `category_id` (nullable), `option_name`, `fuel_type_option_id`/`gear_option_id`/`transmission_option_id`, `engine_capacity_liters`, `power_hp`, `seats`, `doors` | → `vehicle_generations` CASCADE, → `vehicle_categories`/`vehicle_reference_options` SET NULL |
| `vehicle_reference_options` | `option_type` (CHECK: `TRANSMISSION`/`GEAR`/`MARKET`/`EXTRA`/`SEAT_OPTION`/`FUEL_TYPE`/`COLOR`), `name`, `hex`, `dependent_fields` JSONB, `sort_order` | Kök səviyyə, `vehicle_modifications`-dan 3 fərqli sütunla istinad edilir |

**Diqqət:** `cars.generation_id`/`modification_id`/`market_id` bu cədvəllərə **real DB FK-sı ilə
bağlı DEYİL** — sadəcə string ID saxlanılır (tətbiq-səviyyəli "soft link"). Kataloq JSON-dan DB-yə
köçürülsə də, elan-kataloq əlaqəsi hələ tam relational deyil.

---

## 12. Location

### `cities`
`id` PK, `name_az`/`name_en`/`name_ru` VARCHAR(100) not null, `slug` **unikal**, `sort_order`,
`is_active` default `true`. `LISTINGS.md` §10-dakı `location` filtri ilə əlaqəli (LIKE-based,
real FK deyil — `cars.location` sərbəst mətn sahəsidir, `cities.id`-yə bağlı deyil).

---

## 13. Tam ER-relasiya xülasəsi

```
users (mərkəz)
 ├─1:1─ admin_profiles ──N:1── admin_roles ──N:N (admin_role_permissions)── admin_permissions
 ├─1:1─ dealers
 │        ├─1:N─ cars
 │        ├─1:N─ importer_applications
 │        ├─1:N─ dealer_verification_requests (legacy)
 │        ├─1:N─ dealer_brand_authorizations
 │        └─1:1─ dealer_overrides (passiv)
 ├─1:N─ cars (owner_id, fərdi satıcı)
 │        ├─1:N─ car_media
 │        ├─1:N─ ai_moderation_events
 │        ├─1:N─ favorites
 │        ├─1:N─ inquiries ──1:N── inquiry_messages
 │        └─1:N─ listing_reports
 ├─1:N─ favorites
 ├─1:N─ inquiries (buyer_id)
 ├─1:N─ listing_reports (reporter_id)
 ├─1:N─ notifications
 ├─1:N─ refresh_tokens, password_reset_tokens
 └─N:1─ (updated_by/reviewed_by/set_by) → content_pages, content_page_revisions,
         platform_settings, ai_settings, ai_billing_accounts, ai_usage_log,
         dealer_brand_authorizations, dealer_overrides, dealer_verification_requests,
         dealers.verified_by, importer_applications.reviewed_by

vehicle_makes ──1:N── vehicle_model_groups ──1:N── vehicle_models ──1:N── vehicle_generations ──1:N── vehicle_modifications ──N:1── vehicle_categories
                                                                                                              └──N:1── vehicle_reference_options (×3: fuel/gear/transmission)

content_pages ──1:N── content_page_revisions
otp_codes — asılı deyil (telefon-based, FK yoxdur)
cities — asılı deyil (referans siyahısı)
```

---

*Bu sənəd sxemi (struktur) sənədləşdirir. Hər cədvəlin "niyə"si və biznes qaydaları öz flow
sənədindədir (yuxarıdakı keçidlər). Sxem dəyişəndə (yeni miqrasiya) bu sənəd EYNİ dəyişiklikdə
yenilənməlidir — bax memory `feedback-docs-code-sync` və `docs/MASTER.md` standing qaydası.*
