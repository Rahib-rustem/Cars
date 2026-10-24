# Avtoline — Master Sənəd (Platforma Vəziyyəti, Tech Stack, TODO)

> **Bu sənəd nədir:** `docs/` qovluğundakı bütün digər sənədlərin (31 fayl) və `tasks/README.md`-in
> **yekunu**. Məqsəd — layihə haqqında hər şeyi (tech stack, arxitektura, nə edilib, nə qalıb, niyə)
> TƏK yerdə, sual yaratmayacaq dəqiqliklə qeyd etmək.
>
> **Metodologiya:** Aşağıdakı hər fakt kod/DB/config-dən birbaşa yoxlanılıb (`package.json`,
> `pom.xml`, `grep` ilə real istifadə, `psql`, git tarixçəsi) — köhnə sənədlərin sözünə etibar
> edilməyib. Nəticədə bir sıra köhnə sənəd özü **səhv/köhnəlmiş** çıxdı — bunlar §15-də açıq
> qeyd olunub, gizlədilməyib.
>
> **Tarix:** 2026-08-09, §0/§1/§2/§15/§17 2026-08-17-də yeniləndi. Bu sənəd statik-dir — kod
> dəyişdikcə köhnəlməyə başlayacaq (məhz bu problemi §15 sənədləşdirir). Böyük struktur
> dəyişikliyindən sonra yenidən doğrulanmalıdır.
> **Standing qayda:** hər flow-un kodu dəyişəndə, onun sənədi də EYNİ dəyişiklikdə yenilənməlidir
> — bax memory `feedback-docs-code-sync`.
>
> **2026-08-17 yeniləmə:** `codex/mobile-foundation` branch-i (112 commit — tam Flutter mobil
> tətbiq: foundation, auth, kataloq, istifadəçi xüsusiyyətləri, elan/biznes axını, release
> əməliyyatları) `main`-ə merge olundu. Aşağıdakı bölmələr bunu əks etdirmək üçün yeniləndi;
> qalan bölmələr (§3-§14, §16) hələ 2026-08-09 vəziyyətini əks etdirir və mobil-spesifik deyil,
> ona görə təsirlənməyib.

---

## İçindəkilər

