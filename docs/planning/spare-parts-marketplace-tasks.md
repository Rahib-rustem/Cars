# Ehtiyat hissələri mağazası — Task/Subtask bölgüsü

> **Status:** implementasiya-hazır tapşırıq bölgüsü (kod yazılmayıb).
> **Tarix:** 2026-09-29
> **Branch:** `research/spare-parts-marketplace`
> **Mənbə sənədlər:** [`spare-parts-marketplace.md`](./spare-parts-marketplace.md) (rəqib
> araşdırması, data modeli, forma dizaynı, admin tələbləri, mərhələli plan — bu sənəd onun
> üzərində qurulur, təkrarlamır) və
> [`multi-business-account-architecture-2026-09-28.md`](../research/multi-business-account-architecture-2026-09-28.md)
> (branch `research/account-architecture` — `*Operator` join-cədvəl pattern-i və sessiyanın
> heç vaxt aktiv biznes kontekstini daşımaması qərarı buradan miras alınır, təkrar
> araşdırılmır).

## Necə oxumaq

- **Faza (Epic) → Task → Subtask.** Hər Task ≈ bir PR-lık həcmdir (bir reviewer bir
  oturuşda baxa bilər). Subtask-lar Task daxilindəki konkret addımlardır.
- Hər Task üçün: məqsəd (1 sətir), konkret qəbul meyarları (sahə/endpoint/ekran/state
  səviyyəsində), toxunduğu stack qatı, avtomatlaşdırılmış test tələbi.
- Faza nömrələri mənbə sənədin §6-dakı Faza 1/2/3 bölgüsü ilə **eynidir** — burada sadəcə
  hər Faza-nın daxili tapşırıqlara açılışıdır.
- Kod yazılmır, faylı redaktə etmək lazım deyil — bu, gələcək icra sessiyası üçün
  "sual yaranmasın" səviyyəsində referansdır.

---

## Fərziyyələr — §7-dəki hər açıq sual üçün seçilmiş defolt

Mənbə sənədin §7-də **1 və 2 nömrəli suallar artıq həll edilib**
(`multi-business-account-architecture-2026-09-28.md`-ə istinadla: `SELLER_PART` rolu
yaradılmır, `Store` `Dealer`-dən tam asılı deyil, eyni istifadəçi hər ikisinə sahib ola
bilər, sessiya heç vaxt aktiv workspace daşımır). Aşağıda **qalan 5 açıq sual (§7.3–§7.7)**
üçün seçilmiş defolt və səbəbi var — hər biri aşağıdakı tapşırıqlarda konkret qəbul
meyarına çevrilib. Sahib review zamanı istənilənini override edə bilər, bölgü buna görə
bloklanmayıb.

| # | Sual (§7) | Seçilmiş defolt | Səbəb |
|---|---|---|---|
| §7.3 | Ödəniş modeli | **Pulsuz** (mövcud diler axını kimi), Faza 1-də limit/monetizasiya YOX. Anti-abuse üçün yalnız "1 istifadəçi = 1 aktiv mağaza" tətbiq-səviyyəli məhdudiyyəti (aşağıya bax) | `BUSINESS_FLOW.md`-dəki "Pulsuzdur" prinsipi ilə paritet — yeni vertikalı fərqli qaydalarla başlatmaq artıq mövcud olan istifadəçi gözləntisini pozar; monetizasiya ayrıca, gələcək məhsul qərarı kimi Faza 3-ün sonuna qeyd olunub (bax Faza 3, Task 3.6), blok deyil |
| §7.4 | Kateqoriya mənbəyi (`PartCategory` vs `store_type`) | Mənbə sənədin öz təklifi **təsdiqlənir**: ikisi ayrı qalır — `PartCategory` = məhsul taksonomiyası (iyerarxik), `store_type` = mağazanın öz tipi (enum, tək sahə) | Sənədin §2.2/§3.1-də artıq əsaslandırılıb, ayırma real fərqli sualları cavablandırır (nə satır / necə bir biznesdir) — sadələşdirmə dəyər qatmır |
| §7.5 | Media limitləri (konkret ədədlər) | Yeni, **tamamilə ayrı** `PartListingMediaLimits.java` sinfi (avtomobil elanı `ListingMediaLimits`-ə TOXUNULMUR): min 1 şəkil, maks 8 şəkil, video Faza 1-də YOX, min kənar 480px, maks kənar 10 000px, maks fayl ölçüsü 8 MB/şəkil | `never-touch-listing-media-validation` qaydası — hətta `LOGO`/`COVER` kimi eyni faylda əlavə sabitlər presedenti olsa da, fərqli domen (hissə fotosu) üçün ayrı sinif sıfır-risk seçimdir; ədədlər avtomobil elanından yüngül saxlanılıb, çünki hissə şəkli çox vaxt tək məhsul fotosudur (RockAuto/Emex referansı, §1.4/§1.6) |
| §7.6 | RFQ-nun görünürlüyü | **İkili defolt**: açıq `PartRequest` siyahısı BÜTÜN aktiv mağazalara görünür (heç kim kənarda qalmır), amma **push/in-app bildiriş** yalnız `category_id` (və varsa `city`) uyğun gələn mağazalara göndərilir | Emex.ru-nun şəhər-hədəfləməsi ilə Exist.ru-nun "hamı görə bilər" açıqlığını birləşdirir — bildiriş-spam-ı önləyir, amma kateqoriyasını səhv seçmiş alıcının sorğusu hələ də tapıla bilər (açıq siyahıda) |
| §7.7 | "Mağaza" tab-ının giriş nöqtəsi | **Hər ikisi**: `/magazalar` müstəqil, SEO-lu bölmə kimi qalır (`/avtosalonlar` konvensiyasına paralel) VƏ mövcud Avto xidmətlər hub-undakı passiv "Mağaza" tab-ı (`AutoServicesBanner.tsx`, hazırda `Tezliklə` etiketli) aktivləşib bu səhifəyə link olur | Bu, ya/ya-da sualı deyil — hub artıq marketinq girişi kimi mövcuddur (`SHOWROOM_JOIN_FLOW.md`), silmək resurs itkisidir; `/magazalar` isə SEO/bookmark üçün lazımdır (`user-seo-priority` qaydası) |

### Əlavə fərziyyələr (mənbə sənəddə sual kimi yazılmasa da, tapşırıq dəqiqliyi üçün seçildi)

