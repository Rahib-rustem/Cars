# API sorğu auditi (public web)

## Alət
`apps/e2e/tests/public/audit/api-audit.spec.ts` — adi test dəstinə daxil deyil, yalnız `API_AUDIT=1` ilə işləyir.

```bash
API_AUDIT=1 API_AUDIT_OUT=/tmp/audit.json E2E_PUBLIC_URL=http://localhost:3000 \
  npx playwright test tests/public/audit/api-audit.spec.ts
```

Rollar: anonim, alıcı, **alıcı — access token-i bitmiş** (səhifə yenilənməsi), diler. Hər `/api/` sorğusu üçün: metod + URL, status, ölçü, müddət və **onu göndərən kod** (CDP initiator stack, async stack-lərlə). Eyni URL **eyni** yerdən iki dəfə = React StrictMode (yalnız dev); **fərqli** yerlərdən = real təkrar.

## 2026-10-23 tapıntıları və düzəlişlər

| # | Problem | Əvvəl | Sonra |
|---|---|---|---|
| 1 | Access token bitəndən sonra yeniləmə: provayderlər sessiya yoxlanmadan sorğu göndərir (`isAuthenticated` keşdəki istifadəçidən dərhal `true` olurdu) → `unread-count`, `favorites/ids`, `me` 401 alır, refresh, hamısı təkrar; `csrf` 3 dəfə | ~15 sorğu, 4× 401 | **8 sorğu**, yalnız `me` 401 → `refresh` → davam. `AuthContext.isSessionReady` (bootstrap `/auth/me` + refresh bitəndən sonra `true`); bildiriş, mesaj sayğacı, salon, biznes tipi hook-ları onu gözləyir |
| 2 | `GET /auth/csrf` hər səhifə yükləməsində (bootstrap-da, `/auth/me`-dən əvvəl ardıcıl) və hər refresh-dən əvvəl | hər yükləmədə 1–3 | **0** — `@cars/api-client` tokeni yalnız mutasiya edən sorğu cookie tapmayanda bir dəfə alır; 403-də təzə token + bir təkrar; `skipAuthRedirect` (CSRF-dən azad public) sorğular gözləmir |
| 3 | Real təkrar: `GET /dealers/me/salon` — navbar və dashboard sidebar ayrı-ayrı | dashboard səhifəsində 2× | 1× — `dashboardApi.getSalon` 15 s keş; salon yazıları, yoxlama sorğusu və çıxış onu silir |
| 4 | Real təkrar: `GET /vehicle/meta` — elan yaratma görünüşü və forması ayrı-ayrı | 2× | 1× — `vehicleCatalogApi.meta()` səhifə sessiyası üçün bir sorğu (uğursuz cavab keşlənmir) |
| 5 | Arayış dataları `no-store` idi — hər səhifə yenidən yükləyirdi: `/vehicle/meta`, `/vehicle/makes/popular`, `/vehicle/makes/grouped`, `/cities` | hər katalog səhifəsində 3 | `Cache-Control: public, max-age=300` (şəhərlər `Vary: Accept-Language`, axtarış keşlənmir) — 5 dəq ərzində sonrakı səhifələrdə brauzer keşindən. Test: `VehicleCatalogControllerTest.referenceData_isBrowserCacheableFor5Minutes` (real security zənciri ilə) |
| 6 | Mesajlar (alıcı + diler): siyahı və yazışma hər 12 s, sayğac hər 20 s — **gizli tabda da** | açıq tab başına ~600 sorğu/saat | gizli tabda dayanır; tab qayıdanda `focus` dərhal yeniləyir |
| 7 | Məlumat səhifələri (haqqımızda, FAQ, qaydalar…): SSR məzmunu brauzer dərhal yenidən yükləyirdi, sonra hər dəqiqə və hər focus-da | açılışda +1, sonra 60/saat | SSR məzmunu kifayətdir (on-demand revalidate); focus-da ən çox 5 dəqiqədə bir yoxlama |
| — | Əvvəlki düzəlişlər (eyni gün): `/cities` 4× → 1× (paylaşılan siyahı), `unread-count` 2× → 1×, `/dashboard` yönləndirmə dövrəsi | | bax `ACCOUNT.md` |

### Ölçmə (dev, tam səhifə yükləməsi; 5-ci bənd backend restartından sonra əlavə azalma verəcək)

| Rol / səhifə | Əvvəl | Sonra |
|---|---|---|
| alıcı `/`, `/elanlar`, elan | 7 | 6 |
| alıcı `/account` | 9 | 8 (2-si StrictMode, prod-da 6) |
| alıcı, bitmiş token, `/` | ~15 | 8 |
| diler `/dashboard` | 10 | 8 (2-si StrictMode) |
| diler `/dashboard/account` | 6 | 4 |
| diler `/dashboard/create` | 14 | 10 (StrictMode daxil) |

### Qalan (növbəti mərhələ)
- **Bootstrap birləşdirmə:** `me` + `favorites/ids` + `unread-count` (+ diler salonu) bir sorğuda — tam yükləmədə daha −2…−3. Backend + web dəyişikliyi; ayrıca.
- Mesajlar üçün polling əvəzinə WebSocket push (bildirişlər artıq WS ilə gəlir).
- Saytdaxili keçidlərdə (tam yükləmə olmadan) qlobal sorğular təkrarlanmır — yük əsasən ilk açılış/yeniləmədədir.

## Funksional doğrulama (commit-dən əvvəl, 2026-10-23)
İşlək dev serverlərə toxunmadan: ayrıca worktree + dev bazasının kopyası + 13000/13001/18080 portları (S3, WhatsApp, Telegram, AI açarları söndürülüb).
- **Mövcud e2e dəsti A/B:** dəyişikliklərsiz (A) 4 keçdi / 18 uğursuz, dəyişikliklərlə (B) 5 / 17 — yeganə fərq B-də **keçən** bir test; qalan uğursuzluqlar hər iki rejimdə eynidir (bu mühitdə əvvəldən: kaskad 480 ms yarışı, təmiz baza tələb edən admin testi).
- **Dəyişikliyə xüsusi brauzer yoxlamaları** (7): bitmiş token ilə `/account` (A-da 4/4 uğursuz — köhnə 401 zəncirini tutur; B-də keçir), CSRF cookie-siz və köhnə cookie ilə favorit əlavə/silmə, profil saxlama (PUT) + çıxış (POST), diler səhifələrində salon sorğusu (A-da bəzən 2×), elan yaratma səhifəsi, məlumat səhifəsi, keş başlıqları — B-də hamısı keçir. Favorit testinin nadir uğursuzluğu A-da da var (dev kompilyasiyası zamanı erkən klik).
- **Admin panel** (eyni api-client): giriş + marka yarat / redaktə / sil keçir; yeni marka `a<id>` alır, silmə jurnala yazılır.
- **Unit testlər:** `csrfOnDemand.test.ts` (6), `dashboardApi.salonCache.test.ts` (6), `AuthContext.test.tsx` (+3), `VehicleCatalogControllerTest` (+2); public 392, admin 16 test, TypeScript və lint təmiz.