0. [Platformaya ümumi baxış](#0-platformaya-ümumi-baxış)
1. [Tech Stack — dəqiq versiyalarla](#1-tech-stack--dəqiq-versiyalarla)
2. [Monorepo strukturu (real)](#2-monorepo-strukturu-real)
3. [Backend arxitekturası](#3-backend-arxitekturası)
4. [Frontend arxitekturası](#4-frontend-arxitekturası)
5. [Auth sistemi (real)](#5-auth-sistemi-real)
6. [Dealer / Salon / İdxalçı sistemi](#6-dealer--salon--idxalçı-sistemi)
7. [Digər biznes flow-ları (Listings, Admin, Inquiry, Favorites, Account, Reports, Content)](#7-digər-biznes-flow-ları)
8. [Bildirişlər](#8-bildirişlər)
9. [Media / S3](#9-media--s3)
10. [Vehicle Catalog](#10-vehicle-catalog)
11. [SEO](#11-seo)
12. [Testing & CI/CD](#12-testing--cicd)
13. [İnfrastruktur / Deploy (AWS)](#13-infrastruktur--deploy-aws)
14. [Feature flag-lər (deaktiv məhsullar)](#14-feature-flag-lər-deaktiv-məhsullar)
15. [Sənədlərin doğruluq auditi](#15-sənədlərin-doğruluq-auditi)
16. [TODO tracker — görülüb / qalıb / səbəb](#16-todo-tracker--görülüb--qalıb--səbəb)
17. [Bütün docs/ indeksi](#17-bütün-docs-indeksi)

---

## 0. Platformaya ümumi baxış

**Avtoline.az** — Azərbaycanda avtomobil elanları bazarı (marketplace). Alıcı/satıcı eyni
istifadəçi ola bilər (fərdi elan), üstəlik iki səviyyəli biznes hesabı var: **Avtosalon**
(showroom, öz profil səhifəsi ilə) və **İdxalçı** (importer, profil səhifəsi yoxdur — bax §6).

Dörd ayrı deploy-edilə bilən tətbiq, bir monorepo-da:

| Tətbiq | Nə | Kimin üçün |
|---|---|---|
| `backend` | Spring Boot REST API | Bütün klientlər |
| `apps/public` | Next.js sayt | Alıcı/satıcı (buyer/seller), dealer, hamı |
| `apps/admin` | Vite SPA | Daxili admin panel |
| `apps/mobile` | Flutter tətbiqi (iOS/Android) | Alıcı/satıcı — kod tam, store buraxılışı hazırlıq mərhələsində (bax §1.9) |

---

## 1. Tech Stack — dəqiq versiyalarla

> Bu bölmə xüsusi olaraq **sual yaratmayacaq dərəcədə dəqiq** hazırlanıb — hər versiya
> `package.json`/`pom.xml`-dən birbaşa oxunub, təxmin edilməyib.

### 1.1 Backend

| Komponent | Versiya | Mənbə |
|---|---|---|
| Java | **21** (`java.version` property) | `backend/pom.xml` |
| Spring Boot | **3.5.3** (parent BOM) | `backend/pom.xml` |
| Build tool | Maven | `backend/pom.xml` |
| PostgreSQL sürücü | `org.postgresql:postgresql` (Spring Boot BOM-dan versiya) | — |
| Flyway | `flyway-core` + `flyway-database-postgresql` (BOM-dan versiya) | Miqrasiyalar `V1`…`V6x+` |
| JWT | `io.jsonwebtoken` (jjwt) **0.12.6** | `pom.xml` |
| AWS SDK (Java v2) | **2.28.0** — yalnız `s3` və `sns` modulları | `pom.xml` |
| WebSocket | `spring-boot-starter-websocket` | Bildiriş push kanalı |
| Redis client | `spring-boot-starter-data-redis` — **opsional**, `REDIS_ENABLED` flag-ı ilə açılır | Rate-limit + WS fan-out |
| HTML sanitizer | `owasp-java-html-sanitizer` **20240325.1** | Elan təsviri təmizlənməsi |
| OpenAPI/Swagger | `springdoc-openapi-starter-webmvc-ui` **2.8.9** | `/swagger-ui` |
| Lombok | Spring Boot BOM-dan versiya | Annotation processor |
| git-commit-id plugin | **9.0.1** | `/actuator/info`-a commit/branch yazır |

**Lokal maşında quraşdırılmış JDK 24-dür (`java -version`)** — bu layihənin tələb etdiyi versiya
deyil, sadəcə bu maşındakı default JDK; Maven `java.version=21` tələbini gözləyir, IDE/Maven
toolchain 21-ə uyğun JDK istifadə etməlidir. Qarışıqlıq yaratmasın deyə ayrıca qeyd olunur.

### 1.2 Verilənlər bazası

| Komponent | Versiya | Mənbə |
|---|---|---|
| PostgreSQL (lokal dev, `docker-compose.yml`) | **postgres:16-alpine** | `docker-compose.yml` |
| PostgreSQL (CI) | **postgres:16-alpine** | `.github/workflows/ci.yml` |
| Redis (lokal dev, opsional) | **redis:7-alpine** | `docker-compose.yml` |

> Qeyd: bu maşında Homebrew ilə `psql 17.7` quraşdırılıb — layihənin pinlədiyi versiya **16**-dır
> (compose + CI). 17 ilə 16 arasında bu layihə üçün funksional fərq gözlənilmir, amma "rəsmi"
> versiya CI/compose-dakı 16-dır.

### 1.3 Monorepo / tooling (kök səviyyə)

| Komponent | Versiya | Mənbə |
|---|---|---|
| Node.js (minimum) | **>=20.0.0** (`engines`) | kök `package.json` |
| Node.js (CI-də faktiki) | **20** | `.github/workflows/ci.yml` |
| Node.js (bu maşında) | 22.0.0 | `node -v` — minimuma uyğun, problem yoxdur |
| npm (pinlənmiş) | **10.9.2** (`packageManager`) | kök `package.json` |
| Turborepo | **^2.3.3** | kök `package.json` |
| TypeScript | **^5.7.2** (bütün paket/app-larda eyni) | hər `package.json` |
| ESLint | **^9.17.0** (flat config) | kök `package.json` |
| Prettier | **^3.4.2** | kök `package.json` |
| Vitest | **^2.1.9** | kök `package.json` |
| husky (git hook-lar) | **^9.1.7** | kök `package.json`, bu sessiyada əlavə edildi |

### 1.4 `apps/public` (Next.js sayt)

| Komponent | Versiya | Qeyd |
|---|---|---|
| Next.js | **^15.1.3** (App Router) | |
| React / React DOM | **^18.3.1** | **React 19 deyil** — qəsdən (aşağıda izah) |
| Tailwind CSS | **^3.4.17** | |
| axios | **^1.7.9** | `@cars/api-client` vasitəsilə |
| framer-motion | **^11.16.0** | |
| class-variance-authority / clsx / tailwind-merge | 0.7.1 / 2.1.1 / 2.6.0 | UI variant helper-ləri |

**2026-08-18-də silindi (TODO-10):** `next-auth`, `react-hook-form`, `@hookform/resolvers` — 0
istifadəçili idi (real auth `AuthContext.tsx`/`useAuth()`, formalar əl ilə `useState` + xüsusi
validator funksiyaları ilə). `npm install` 16 paket sildi, tsc/eslint/vitest təmiz.

**Hələ qalır, `zod` ^3.24.1:** `apps/public`-də **cəmi 1 fayl** istifadə edir —
`BuyerProfileView.tsx`. Layihənin standart validasiya yanaşması DEYİL — istisnadır, silinmədi.

### 1.5 `apps/admin` (Vite SPA)

| Komponent | Versiya | Qeyd |
|---|---|---|
| Vite | **^6.0.7** (kök `overrides` ilə də pinlənib) | |
| React / React DOM | **^18.3.1** | Public ilə eyni versiya |
| React Router | **^7.1.1** | |
| Redux Toolkit | **^2.4.0** | |
| react-redux | **^9.2.0** | |
| **RTK Query** | Redux Toolkit-in bir hissəsi | **Bütün API çağırışları bununla** — `services/endpoints/*Api.ts`, `baseApi.injectEndpoints()` pattern-i. `ADMIN_ARCHITECTURE.md`-nin təsvir etdiyi "sadə Axios `api/` qovluğu" pattern-i **köhnəlib**, real kod bu deyil (bax §15). |
| recharts | **^2.15.0** | Dashboard qrafikləri |
| Tailwind CSS | **^3.4.17** | |
| eslint-plugin-react-hooks | **5.2.0** (qəsdən 7.x yox) | React Compiler qaydaları React 19 üçündür, bu layihə React 18-dədir |
| `zod` | eyni versiya | **0 istifadə** (public-dən fərqli olaraq admin-də heç bir fayl işlətmir) — silinmədi, tələb olunan əhatədən kənar, ayrıca qərar tələb edir |

**Niyə React 18, React 19 yox:** `TESTING.md`-də qeyd olunub — `eslint-plugin-react-hooks` 7.x
xətti React 19 semantikasını güman edir və bu kodun qəsdən istifadə etdiyi
"always-latest-ref" pattern-ini səhv kimi işarələyir. Ona görə 18 saxlanılıb, plugin isə 5.2.0-da
sabitlənib.

### 1.6 Paylaşılan paketlər (`packages/*`)

| Paket | Əsas asılılıqlar |
|---|---|
| `@cars/types` | Yalnız TypeScript interfeys/enum-lar, runtime asılılığı yoxdur |
| `@cars/shared` | i18n (az/en/ru), SEO helper-ləri, format funksiyaları — runtime asılılığı yoxdur |
| `@cars/api-client` | `axios ^1.7.9` üzərində nazik factory |
| `@cars/ui` | `@dnd-kit/core` + `@dnd-kit/sortable` **^6.3.1 / ^10.0.0** (media sürükləyib-buraxma sıralaması), `@tiptap/*` **^2.11.5** (rich-text editor, elan təsviri redaktoru) |

> `@dnd-kit`/Tiptap-ın burada olması vacibdir: `MEDIA.md` sənədi TUS resumable upload + AWS
> Lambda/MediaConvert HLS video pipeline-ı təsvir edir — bunların **heç biri kodda yoxdur**.
> Real media yüklənməsi: birbaşa presigned S3 PUT + sadə `<video>` tag. Detallı bax §9 və §15.

### 1.7 Test stack-ı

| Layer | Alət |
|---|---|
| Backend unit/integration | JUnit 5 (`spring-boot-starter-test`) + Mockito + `spring-security-test`, çoxu `@SpringBootTest` real lokal Postgres-ə qarşı (**Testcontainers YOXDUR** — `BACKEND.md`-nin iddiasının əksinə, bax §15) |
| Frontend unit | Vitest 2.1.9 + Testing Library + jsdom |
| E2E | Playwright, ayrıca `apps/e2e` workspace-i, `chromium` |

### 1.8 CI/CD

GitHub Actions, `.github/workflows/ci.yml`, 5 job: `typecheck`, `lint`, `frontend-tests`,
`backend` (postgres:16-alpine service), `e2e` (backend+typecheck-dən sonra, öz postgres service
container-i + backend-i runner üzərində qaldırır). Node 20, Java 21 (temurin) hər yerdə.

**Lokal `git push` gate-i (bu sessiyada əlavə edildi):** `.husky/pre-push` — `type-check` →
`lint` → `test` (frontend, vitest) → `mvn test` (backend) ardıcıllığı ilə, hər biri uğursuz
olarsa push dayanır. `npm install` zamanı `"prepare": "husky"` script-i hook-u avtomatik
quraşdırır. **E2E bura daxil deyil** (uzun çəkir — production CI-də qalır, məhsuldar iş axınını
yavaşlatmasın deyə local gate-ə salınmayıb — bu, sizin əvvəlki seçiminizdir: "Tam dəst
(typecheck+lint+frontend test+backend test), E2E xaric").

### 1.9 `apps/mobile` (Flutter tətbiqi)

> 2026-08-17-də `main`-ə merge olundu (112 commit) — kod tam, `tasks/phase-6-mobile-app/`-in
> 1-6-cı fazaları tam bağlıdır (`[x]`). Yalnız 7-ci faza (real store buraxılışı: ikon/screenshot
> aktivləri, real Firebase layihəsi, TestFlight/Internal Testing smoke, production approval) açıq
> qalıb — bu, kod işi deyil, əməliyyat/biznes tapşırığıdır (bax `tasks/phase-6-mobile-app/07-release-and-operations.md`).

| Komponent | Versiya | Mənbə |
|---|---|---|
| Flutter | **3.44.9** (stable, `.fvmrc` ilə pinlənib) | `apps/mobile/README.md` |
| Dart SDK | **^3.12.2** | `apps/mobile/pubspec.yaml` |
| State management / DI | Riverpod **^3.4.2** (`flutter_riverpod`) | `pubspec.yaml` |
| Routing | go_router **^17.5.0**, typed routes | `pubspec.yaml` |
| HTTP client | Dio **^5.11.0** | `pubspec.yaml` |
| Generated API client | `avtoline_mobile_api` — OpenAPI-dən generasiya olunur (`scripts/generate-mobile-api.sh`), əl ilə redaktə edilmir | `apps/mobile/packages/avtoline_mobile_api/` |
| Secure storage (refresh token) | `flutter_secure_storage` **^10.3.1** — Android Keystore / iOS Keychain | `apps/mobile/ARCHITECTURE.md` |
| Push notifications | `firebase_messaging` **^16.5.0** + `firebase_core` **^4.13.0** | `pubspec.yaml` |
| Realtime | `web_socket_channel` **^3.0.3** | `pubspec.yaml` |
| i18n | ARB faylları, AZ fallback + RU/EN | `apps/mobile/ARCHITECTURE.md` |
| Minimum platform | Android API 28, iOS 15 (ADR-0003) | `docs/adr/mobile/0003-platform-identifiers.md` |

**Memarlıq qaydaları** (tam siyahı: [`apps/mobile/ARCHITECTURE.md`](../apps/mobile/ARCHITECTURE.md)):
feature-first qatlar (`presentation → application → domain`, `data → domain`), `domain` Flutter-dən
asılı deyil, access token yalnız memory-də saxlanılır (heç vaxt disk-ə yazılmır), refresh token
yalnız secure storage-dadır, HTTP loglar yalnız method/path/status saxlayır (body/header/query
YOX). Qərarların tam kontekst/əsaslandırması: [`docs/adr/mobile/`](../docs/adr/mobile/) (5 ADR —
platform seçimi, tətbiq memarlığı, platform identifikatorları, API/auth müqaviləsi, MVP əhatəsi).

Backend-mobil API müqaviləsi və auth fərqləri: [`docs/MOBILE_API_CONTRACT.md`](./MOBILE_API_CONTRACT.md).
Ekran-səviyyəli data-axını diaqramları: [`docs/MOBILE_DATA_FLOWS.md`](./MOBILE_DATA_FLOWS.md).
Store buraxılışı sənədləri (imzalama, store listing mətni, smoke test matrisi, məxfilik
açıqlamaları, buraxılış runbook-u): [`docs/mobile-release/`](./mobile-release/).

---

## 2. Monorepo strukturu (real)

`docs/MONOREPO.md` layihənin **başlanğıcında yazılmış planlaşdırma sənədidir** — bir çox detalı
(paket adları, TODO checklist-i) artıq tamamlanıb və köhnəlib, amma **struktur təsviri özü
düzgündür** (apps/packages ayrımı, Turborepo, `@cars/*` scope-u) — real kodla üst-üstə düşür.

```
cars/
├── apps/
│   ├── public/     ← Next.js 15 sayt (backend YOX, "api/" adlı qovluq yoxdur)
│   ├── admin/      ← Vite + React admin panel
│   ├── mobile/     ← Flutter tətbiqi (iOS/Android) — 2026-08-17-də main-ə merge olundu, bax §1.9
│   └── e2e/        ← Playwright E2E test workspace (MONOREPO.md-də adı belə çəkilmir)
├── backend/        ← Spring Boot (kök səviyyədə, apps/ altında DEYİL)
├── packages/
│   ├── types/, api-client/, shared/, ui/   (4 paket — MONOREPO.md-dəki 5-ci "design-system" paketi AYRI paket kimi mövcud deyil, tokenlər @cars/ui daxilindədir)
├── docs/
├── tasks/           ← Faza-əsaslı ilkin tapşırıq planı (bax §17)
├── scripts/         ← Python/bash import, catalog fetch, media migration skriptləri
└── infra/aws/       ← S3 CORS/policy JSON-ları
```

**Ən önəmli fərq:** backend `apps/api/` altında DEYİL, kök səviyyəli `backend/` qovluğundadır.
`MONOREPO.md`, `BACKEND.md` və `FRONTEND.md` üçünün də `apps/api/` yazması köhnə plandır, real
struktur deyil.

---

## 3. Backend arxitekturası

`docs/BACKEND.md` ümumi paket-təşkili/konvensiya baxımından faydalıdır, amma iki konkret iddiası
yanlışdır: (1) `frontend/` qovluğu (real: `apps/public`, `apps/admin`), (2) Testcontainers
istifadəsi (real: bütün `@SpringBootTest` suite-ləri real lokal Postgres-ə qoşulur, heç bir
`@Testcontainers`/`@Container` annotasiyası kodda yoxdur).

**Tam DB sxemi** (34 cədvəl, hər sütun/relasiya bir-bir) — canlı DB-dən doğrulanıb:
👉 **[`docs/DATABASE.md`](./DATABASE.md)**.

**Bütün backend modulları** (paket adı → hansı sənəddə əhatə olunub):

| Modul | Sənəd |
|---|---|
| `auth` | `AUTH.md` (§15-də qismən köhnəlmiş qeyd olunub) |
| `user` | `AUTH.md` + `ACCOUNT.md` daxilində |
| `car` (elanlar) | [`LISTINGS.md`](./LISTINGS.md) |
| `dealer` (Salon+İdxalçı) | [`DEALERS.md`](./DEALERS.md) |
| `admin` | [`ADMIN.md`](./ADMIN.md) |
| `inquiry` (mesajlaşma) | [`INQUIRY.md`](./INQUIRY.md) |
| `favorite` | [`FAVORITES.md`](./FAVORITES.md) |
| `account` | [`ACCOUNT.md`](./ACCOUNT.md) |
| `report` | [`REPORTS.md`](./REPORTS.md) |
| `content` | [`CONTENT.md`](./CONTENT.md) |
| `notification` | `NOTIFICATIONS.md` + `REALTIME.md` |
| `media` | `MEDIA.md` (köhnəlmiş — bax §9) |
| `vehicle` (kataloq) | `VEHICLE_CATALOG.md` |
| `seo` | `SEO.md` |
| `ai` (moderasiya) | `AI.md` + `LISTINGS.md` §4 |
| `telegram` | `TELEGRAM.md` |
| `email` | `NOTIFICATIONS.md` §6 |
| `customs` (gömrük rüsumu kalkulyatoru, DGK API) | [`CUSTOMS.md`](./CUSTOMS.md) |
| `location` (City) | ayrıca sənədi yoxdur — kiçik reference-data modulu, `LISTINGS.md`-in filtr sahələrində istifadə olunur |
| `dashboard` (dealer statistikası) | ayrıca sənədi yoxdur — `DEALERS.md`-in dealer-özü-üçün statistika API-si, kiçik modul |
| `common`, `config` | **flow sənədi deyil** — xəta idarəetməsi/security config kimi cross-cutting infrastruktur, `BACKEND.md`-nin yenilənməsinə aiddir (§16 TODO-12) |

---

## 4. Frontend arxitekturası

### 4.1 `apps/public`

`docs/FRONTEND.md` köhnəlib — NextAuth.js, TanStack Query, React Hook Form + Zod, shadcn-ui
iddia edir. Real stack: xüsusi `useAuth()`/`AuthContext.tsx`, xüsusi `useI18n()`, əl ilə
`useState` formaları + xüsusi validator-lar, `packages/ui`-dəki daxili komponentlər (shadcn-ui
DEYİL). Detallar §1.4-də.

### 4.2 `apps/admin`

`docs/ADMIN_ARCHITECTURE.md` "sadə Axios `api/` qovluğu" pattern-i təsvir edir. Real: **RTK
Query** — hər domain üçün `src/services/endpoints/{domain}/xApi.ts`, `baseApi.injectEndpoints()`
ilə genişlənən vahid API slice-ı. Modul strukturu (`modules/`, `pages/` incə wrapper-lər)
sənədlə üst-üstə düşür, sadəcə data-fetching qatı fərqlidir.

---

## 5. Auth sistemi (real)

`docs/AUTH.md` §2-4-ün SMS OTP (alıcı) / email+parol (dealer/admin) təsviri **düzgündür**, amma
sənəd bir neçə yerdə köhnəlib:

- **NextAuth.js iddiası yanlışdır** — public app-da NextAuth heç import edilmir (bax §1.4).
  Real: `AuthContext.tsx` + `useAuth()` — cookie-based JWT (`ACCESS_TOKEN` HttpOnly) + oxuna bilən
  `XSRF-TOKEN` cookie, hər mutasiya çağırışından əvvəl `GET /api/auth/csrf`-dən təzə token
  alınır (Spring Security-nin BREACH-qorunması hər dəfə yeni XOR-maskalanmış token verir —
  köhnə token tutulub təkrar istifadə edilsə, xüsusən sessiya dəyişən bir addımdan (OTP verify,
  admin register) sonra, arabir rədd olunur).
- **Telegram OTP tam yoxdur AUTH.md-də** — `docs/TELEGRAM.md`-də tam təsvir olunub və **canlıda
  işləkdir** (real nömrə: `+994708346669`, bax `docs/TELEGRAM_TODO.md` — tamamlanmış statusda).
  SMS-ə əlavə/paralel kanal, contact-share axını ilə, uğursuz olarsa SMS-ə fallback.

Auth-un üç fərqli "kimlik" qatı bir-birindən ayrıdır (bu sessiyada `DEALERS.md`-də tam
sənədləşdirilib):
1. **Login kimliyi** (`User.phone`/`User.email`) — hər zaman read-only, dəyişməz sayılır.
2. **Dealer/Salon kontakt məlumatı** (`Dealer.phone`/`Dealer.email`) — `Dealer.phone` boşdursa
   login telefonuna fallback edir (3 fərqli oxuma nöqtəsində); `Dealer.email` **heç vaxt**
   login email-inə fallback etmir — bu, qəsdən yaradılmış asimmetriyadır (şəxsi email-in ictimai
   səhifədə sızmaması üçün).

**`admin`-in icazə/rol/bootstrap sistemi** ayrıca sənədləşdirilib — bax [`ADMIN.md`](./ADMIN.md) §1-4.

---

## 6. Dealer / Salon / İdxalçı sistemi

Bu, bu sessiyanın ən böyük iş hissəsidir və **tam, ayrıca sənədləşdirilib**:
👉 **[`docs/DEALERS.md`](./DEALERS.md)** (2026-08-08 tarixində tam yenidən yazılıb, DB/kod
qarşısında doğrulanıb — 410 sətir, 12 bölmə: data modeli, identiklik qaydaları, tətbiq axını,
Salon profil state machine-i, admin səthləri, tam API cədvəli, bildiriş cədvəli, frontend fayl
xəritəsi, test örtüyü, əhatə xaricində olanlar).

**Qısa xülasə (tam təfərrüat üçün yuxarıdakı linkə keçin):**

- Bir `Dealer` sətri, `businessType` sahəsi ilə iki qola ayrılır: `SHOWROOM` (Avtosalon) və
  `IMPORTER` (İdxalçı).
- **Avtosalon**: tam Salon profili (ünvan, iş saatları, loqo/üz şəkli, xidmətlər) qurur, ictimai
  profil səhifəsi olur, admin tərəfindən "Doğrulanıb" statusuna keçirilə bilər.
- **İdxalçı**: heç bir Salon profili YOXDUR (qəsdən — "İdxaladçını çox sıxmayaq" qərarına görə).
  Təsdiqlənən kimi avtomatik verified olur, ictimai profil səhifəsi yoxdur (slug-a getsə 404).
- Admin-in "İdxalçılar" cədvəlində bir sətrə klikləyəndə **artıq Salon redaktə formu açılmır** —
  bu sessiyada tapılan real bug (`DealerFormModal.tsx`-də `businessType` yoxlaması olmadan bütün
  Salon bölmələri göstərilirdi) düzəldilib: indi `IMPORTER` üçün yalnız orijinal ərizənin
  read-only görünüşü göstərilir (yeni `GET /admin/dealers/{id}/application` endpoint-i +
  `ImporterApplicationSummary` paylaşılan komponenti).

---

## 7. Digər biznes flow-ları

Dealer/Salon/İdxalçı-dan başqa, kodda mövcud olan digər 7 əsas biznes flow-u da bu sessiyada
ilk dəfə tam sənədləşdirildi — hər biri kod/DB qarşısında doğrulanmış, ayrıca fayl:

| Sənəd | Flow | Əsas nüanslar |
|---|---|---|
| [`LISTINGS.md`](./LISTINGS.md) | Elan yaratma→AI+admin moderasiya→status→bump→görüntü→telefon reveal→qiymət | `priceBadge` ölü sütundur (heç bir scheduled job yoxdur); Salon+Sifarişlə nişanları qəsdən qarşılıqlı-istisnadır (real-data QA ilə təsdiqlənib, bax `QA_REAL_DATA_FINDINGS.md`) — `PATCH /cars/{id}/status` arxa qapısı silindi (TODO-19), görüntü beacon-una rate-limit əlavə olundu (TODO-18), mobil `GET` görüntü-artırma yolu isə hələ açıqdır |
| [`ADMIN.md`](./ADMIN.md) | İcazə/rol sistemi, əl ilə moderasiya növbəsi, istifadəçi idarəsi, statistika, ilk-admin bootstrap-ı | Bootstrap qapısı bir dəfədən sonra əbədi bağlanır |
| [`INQUIRY.md`](./INQUIRY.md) | Alıcı-satıcı mesajlaşması | `canSend` sahəsi və `INQUIRY_AWAITING_REPLY` xəta kodu ölü kod-dur |
| [`FAVORITES.md`](./FAVORITES.md) | Sevimlilər | Anonim istifadəçi üçün tam `localStorage`-based, backend-siz rejim; giriş edəndə avtomatik sinxronizasiya |
| [`ACCOUNT.md`](./ACCOUNT.md) | Hesab özəti/profil/silmə | Silmə **hard delete**-dir (anonimləşdirmə deyil); 4 bloklama səbəbi var |
| [`REPORTS.md`](./REPORTS.md) | Elan şikayəti | Backend hazırdır, amma ictimai düymə hələ şərh halında (SMS/OTP-ni gözləyir); admin baxış axını 2026-08-18-də quruldu və test edildi (bax §16 TODO-15) |
| [`CONTENT.md`](./CONTENT.md) | CMS statik səhifələr + platform ayarları + frontend revalidasiya | Draft/Published state machine, hər oxumada canlı brend-sanitasiyası (`ContentBrandCopy`) |

**Tapılmışdı, 2026-08-17-də bağlandı — sıfır backend test örtüyü olan modullar:** `favorite`,
`report`, `content` üçün heç bir avtomatik backend test yox idi (`account` üçün cəmi 1 test var
idi). İndi: `favorite` 14 test, `report` 5 test, `content` 32 test, `account` +3 test
(`UserDataDeletionServiceIntegrationTest`) — bax §16 TODO-16.

---

## 8. Bildirişlər

`docs/NOTIFICATIONS.md` — **2026-07-31 tarixli qərar sənədi**, in-app (WebSocket) + email +
SMS + Telegram arasındakı kanal seçimi qaydalarını əhatə edir. Əsas qərarlar:

| Kanal | Nə vaxt |
|---|---|
| In-app (WebSocket + `notifications` cədvəli) | Hər zaman, pulsuz |
| Email | Yalnız elan nəticəsi (təsdiq/rədd), yalnız `emailVerified=true` |
| SMS | Yalnız OTP login |

**2026-08-18-də bağlandı** (əvvəlki boşluq: `User.emailVerified`-i `true` edən heç bir
email-verifikasiya axını yox idi) — bax §16 ~~TODO-3~~.

Real-time çatdırılma (`docs/REALTIME.md`) — WebSocket gateway + JWT handshake + Redis-based
cross-instance fan-out (`RedisNotificationRelayTest` real Redis-ə qarşı təsdiqlənib). Sənəddəki
kod nümunələri konseptual/illüstrativdir, amma arxitektur təsviri (WebSocket seçimi, mesaj
protokolu, reconnect strategiyası) real sistemlə uyğundur.

Inquiry-spesifik bildiriş şablonları (`inquiryReceived`/`inquiryReplied`) üçün bax
[`INQUIRY.md`](./INQUIRY.md) §4.

---

## 9. Media / S3

`docs/MEDIA.md` — **əsasən köhnə/xəyali plan sənədidir.** TUS resumable upload protokolu, AWS
Lambda + MediaConvert HLS video transcoding pipeline-ı təsvir edir. Bu sessiyada toxunulan real
kodda (`MediaService.java`, `FileUpload.tsx`) bunların **heç biri yoxdur**:

| MEDIA.md-nin iddiası | Real vəziyyət |
|---|---|
| TUS resumable upload | Birbaşa presigned S3 `PUT`, tek-mərhələli |
| Lambda/MediaConvert HLS video | Video birbaşa S3-ə yüklənir, orijinal fayl kimi saxlanılır |
| Ayrı `ImageUploader`/`VideoUploader` komponenti | Vahid `FileUpload.tsx` komponenti |
| Sürükləyib-sıralama | **Var, təsdiqlənib** — `@cars/ui`-də `@dnd-kit` (bax §1.6) |

> **Vacib xəbərdarlıq (mövcud memory qeydinə uyğun):** elan foto/video ölçü/keyfiyyət
> qaydaları (`ListingMediaLimits` və s.) **toxunulmaz sayılır** — bu sənəd yalnız MEDIA.md-nin
> köhnəlmiş hissələrini qeyd edir, real validasiya qaydalarını dəyişdirmək təklifi deyil.

Yerli test üçün: `docs/S3-LOCAL-TEST.md` — dəqiq və işlək skript axını (`npm run
s3:setup-dev`/`s3:verify`), `eu-central-1` dev bucket. **Diqqət:** production `.env` faylında
`AWS_REGION=eu-north-1` yazılıb — dev sənədindəki `eu-central-1` ilə **fərqli region**, bu
qəsdəndir (ayrı dev/prod bucket-lər), qarışdırılmamalıdır.

---

## 10. Vehicle Catalog

`docs/VEHICLE_CATALOG.md` — **dəqiq və cari**, ən son 2026-08-01 tarixli audit daxil olmaqla.
Əsas rəqəmlər (son doğrulama 2026-07-12, canlı ədədlər üçün `npm run catalog:coverage`
işlədilməlidir): 364 marka, 5,761 model, 358 nəsil şardı, 9,748 nəsil, 13,100 modifikasiya.
Smart cascade axını: Marka→Model→İl→Vəziyyət→Ban→Nəsil→Mühərrik→Ötürücü→Sürətlər
qutusu→Modifikasiya→Yer sayı→Rəng→Bazar.

---

## 11. SEO

`docs/SEO.md` — **dəqiq və cari**, `SEO_TODO.md` (2026-08-06/07 tarixli, geniş "done" siyahısı
ilə) ilə üst-üstə düşür. Showroom/AI marketinq bağlı olduğu üçün `/dealers`, `/avtosalonlar`
səhifələri evə yönləndirir (§14-dəki flag-lərə bağlı). Backend→frontend on-demand revalidasiya
kontraktının həm elan, həm CMS-səhifə tərəfi üçün bax [`CONTENT.md`](./CONTENT.md) §4.

---

## 12. Testing & CI/CD

`docs/TESTING.md` **əsasən dəqiqdir**, amma bir neçə ədəd bu sessiya ilə köhnəlib:

| TESTING.md-nin dediyi | Real (bu gün doğrulanıb) |
|---|---|
| "125 tests" (backend) | **226 test** (39 test faylı) — bu sessiyada 47 yeni test əlavə olundu (dealer/salon/importer sistemi üçün, bax §6) |
| E2E spec siyahısında 7 fayl | **10 fayl** mövcuddur — 3-ü sənədə əlavə edilməyib: `create-listing-comprehensive.spec.ts`, `contact-phone-reveal.spec.ts`, `create-listing-edge-cases.spec.ts` |
| "Dealer-spesifik axınların avtomatik test örtüyü yoxdur" (§ Known follow-ups) | **Artıq VAR** — bu sessiyada tam örtük yazıldı (bax §6, §16) |

Qalan hissə (backend test siyahısı, e2e auth helper-ləri, lint konfiqurasiyası, "Known
follow-ups" 1-4) **dəqiq və günceldir**, dəyişməyib.

**Bu sessiyanın §7-dəki 7 yeni sənədi tapdığı əlavə test-örtüyü boşluqları — 2026-08-17-də
bağlandı:** `favorite`, `report`, `content` modullarında sıfır backend test var idi; `account`-da
cəmi 1 test (`/summary` üzrə). İndi: `favorite` (`FavoriteServiceIntegrationTest`, 14 test),
`report` (`ListingReportServiceIntegrationTest`, 5 test), `content`
(`ContentPageServiceIntegrationTest` 21 + `PlatformSettingServiceIntegrationTest` 4 +
`ContentBrandCopyTest` 7 = 32 test), `account` (+`UserDataDeletionServiceIntegrationTest`, 3
test — `updateProfile`/`AccountDeletionGuard` hələ örtülməyib).

Test piramidası: JUnit (backend, real Postgres-ə qarşı) → Vitest (frontend unit, hələ ki cəmi 2
fayl — `FilterSuggestInput`, `PermissionGate`) → Playwright (e2e, 10 spec, öz workspace-i).

Pre-push gate detalı §1.8-də.

---

## 13. İnfrastruktur / Deploy (AWS)

`docs/AWS.md` ümumi "necə qurmalı" bələdçisidir (generic how-to) — konfiqurasiya nümunələri
faydalıdır, amma "artıq edilib" statusunu göstərmir. **Faktiki canlı vəziyyət üçün mötəbər mənbə
`docs/PROD_READINESS_TODO.md`-dir** (2026-07-30, davamlı yenilənən audit sənədi):

| Komponent | Status |
|---|---|
| `avtoline.az` domeni, Route53 + ACM | ✅ Canlı |
| `media.avtoline.az` — S3 + CloudFront | ✅ Canlı, CDN `d3tw27p17am0kc.cloudfront.net` |
| Public app (`apps/public`) hosting | ✅ AWS Amplify-a bağlanıb (`avtoline.az`/`www`) |
| Admin app (`admin.avtoline.az`) | ⚪ Addımlar verilib, **təsdiq gözlənilir** (bağlı olub-olmadığı dəqiq deyil) |
| Backend hosting | AWS Elastic Beanstalk (`/actuator/health`-in "EB health check" üçün olması bunu göstərir — `docs/AWS.md` §8 EB bələdçisi ilə uyğundur) |
| RDS avtomatik backup, CloudWatch alarm, Secrets Manager, admin WAF | ⚪ Statusu bilinmir — açıq sual olaraq qalır |

Domain/routing detalları üçün `docs/DOMAINS.md` — **dəqiq və cari**.

---

## 14. Feature flag-lər

`packages/shared/src/product/flags.ts` — 3 flag, yalnız biri hələ **`false`**:

```typescript
PUBLIC_SHOWROOM_PROGRAM_ENABLED = true    // 2026-08-09 aktiv edildi — Salon vitrini/kataloq/onboarding UX
PUBLIC_ORDER_LISTINGS_ENABLED = true      // 2026-08-09 aktiv edildi — "Sifarişlə" (by-order) elan axını
PUBLIC_AI_FEATURES_ENABLED = false        // Alıcıya görünən AI qiymət analizi/smart search
```

`PUBLIC_ORDER_LISTINGS_ENABLED=true` üçün backend tərəfdə də uyğun bayraq (`app.product.
order-listings-enabled=true`, env `ORDER_LISTINGS_ENABLED`) aktiv olmalıdır — backend restart
tələb edir.

Hər iki aktiv flag üçün də §6-dakı Salon/İdxalçı **application pipeline-ı** (ərizə→admin
təsdiq→profil qurma) işlək qalır. `PUBLIC_AI_FEATURES_ENABLED=false` qaldığı müddətcə flag yalnız
ictimai vitrin/marketinq görünüşünü gizlədir, ərizə axınını bloklamır (`DashboardSidebar.tsx`-də
flag söndürüldükdə belə nav item-in düzgün deqradasiya etdiyi təsdiqlənib).

"Rəsmi" (`OFFICIAL_REPRESENTATIVE`) nişanı bunlardan **tam ayrıdır** — admin-in tək-tək elana
verdiyi ayrı bir icazədir (`DealerBrandAuthorization`), bu flag-lərə bağlı deyil.

`PUBLIC_AI_FEATURES_ENABLED=false` yalnız AI-təklif panelini gizlədir — qiymət kənarlaşması
xəbərdarlığı (`POST /cars/price-assessment`) web-in yaratma və redaktə formasında və mobil tətbiqdə
göstərilir (`LISTINGS.md` §8; əvvəl bu sətir onu da "söndürülüb" sayırdı — səhv idi).

---

## 15. Sənədlərin doğruluq auditi

Hər `docs/*.md` faylı kodla üzbəüz yoxlanıldı. Nəticə:

| Sənəd | Status | Qeyd |
|---|---|---|
| `DEALERS.md` | 🟢 Bu sessiyada tam yenidən yazılıb, DB/kod qarşısında doğrulanıb | |
| `DATABASE.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, canlı DB-dən (`\d` çıxışı) doğrulanıb | Yeni — tam sxem, 34 cədvəl |
| `LISTINGS.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `ADMIN.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `INQUIRY.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `FAVORITES.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `ACCOUNT.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `REPORTS.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `CONTENT.md` | 🟢 Bu sessiyada ilk dəfə yazılıb, kod/DB qarşısında doğrulanıb | Yeni — bax §7 |
| `PRODUCT_STRATEGY.md` | 🟢 Cari | |
| `PROD_READINESS_TODO.md` | 🟢 Cari | Ən mötəbər infra mənbəyi |
| `SEO_TODO.md` | 🟢 Cari | |
| `TELEGRAM_TODO.md` | 🟢 Cari, tam bitmiş | |
| `AI.md` | 🟢 Cari | |
| `DOMAINS.md` | 🟢 Cari | |
| `I18N.md` | 🟢 Cari | |
| `VEHICLE_CATALOG.md` | 🟢 Cari | |
| `SEO.md` | 🟢 Cari | |
| `NOTIFICATIONS.md` | 🟢 Cari (qərar sənədi, TODO-ları §16-ya köçürülüb) | |
| `TELEGRAM.md` | 🟢 Cari | |
| `BEST_PRACTICES.md` | 🟢 Əsasən cari (generic stil bələdçisi) | |
| `S3-LOCAL-TEST.md` | 🟢 Cari | Region fərqi §9-da izah olunub |
| `TESTING.md` | 🟡 Əsasən cari, rəqəmlər köhnəlib | Bax §12 |
| `MONOREPO.md` | 🟡 Struktur konsepti düzgün, detallar köhnəlib | Bax §2 |
| `ADMIN_ARCHITECTURE.md` | 🟡 Qismən köhnəlib | RTK Query, Axios yox — bax §4.2 |
| `AUTH.md` | 🟡 Qismən köhnəlib | NextAuth iddiası yanlış, Telegram yoxdur — bax §5 |
| `AWS.md` | 🟡 Generic bələdçi, "edilib" statusunu göstərmir | PROD_READINESS_TODO.md-yə istinad et |
| `FRONTEND.md` | 🔴 Köhnəlib | NextAuth/TanStack/RHF+Zod/shadcn iddiaları yanlış — bax §4.1 |
| `BACKEND.md` | 🔴 Qismən köhnəlib | `frontend/` qovluğu yoxdur, Testcontainers yoxdur |
| `MEDIA.md` | 🔴 Əsasən xəyali/plan sənədi | TUS/Lambda/HLS yoxdur — bax §9 |
| `README.md` (kök) | 🟢 2026-08-17-də tam yenidən yazıldı | Köhnə "Phase 1 MVP" checklist-i/həftəlik plan silindi, 4-cü tətbiq (`apps/mobile`) əlavə olundu, bu sənədə (`MASTER.md`) istinad edən qısa giriş sənədinə çevrildi |
| `MOBILE_APP_TODO.md` | 🟢 Başlıq 2026-08-17-də düzəldildi | Əvvəl "kod hələ yaradılmayıb" deyirdi — indi kod tam, yalnız §7 (store buraxılışı) açıqdır, bax §1.9 |
| `MOBILE_DATA_FLOWS.md`, `mobile-release/*`, `adr/mobile/*`, `apps/mobile/ARCHITECTURE.md`, `apps/mobile/DEPENDENCIES.md`, `apps/mobile/README.md` | 🟢 Cari | Bu sessiyada cross-check edildi (versiyalar `pubspec.yaml`-dan doğrulanıb) — bax §1.9 |
| `MOBILE_API_CONTRACT.md` | 🟢 2026-10-09-da düzəldildi | Əvvəl "native API hələ task olaraq planlaşdırılır" deyirdi — əslində 12 mobil controller artıq tam implement və test edilib; sənəd indi canlı `/api/mobile/v1` inventarını göstərir, mənbə kimi `docs/openapi/mobile-v1.json`-a istinad edir |
| `LIMITS.md` | 🔴 §6-sı yanlış | `dealer_overrides` DB cədvəli var, amma **sıfır Java kodu** — heç bir entity/repository/service/admin UI yoxdur, tam passiv |
| `DESIGN_SYSTEM.md` | ⚪ Cross-check edilməyib | Sonrakı auditdə yoxlanmalıdır |
| `REALTIME.md` | 🟡 Arxitektura düzgün, kod nümunələri illüstrativ | Bax §8 |

**Legend:** 🟢 kodla tam uyğun · 🟡 qismən köhnəlmiş, əsas struktur düzgün · 🔴 əhəmiyyətli
hissələri köhnəlmiş/yanlış/xəyali · ⚪ hələ doğrulanmayıb.

---

## 16. TODO tracker — görülüb / qalıb / səbəb

### 16.1 Bu sessiyada TAM görülüb

| # | İş | Səbəb / kontekst |
|---|---|---|
| 1 | Login telefon read-only, Salon telefon/whatsapp optional | Şəxsi və biznes əlaqə məlumatlarının qarışmaması |
| 2 | Biznes ərizə formunda email → "Əlaqədar şəxs" bölməsinə köçürüldü | UX qruplaşdırması |
| 3 | Salon preview tam-en, dashboard sidebar-sız, real profilə bənzər dizayn | Admin-in gördüyü preview real nəticəyə uyğun olmalıdır |
| 4 | Təkrarlanan "Hazır" alt-yazısı silindi ("Təsdiqlənib" nişanının altında) | Lazımsız təkrar |
| 5 | Account səhifəsindən lazımsız "Contact" bölməsi silindi | Account = yalnız hesab/username, Salon = ayrı (§6) |
| 6 | Forma sıxlığı: yan-yana cütləşmə, ensiz/dar sütun stack-i düzəldildi | Standing rule (memory-ə yazılıb: `feedback-form-layout-density`) |
| 7 | Admin: İdxalçı redaktə modalında Salon UI-si göstərilirdi (real bug) | `businessType` yoxlaması yox idi — düzəldildi (§6) |
| 8 | Admin İdxalçı görünüşü: orijinal ərizə tam göstərilir | Yeni endpoint + paylaşılan komponent (§6) |
| 9 | `.husky/pre-push` gate-i quraşdırıldı | "Testlər keçmədən push olmasın" tələbi (§1.8) |
| 10 | Dealer/Salon/İdxalçı sisteminə 47 yeni backend test (226-a çatdı) | "Bütün case-lər test edilməlidir" tələbi |
| 11 | `docs/DEALERS.md` tam yenidən yazıldı, DB/kod qarşısında doğrulanıb | Köhnə sənəd tam xəyali idi |
| 12 | Bu sənəd (`docs/MASTER.md`) | Sizin bu tapşırığınız |
| 13 | 7 yeni flow sənədi yazıldı: `LISTINGS.md`, `ADMIN.md`, `INQUIRY.md`, `FAVORITES.md`, `ACCOUNT.md`, `REPORTS.md`, `CONTENT.md` | "Koda nə mövcudursa hamısının sənədi olmalıdır" tələbi (§7) |

### 16.2 Açıq — sizin qərarınız/əlinizlə (`PROD_READINESS_TODO.md`-dən, hələ dəyişməyib)

| # | İş | Status |
|---|---|---|
| TODO-1 | SMS provider seçimi (AWS SNS AZ-da rəsmi dəstəklənmir, real test lazımdır) | Seçilməyib |
| TODO-2 | ZeptoMail domeni doğrulanmayıb (`ZEPTOMAIL_TOKEN` boşdur) | Kod hazır, token gözlənilir |
| ~~TODO-3~~ | ✅ 2026-08-18: Email-verifikasiya axını (6 rəqəmli kod, OTP pattern-i ilə eyni) quruldu — `EmailVerificationService`/`EmailVerificationCode`/`V69` migration, `AccountController` §"email/verify/send,confirm", `AccountSummaryResponse.emailVerified`, `apps/public/.../BuyerProfileView.tsx` UI (göndər/təsdiq axını), 11 backend test | `NOTIFICATIONS.md` §4.1 |
| TODO-4 | Lokal `.env.local`-dəki `JWT_SECRET` qısadır | Yalnız local mühit, prod-a aid deyil |

### 16.3 Qərar tələb edir (kod hazırdır, sadəcə seçim lazımdır)

| # | İş | Status |
|---|---|---|
| TODO-5 | Frontend error monitoring (Sentry və s.) | Backend-də var, frontend-də yoxdur |
| TODO-6 | Redis-i prod-da aktivləşdirmək (2+ instance-a keçmədən əvvəl) | Kod hazırdır (`RedisNotificationRelayTest`-lə təsdiqlənib), sadəcə `REDIS_ENABLED=true` + real Redis |
| TODO-7 | S3 bucket adı `cars-media-dev` → `cars-media-prod` | Razılaşdırılıb, təxirə salınıb |
| TODO-8 | `admin.avtoline.az` bağlantısı təsdiqlənməlidir | Addımlar verilib (§13) |
| TODO-9 | RDS backup / CloudWatch alarm / Secrets Manager / admin WAF | Statusu bilinmir |

### 16.4 Bu sessiyada aşkarlanan, hələ qərar verilməmiş maddələr (Dealer araşdırmasından)

| # | İş | Səbəb |
|---|---|---|
| ~~TODO-10~~ | ✅ 2026-08-18: `next-auth` (`apps/public`), `react-hook-form`/`@hookform/resolvers` (hər ikisi) silindi — `npm install` 16 paket sildi, tsc/eslint/vitest hər iki app-da təmiz. **Yeni tapılan:** `zod` `apps/admin`-də də 0 istifadəçilidir (yalnız `apps/public/BuyerProfileView.tsx`-də 1 istifadə var) — silinmədi, çünki tələb olunan əhatədən kənardır, ayrıca qərar tələb edir | §1.4-1.5 |
| TODO-11 | `docs/DEALERS.md`-in yenidən yazılışı commit edilib (`4a0dd2c`) | ✅ Tamamlandı |
| TODO-12 | Köhnə/xəyali sənədlərin (README.md, FRONTEND.md, BACKEND.md, MEDIA.md, MONOREPO.md, LIMITS.md §6, ADMIN_ARCHITECTURE.md, AUTH.md) real koda uyğun yenilənməsi | §15-də tapılıb, hələ düzəldilməyib — böyük iş, ayrıca tapşırıq kimi planlaşdırılmalıdır |
| TODO-13 | `TESTING.md`-in test rəqəmləri (125→226) və e2e spec siyahısı yenilənməlidir | §12-də tapılıb |
| TODO-14 | `dealer_overrides` DB cədvəli — sıfır Java kodu, tam passiv | Ya kodla tamamlanmalı, ya cədvəl silinməli, ya sənəddən "gələcək fikir" kimi işarələnməli |

### 16.5 Bu sessiyada aşkarlanan yeni maddələr (§7-dəki 7 flow araşdırmasından)

| # | İş | Səbəb |
|---|---|---|
| ~~TODO-15~~ | ✅ 2026-08-18: Elan şikayətlərinə (Reports) admin baxış axını quruldu — `AdminController` §"LISTING REPORTS" (list/count/dismiss), `reports.read`/`reports.delete` icazələri (V68), `apps/admin/src/modules/reports/`, 9 backend test. `ReportListingButton` hələ şərh halındadır (SMS/OTP-ni gözləyir, TODO-1) — o hissə bu modulun deyil, auth-un məsuliyyətidir | `REPORTS.md` §3, §5, §6 |
| ~~TODO-16~~ | ✅ 2026-08-17/18: `favorite` (14), `report` (5), `content` (32) test əlavə olundu; `account` +15 (`UserDataDeletionServiceIntegrationTest` 3 + `AccountServiceTest` 12 yeni: `updateProfile`, `deleteAccount`, `AccountDeletionGuard`) | `feedback-strict-test-coverage` standing qaydasına görə boşluq |
| TODO-17 | `Car.priceBadge`/`estimatedFairPrice` — "gecə hesablanır" şərhi var, heç bir `@Scheduled` job yoxdur, ölü sütunlardır | `LISTINGS.md` §1, §8 — ya iş qurulmalı, ya sahələr silinməli |
| ~~TODO-18~~ | ✅ 2026-08-17: `ViewCountRateLimiter` (IP+elan cütü üzrə dedupe) `POST /cars/{id}/view`-ə qoşuldu — test: `ViewCountRateLimiterTest`, `CarControllerTest#recordView_*`. **Yeni tapılan, hələ açıq:** eyni artırma məntiqi `CarService.getCarById` daxilində də var, ona görə `GET /api/mobile/v1/catalog/listings/{id}` (mobil, real istifadədə) rate-limitsiz qalır — ayrıca TODO kimi izlənməlidir | `LISTINGS.md` §6, §15 |
| ~~TODO-19~~ | ✅ 2026-08-17: `PATCH /api/cars/{id}/status` (keçid-yoxlamasız, "rəsmi" approve/reject/archive-a paralel nəzarətsiz yol, sıfır frontend istifadəçisi) endpoint tamamilə silindi; `CarService.updateStatus` yalnız test setup-ı üçün saxlanıldı | `LISTINGS.md` §2, §14 |
| ~~TODO-20~~ | ✅ 2026-08-17: Aydınlaşdırıldı, bug deyil imiş — satıcı-tərəf inquiry thread-ləri `cars.id`-in `ON DELETE CASCADE` FK-si vasitəsilə `purgeListing()` addımında avtomatik silinir. `UserDataDeletionServiceIntegrationTest` (3 test) bunu indi regressiyaya qarşı qoruyur | `ACCOUNT.md` §3, §5 |
| TODO-21 | `location`/`dashboard` modulları üçün ayrıca sənəd yoxdur (kiçik olduqları üçün böyük sənədlərə fold edilib) | §3-də qeyd olunub — lazım gələrsə ayrıca sənəd açıla bilər |

### 16.5b Bu sessiyada aşkarlanan yeni maddələr (real-data QA-dan, 2026-08-09 — bax `QA_REAL_DATA_FINDINGS.md`)

| # | İş | Səbəb |
|---|---|---|
| ~~TODO-22~~ | ✅ 2026-08-18: `ValidationPatterns.AZ_MOBILE_PHONE` — real 6 operator prefiksi (050/051/055/070/077/099, ölkə kodu ilə/onsuz) yoxlanılır, `OtpRequest`/`OtpVerifyRequest`/`MobileOtpVerifyRequest`-ə tətbiq olundu, mobil OpenAPI kontraktı regenerasiya edildi, 18 test (`ValidationPatternsTest`) | — |
| TODO-23 | `DealerTier` (`TIER_1`/`TIER_2`) — admin salon-review təsdiqləyəndə avtomatik `TIER_2`-yə keçir, amma heç bir yerdə davranış fərqi yaratmır (`findByTier()` istifadə olunmur) | `dealer_overrides`-ə bənzər, kiçik miqyaslı dormant sahə |

**Müsbət təsdiqlər (bug DEYİL, sadəcə qeyd):** real-data QA sessiyası (7 mərhələ: real
salon+idxalçı ərizələri, admin təsdiq/rədd, real loqo/cover idxalı, real elan idxalı, çox-alıcılı
mesajlaşma, bildirişlər, "Sifarişlə" flag-inin admin daxil hər kəsə bağlı olması) **heç bir
kritik bug tapmadı** — bax `QA_REAL_DATA_FINDINGS.md` tam nəticə üçün. Təkrar doğrulama üçün:
`npm run qa:dealer-importer -- --phase all`.

### 16.6 Aşağı prioritet / indi lazım deyil (razılaşdırılıb)

- `ORDER_LISTINGS_ENABLED=false` — sifarişlə elan axını test edilməyib, açılmazdan əvvəl yoxlanmalı.
- `NotificationService.carApproved()`/`carRejected()`-ə email trigger — email-verifikasiya axını bitəndən sonra mənalıdır.
- `EmailService`-i generic `send(templateKey, to, vars)` formasına keçirmək.
- §14-dəki flag-lər (Showroom vitrini, Sifarişlə, AI marketinq) — məhsul qərarı ilə bağlıdır, bu sənədin əhatəsində deyil.

---

## 17. Bütün docs/ indeksi

| Sənəd | Mövzu | Status (§15) |
|---|---|---|
| [`DEALERS.md`](./DEALERS.md) | Dealer/Salon/İdxalçı tam arxitekturası | 🟢 |
| [`DATABASE.md`](./DATABASE.md) | Tam DB sxemi — 34 cədvəl, hər sütun/relasiya | 🟢 Yeni |
| [`LISTINGS.md`](./LISTINGS.md) | Elan həyat dövrü, moderasiya, bump, görüntü, telefon reveal | 🟢 Yeni |
| [`ADMIN.md`](./ADMIN.md) | İcazə/rol sistemi, moderasiya növbəsi, istifadəçi idarəsi, statistika | 🟢 Yeni |
| [`INQUIRY.md`](./INQUIRY.md) | Alıcı-satıcı mesajlaşması | 🟢 Yeni |
| [`FAVORITES.md`](./FAVORITES.md) | Sevimlilər (anonim + server rejimi) | 🟢 Yeni |
| [`ACCOUNT.md`](./ACCOUNT.md) | Hesab özəti/profil/silmə | 🟢 Yeni |
| [`REPORTS.md`](./REPORTS.md) | Elan şikayəti + admin baxış axını (ictimai düymə şərh halında qalır, TODO §16-15) | 🟢 |
| [`CONTENT.md`](./CONTENT.md) | CMS statik səhifələr, platform ayarları | 🟢 Yeni |
| [`PRODUCT_STRATEGY.md`](./PRODUCT_STRATEGY.md) | Məhsul strategiyası, hansı flag niyə söndürülüb | 🟢 |
| [`PROD_READINESS_TODO.md`](./PROD_READINESS_TODO.md) | Canlıya çıxmazdan əvvəl açıq işlər | 🟢 |
| [`SEO_TODO.md`](./SEO_TODO.md) | SEO iş tarixçəsi/statusu | 🟢 |
| [`TELEGRAM_TODO.md`](./TELEGRAM_TODO.md) | Telegram OTP — tamamlanmış | 🟢 |
| [`AI.md`](./AI.md) | Moderasiya AI pipeline-ı | 🟢 |
| [`DOMAINS.md`](./DOMAINS.md) | Domain/env/CSP topologiyası | 🟢 |
| [`I18N.md`](./I18N.md) | az/en/ru tərcümə sistemi | 🟢 |
| [`VEHICLE_CATALOG.md`](./VEHICLE_CATALOG.md) | Marka/model/nəsil kataloqu | 🟢 |
| [`SEO.md`](./SEO.md) | SEO strategiyası/implementasiyası | 🟢 |
| [`NOTIFICATIONS.md`](./NOTIFICATIONS.md) | Bildiriş kanal qərarları | 🟢 |
| [`TELEGRAM.md`](./TELEGRAM.md) | Telegram OTP texniki detalı | 🟢 |
| [`BEST_PRACTICES.md`](./BEST_PRACTICES.md) | Ümumi kod stili | 🟢 |
| [`S3-LOCAL-TEST.md`](./S3-LOCAL-TEST.md) | Lokal S3 test qurulumu | 🟢 |
| [`TESTING.md`](./TESTING.md) | Test qatları, necə işə salmaq | 🟡 rəqəmlər köhnəlib |
| [`MONOREPO.md`](./MONOREPO.md) | Monorepo strukturu | 🟡 detallar köhnəlib |
| [`ADMIN_ARCHITECTURE.md`](./ADMIN_ARCHITECTURE.md) | Admin panel strukturu | 🟡 data-fetching qatı köhnəlib |
| [`AUTH.md`](./AUTH.md) | Auth axını | 🟡 NextAuth iddiası yanlış |
| [`AWS.md`](./AWS.md) | AWS necə qurmalı (generic) | 🟡 status göstərmir |
| [`REALTIME.md`](./REALTIME.md) | WebSocket bildiriş arxitekturası | 🟡 kod nümunələri illüstrativ |
| [`FRONTEND.md`](./FRONTEND.md) | Public app stack təsviri | 🔴 köhnəlib |
| [`BACKEND.md`](./BACKEND.md) | Backend konvensiyaları | 🔴 qismən köhnəlib |
| [`MEDIA.md`](./MEDIA.md) | Media upload pipeline-ı | 🔴 əsasən xəyali |
| [`LIMITS.md`](./LIMITS.md) | Elan limitləri, override sistemi | 🔴 §6 yanlış |
| [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) | Dizayn token-ləri | ⚪ doğrulanmayıb |
| [`../README.md`](../README.md) | Layihə giriş sənədi | 🔴 köhnəlib |
| [`../tasks/README.md`](../tasks/README.md) | İlkin faza-əsaslı tapşırıq planı | ⚪ tarixi arxiv, aktiv işə istinad üçün deyil |
| [`MOBILE_APP_TODO.md`](./MOBILE_APP_TODO.md) | Flutter mobil master planı, keyfiyyət qapıları və task ardıcıllığı | 🟢 Kod tam (faza 1-6 bağlı), yalnız faza 7 (store buraxılışı) açıq |
| [`MOBILE_API_CONTRACT.md`](./MOBILE_API_CONTRACT.md) | Backend↔mobil API müqaviləsi, auth fərqləri, contract-test matrisi | 🟢 Cari |
| [`MOBILE_DATA_FLOWS.md`](./MOBILE_DATA_FLOWS.md) | Mobil ekran-səviyyəli data-axını diaqramları | 🟢 Cari |
| [`adr/mobile/`](./adr/mobile/) | Mobil memarlıq qərar sənədləri (5 ADR: platform, tətbiq memarlığı, platform ID-ləri, API/auth müqaviləsi, MVP əhatəsi) | 🟢 Cari |
| [`mobile-release/`](./mobile-release/) | Store buraxılışı: imzalama, store listing mətni, smoke test matrisi, məxfilik açıqlamaları, buraxılış runbook-u | 🟢 Cari |
| [`../apps/mobile/ARCHITECTURE.md`](../apps/mobile/ARCHITECTURE.md) | Mobil qat sərhədləri, təhlükəsizlik qaydaları, generated API paketi | 🟢 Cari |
| [`../apps/mobile/DEPENDENCIES.md`](../apps/mobile/DEPENDENCIES.md) | Mobil asılılıqların əsaslandırılması | 🟢 Cari |
| [`QA_REAL_DATA_FINDINGS.md`](./QA_REAL_DATA_FINDINGS.md) | Real-data (turbo.az) Dealer+İmporter E2E QA nəticələri, 2026-08-09 | 🟢 Yeni — bax `scripts/qa-dealer-importer-e2e.py` |

---

*Bu sənəd `docs/DEALERS.md` və §7-dəki 7 yeni flow sənədi ilə birlikdə oxunmalıdır — hər flow-un
tam detalı öz sənədindədir, burada təkrarlanmayıb. Növbəti böyük struktur dəyişikliyindən sonra
§15/§16 yenilənməlidir. Standing qayda: hər flow dəyişəndə onun sənədi EYNİ dəyişiklikdə
yenilənməlidir (memory `feedback-docs-code-sync`).*