| Mövzu | Defolt | Səbəb |
|---|---|---|
| **Store status state machine** (mənbə sənəd §2.2/§3.2-dəki `DRAFT→PENDING_REVIEW→ACTIVE` təklifini DƏYİŞİR) | `Store` cədvəli yalnız admin təsdiqindən SONRA yaranır (birbaşa `ACTIVE`), profil hər zaman redaktə oluna bilər. Müraciətin öz statusu (`StoreApplication.status`: `PENDING/APPROVED/REJECTED`) ayrı cədvəldə saxlanılır | V89 miqrasiyası (`V89__salon_single_stage_activate.sql`) artıq Dealer axınını İKİ-mərhələdən (təsdiq → sonra "Aktivləşdir") BİR-mərhələyə keçirib ("admin təsdiqi = dərhal canlı"). Mənbə sənədin təklifi bu geriyə addımı təkrarlayardı — köhnəlmiş pattern-i kopyalamamaq üçün düzəldildi |
| **1 istifadəçi = 1 aktiv mağaza (Faza 1)** | `StoreApplication` yaradılanda: istifadəçinin artıq `StoreOperator(role=OWNER, status=ACTIVE)` qeydi varsa, yeni müraciət rədd edilir (tətbiq-səviyyəli, sxem-səviyyəli deyil) | account-architecture sənədinin §6.1 açıq sualına (limitsiz/məhdud) konkret cavab — Dealer-in "1 hesab = 1 diler" qaydası ilə paritet saxlayır, gələcəkdə asanlıqla aradan qaldırılan yumşaq limitdir |
| **`PartListing.category_id`** (mənbə sənədin sxemində YOX idi) | `PartListing`-ə birbaşa, MƏCBURİ `category_id` FK əlavə olunur — `part_id` (sərbəst hissə üçün) `NULL` olsa belə kateqoriya həmişə var | Mənbə sənəddə kateqoriya yalnız `Part` üzərindən gəlirdi, amma `PartListing.part_id` nullable-dır ("sərbəst hissə") — bu halda kateqoriya filteri işləməzdi. MVP-nin əsas tələbi olan "kateqoriya + marka/model/il" axtarışı bunsuz mümkün deyil |
| **Mobil Faza 1/2 bölgüsü** | Faza 1 mobil: yalnız **oxu-yönümlü** `/magazalar` analoqu (mağaza kataloqu + detal, `dealer_directory`/`dealer_detail` pattern-inin klonu). Mağaza müraciəti forması + satıcı dashboard-u (elan yarat/idarə et) mobildə **Faza 2**-yə saxlanılır | Mobil app-da `dealer/`, `business/`, `dashboard/`, `salon/`, `listings/` feature-ləri artıq TAM mövcuddur (bax repo skanı aşağıda) — texniki maneə yoxdur, amma iş yükünü Faza 1-də minimuma endirmək üçün alıcı-tərəfi əvvəlcə, satıcı-tərəfi bir faza sonra veriləcək (eyni prinsip mənbə sənədin özündə RFQ üçün istifadə olunub — §6 Faza 1) |
| **Admin icazə açarları** | `stores.read/create/update/delete`, `part_listings.read/moderate`, `part_categories.manage`, `part_requests.read` — mövcud `module.action` konvensiyası (`V7__admin_permissions.sql`) təkrarlanır | Yeni konvensiya icad etməyə ehtiyac yoxdur |
| **Miqrasiya nömrələnməsi** | Bu sənəd yazılanda son miqrasiya `V93__search_pg_trgm.sql`-dır — aşağıdakı tapşırıqlar `V94`-dən başlayaraq nömrələnib. İcraya başlamazdan əvvəl `ls backend/src/main/resources/db/migration \| sort -V \| tail` ilə **yenidən yoxlanmalı** və irəliləmişsə ardıcıllıqla sürüşdürülməlidir | `dev` bu branch açılandan bəri irəliləmiş ola bilər — nömrə konflikti Flyway-i sındırar |

**Account-architecture sənədinin öz §6 açıq suallarından bu bölgüyə birbaşa təsir edən
2-si üçün də (yalnız bu vertikalın tapşırıqlarını dəqiqləşdirmək üçün, həmin sənədi
dəyişmədən) defolt seçildi:** workspace-switcher UI-si mövcud `DashboardShell.tsx`
header-inə inteqrasiya olunur (ayrıca "hesab seçimi" səhifəsi yox — daha az novigasiya
addımı); admin panelində istifadəçinin bütün biznes profillərini görmək Faza 2-yə
saxlanılır (Faza 1-də blok deyil, `AdminUsersView`-a kiçik əlavə kimi).

---

## Faza 1 — MVP

### DB / Miqrasiya

**Task 1.1 — `Store`, `StoreOperator`, `StoreApplication` cədvəlləri**
Məqsəd: mağaza sahibliyi və müraciət axınının verilənlər bazası təməlini qurmaq.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V94__spare_parts_stores.sql`: cədvəl `stores` —
  `id BIGSERIAL PK`, `owner_user_id BIGINT NOT NULL REFERENCES users(id)`,
  `name VARCHAR(200) NOT NULL`, `slug VARCHAR(220) NOT NULL UNIQUE`,
  `description VARCHAR(4000)`, `logo_url VARCHAR(500)`,
  `cover_photo_urls JSONB NOT NULL DEFAULT '[]'`, `city VARCHAR(120)`,
  `address VARCHAR(300)`, `phone VARCHAR(30)`, `whatsapp VARCHAR(30)`,
  `email VARCHAR(200)`, `working_hours TEXT`,
  `store_type VARCHAR(30) NOT NULL` (`RETAIL|SERVICE_CENTER|USED_PARTS|OFFICIAL_REPRESENTATIVE|WHOLESALE`),
  `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'` (`ACTIVE|SUSPENDED|ARCHIVED`),
  `verified BOOLEAN NOT NULL DEFAULT false`, `created_at`, `updated_at`.
  İndekslər: `idx_stores_owner_user_id`, unique `slug`, `idx_stores_store_type`,
  `idx_stores_status`, `idx_stores_city`.
- `V95__spare_parts_store_operators.sql`: cədvəl `store_operators` —
  `id BIGSERIAL PK`, `store_id BIGINT NOT NULL REFERENCES stores(id) ON DELETE CASCADE`,
  `user_id BIGINT NOT NULL REFERENCES users(id)`,
  `role VARCHAR(20) NOT NULL` (`OWNER|MANAGER|STAFF`),
  `status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'` (`ACTIVE|INVITED|REVOKED`),
  `invited_by BIGINT REFERENCES users(id)`, `invite_token VARCHAR(100) UNIQUE`,
  `invited_at TIMESTAMP`, `invite_expires_at TIMESTAMP`, `accepted_at TIMESTAMP`,
  `created_at`, `updated_at`. Unique `(store_id, user_id)`. İndeks `idx_store_operators_user_id`
  (workspace siyahısı sorğusu üçün), `idx_store_operators_store_id`.
  Faza 1-də yalnız `role='OWNER'` sətirləri yazılır (`invite_*` sahələri Faza 2-yə qədər NULL qalır,
  amma sxem indi qurulur ki, Faza 2-də yeni miqrasiya lazım olmasın).
- `V96__spare_parts_store_applications.sql`: cədvəl `store_applications` —
  `id BIGSERIAL PK`, `applicant_user_id BIGINT NOT NULL REFERENCES users(id)`,
  `store_name VARCHAR(200) NOT NULL`, `store_type VARCHAR(30) NOT NULL`,
  `applicant_name VARCHAR(150) NOT NULL`, `phone VARCHAR(30) NOT NULL`,
  `voen VARCHAR(20)`, `city VARCHAR(120)`, `address VARCHAR(300)`,
  `whatsapp VARCHAR(30)`, `logo_url VARCHAR(500)`, `cover_photo_url VARCHAR(500)`,
  `description VARCHAR(500)`, `status VARCHAR(20) NOT NULL DEFAULT 'PENDING'`
  (`PENDING|APPROVED|REJECTED`), `rejection_reason VARCHAR(500)`,
  `reviewed_by BIGINT REFERENCES users(id)`, `reviewed_at TIMESTAMP`,
  `created_at`, `updated_at`. Partial unique index:
  `CREATE UNIQUE INDEX idx_store_app_one_pending ON store_applications(applicant_user_id) WHERE status = 'PENDING'`
  (mənbə sənəd §3.1-dəki "dublikat yoxlanışı (canlı + PENDING)" tələbini DB səviyyəsində qoruyur).
  Cədvəl `store_application_categories (application_id BIGINT REFERENCES store_applications(id) ON DELETE CASCADE, category_id BIGINT NOT NULL)` — çoxseçimli kateqoriya sahəsi üçün (§3.1).
Test: miqrasiyaların `flyway:migrate` ilə təmiz DB-də xətasız keçməsi (backend-in mövcud
Flyway test suite-i, məs. `FlywayMigrationTest` presedenti varsa ona əlavə olunur; yoxdursa
`@SpringBootTest` context-load testi kifayətdir — mövcud konvensiya yoxlanılmalı).

**Task 1.2 — `PartCategory` cədvəli və toxum (seed) data**
Məqsəd: iyerarxik hissə kateqoriyası taksonomiyasını yaratmaq və ilkin siyahı ilə doldurmaq.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V97__spare_parts_categories.sql`: cədvəl `part_categories` —
  `id BIGSERIAL PK`, `parent_id BIGINT REFERENCES part_categories(id)`,
  `name_az VARCHAR(150) NOT NULL`, `name_en VARCHAR(150)`, `name_ru VARCHAR(150)`,
  `slug VARCHAR(170) NOT NULL UNIQUE`, `icon VARCHAR(60)`,
  `sort_order INTEGER NOT NULL DEFAULT 0`, `active BOOLEAN NOT NULL DEFAULT true`,
  `created_at`, `updated_at`. İndeks `idx_part_categories_parent_id`.
- Eyni miqrasiyada (və ya `V97b`) turbo.az-ın alt-kateqoriya siyahısından (mənbə sənəd
  §1.1) uyğunlaşdırılmış ilkin sətirlər: Aksesuarlar, Audio/video texnika, Avtokosmetika
  və avtokimya, Ehtiyat hissələr (bu, əsas parent — altında Mühərrik, Transmissiya,
  Əyləc sistemi, Asma, Elektrik, Kuzov kimi alt-kateqoriyalar — RockAuto/PartsGeek
  naviqasiyasından uyğunlaşdırılıb, §1.4), GPS naviqatorlar, Qeydiyyat nişanları,
  Siqnalizasiyalar, Videoqeydiyyatçılar, Şinlər/disklər/təkərlər.
Test: seed sətirlərinin sayı və `slug` uniqueness-i üzərində sadə inteqrasiya testi.

**Task 1.3 — `Part`, `PartListing`, `PartFitment` cədvəlləri**
Məqsəd: konkret satılan hissə elanları və avtomobil uyğunluğu üçün sxem.
Stack: Backend (Flyway).
Qəbul meyarları:
- `V98__spare_parts_parts.sql`: cədvəl `parts` — `id BIGSERIAL PK`,
  `category_id BIGINT NOT NULL REFERENCES part_categories(id)`,
  `name VARCHAR(200) NOT NULL`, `oem_number VARCHAR(80)`, `brand VARCHAR(120)`,
  `description VARCHAR(2000)`, `created_at`, `updated_at`.
  İndekslər: `idx_parts_oem_number`, `idx_parts_category_id`.
- `V99__spare_parts_part_listings.sql`: cədvəl `part_listings` — `id BIGSERIAL PK`,
  `store_id BIGINT NOT NULL REFERENCES stores(id) ON DELETE CASCADE`,
  `part_id BIGINT REFERENCES parts(id)` (nullable — sərbəst hissə),
  `category_id BIGINT NOT NULL REFERENCES part_categories(id)` (**əlavə edilib**, bax
  "Əlavə fərziyyələr" cədvəli — `part_id` boş olsa belə axtarış işləsin deyə),
  `created_by_user_id BIGINT NOT NULL REFERENCES users(id)`,
  `title VARCHAR(200) NOT NULL`, `description VARCHAR(4000)`,
  `condition VARCHAR(20) NOT NULL` (`NEW|USED|REFURBISHED`),
  `price NUMERIC(12,2) NOT NULL`, `price_currency VARCHAR(3) NOT NULL DEFAULT 'AZN'`,
  `quantity_available INTEGER NOT NULL DEFAULT 1`,
  `photos JSONB NOT NULL DEFAULT '[]'`, `oem_number VARCHAR(80)`,
  `status VARCHAR(20) NOT NULL DEFAULT 'PENDING_REVIEW'`
  (`PENDING_REVIEW|ACTIVE|REJECTED|ARCHIVED|SOLD_OUT`), `rejection_reason VARCHAR(500)`,
  `view_count INTEGER NOT NULL DEFAULT 0`, `bumped_at TIMESTAMP`,
  `created_at`, `updated_at`. İndekslər: `idx_part_listings_store_id`,
  `idx_part_listings_status`, `idx_part_listings_category_id`,
  `idx_part_listings_oem_number`.
- `V100__spare_parts_part_fitments.sql`: cədvəl `part_fitments` — `id BIGSERIAL PK`,
  `part_listing_id BIGINT NOT NULL REFERENCES part_listings(id) ON DELETE CASCADE`,
  `make VARCHAR(80) NOT NULL`, `model VARCHAR(80) NOT NULL`,
  `generation_id VARCHAR(50)`, `year_from INTEGER`, `year_to INTEGER`, `created_at`.
  İndekslər: `idx_part_fitments_listing_id`, `idx_part_fitments_make_model`.
Test: FK cascade davranışı (`store` silinəndə `part_listings` silinir) üzərində inteqrasiya
testi.

**Task 1.4 — Admin icazə açarlarının toxumu**
Məqsəd: yeni modullar üçün `module.action` icazələrini mövcud konvensiyaya uyğun əlavə etmək.
Stack: Backend (Flyway).
Qəbul meyarları: `V101__spare_parts_admin_permissions.sql` — `admin_permissions` cədvəlinə
`stores.read`, `stores.create`, `stores.update`, `stores.delete`, `part_listings.read`,
`part_listings.moderate`, `part_categories.manage`, `part_requests.read` sətirləri (təsvirlə
birlikdə, `V7`/`V8` formatını təkrarlayaraq); mövcud `SUPER_ADMIN`/`MODERATOR` rollarına
uyğun defolt təyinat (`V7`-dəki `WHERE perm_key IN (...)` pattern-i).
Test: yeni açarların `admin_permissions` cədvəlində mövcudluğu üzərində sadə sorğu testi.

### Backend (Spring)

**Task 1.5 — `Store` domeni: entity, repository, ownership-check servisi**
Məqsəd: `Store`/`StoreOperator` üçün əsas domain qatını qurmaq, account-architecture-un
sahiblik-yoxlama pattern-ini tətbiq etmək.
Stack: Backend.
Qəbul meyarları:
- `com.cars.store.Store` (JPA entity, Task 1.1 sxeminə uyğun, `Dealer.java` ilə eyni
  annotasiya konvensiyası: `@JdbcTypeCode(SqlTypes.JSON)` cover photos üçün).
- `com.cars.store.StoreOperator`, `StoreType`, `StoreStatus`, `StoreOperatorRole`,
  `StoreOperatorStatus` enum-ları.
- `StoreRepository` (`findBySlug`, `findByOwnerUserId`), `StoreOperatorRepository`
  (`existsByUserIdAndStoreIdAndStatus`, `findByUserIdAndStatus` — "mənim workspace-lərim"
  sorğusu üçün).
- `StoreOwnershipService.assertOperator(Long userId, Long storeId, Set<StoreOperatorRole> allowedRoles)`
  — account-architecture §3.3-dəki `existsByUserIdAndStoreId` pattern-inin birbaşa tətbiqi;
  403 `AccessDeniedException` atır. Bütün sonrakı seller-facing endpoint-lər bunu çağırır.
- `GET /api/me/workspaces` endpoint-inə `STORE` girişlərinin əlavə edilməsi (əgər `/me/workspaces`
  hələ yoxdursa, bu tapşırıq onu da yaradır — account-architecture sənədinin §3.4-dəki
  konseptini ilk dəfə burada implementasiya edir, çünki Store bu paternin ilk real
  istehlakçısıdır): cavab `[{type: "STORE", id, name, role}, ...]`.
Test: `StoreOwnershipServiceTest` (OWNER/MANAGER/STAFF icazəli, kənar istifadəçi 403),
`StoreOperatorRepositoryTest` (unique `(store_id,user_id)` pozuntusu).

**Task 1.6 — Mağaza müraciəti axını (`StoreApplication`)**
Məqsəd: `BusinessApplicationService` pattern-inin mağaza üçün təkrarı.
Stack: Backend.
Qəbul meyarları:
- `StoreApplicationService`: `submit(userId, request)` — aktiv `PENDING` müraciət varsa və ya
  istifadəçinin artıq `StoreOperator(OWNER, ACTIVE)` qeydi varsa rədd edir (409,
  `STORE_APPLICATION_ALREADY_PENDING` / `USER_ALREADY_OWNS_STORE` kodları ilə — bax
  "Əlavə fərziyyələr").
- `approve(applicationId, adminId)`: `StoreApplication.status=APPROVED` →
  **birbaşa** `Store(status=ACTIVE)` yaradır (bax "Store status" fərziyyəsi — READY/DRAFT
  aralıq statusu YOXDUR) → `StoreOperator(role=OWNER, status=ACTIVE, user_id=applicant)`
  yaradır → `storeApplicationApproved` bildirişi göndərir.
- `reject(applicationId, adminId, reason)`: min 10 simvol səbəb məcburidir (mənbə sənəd
  §3.2 presedenti), `storeApplicationRejected` bildirişi.
- Endpoint-lər: `POST /api/store-applications` (seller-facing, auth tələb edir),
  `GET /api/store-applications/me` (öz müraciətinin statusu),
  `GET /api/admin/store-applications?status=` (admin, `stores.read` icazəsi),
  `POST /api/admin/store-applications/{id}/approve` (`stores.create`),
  `POST /api/admin/store-applications/{id}/reject` (`stores.create`).
- Validasiya: `store_name` 2–200 simvol, `store_type` enum-dan, `applicant_name` 2–150,
  `phone` mövcud AZ-telefon validatoru (auth modulundakı ilə eyni), `voen` optional 10
  rəqəm, `description` maks 500, `categoryIds` minimum 1 element.
Test: `StoreApplicationServiceTest` (submit/approve/reject/dublikat rədd/limit rədd),
`StoreApplicationControllerTest` (MockMvc, hər endpoint üçün 200/400/403/409 halları),
`AdminStoreApplicationControllerTest` (icazəsiz admin → 403).

**Task 1.7 — `PartCategory` idarəetmə + ictimai oxu**
Məqsəd: kateqoriya CRUD-u (admin) və ictimai ağac oxuma (public/mobile üçün).
Stack: Backend.
Qəbul meyarları:
- `PartCategoryService` + `PartCategoryRepository` (`findByParentIdIsNullOrderBySortOrder`,
  `findByParentId`).
- `GET /api/part-categories` (ictimai, tam ağac, keşlənə bilər — `Cache-Control` mövcud
  `VehicleCatalogController` pattern-i ilə eyni).
- `POST/PUT/DELETE /api/admin/part-categories` (`part_categories.manage` icazəsi) —
  silmə yalnız uşaq kateqoriya və bağlı `Part` yoxdursa icazəlidir (409 əks halda).
Test: `PartCategoryServiceTest` (ağac quruluşu, silmə qadağası bağlılıq olanda),
`PartCategoryControllerTest`.

**Task 1.8 — `Part` / `PartListing` / `PartFitment` CRUD (satıcı-tərəfi)**
Məqsəd: mağaza operatorunun hissə elanı yaratması/redaktəsi.
Stack: Backend.
Qəbul meyarları:
- `PartListingService.create(storeId, userId, request)`: `StoreOwnershipService` ilə
  OWNER/MANAGER/STAFF yoxlanışı → `status=PENDING_REVIEW` ilə yaradır → ən azı 1 `PartFitment`
  qeydi məcburidir (many-to-many, mənbə sənəd §2.3) **və ya** `fitmentUniversal=true` bayrağı
  (bütün maşınlara uyğun hissələr üçün, məs. "universal akkumulyator kabeli" — bu, mənbə
  sənəddə nəzərdə tutulmayıb, amma fitment olmadan elan yaratmağın yeganə düzgün yoludur,
  buna görə əlavə edilib: `part_listings.fitment_universal BOOLEAN DEFAULT false` sütunu
  Task 1.3-ün miqrasiyasına daxil edilməlidir).
- `update`, `archive`, `markSoldOut` metodları — STAFF yalnız öz yaratdığı elanı redaktə
  edə bilər (`created_by_user_id` yoxlanışı, Faza 1-də əməli təsiri yoxdur çünki yalnız
  OWNER var, amma Faza 2 üçün indi qoyulur).
- Endpoint-lər: `POST /api/stores/{storeId}/part-listings`,
  `PUT /api/stores/{storeId}/part-listings/{id}`,
  `DELETE /api/stores/{storeId}/part-listings/{id}` (soft-archive),
  `GET /api/stores/{storeId}/part-listings` (öz mağazasının siyahısı, status filteri ilə).
- Validasiya: `title` 5–200, `price > 0`, `quantity_available >= 0`, `condition` enum-dan,
  `categoryId` mövcud olmalı, OEM nömrəsi sərbəst mətn (maks 80 simvol).
Test: `PartListingServiceTest` (yaratma/redaktə/icazə xətaları/fitment məcburiliyi),
`PartListingControllerTest`.

**Task 1.9 — Hissə fotosu media validasiyası**
Məqsəd: §7.5 defoltunu implementasiya etmək — avtomobil elanı validasiyasına TOXUNMADAN.
Stack: Backend.
Qəbul meyarları:
- Yeni fayl `com.cars.media.PartListingMediaLimits` (mövcud `ListingMediaLimits.java`-nın
  **kopyası deyil, tamamilə ayrı sinif**): `MIN_IMAGES=1`, `MAX_IMAGES=8`, `MAX_VIDEOS=0`,
  `MAX_IMAGE_BYTES=8*1024*1024`, `MIN_IMAGE_EDGE_PX=480`, `MAX_IMAGE_EDGE_PX=10_000`.
- Mövcud media upload/validasiya axınının (`MediaImageQualityProbe` və s.) bu limitlərlə
  parametrləşdirilə bilən şəkildə çağırılması — **mövcud avtomobil elanı kod yolu
  dəyişdirilmədən**, yeni bir overload/strategy əlavə olunur.
Test: `PartListingMediaLimitsTest` (sərhəd dəyərləri: 0 şəkil rədd, 9-cu şəkil rədd, 479px
kənar rədd), mövcud `ListingMediaLimits`-in TEST NƏTİCƏLƏRİNİN dəyişmədiyini təsdiqləyən
reqressiya testi (bu sinfin toxunulmadığını sübut etmək üçün).

**Task 1.10 — İctimai axtarış/filter endpoint-i**
Məqsəd: kateqoriya + marka/model/il + OEM nömrəsi ilə kaskad axtarış.
Stack: Backend.
Qəbul meyarları:
- `GET /api/part-listings/search?categoryId=&make=&model=&generationId=&year=&oemNumber=&storeId=&page=&size=`
  — yalnız `status=ACTIVE` elanlar, `PartFitment` join-u ilə marka/model/il filteri
  (`year BETWEEN year_from AND year_to` və ya `fitment_universal=true`).
- Cavab: səhifələnmiş `PartListingSummaryResponse[]` (id, title, price, currency, photos[0],
  storeId, storeName, storeSlug, condition, city).
- `GET /api/part-listings/{id}` — tam detal (`PartListingDetailResponse`: bütün sahələr +
  `fitments[]` + mağaza kartı sahələri).
Test: `PartListingSearchServiceTest` (hər filter kombinasiyası, boş nəticə, səhifələmə),
`PartListingControllerTest` (public görünürlük — `PENDING_REVIEW` elan axtarışda görünməməli).

**Task 1.11 — Admin moderasiya endpoint-ləri**
Məqsəd: hissə elanı moderasiya növbəsi backend-i.
Stack: Backend.
Qəbul meyarları:
- `GET /api/admin/part-listings?status=PENDING_REVIEW` (`part_listings.read`).
- `POST /api/admin/part-listings/{id}/approve` (`part_listings.moderate`) → `status=ACTIVE`.
- `POST /api/admin/part-listings/{id}/reject` (`part_listings.moderate`, səbəb məcburi
  min 10 simvol) → `status=REJECTED`, `partListingRejected` bildirişi satıcıya.
- `POST /api/admin/part-listings/bulk-archive` (id massivi) — toplu arxivləşdirmə (mənbə
  sənəd §5 cədvəlindəki "toplu arxivləşdir/sil" tələbi).
Test: `AdminPartListingControllerTest` (icazə matrisi, toplu əməliyyat sərhədləri).

### Admin panel (Vite)

**Task 1.12 — Mağaza müraciətləri növbəsi ekranı**
Məqsəd: `BusinessApplicationsView.tsx`-in mağaza analoqu.
Stack: Admin (Vite/React).
Qəbul meyarları: `apps/admin/src/modules/stores/views/StoreApplicationsView.tsx` —
siyahı (status filteri: Hamısı/Gözləyən/Təsdiqlənmiş/Rədd edilmiş), hər sətirdə
`StoreApplicationSummary` komponenti (`BusinessApplicationSummary.tsx` klonu — ad, tip,
müraciət edən, telefon, kateqoriyalar), Approve/Reject düymələri, reject üçün səbəb
modalı (min 10 simvol frontend validasiyası). Route `/stores/applications`, naviqasiya
menyusuna əlavə.
Test: `StoreApplicationsView.test.tsx` (`BusinessApplicationsView.test.tsx` strukturuna
paralel — render, approve/reject axını, boş state, xəta state).

**Task 1.13 — Mağazalar idarəetmə cədvəli**
Məqsəd: `DealersView.tsx`-in mağaza analoqu.
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/stores/views/StoresView.tsx` — cədvəl (ad, tip,
şəhər, status, əməliyyat sayı), axtarış (ad üzrə), status/tip filteri, sətir kliki →
redaktə modalı (ad, təsvir, əlaqə sahələri, `verified` bayrağı admin tərəfindən manual
təyin, `DealerVerificationRequest` presedentindən fərqli olaraq Faza 1-də sadə checkbox
— Faza 3-də tam trust-badge axını, bax Faza 3 Task 3.4). Route `/stores`.
Test: `StoresView.test.tsx`.

**Task 1.14 — Hissə elanı moderasiya növbəsi**
Məqsəd: `PENDING_REVIEW` elanların admin baxışı.
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/partListings/views/PartListingModerationView.tsx`
— mövcud `ModerationView.tsx` pattern-i (foto qalereya, başlıq/qiymət/OEM göstəricisi,
Approve/Reject + səbəb, checkbox ilə çoxlu seçim → toplu arxivləşdir). Route
`/part-listings/moderation`.
Test: `PartListingModerationView.test.tsx`.

**Task 1.15 — Hissə kateqoriyaları idarəsi**
Məqsəd: `PartCategory` ağac redaktoru.
Stack: Admin.
Qəbul meyarları: `apps/admin/src/modules/partCategories/views/PartCategoriesView.tsx` —
`VehicleCatalogView.tsx`-ə bənzər struktur, amma sadə 2-səviyyəli ağac (parent/child)
drag-yox, sadəcə əlavə et/redaktə et/deaktiv et (soft-delete, `active=false`), sıra
(`sort_order`) yuxarı/aşağı düymələri ilə dəyişdirilə bilər. Route `/part-categories`.
Test: `PartCategoriesView.test.tsx`.

### Seller/store müraciət forması (Public web — forma sahələri Task 1.6-nın frontend tərəfi)

**Task 1.16 — Avto xidmətlər hub-unda "Mağaza" giriş nöqtəsinin aktivləşdirilməsi**
Məqsəd: §7.7 defoltunun UI tərəfi.
Stack: Public web.
Qəbul meyarları: `AutoServicesBanner.tsx`-də "Mağaza" çipindən `Tezliklə` etiketi
götürülür, klik `/magazalar/muraciet` (müraciət forması) və ya birbaşa istifadəçi artıq
mağaza operatorudursa `/dashboard/store/{storeId}` səhifəsinə yönləndirir (workspace
seçimi ilə eyni məntiq). Servis/İcarə çipləri `Tezliklə` olaraq DƏYİŞMİR (bu tapşırığın
əhatəsi xaricindədir).
Test: `AutoServicesBanner.test.tsx`-ə yeni case-lər (Mağaza çipi aktiv, klik davranışı).

**Task 1.17 — Mağaza müraciəti forması**
Məqsəd: mənbə sənəd §3.1-dəki sahə siyahısının konkret form implementasiyası.
Stack: Public web.
Qəbul meyarları: `apps/public/src/modules/stores/views/StoreApplicationFormView.tsx`
(route `/magazalar/muraciet`, auth tələb edir — giriş etməyibsə login-ə yönləndirir,
qayıdış URL-i saxlanılır, mövcud dealer müraciəti axını ilə eyni pattern). Sahələr
(mənbə sənəd cədvəlindən birbaşa götürülüb):

| Sahə | Tip | Validasiya |
|---|---|---|
| `storeType` | select (5 seçim) | məcburi |
| `storeName` | mətn | məcburi, 2–200 simvol, canlı dublikat yoxlanışı (debounce API çağırışı) |
| `applicantName` | mətn | məcburi, hesabdan ön-doldurulur |
| `phone` | telefon | məcburi, read-only (hesabdan) |
| `voen` | mətn | optional, 10 rəqəm formatı |
| `categoryIds` | çoxseçimli checkbox/chip | məcburi, min 1 |
| `city` | select (mövcud şəhər siyahısı) | optional |
| `address` | mətn | optional |
| `whatsapp` | telefon | optional |
| `logoUrl` | fayl upload | optional, `PartListingMediaLimits`-dən AYRI, sadə loqo limiti (`MIN_LOGO_EDGE_PX` mövcud sabiti təkrar istifadə oluna bilər) |
| `coverPhotoUrl` | fayl upload | optional |
| `description` | textarea | optional, maks 500 |

Göndəriləndən sonra: statusu göstərən "Müraciətiniz göndərildi" ekranı, `GET /store-applications/me`
ilə status polling/refresh. Form layout: `feedback-form-layout-density` qaydasına uyğun —
sahələr cüt-cüt yan-yana (masaüstündə), tək sütuna yayılmır.
Test: `StoreApplicationFormView.test.tsx` (bütün validasiya halları, uğurlu submit,
dublikat müraciət xətası, server xətası göstərimi).

**Task 1.18 — Satıcı dashboard-u: hissə elanı yarat/idarə et**
Məqsəd: mağaza operatorunun öz elanlarını idarə etdiyi panel.
Stack: Public web.
Qəbul meyarları: `/dashboard/store/{storeId}/part-listings` (mövcud `DashboardShell.tsx`
içində, `businessProfileId`-lə URL-scoped, account-architecture §3.2 mexanizmi). Ekranlar:
- Siyahı görünüşü: status filteri (Hamısı/Gözləyən/Aktiv/Rədd/Arxiv/Bitib), hər sətirdə
  başlıq, qiymət, status badge, sürətli əməliyyatlar (redaktə/arxivləşdir/bitib elan et).
- Yaratma/redaktə formu: kateqoriya seçimi (Task 1.7 endpoint-i), başlıq, təsvir, vəziyyət
  (Yeni/İşlənmiş/Bərpa edilmiş), qiymət+valyuta, say, OEM nömrəsi, foto yükləmə (1–8,
  Task 1.9 limitləri), fitment əlavəetmə (marka→model→nəsil→il kaskadı,
  `VehicleCatalogService`-in mövcud frontend inteqrasiyası, `VehiclePickerSuggestions`
  komponentindən təkrar istifadə) VƏ YA "universal hissə" checkbox-u (Task 1.8-dəki
  `fitmentUniversal`).
- Mağaza profili redaktə tab-ı: ad, loqo, cover, ünvan, iş saatları, WhatsApp
  (`Store` sahələri, `DealerProfileUpdateRequest` formu ilə eyni struktur).
Test: `PartListingFormView.test.tsx`, `StoreDashboardView.test.tsx` — icazə testi
(başqa mağazanın URL-inə giriş cəhdi → 403 UI-da göstərilir, `StoreOwnershipService`
backend yoxlamasının frontend əks-effekti).

**Task 1.19 — `/magazalar` kataloq siyahısı və mağaza detal səhifəsi**
Məqsəd: `/avtosalonlar` konvensiyasının mağaza paraleli.
Stack: Public web.
Qəbul meyarları:
- `apps/public/src/modules/stores/views/StoresListView.tsx` (route `/magazalar`) —
  `DealersListView.tsx` klonu: mağaza kartları (`StoreCard.tsx`, `DealerCard.tsx` pattern-i
  — loqo/fallback baş hərf, ad, şəhər, tip badge, `verified` nişanı varsa), şəhər/tip/kateqoriya
  filteri, səhifələmə. SEO: `generateMetadata`, sitemap-ə daxil edilmə
  (`apps/public/src/app/sitemaps/`-ə `stores.xml` əlavəsi — `user-seo-priority` qaydası).
- `apps/public/src/modules/stores/views/StoreDetailView.tsx` (route `/magazalar/[slug]`) —
  `DealerDetailView.tsx` klonu: mağaza header (loqo, cover slider — `DealerCoverSlider.tsx`
  təkrar istifadə oluna bilər), əlaqə detalları (`DealerContactDetails.tsx` pattern-i),
  mağazanın aktiv elanlarının grid-i (`DealerListingGrid.tsx` analoqu →
  `StorePartListingGrid.tsx`), kateqoriya daxili filter.
Test: `StoresListView.test.tsx`, `StoreDetailView.test.tsx`, mövcud sitemap testlərinə
`stores.xml` case-i.

**Task 1.20 — Hissə elanı detal səhifəsi + axtarış/filter UI**
Məqsəd: alıcının hissəni tapıb baxa bildiyi son həlqə.
Stack: Public web.
Qəbul meyarları:
- `apps/public/src/modules/parts/views/PartListingDetailView.tsx`
  (route `/magazalar/[slug]/hisseler/[id]`) — foto qalereya, başlıq, qiymət, vəziyyət,
  OEM nömrəsi, uyğun maşınlar siyahısı (fitment-lərin oxunaqlı render-i: "Toyota Camry
  2015–2018"), mağaza mini-kart (linklə `/magazalar/[slug]`-a), Call/WhatsApp düymələri
  (mövcud `Car` elanı ilə eyni əlaqə pattern-i, `chat revival` deferred qaydasına görə
  on-platform mesajlaşma YOX).
- Axtarış/filter: `apps/public/src/modules/parts/views/PartsSearchView.tsx`
  (route `/hisseler` və ya mövcud `/search`-ə inteqrasiya) — kateqoriya ağacı (sol panel/
  accordion), marka→model→nəsil→il kaskad seçici (`VehiclePickerSuggestions` təkrar
  istifadəsi), OEM nömrəsi mətn axtarışı, nəticə grid-i (`PartListingSummaryResponse`).
Test: `PartListingDetailView.test.tsx`, `PartsSearchView.test.tsx` (filter kombinasiyaları,
boş nəticə empty-state, `EmptyState` komponenti təkrar istifadəsi).

### Mobile (Flutter)

**Task 1.21 — Mağaza kataloqu + detalı (yalnız oxu, alıcı-tərəfi)**
Məqsəd: `dealer_directory`/`dealer_detail` pattern-inin mağaza üçün klonu — mobil Faza 1
əhatəsi yalnız bunu daxil edir (bax "Mobil Faza 1/2 bölgüsü" fərziyyəsi).
Stack: Mobile.
Qəbul meyarları:
- `lib/src/features/store/data/store_remote_data_source.dart`,
  `store_repository_impl.dart` — `GET /api/stores`, `GET /api/stores/{slug}`,
  `GET /api/part-listings/search`, `GET /api/part-listings/{id}` endpoint-lərini çağırır
  (`dealer_remote_data_source.dart` strukturunun eyni forması).
- `lib/src/features/store/domain/store_summary.dart`, `store_page.dart` (Freezed/eyni
  model konvensiyası `dealer_summary.dart`/`dealer_page.dart` ilə).
- `lib/src/features/store/presentation/store_directory_screen.dart` (mövcud
  `dealer_directory_screen.dart` klonu — şəhər/tip filteri), `store_detail_screen.dart`
  (`dealer_detail_screen.dart` klonu — mağaza profili + aktiv elan grid-i),
  `part_listing_detail_screen.dart` (yeni, `PartListingDetailView` mobil qarşılığı).
- Router: mövcud `app/router`-ə `/magazalar`, `/magazalar/:slug`,
  `/magazalar/:slug/hisseler/:id` route-larının əlavəsi.
- Naviqasiya girişi: bottom nav/hamburger menyudakı Avto xidmətlər bölməsinə "Mağaza"
  girişi (mövcud `feature/mobile-home-catalog-merge` menyu strukturuna uyğun, son commit-lər
  bottom nav/menyunu yenidən dizayn edib — həmin strukturun içinə əlavə olunmalı, YENİ
  ayrı naviqasiya nümunəsi icad edilmir).
Test: `test/features/store/` altında widget testləri (`dealer_directory_screen_test.dart`,
`dealer_detail_screen_test.dart` strukturuna paralel) + repository/data-source unit testləri.

### Cross-cutting

**Task 1.22 — Bildiriş şablonları**
Məqsəd: yeni axının bildirişlərini mövcud `NotificationService` pattern-inə uyğun əlavə etmək.
Stack: Backend.
Qəbul meyarları: `storeApplicationApproved`, `storeApplicationRejected`,
`partListingApproved`, `partListingRejected` bildiriş metodları — hardcoded AZ mətn
(`notification-i18n-deferred` qaydasına uyğun, i18n refaktoru edilmir), mövcud
`importerApplicationApproved` və s. metodların yanına əlavə olunur, eyni imza forması
(`notify(userId, type, payload)`).
Test: `NotificationServiceTest`-ə yeni metodlar üçün case-lər (mətn məzmunu, hədəf
istifadəçi düzgünlüyü).

---

## Faza 2 — RFQ və çoxoperatorlu mağazalar

**Task 2.1 — `PartRequest`, `PartRequestOffer` miqrasiyaları**
Stack: Backend (Flyway). `V102__spare_parts_part_requests.sql`: `part_requests` —
`id`, `buyer_user_id FK`, `category_id FK NULL`, `make/model/generation_id/year NULL`,
`oem_number VARCHAR(80) NULL`, `description VARCHAR(1000) NOT NULL`,
`city VARCHAR(120) NULL` (§7.6 defoltu üçün — hədəfləmə sahəsi),
`status VARCHAR(20) DEFAULT 'OPEN'` (`OPEN|MATCHED|CLOSED`), `created_at`, `updated_at`.
`V103__spare_parts_part_request_offers.sql`: `part_request_offers` — `id`,
`part_request_id FK`, `store_id FK`, `part_listing_id FK NULL`, `price NUMERIC(12,2) NULL`,
`message VARCHAR(1000)`, `created_at`. Unique `(part_request_id, store_id)`.
Test: miqrasiya inteqrasiya testi.

**Task 2.2 — RFQ backend axını**
Stack: Backend. `PartRequestService.create/list/offer/close`. `POST /api/part-requests`
(buyer), `GET /api/part-requests?categoryId=&city=` (bütün aktiv mağazalara açıq siyahı —
§7.6 defoltunun "hamı görə bilər" hissəsi), `POST /api/part-requests/{id}/offers` (store
operator). Bildiriş hədəfləmə: `category_id` (və `city` uyğunsa) eyni olan aktiv mağaza
operatorlarına push (§7.6 defoltunun "targeted notification" hissəsi) —
`NotificationTargetResolver` yeni sinif, `StoreRepository.findByStatusAndCategoryAndCity`
sorğusu.
Test: `PartRequestServiceTest` (hədəfləmə məntiqi — kateqoriya/şəhər uyğun olmayan mağaza
bildiriş ALMIR, amma siyahıda GÖRÜNÜR), `PartRequestControllerTest`.

**Task 2.3 — Çox-operatorlu mağaza: dəvət axını**
Stack: Backend. `StoreOperatorService.invite(storeId, inviterUserId, phone, role)` —
yalnız OWNER dəvət göndərə bilər (MANAGER dəvət edə bilməz, mənbə sənəd §4). Telefon
nömrəsi ilə istifadəçi axtarışı (mövcud auth axtarışı ilə eyni), tapılmasa "istifadəçi
qeydiyyatdan keçməyib" xətası (mobil/web-də uyğun mesaj). Token-əsaslı dəvət, 7 gün
etibarlılıq (mənbə sənəd §4-də qeyd olunan müddət), `invite_token` unique. Qəbul:
`POST /api/store-invites/{token}/accept` → `StoreOperator.status=ACTIVE`,
`accepted_at=now()`. Rədd/ləğv: `POST /api/stores/{storeId}/operators/{id}/revoke`
(yalnız OWNER).
Test: `StoreOperatorServiceTest` (dəvət yaratma/qəbul/vaxtı keçmiş token/OWNER-yalnız
qadağası/MANAGER dəvət edə bilməməsi).

**Task 2.4 — Admin: RFQ monitorinqi**
Stack: Admin. `apps/admin/src/modules/partRequests/views/PartRequestsView.tsx` — açıq
sorğular siyahısı, hansı mağazaların cavab verdiyi, status filteri. Route `/part-requests`.
Test: `PartRequestsView.test.tsx`.

**Task 2.5 — Public web: RFQ göndər (alıcı) + cavabla (satıcı)**
Stack: Public web. Alıcı tərəfi: "Tapılmadı?" düyməsi axtarış boş nəticə verəndə
(`PartsSearchView`-in empty-state-inə əlavə, `EmptyState` komponenti + CTA) →
`PartRequestFormView.tsx` (kateqoriya/marka/model/il/OEM/təsvir/şəhər sahələri, hamısı
optional təsvirdən başqa). Satıcı tərəfi: `/dashboard/store/{storeId}/requests` —
gələn RFQ siyahısı, cavab forması (qiymət+mesaj, mövcud `PartListing`-dən seç və ya
sərbəst təklif).
Test: `PartRequestFormView.test.tsx`, `StoreRequestsView.test.tsx`.

**Task 2.6 — Public web: operator dəvət/idarəetmə UI-si**
Stack: Public web. `/dashboard/store/{storeId}/team` — operator siyahısı (rol, status),
"Dəvət et" formu (telefon+rol seçimi, yalnız OWNER görür), pending dəvətlərin ləğvi.
Workspace switcher-in `DashboardShell.tsx` header-inə inteqrasiyası da bu tapşırığa
daxildir (account-architecture §3.4, ilk real istehlakçı) — dropdown: `GET /me/workspaces`
nəticəsini göstərir, seçim yeni URL-ə naviqasiya edir.
Test: `StoreTeamView.test.tsx`, `WorkspaceSwitcher.test.tsx`.

**Task 2.7 — Mağaza analitikası**
Stack: Backend + Admin + Public web. Backend: `view_count` artımı (`PartListingDetailView`
açılanda), `GET /api/stores/{storeId}/analytics` (baxış sayı, RFQ cavab dərəcəsi, aktiv
elan sayı). Admin: mövcud `StatisticsView.tsx`-ə mağaza bölməsi əlavəsi. Public: satıcı
dashboard-unda sadə statistika kartları.
Test: `StoreAnalyticsServiceTest`, `StatisticsView.test.tsx` genişlənməsi.

**Task 2.8 — Mobil: mağaza müraciəti + satıcı dashboard-u paritetı**
Stack: Mobile. `business_application_screen.dart` pattern-i üzrə
`store_application_screen.dart`; `dashboard_screen.dart` + `managed_listings_screen.dart`
pattern-i üzrə mağaza operatoru üçün elan yaratma/idarəetmə ekranları
(`listing_form_screen.dart`-ın hissə-elanı versiyası). Bu, Faza 1-dəki mobil qərarın
("əvvəlcə yalnız oxu") ikinci mərhələsidir.
Test: `test/features/store/` altında əlavə widget testləri (forma validasiyası, submit
axını).

---

## Faza 3 — Fərqləndirici xüsusiyyətlər

**Task 3.1 — VIN-əsaslı axtarış**
Stack: Backend + Public web. Xarici VIN-decode inteqrasiyası tələb edir — ayrıca
qiymətləndirmə/vendor seçimi mənbə sənəddə qeyd olunub, bu tapşırıq YALNIZ inteqrasiya
nöqtəsini planlaşdırır (konkret vendor seçimi bu sənədin əhatəsindən kənardır, ayrıca
ADR/araşdırma tələb edir). Qəbul meyarı: `Car.vin` sahəsinin `PartListing` axtarışına necə
bağlanacağının dizaynı (VIN → marka/model/il decode → mövcud fitment axtarışına ötürülür).

**Task 3.2 — Mağaza reytinq/rəy sistemi**
Stack: Backend + Public web + Mobile. Yeni `StoreReview` cədvəli (`store_id`,
`reviewer_user_id`, `rating 1-5`, `comment`, moderasiya statusu — mövcud `report`
modulunun review-moderasiya pattern-i ilə).

**Task 3.3 — Toplu qiymət siyahısı yükləmə (CSV/Excel)**
Stack: Backend + Public web. `POST /api/stores/{storeId}/part-listings/bulk-import`
(CSV parse, sətir-səviyyəli validasiya xətaları, hamısı `PENDING_REVIEW` statusu ilə
yaranır — moderasiya axını dəyişmir).

**Task 3.4 — Mağaza `verified` etimad nişanı axını**
Stack: Backend + Admin + Public web. `DealerVerificationRequest`/`DealerVerificationRepository`
pattern-inin `StoreVerificationRequest` kimi təkrarı (`salon review vs verify systems`
qaydasına görə — bu, `StoreApplication` təsdiqindən TAM MÜSTƏQİL ikinci sistemdir, eyni
axına qarışdırılmır, `trusted seller badge` layihəsinin CANCELLED statusundan fərqli olaraq
bu, mövcud `Dealer.verified` konsepsiyasının paraleli, YENİ ictimai "trusted seller" nişanı
DEYİL — əgər sahib bunu da istəmirsə, bu tapşırıq Faza 3-dən çıxarılmalıdır, review zamanı
aydınlaşdırılsın).

**Task 3.5 — Mobil: Faza 2/3 qalıqlarının tamamlanması**
Stack: Mobile. RFQ, analitika, komanda idarəetməsinin mobil paritetı (əgər Faza 2-də
mobilə daxil edilməyibsə).

**Task 3.6 — Monetizasiya qiymətləndirməsi (bloklamır)**
Stack: Cross-cutting (məhsul qərarı). §7.3 defoltu "Faza 1-3 pulsuzdur" idi — bu tapşırıq
yalnız gələcək qiymətləndirmə üçün yer saxlayır (elan limiti/premium yerləşdirmə), Faza 1/2/3
implementasiyasını BLOKLAMIR, sahibin ayrıca "bəli, indi pullu edək" qərarı olmadan
başlanmır.

---

## Ümumi say

- **Faza 1:** 22 Task, ~95 Subtask/qəbul-meyarı sətri (DB 4, Backend 7, Admin 4, Public web 5,
  Mobile 1, Cross-cutting 1).
- **Faza 2:** 8 Task, ~35 Subtask/qəbul-meyarı sətri.
- **Faza 3:** 6 Task (daha az qranulyar — fərqləndirici xüsusiyyətlər, hələ araşdırma
  səviyyəsində qalır, mənbə sənədin özü də bunları "gələcək" kimi qeyd edib).
- **Cəmi: 36 Task**, ~130+ konkret qəbul-meyarı/subtask sətri.

Hər Task-ın test tələbi öz qəbul meyarları daxilində qeyd olunub (ayrıca "Testing" Faza-sı
yoxdur — `strict-test-coverage` qaydasına görə test yazmaq həmin PR-ın öz qəbul şərtidir,
sonradan əlavə edilən ayrı iş deyil).
