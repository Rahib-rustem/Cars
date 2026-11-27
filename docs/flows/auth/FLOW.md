# Auth axını (FLOW)

> Sahib: `auth-agent` (`.claude/agents/auth-agent.md`). Format: `docs/flows/README.md`.
> Bütün hallar və testlər: [`CASES.md`](CASES.md). Son yoxlama: **2026-10-24**, budaq
> `docs/auth-flow-and-cases` (dev + `/me` düzəlişi + "bütün cihazlardan çıx" + Telegram söndürülməsi).
> Köhnə `docs/AUTH.md` — tarixçə/dizayn qeydi; ziddiyyət olarsa bu fayl düzdür.
> Sətir nömrələri bu commit-dəki kod üçündür; kod dəyişəndə yenilənir.

Qısaltmalar: `AC` = `backend/src/main/java/com/cars/auth/AuthController.java`,
`MAC` = `…/auth/MobileAuthController.java`, `AS` = `…/auth/AuthService.java`,
`OS` = `…/auth/OtpService.java`, `RTS` = `…/auth/RefreshTokenService.java`,
`JAF` = `…/auth/JwtAuthFilter.java`, `JU` = `…/auth/JwtUtil.java`,
`ACS` = `…/auth/AuthCookieService.java`, `SC` = `backend/src/main/java/com/cars/config/SecurityConfig.java`,
`CTX` = `apps/public/src/shared/contexts/AuthContext.tsx`, `APC` = `packages/api-client/src/index.ts`,
`PUBAPI` = `apps/public/src/shared/libs/api/index.ts`, `OAF` = `apps/public/src/modules/auth/components/OtpAuthFlow.tsx`.

---

## 1. Məqsəd və sərhədlər

Auth domeni **kimin** sorğu göndərdiyini müəyyən edir və sessiyanın bütün ömrünə cavabdehdir:
OTP ilə giriş/qeydiyyat (web + mobil), web sessiyası (HttpOnly cookie + CSRF), mobil sessiya
(Bearer + opaque refresh), refresh rotasiyası və təkrar istifadə aşkarlanması, `/me`, çıxış,
"bütün cihazlardan çıx", `JwtAuthFilter`, auth rate limitləri, deaktiv hesabların kəsilməsi, admin
panel girişi (email + parol) və ilk admin bootstrap-ı, OTP çatdırılma kanalları (SMS / WhatsApp /
Telegram), web `AuthContext` + api-client səssiz refresh və 401 yönləndirməsi, mobil sessiyanın
bərpası/yenilənməsi/çıxışı.

**Auth-a aid deyil (sahibi):**

| Mövzu | Sahib | Auth-un payı |
|---|---|---|
| Elan dərc edərkən OTP (`PublishOtpModal`) | `listing-agent` | eyni `/api/auth/otp/*` endpoint-ləri (§3.1) |
| Qonaq media yükləməsi (CSRF bootstrap) | `media-agent` | `GET /api/auth/csrf` anonim işləməlidir (§3.6) |
| Diler kabineti, biznes müraciəti | `dealer-agent` | rol qaydaları `SC`-də |
| Admin istifadəçi/rol idarəsi, deaktiv etmə | ayrıca agent yoxdur (admin modulu) | deaktivdə `RTS.revokeAllForUser` çağırılır (`admin/AdminService.java:347`, `admin/AdminStaffService.java:106-111`) |
| Hesab silmə (`AccountService`, `UserDataDeletionService`) | ayrıca agent yoxdur (account modulu) — **sahibsiz, sahib təyin olunmalıdır** | mobil silmədə OTP təkrar-autentifikasiyası `OS.verifyExistingAccountOtp` (`OS:184-192`); silmədə refresh-lər ləğv, OTP sətirləri silinir (`account/UserDataDeletionService.java:48-49`) |
| Telegram webhook və hesab bağlama | auth (gizli açarla, 2026-11-09-dan) | `docs/TELEGRAM.md` |
| Push abunəlikləri | bildiriş modulu | logout-all hamısını ləğv edir (`AS:185-193`) |

## 2. Giriş nöqtələri

### 2.1 Backend endpoint-ləri

| Metod | Yol | Kod | Auth (`SC`) | CSRF | Limit |
|---|---|---|---|---|---|
| GET | `/api/auth/csrf` | `AC:31` | permitAll (`SC:119`) | GET | — |
| POST | `/api/auth/otp/send` | `AC:149` | permitAll | **tələb olunur** | nömrə 3/10 dəq (`OS:93-98`), IP `app.otp.ip-max-sends`/`ip-window-minutes` (`OS:89`) |
| POST | `/api/auth/otp/verify` | `AC:157` | permitAll | tələb | kod başına `app.otp.max-attempts` cəhd (`OS:201`) |
| POST | `/api/auth/refresh` | `AC:66` | permitAll (`SC:123`) | tələb | — |
| POST | `/api/auth/logout` | `AC:76` | permitAll | tələb | — |
| POST | `/api/auth/logout-all` | `AC:87` | authenticated (`SC:124`) | tələb | — |
| GET | `/api/auth/me` | `AC:100` | authenticated | GET | — |
| POST | `/api/auth/ws-ticket` | `AC:124` | authenticated | tələb | — |
| POST | `/api/auth/login` | `AC:55` | permitAll | tələb | email + IP uğursuzluq limiti (`AS:142`, `LoginRateLimiter`) |
| GET | `/api/auth/admin/setup-status` | `AC:40` | permitAll | GET | — |
| POST | `/api/auth/admin/register` | `AC:45` | permitAll | tələb | bootstrap kilidi (`AS:73`) |
| POST | `/api/auth/forgot-password` | `AC:133` | permitAll | tələb | yalnız email açıq olanda 3/saat/istifadəçi (`AS:206`); **IP limiti yoxdur** |
| GET | `/api/auth/reset-password/validate` | `AC:138` | permitAll | GET | — |
| POST | `/api/auth/reset-password` | `AC:143` | permitAll | tələb | — |
| * | `/api/auth/**` (başqa) | — | **denyAll** (`SC:126`) | — | — |
| POST | `/api/mobile/v1/auth/otp/send` | `MAC:46` | permitAll (`SC:127`) | yox (`SC:91-92`) | web ilə eyni |
| POST | `/api/mobile/v1/auth/otp/verify` | `MAC:54` | permitAll | yox | web ilə eyni |
| POST | `/api/mobile/v1/auth/refresh` | `MAC:62` | permitAll | yox | — |
| POST | `/api/mobile/v1/auth/logout` | `MAC:67` | permitAll | yox | — |
| POST | `/api/mobile/v1/auth/logout-all` | `MAC:73` | authenticated (`SC:135`) | yox | — |
| GET | `/api/mobile/v1/auth/me` | `MAC:81` | authenticated | yox | — |
| * | `/api/mobile/**` (qaydasız) | — | **denyAll** (`SC:169`) | — | — |
| POST | `/api/mobile/v1/account/deletion/otp`, `DELETE /api/mobile/v1/account` | `mobile/MobileAccountController.java:52,61` | authenticated | yox | OTP limitləri |

Bütün digər domenlərin endpoint-ləri `JAF`-in qurduğu identikliyə və `SC`-nin qaydalarına əsaslanır.

### 2.2 Web (apps/public)

| Marşrut / komponent | Fayl | Qeyd |
|---|---|---|
| `/login` | `app/(auth)/login/page.tsx` → `modules/auth/views/LoginView.tsx` → `BuyerLoginForm.tsx` → `OAF` | yeganə istifadəçi girişi (OTP) |
| `?redirect=` | `shared/hooks/useLoginRedirect.ts` (`safeInternalPath`) | xarici ünvan rədd edilir |
| Sessiya qapısı | `src/middleware.ts:20-49` | `/account/**` (favorites xaric), `/dashboard/**`: `ACCESS_TOKEN` və ya `cars_auth` cookie yoxdursa → `/login?redirect=` (təhlükəsizlik sərhədi **deyil**) |
| Rol qapısı | `shared/components/guards/AuthGuard.tsx` | rol uyğun deyilsə bir dəfə `/auth/me` təkrarı |
| Sessiya vəziyyəti | `CTX` | `user/isLoading/isAuthenticated/isSessionReady/authHint/login/logout/logoutAll` |
| HTTP klient | `APC` + `PUBAPI` | CSRF on-demand, səssiz refresh, `onUnauthorized` |
| Çıxış | `shared/components/layouts/Navbar.tsx:221-224` (Hesab menyusu → Çıxış) | |
| Bütün cihazlardan çıx | `modules/account/views/BuyerProfileView.tsx` → "Təhlükəsizlik" | `/account/profile` |
| Silindi (2026-11-05) | `/forgot-password`, `/reset-password` səhifələri, `DealerLoginForm.tsx`, diler "Şifrəni dəyiş" forması — web-də parolla bağlı heç nə qalmayıb | §3.10 |

### 2.3 Mobil (apps/mobile)

| Ekran / sinif | Fayl |
|---|---|
| OTP ekranı / inline sheet | `features/auth/presentation/otp/otp_screen.dart`, `widgets/inline_otp_sheet.dart`, `widgets/otp_flow_body.dart` |
| OTP vəziyyət maşını | `features/auth/presentation/otp/otp_controller.dart` |
| Sessiya | `features/auth/presentation/session/session_controller.dart` (`restoring/anonymous/authenticated`) |
| Repo | `features/auth/data/auth_repository_impl.dart`, `auth_remote_data_source.dart` |
| Şəbəkə | `core/network/network_providers.dart` (Dio, `AccessTokenInterceptor`, `SessionRefreshInterceptor`, ayrıca refresh Dio) |
| Token saxlama | `core/auth/token_store.dart` (refresh → secure storage `native_refresh_token`; access → yalnız yaddaşda) |
| Bərpa / resume | `app/avtoline_app.dart:42` (`restore()` start-da), `:80-82` (`resumed` → `resume()`) |
| Bütün cihazlardan çıx | `features/settings/presentation/settings_screen.dart` → "Təhlükəsizlik" (yalnız daxil olmuş) |

### 2.4 Admin panel (apps/admin)

| | Fayl |
|---|---|
| Giriş (email + parol) | `src/modules/auth/views/LoginView.tsx:50-89` — `ensureCsrf` → `POST /auth/login`; rol `ADMIN` deyilsə "Email və ya şifrə yanlışdır" göstərir (`:62-65`) |
| Bootstrap | `src/shared/components/AuthBootstrap.tsx:26-46` — `ensureCsrf` + `GET /auth/me`, `ADMIN` deyilsə credentials təmizlənir |
| İlk admin qeydiyyatı | `src/modules/auth/views/RegisterView.tsx` → `/auth/admin/setup-status`, `/auth/admin/register` |
| 401 | `src/services/interceptors/withUnauthorizedRedirect.ts` — bir səssiz refresh (fetch), sonra `/login` (auth səhifələri xaric) |
| Köhnə | `ForgotPasswordView.tsx`, `ResetPasswordView.tsx` (admin üçün email ilə sıfırlama) |

## 3. Axınlar addım-addım

### 3.1 OTP göndərmə (web və mobil ortaq nüvə)

1. **Web:** `OAF:40-64` — `normalizeAzPhone` (`packages/shared/src/phone/azPhone.ts`; saytda `shared/utils/azPhone.ts` onu yenidən export edir) 9 yerli rəqəmi `+994XXXXXXXXX`-ə çevirir; alınmasa
   `auth.error.phone` göstərir və sorğu getmir. `authApi.sendOtp` əvvəl `ensureCsrf()` (həmişə `GET /auth/csrf`), sonra `POST /api/auth/otp/send {phone}`.
   **Mobil:** `otp_controller.dart:29-52` — eyni alqoritm (`core/phone/az_phone.dart`), `POST /api/mobile/v1/auth/otp/send` (CSRF yox).
2. DTO validasiyası: `phone` boş deyil + `^(\+?994|0)?(10|50|51|55|60|70|77|99)\d{7}$` (`common/ValidationPatterns.java`; 010 Azercell və 060 Naxtel 2026-11-27-də əlavə olundu — əvvəl bu kodlu istifadəçilər daxil ola bilmirdi) → səhv olarsa 400 `validation.failed`, `errors.phone=validation.phone|validation.required`.
3. `OS.sendOtp` (`OS:87-119`):
   1. IP limiti: `OtpIpRateLimiter.isBlocked(ClientIp.from(req))` → 409 `auth.otp_rate_limit` (heç nə yazılmır).
   2. Nömrə limiti: son 10 dəqiqədə bu **sətir dəyərində** ≥3 `otp_codes` sətri → 409 `auth.otp_rate_limit` (`OS:94-98`, sərt kodlanıb, konfiqurasiya yoxdur).
   3. 6 rəqəmli `SecureRandom` kod; `otp_codes`-a **SHA-256 hash** (`OS:100-106`), `expires_at = now + app.otp.expiry-minutes`.
   4. IP sayğacı artır (`OS:107`).
   5. Çatdırılma `OS:243-258`: Telegram (yalnız `app.telegram.enabled` **və** token **və** nömrə çat bağlayıbsa) → WhatsApp (`access-token` + `phone-number-id` varsa və Meta qəbul edibsə) → SMS (AWS SNS).
      SMS: `app.sms.enabled=false` və ya `SnsClient` yoxdursa — prod-da 503 `service.sms_unavailable`, qeyri-prod-da səssiz keçir (`OS:260-272`); SNS xətası → 503 (`OS:278-281`).
   6. Cavab `{"message":"OTP sent"}`; kod yalnız `app.otp.expose-code-in-response=true` **və** prod profili deyilsə əlavə olunur (`OS:114-127`).
4. Web: uğurda nömrə saxlanır, kod addımına keçir, 60 s geri sayım (`OAF:56-58,84-95`), dev kodu varsa banner + avtomatik doldurma. Xəta → `getApiErrorMessage` real kodu i18n mətninə çevirir, yoxdursa `auth.error.otp.send`.
   Mobil: kod addımına keçir; **geri sayım yoxdur** (§7).

### 3.2 OTP təsdiqi → sessiya

1. Web: `OAF:66-82` 6 rəqəm → `ensureCsrf()` → `POST /api/auth/otp/verify {phone, code}`. Mobil: `POST /api/mobile/v1/auth/otp/verify {phone, code, deviceId, platform: IOS|ANDROID, appVersion}` (`auth_remote_data_source.dart:33-50`).
2. `OS.consumeOtp` (`OS:194-211`): bu nömrənin ən yeni istifadə olunmamış, vaxtı keçməmiş sətri; yoxdursa 401 `auth.otp_expired`.
   `attempts >= max-attempts` → 401 `auth.otp_limit_exceeded`; hash uyğun deyilsə `attempts+1` **ayrı tranzaksiyada** (REQUIRES_NEW, `OS:206`) commit olunur və 401 `auth.otp_invalid`; uyğunsa `used=true`.
   Kilid yoxdur — paralel sorğular üçün §8, 🐞 AUTH-CONC-001/002.
3. İstifadəçi: `findByPhone(phone)`; yoxdursa yeni `BUYER` (`email = <phone>@otp.placeholder`, `password=""`, `phoneVerified=true`) (`OS:143-154`). `users.phone` unikal deyil — iki sətir olarsa `findByPhone` istisna atır → 500 (🐞 AUTH-OTP-032).
4. Deaktiv → 401 `auth.account_disabled`; tranzaksiya geri qayıdır, kod yanmır (`OS:156-158`).
5. Access JWT (`JU:96-109`) + refresh (`RTS.issue`, `RTS:44-63`; mobil üçün eyni `deviceId`-li aktiv refresh-lər əvvəlcə ləğv edilir, `RTS:46-50`).
   **Rol yoxlanmır** — ADMIN hesabı da OTP ilə ADMIN sessiyası alır (🐞 AUTH-OTP-031).
6. Web cavab: `AuthResponse` (userId, email, ad, soyad, phone, role; **dealerId yoxdur**, `OS:169-176`) + `Set-Cookie` `ACCESS_TOKEN` və `REFRESH_TOKEN` (`AC:167-173`, `ACS:33-47`). Body-də token yoxdur.
   Mobil cavab: `MobileTokenResponse {tokenType:"Bearer", accessToken, accessTokenExpiresInSeconds, refreshToken, user}` (`MAC:87-95`), cookie yazılmır.
7. Web klient: `BuyerLoginForm.tsx:13-18` → `login(response)` (`CTX:204-211`: localStorage `auth_user`, `cars_auth=1` cookie) → `window.location.assign(redirect)` (tam naviqasiya; bootstrap `/me` dealerId-ni gətirir).
   Mobil: `auth_repository_impl.dart:39-70` — access/refresh/userId/phone tam deyilsə xəta; `SessionStore.save` əvvəl refresh-i secure storage-a yazır, sonra access-i yaddaşa (yazma uğursuzsa hər ikisi silinir, `session_store.dart:9-21`).

### 3.3 Hər sorğu: `JwtAuthFilter`

`JAF:30-103`:
1. Token mənbəyi (`JAF:110-120`): yol `/api/mobile/` ilə başlayırsa **yalnız** `Authorization: Bearer …`; əks halda **yalnız** `ACCESS_TOKEN` cookie. Web-də Bearer, mobildə cookie nəzərə alınmır.
2. İmza/format/vaxt xətası (`extract*` istisna atır) → anonim davam (`JAF:45-51`).
3. İstifadəçi `uid` ilə (yoxdursa `sub`=email ilə) DB-dən yüklənir; tapılmasa anonim.
4. Deaktiv → `ACCESS_TOKEN` silinir (Max-Age=0), anonim (`JAF:66-71`).
5. `uid` uyğun + vaxtı keçməyib (`JU:139-145`).
6. `iat_ms <= users.sessions_revoked_at` → cookie silinir, anonim (`JAF:87-92`, `JU:120-132`; `iat_ms` olmayan köhnə tokenlərdə tam saniyə `iat`).
7. Principal = `User` entity, səlahiyyət `ROLE_<DB-dəki rol>` — tokendəki rol yox, DB-dəki rol işləyir.
Anonim sorğu qorunan yola gəlsə `JsonAuthenticationEntryPoint` → 401 `auth.unauthorized`; rol çatmırsa `JsonAccessDeniedHandler` → 403 `auth.forbidden` (log `INFO "Access denied METHOD PATH: …"`). CSRF xətası → 403 **`auth.csrf_invalid`** («Səhifənin sessiyası köhnəlib. Səhifəni yeniləyib yenidən cəhd edin.»), log `WARN "CSRF refused METHOD PATH — no token | token mismatch (header …, cookie …)"` (token dəyərləri yazılmır).
- **Əvvəl (2026-11-26-dək, R3):** CSRF xətası da `auth.forbidden` qaytarırdı və heç nə loglanmırdı — köhnəlmiş səhifəli istifadəçi «icazəniz yoxdur» oxuyurdu, səbəb isə itirdi.
- **İndi:** kod və log səbəbi ayırır; klientin 403-də bir dəfə təkrarı (`APC:111-117`) dəyişmir.

### 3.4 Refresh rotasiyası və təkrar istifadə

`RTS.rotate` (`RTS:68-126`), `@Transactional(noRollbackFor = ApiException)`:
1. Boş → 401 `auth.refresh_invalid`. Hash ilə `SELECT … FOR UPDATE` (`RefreshTokenRepository.java:17-19`); tapılmasa `auth.refresh_invalid`.
2. Artıq ləğv olunub → **həmin sessiya ailəsinin** (`session_id`) bütün aktiv tokenləri ləğv, 401 `auth.refresh_reused` (`RTS:78-83`). Digər cihazlar toxunulmur.
3. Vaxtı keçib → 401 `auth.refresh_expired`. Deaktiv → bütün refresh-lər ləğv, 401 `auth.account_disabled`.
4. Köhnəsi `revoked_at=now`, eyni `session_id`/cihaz ilə yenisi verilir, yeni access JWT.
Web: `POST /api/auth/refresh` cookie-dən oxuyur, iki cookie yazır, body `{"message":"Refreshed"}` (`AC:66-74`). Mobil: body-də `refreshToken`, cavab `MobileTokenResponse`.

**Klient (web):** `APC:107-140` — 401 alan sorğu (credential URL-ləri xaric: `login|register|otp/|forgot-password|reset-password|refresh|csrf` — admin paneli də eyni klientdən istifadə etdiyi üçün siyahı qalır, `APC:39-41`) → **bir** paylaşılan `POST /auth/refresh` (`APC:77-91`; CSRF cookie yoxdursa əvvəl `GET /auth/csrf`) → uğurda sorğu bir dəfə təkrarlanır; refresh uğursuz və ya təkrar sorğu yenə 401 → `onUnauthorized`.
`PUBAPI:19-27`: auth səhifəsində (`/login`; 2026-11-05-dən parol səhifələri yoxdur) heç nə etmir; qalan hər yerdə `auth_user`-i silir və `window.location.href='/login'` (**public səhifələrdə də** — 🐞 AUTH-WEB-061).
403 + mutasiya → CSRF tokeni məcburi yenilənir və sorğu bir dəfə təkrarlanır (`APC:111-117`).
**Mobil:** `SessionRefreshInterceptor` (`session_refresh_interceptor.dart:13-40`) 401 alan sorğunu bir dəfə refresh + replay edir; **`/api/mobile/v1/auth/` yolları istisnadır** — `/auth/me` daxil (🐞 AUTH-MOB-020). `SessionRefreshCoordinator` paralel refresh-ləri birləşdirir; **istənilən** xətada (şəbəkə də) tokenləri silir (`session_refresh_coordinator.dart:31-48`, 🐞 AUTH-MOB-021).

### 3.5 `/me`, bootstrap və resume

- `GET /api/auth/me` (`AC:100-116`): `AS.me` (deaktiv → 401; dealerId DB-dən) + yeni access JWT **yalnız** eyni istifadəçinin canlı (ləğv olunmamış, vaxtı keçməmiş) refresh cookie-si varsa yazılır (`RTS:128-137`). Refresh rotasiya edilmir.
- Mobil `GET /api/mobile/v1/auth/me` — yalnız body, token yazmır.
- **Web bootstrap** (`CTX:123-202`): `useLayoutEffect` cache-dən (`auth_user`) istifadəçini dərhal göstərir; heç bir ipucu (cache və ya `cars_auth`) yoxdursa `/me` çağırılmır. Varsa `GET /auth/me` 4 s timeout ilə; 200 → cache yenilənir; **yalnız 401/403** sessiyanı silir; şəbəkə/5xx/timeout cache-i saxlayır. `isSessionReady` yalnız təsdiqdən sonra true.
  Diqqət: bootstrap `/me` api-client-dən keçir, ona görə 401 → səssiz refresh → uğursuzsa `onUnauthorized` → `/login` (§3.4).
- **Mobil:** start-da `restore()` → `restoreSession()` = refresh (rotasiya) + `/me` (`auth_repository_impl.dart:72-82`); refresh token yoxdursa anonim, şəbəkə çağırışı yox. Tətbiq önə gələndə (`resumed`) `resume()` → `validateSession()` = `/me`; **istənilən** xəta sessiyanı silir və anonim edir (`:84-92`, 🐞 AUTH-MOB-020/022).

### 3.6 CSRF

`SC:70-93`: `CookieCsrfTokenRepository.withHttpOnlyFalse()`, cookie `XSRF-TOKEN`, path `/`, `Secure`/`SameSite`/`Domain` auth cookie-ləri ilə eyni; header `X-XSRF-TOKEN`; maskasız (`SpaCsrfTokenRequestHandler`, `SC:269-287`) — cookie dəyəri = header dəyəri.
İstisnalar (`SC:91-92`): `/ws/**`, `/api/cars/*/view`, `/api/telegram/webhook`, `/api/whatsapp/webhook`, `/api/mobile/**`, `/api/customs/calculate`. Qalan bütün POST/PUT/PATCH/DELETE (permitAll olanlar da) CSRF tələb edir.
Klient: `APC:64-75` — mutasiyada cookie yoxdursa bir dəfə `GET /auth/csrf`; `skipAuthRedirect` çağırışları almır. `ensureCsrf()` (`PUBAPI:30-32`) həmişə yeni token alır — login/OTP/logout/logoutAll əvvəli.

### 3.7 Çıxış

- **Web:** Navbar → Çıxış → `CTX.logout` (`CTX:226-237`): `ensureCsrf` → `POST /api/auth/logout` → server refresh ailəsini ləğv edir və hər iki cookie-ni silir (`AC:76-84`, `RTS:139-145`); **sorğu uğursuz olsa da** lokal sessiya silinir (localStorage, `cars_auth`). Səhifə yönləndirilmir.
- **Mobil:** `auth_repository_impl.dart:94-110` — refresh token body-də `POST …/auth/logout`; server xətası olsa da lokal tokenlər silinir, `SessionController` anonim olur və xətanı saxlayır.
- Access JWT çıxışdan sonra serverdə qara siyahıya düşmür: başqa yerdə saxlanmış nüsxə ≤15 dəq işləyir (`/me` onu artıq uzatmır). "Hamısını dərhal kəs" üçün logout-all (§3.8).

### 3.8 Bütün cihazlardan çıx

1. Web: `/account/profile` → "Təhlükəsizlik" → "Bütün cihazlardan çıx" → təsdiq dialoqu → `CTX.logoutAll` (`CTX:239-243`): `ensureCsrf` → `POST /api/auth/logout-all`; **yalnız uğurda** lokal sessiya silinir, toast + `/login`. Xətada səbəb kartda görünür, istifadəçi daxil qalır.
   Mobil: Tənzimləmələr → "Təhlükəsizlik" (yalnız daxil olmuş) → dialoq → `POST /api/mobile/v1/auth/logout-all` (Bearer); uğursuzluqda tokenlər qalır, şəbəkə xətası üçün ayrıca mətn, qalan xətalarda kod göstərilir.
2. Server `AS.logoutAll` (`AS:185-193`): bütün refresh-lər ləğv, bütün push abunəlikləri ləğv, `users.sessions_revoked_at = now`. Web cavabı cookie-ləri də silir (`AC:87-98`).
3. `JAF` addım 6 bu andan əvvəl verilmiş bütün access tokenləri (cookie və Bearer) dərhal rədd edir; sonrakı girişlər (eyni saniyədə də) işləyir.

### 3.9 Admin girişi və bootstrap

- `POST /api/auth/login` (`AS:140-163`): `LoginRateLimiter.isBlocked(email,IP)` → 429 `auth.login_rate_limit`; istifadəçi yoxdur və ya BCrypt uyğun deyil → uğursuzluq sayılır, 401 `auth.invalid_credentials` (eyni cavab — hesab mövcudluğu açılmır); deaktiv → 401 `auth.account_disabled` (parol düz olandan sonra); parol düz və hesab aktivdirsə, **rol ADMIN deyilsə 403 `auth.password_login_admin_only`**, cookie yazılmır (2026-11-05; əvvəl: rol yoxlanmırdı, istənilən parollu hesab girə bilirdi); uğurda email sayğacı silinir (IP qalır), refresh ilə sessiya.
- OTP ilə yaranan hesabların parolu `""`-dir → heç bir parolla girə bilməz (BCrypt boş hash-i qəbul etmir).
- Bootstrap: `GET /admin/setup-status` → `registrationAllowed` = admin yoxdur və (prod deyil və ya `app.admin.bootstrap-secret` təyin olunub); `requiresBootstrapSecret`. `POST /admin/register` (`AS:71-100`): DB bootstrap kilidi, admin varsa/bağlıdırsa 403 `auth.admin_bootstrap_closed`, sirr təyin olunubsa sabit-zamanlı müqayisə → 403 `auth.admin_bootstrap_secret_invalid`, email təkrarı → 400 `auth.email_in_use`; super admin profili yaradılır; cavab 201, access cookie (refresh yox).

### 3.10 Parol axınları — yalnız admin paneli (2026-11-05)

Sahibin qərarı: **şifrə ilə giriş yalnız adminlər üçündür**, dilerlər və alıcılar yalnız telefon + OTP ilə girir.

| | Əvvəl | İndi |
|---|---|---|
| Web `/forgot-password`, `/reset-password`, `DealerLoginForm.tsx` | birbaşa URL ilə açılırdı, istifadəçi axınında yeri yox idi | **silindi** |
| Diler "Şifrəni dəyiş" (`DealerAccountView`) + `POST /api/dashboard/change-password` + `AS.changePassword` + `ChangePasswordRequest` + `auth.current_password_incorrect` | OTP hesabında həmişə 401 qaytarırdı | **silindi** (endpoint 404) |
| `POST /api/auth/login` | rol yoxlanmırdı | ADMIN olmayana 403 `auth.password_login_admin_only` |
| `POST /api/auth/forgot-password` | istənilən hesaba link | yalnız ADMIN-ə link; qalanlarına eyni generic cavab, token yaranmır |
| `POST /api/auth/reset-password` | istənilən hesabın parolunu dəyişirdi | token ADMIN-ə aid deyilsə 401 `auth.reset_token_invalid` |

Admin panelinin giriş və parol bərpası (`apps/admin` `LoginView`, `ForgotPasswordView`, `ResetPasswordView`) dəyişmir. Reset linki 1 saat; çatdırılma admin klienti üçün həmişə email (`AS.forgotPassword`). Email söndürülü **və** prod deyilsə link cavabda `devResetUrl` kimi qaytarılır. Reset refresh-ləri ləğv edir, `sessions_revoked_at` qoymur — mövcud access tokenlər ≤15 dəq işləyir.

### 3.11 Telegram / WhatsApp kanalları — hazırkı vəziyyət

| Kanal | Vəziyyət | Kod |
|---|---|---|
| SMS (AWS SNS) | prod-da `SMS_ENABLED=true` (`application-prod.properties:39`); dev/test/stend-də söndürülü | `OS:260-282` |
| Telegram | **açıq** (2026-11-09, owner; 2026-10-24-dən söndürülü idi): token varsa işləyir; `TELEGRAM_WEBHOOK_SECRET` təyin olunanda webhook açarsız/yanlış açarla 401, təyin olunmayıbsa yoxlamır (açıq risk); söndürülü 404; web keçidi görünür (`PUBLIC_TELEGRAM_ENABLED=true`, `packages/shared/src/product/flags.ts`) | `telegram/TelegramService.java:38-40`, `docs/TELEGRAM.md` |
| WhatsApp | `WHATSAPP_ACCESS_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` təyin olunarsa **aktivdir** və SMS-dən əvvəl gəlir; template yoxdursa freeform mətn (yalnız 24 saatlıq pəncərədə çatır). Prod-da təyin olunub-olunmadığı **yoxlanmayıb** | `whatsapp/WhatsAppService.java:44-70` |

`docs/TELEGRAM.md`-dəki "Kodda WhatsApp inteqrasiyası yoxdur" cümləsi köhnəlib — `WhatsAppService` mövcuddur.

## 4. Məlumat və vəziyyət modeli

**`otp_codes`** (V3, V51, V54): `id`, `phone VARCHAR(20)`, `code VARCHAR(64)` (SHA-256 hex), `expires_at`, `attempts`, `used`, `created_at`; indeks `phone`, `expires_at`. Sətir silinmir — `used`/`expires_at`/`attempts` keçərliliyi idarə edir. `OtpRepository.deleteExpiredAndUsed` **heç yerdən çağırılmır** (cədvəl böyüyür).
**`refresh_tokens`** (V50, V64): `user_id FK CASCADE`, `token_hash VARCHAR(64) UNIQUE` (SHA-256 hex; xam token heç vaxt saxlanmır), `session_id UUID` (rotasiya ailəsi), `client_type WEB|MOBILE`, `device_id`, `platform IOS|ANDROID`, `app_version`, `expires_at`, `revoked_at`, `created_at`. `deleteExpiredOrRevokedBefore` də **çağırılmır**.
**`users`**: `phone` (unikal **deyil**), `email` (unikal; OTP hesablarında `<phone>@otp.placeholder`), `password` (OTP hesablarında `""`), `enabled`, `disabled`, `role`, `telegram_chat_id`, `sessions_revoked_at` (V109).
**`password_reset_tokens`** (V7, V51): `token` = SHA-256 hash, `used`, `expires_at`.

**Access JWT** (HS256/384 açar uzunluğuna görə; `JU:92-109`): `sub`=email, `uid`, `iat`, `iat_ms`, `exp` (= `app.jwt.expiration-ms`, defolt 15 dəq). Rol/icazə tokendə **yoxdur** — DB-dən oxunur.
**Refresh**: 32 təsadüfi bayt, base64url, opaque; ömür `app.jwt.refresh-expiration-ms` (30 gün).

**Cookie-lər** (`ACS`, `SC:70-78`):

| Ad | Path | Ömür | HttpOnly | Secure | SameSite | Domain |
|---|---|---|---|---|---|---|
| `ACCESS_TOKEN` | `/` | 900 s | bəli | `COOKIE_SECURE` | `COOKIE_SAME_SITE` (None yalnız Secure ilə, əks halda Lax) | `COOKIE_DOMAIN` |
| `REFRESH_TOKEN` | `/api/auth` | 2 592 000 s | bəli | eyni | eyni | eyni |
| `XSRF-TOKEN` | `/` | sessiya | **xeyr** (JS oxuyur) | eyni | eyni | eyni |
| `cars_auth` (klient) | `/` | 30 gün | xeyr | https-də | Lax | — (`CTX:58-67`) — yalnız UI ipucu |
| `locale` | `/` | 1 il | xeyr | — | lax | — |

**Web localStorage:** `auth_user` (`{id,email,firstName,lastName,phone,role,dealerId}`), köhnə `auth_token` təmizlənir. Admin: `localStorage` remembered email.
**Mobil:** refresh → `FlutterSecureStorage` açar `native_refresh_token` (iOS `first_unlock_this_device`), access → yalnız RAM (`AccessTokenStore`), cihaz id → secure storage `app_installation_id`.

## 5. Qaydalar və limitlər (konfiqurasiya)

| Xassə | Env | Defolt | Təsir |
|---|---|---|---|
| `app.jwt.secret` | `JWT_SECRET` | boş | boşdursa qeyri-prod-da `secret-dev-fallback`; prod-da boş və ya bilinən dev dəyəri → start olmur (`JU:49-65`) |
| `app.jwt.secret-dev-fallback` | — | repo dəyəri | yalnız qeyri-prod |
| `app.jwt.expiration-ms` | `JWT_EXPIRATION_MS` | 900000 (15 dəq) | access JWT + cookie ömrü + mobil `accessTokenExpiresInSeconds` |
| `app.jwt.refresh-expiration-ms` | `JWT_REFRESH_EXPIRATION_MS` | 2592000000 (30 gün) | refresh ömrü + cookie |
| `app.cookie.domain` | `COOKIE_DOMAIN` | boş | auth + CSRF cookie domeni |
| `app.cookie.secure` | `COOKIE_SECURE` | false | Secure; true olanda HSTS da (`SC:106-113`) |
| `app.cookie.same-site` | `COOKIE_SAME_SITE` | Lax | Lax/Strict/None (None Secure tələb edir) |
| `app.otp.expiry-minutes` | — | 5 | kod ömrü (SMS mətnində "5 dəqiqə" sərt yazılıb, `OS:248,276`) |
| `app.otp.max-attempts` | — | 3 | kod başına səhv cəhd |
| nömrə limiti | — (kodda) | 3 / 10 dəq | `OS:94-96` |
| `app.otp.ip-max-sends` | `OTP_IP_MAX_SENDS` | 10 | IP başına göndəriş (e2e stend: 1000) |
| `app.otp.ip-window-minutes` | `OTP_IP_WINDOW_MINUTES` | 10 | IP pəncərəsi |
| `app.otp.expose-code-in-response` | `OTP_EXPOSE_CODE` | false (prod-da həmişə false) | kodun cavabda qaytarılması (yalnız lokal/stend) |
| `app.sms.enabled` | `SMS_ENABLED` | false (prod: true) | SNS ilə göndəriş |
| `app.login.max-failures` | `LOGIN_MAX_FAILURES` | 10 | email və ya IP üzrə uğursuz giriş |
| `app.login.window-minutes` | `LOGIN_WINDOW_MINUTES` | 15 | |
| `app.redis.enabled` | `REDIS_ENABLED` | false (prod: true) | limit sayğacları Redis-də (çox instansiya) / yaddaşda |
| `app.telegram.enabled` | `TELEGRAM_ENABLED` | **true** (2026-11-09; əvvəl false) | Telegram OTP/link/reset — token olmadan təsirsiz |
| `app.telegram.webhook-secret` | `TELEGRAM_WEBHOOK_SECRET` | boş → webhook yoxlanmır | webhook-un `X-Telegram-Bot-Api-Secret-Token` yoxlaması (`setWebhook` `secret_token`) |
| `app.telegram.bot-token`, `bot-username` | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` | boş | |
| `app.whatsapp.access-token`, `phone-number-id` | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | boş | ikisi də varsa WhatsApp kanalı açıqdır |
| `app.whatsapp.otp-template-name/-lang` | `WHATSAPP_OTP_TEMPLATE_NAME/_LANG` | boş / az | template yoxdursa freeform |
| `app.admin.bootstrap-secret` | `ADMIN_BOOTSTRAP_SECRET` | boş | prod-da boşdursa bootstrap bağlıdır |
| `app.password-reset.expiry-hours` | — | 1 | köhnə axın |
| `app.password-reset.max-requests-per-hour` | — | 3 | yalnız email açıq olanda |
| `app.email.enabled` | `EMAIL_ENABLED` | false (prod: true) | reset linki emaillə / dev-də cavabda |
| `app.frontend.url`, `app.admin.frontend.url` | `FRONTEND_URL`, `ADMIN_FRONTEND_URL` | localhost:3000/3001 | reset linkinin bazası |
| `app.cors.allowed-origins` | `CORS_ORIGINS` | localhost | credentials ilə CORS |
| Web: `PUBLIC_TELEGRAM_ENABLED` | kod sabiti | true (2026-11-09; əvvəl false) | "Telegram ilə əldə edin" keçidi (bot adı da lazımdır) |
| Web: `BOOTSTRAP_TIMEOUT_MS` | kod sabiti | 4000 | `/me` gözləmə (`CTX:56`) |
| Web: geri sayım | kod | 60 s | yalnız UI; server nömrə limiti ayrıca |
| Web: axios timeout | kod | 15 s | `APC:52` |
| Mobil: Dio timeout | kod | connect 15 s, receive/send 30 s | `network_providers.dart:70-72` |

## 6. Xətalar

Cavab formatı `{status, code, message?, errors?}`. Web mətni: `getApiErrorMessage` → `ERROR_I18N_KEYS[code] ?? error.<code>` (`packages/shared/src/errors/mapApiError.ts:168-176`), tapılmasa çağıranın fallback-i (konsola real kod yazılır).
Mobil mətni: OTP ekranında `otp_flow_body.dart:51-60`, Tənzimləmələr "çıx"da `settings_screen.dart` (şəbəkə → ayrıca mətn, qalan → kod göstərilir).

| `ErrorCode` (kod) | HTTP | Nə vaxt | Web-də (az) | Mobildə (az) |
|---|---|---|---|---|
| `AUTH_OTP_RATE_LIMIT` (`auth.otp_rate_limit`) | **409** | nömrə 3/10 dəq və ya IP limiti | "Çox tez-tez kod tələb etdiniz. Bir az gözləyin." | "Çox sayda sorğu göndərildi. Bir qədər gözləyin." |
| `AUTH_OTP_INVALID` (`auth.otp_invalid`) | 401 | səhv kod | "Kod yanlışdır. Yenidən cəhd edin." | "Kod yanlışdır. Yenidən yoxlayın." |
| `AUTH_OTP_EXPIRED` (`auth.otp_expired`) | 401 | kod yoxdur/vaxtı keçib/istifadə olunub | "Kodun vaxtı keçib. Yeni kod tələb edin." | "Kodun vaxtı keçib. Yeni kod tələb edin." |
| `AUTH_OTP_LIMIT_EXCEEDED` (`auth.otp_limit_exceeded`) | 401 | 3 səhv cəhddən sonra | "Cəhd limiti aşıldı. Yeni kod tələb edin." | "Kod cəhdlərinin limiti bitib. Yeni kod tələb edin." |
| `SMS_UNAVAILABLE` (`service.sms_unavailable`) | 503 | prod-da SMS yoxdur/SNS xətası | "SMS göndərilmədi. Bir az sonra cəhd edin." | **"Giriş zamanı xəta baş verdi…"** (generic, 🐞 AUTH-MOB-030) |
| `AUTH_ACCOUNT_DISABLED` (`auth.account_disabled`) | 401 | deaktiv hesab (OTP, login, refresh, /me) | "Hesab deaktiv edilib" | OTP-də generic (🐞 AUTH-MOB-030) |
| `AUTH_UNAUTHORIZED` (`auth.unauthorized`) | 401 | anonim qorunan yol | səssiz refresh → uğursuzsa `/login` | refresh + replay; uğursuzsa anonim |
| `AUTH_FORBIDDEN` (`auth.forbidden`) | 403 | rol yetmir; **CSRF xətası** | klient CSRF-i yeniləyib bir dəfə təkrarlayır; sonra "Bu əməliyyat üçün icazəniz yoxdur" | — (mobil CSRF-siz) |
| `AUTH_REFRESH_INVALID` / `_EXPIRED` / `_REUSED` | 401 | refresh boş/tapılmadı, vaxtı keçib, təkrar istifadə | istifadəçi görmür — `onUnauthorized` → `/login` | istifadəçi görmür — tokenlər silinir, anonim |
| `AUTH_INVALID_CREDENTIALS` | 401 | parol/email səhv | admin: "Email və ya şifrə yanlışdır" | — |
| `AUTH_LOGIN_RATE_LIMIT` (`auth.login_rate_limit`) | 429 | 10 uğursuzluq/15 dəq (email və ya IP) | "Çox sayda uğursuz giriş cəhdi…" (fallback `error.<code>`) | OTP ekranında rate-limit mətni (backend OTP-də bu kodu vermir) |
| `AUTH_ADMIN_BOOTSTRAP_CLOSED` | 403 | admin var / prod-da sirr yox | "Admin qeydiyyatı artıq bağlanıb" | — |
| `AUTH_ADMIN_BOOTSTRAP_SECRET_INVALID` | 403 | səhv quraşdırma kodu | "Quraşdırma kodu yanlışdır" | — |
| `AUTH_EMAIL_IN_USE` | 400 | bootstrap email təkrarı | "Bu email artıq qeydiyyatdan keçib" | — |
| `AUTH_RESET_TOKEN_INVALID` / `_EXPIRED` | 401 | köhnə reset axını | "Sıfırlama linki etibarsızdır" / "…vaxtı keçib" | — |
| `AUTH_CURRENT_PASSWORD_INCORRECT` | 401 | köhnə şifrə dəyişmə | "Cari şifrə yanlışdır" | — |
| `AUTH_USER_NOT_FOUND` | 401 | şifrə dəyişmədə istifadəçi yoxdur | "İstifadəçi tapılmadı" | — |
| `USER_NOT_FOUND` (`user.not_found`) | 404 | hesab silmə OTP-də istifadəçi yoxdur | — | generic |
| `VALIDATION_FAILED` + `errors.phone=validation.phone/required` | 400 | DTO | "Düzgün mobil nömrə daxil edin" (web əvvəl öz yoxlamasını edir: "Düzgün nömrə daxil edin") | klient `authPhoneInvalid` (sorğu getmir) |
| `REQUEST_BODY_INVALID` | 400 | pozulmuş JSON | fallback | generic |
| `INTERNAL_ERROR` | 500 | gözlənilməz (məs. eyni nömrəli iki hesab, 🐞 AUTH-OTP-032) | send: "Kod göndərilmədi. Yenidən cəhd edin."; verify: **"Kod yanlışdır"** (🐞 AUTH-WEB-040) | generic |
| (cavab yoxdur — şəbəkə/timeout) | — | | send: "Kod göndərilmədi…"; verify: **"Kod yanlışdır…"** (🐞 AUTH-WEB-040) | "İnternet bağlantısı yoxdur" |
| `AUTH_ADMIN_REGISTER_FORBIDDEN` | — | ErrorCode-da var, **heç yerdə atılmır** | — | — |

Qeyd: rate limit OTP-də **409**, login-də **429** — eyni məna, fərqli status (§9).

## 7. Web ↔ mobil uyğunluğu

| Funksiya | Web | Mobil | Fərq / səbəb |
|---|---|---|---|
| OTP send/verify | ✅ cookie | ✅ Bearer | eyni `OtpService` |
| Nömrə normallaşdırma | `azPhone.ts` | `az_phone.dart` (eyni alqoritm) | server normallaşdırmır (🐞 AUTH-OTP-030) |
| Resend geri sayımı | 60 s | **yoxdur** | yalnız server limiti qoruyur |
| SMS kodunu avto-doldurma | **yoxdur** (`autocomplete="one-time-code"` yox, 🐞 AUTH-WEB-054) | `AutofillHints.oneTimeCode` | |
| Real səbəb göstərmə | bütün kodlar | `account_disabled`, `sms_unavailable` generic (🐞 AUTH-MOB-030) | |
| Şəbəkə xətası verify-də | "Kod yanlışdır" (🐞 AUTH-WEB-040) | "İnternet bağlantısı yoxdur" | |
| Access token ömrü | 15 dəq cookie | 15 dəq, yalnız RAM | |
| Refresh saxlama | HttpOnly cookie `/api/auth` | Keychain/Keystore | |
| Cihaz başına sessiya | hər giriş yeni ailə | eyni `deviceId` köhnəni əvəzləyir | mobil cihazı tanıyır |
| Açılışda bərpa | cache + `/me` (refresh yalnız 401-də) | həmişə refresh + `/me` | |
| Arxa plandan qayıdış | yoxdur (növbəti sorğu 401→refresh) | `/me`; 401-də refresh **yoxdur** → çıxış (🐞 AUTH-MOB-020) | |
| Offline açılış | cache qalır | tokenlər silinir (🐞 AUTH-MOB-021/022) | |
| Çıxış | ✅ (server xətasında da lokal) | ✅ (eyni) | |
| Bütün cihazlardan çıx | ✅ profil → Təhlükəsizlik | ✅ Tənzimləmələr → Təhlükəsizlik | eyni server əməliyyatı |
| Hesab silmə | təsdiq dialoqu, **OTP tələb olunmur** | OTP təkrar-autentifikasiyası | owner qərarı lazımdır |
| Telegram | OTP addımında bot keçidi (bot adı varsa) | yoxdur | 2026-11-09-dan açıq (gizli açarla); mobil keçid yoxdur |
| CSRF | lazımdır | yox | brauzer təhdid modeli |
| az/en/ru | ✅ (`authI18n.test.ts`) | ✅ ARB | |

## 8. Təhlükəsizlik

| Təhdid | Müdafiə (kod) | Test |
|---|---|---|
| OTP brute-force (ardıcıl) | kod başına 3 cəhd (`OS:201-208`), REQUIRES_NEW sayğac | AUTH-OTP-045 🧪 |
| OTP brute-force (**paralel**) | **yoxdur** — `attempts` kilidsiz oxunur; 10 paralel sorğunun hamısı müqayisə olundu | 🐞 AUTH-CONC-001 |
| Bir kodla bir neçə sessiya | `used` kilidsiz; mövcud hesabda 10 paralel verify → 10 sessiya | 🐞 AUTH-CONC-002 |
| SMS bombing / xərc | nömrə 3/10 dəq, IP 10/10 dəq; **format variantları limiti 4 dəfə artırır** | AUTH-OTP-007/009 🧪, 🐞 AUTH-OTP-030 |
| IP saxtalaşdırma | public peer `X-Forwarded-For`-dan üstündür (`common/ClientIp.java:14-27`) — prod-da proxy arxasında real IP-nin necə gəldiyi **yoxlanmayıb** | AUTH-RATE-004 🧪 |
| OTP/refresh/reset sızması DB-dən | SHA-256 hash (`OS:103`, `RTS:54`, `AS:228`) | AUTH-OTP-002 🧪 |
| Kodun cavabda sızması | yalnız açıq bayraq + qeyri-prod | AUTH-OTP-018/019 |
| Admin parolunun yan keçilməsi | **yoxdur** — ADMIN telefonu ilə OTP ADMIN sessiyası verir | 🐞 AUTH-OTP-031 |
| JWT saxtalaşdırma | HMAC imza yoxlanır, `alg=none` rədd, `uid` DB ilə müqayisə, rol DB-dən | AUTH-SESSION-001…008 |
| Oğurlanmış refresh | rotasiya + təkrar istifadədə ailənin ləğvi | AUTH-REFRESH-006 🧪 |
| Oğurlanmış access cookie | 15 dəq; `/me` artıq uzatmır; logout-all dərhal kəsir | AUTH-ME-001 🧪, AUTH-LOGOUTALL-001 🧪 |
| XSS ilə token oğurluğu | HttpOnly cookie; mobil token RAM/Keychain | AUTH-COOKIE-006 (e2e) |
| CSRF | double-submit, permitAll mutasiyalar da | AUTH-CSRF-*, M09 🧪 |
| Bearer ilə web CSRF-in yan keçilməsi | Bearer yalnız `/api/mobile/` (`JAF:110-120`) | AUTH-SESSION-010 🧪 |
| Deaktiv istifadəçi | filter, OTP, refresh, `/me`, login hamısı yoxlayır | AUTH-SESSION-006 🧪, AUTH-OTP-050 🧪 |
| Open redirect | `safeInternalPath` | AUTH-WEB-021 |
| Hesab mövcudluğunun açılması | login və forgot-password eyni cavab; **OTP isə açır** (yeni nömrəyə hesab yaradılır — bu dizayndır) | AUTH-LOGIN-003 |
| Admin bootstrap | admin varsa bağlı; prod-da sirr məcburi; DB kilidi | AUTH-ADMINBOOT-001 (sirr halları ❌) |
| Telegram webhook saxtalaşdırması | **açıq risk** (owner, 2026-11-09): yalnız `TELEGRAM_WEBHOOK_SECRET` təyin olunanda yoxlanır → açarsız/yanlış 401 | TelegramWebhookControllerTest |
| Paralel refresh (iki tab) | sətir kilidi seriallaşdırır; uduzanlar "reuse" sayılır və **sessiyanı bitirir** (strict reuse detection-un bilinən güzəşti) | AUTH-CONC-004 🧪 |

**Açıq risklər:** §9-dakı 🐞 maddələri; `otp_codes`/`refresh_tokens` təmizlənmir; `/forgot-password` IP limitsiz; WhatsApp freeform OTP-nin real çatdırılması yoxlanmayıb.

## 9. Məlum boşluqlar və qərarlar

**Qərarlar:**
- 2026-10-24 (owner): Telegram OTP/link söndürülür — webhook gizli açarla yoxlanana qədər.
- 2026-11-09 (owner, müvəqqəti): Telegram əvvəlki konfiqurasiya ilə geri açılır; webhook açarı isteğe bağlıdır (təyin olunanda yoxlanır).
- 2026-10-24 (owner): "Bütün cihazlardan çıx" web + mobil; `/me` yalnız canlı refresh ilə uzadır.
- Web girişi yalnız OTP; parol səhifələri 2026-11-05-də silindi, parol girişi yalnız admin üçündür (§3.10).

**Açıq (🐞 — CASES.md, FLOW-HEALTH.md):**

| ID | Problem | Yer | Təklif |
|---|---|---|---|
| AUTH-OTP-030 | Server nömrəni normallaşdırmır → limit 4 formatda ayrı, eyni nömrəyə ikinci hesab mümkün | `OS:88-98,143` | DTO/servisdə `+994XXXXXXXXX`-ə normallaşdırmaq |
| AUTH-OTP-031 | ADMIN hesabı OTP ilə ADMIN sessiyası alır | `OS:143-177` | OTP verify-də `role==ADMIN` → 403 (owner qərarı) |
| AUTH-OTP-032 | `users.phone` unikal deyil → iki hesabda OTP 500 | `OS:143,244` | unikal indeks + mövcud dublikatların həlli |
| AUTH-CONC-001 | Paralel səhv cəhdlər 3-ü aşır | `OS:194-211` | sətri `FOR UPDATE` ilə oxumaq və ya şərtli atomik `UPDATE … WHERE attempts < max` |
| AUTH-CONC-002 | Bir kod paralel bir neçə sessiya verir | `OS:194-211` | `UPDATE otp_codes SET used=true WHERE id=? AND used=false` və nəticə 1 deyilsə rədd |
| AUTH-WEB-040 | Verify-də şəbəkə xətası "Kod yanlışdır" göstərir, xanaları silir | `OAF:76-79` | `isNetworkOrTimeoutError` → `common.error.network`, kodu saxla |
| AUTH-WEB-053 | OTP xanalarının accessible name-i yoxdur | `OtpInput.tsx:55-77` | `aria-label` ("Kodun N-ci rəqəmi") |
| AUTH-WEB-054 | `autocomplete="one-time-code"` yoxdur | `OtpInput.tsx` | ilk xanaya əlavə |
| AUTH-WEB-061 | Sessiyası başqa yerdə bitmiş ziyarətçi public səhifədən `/login`-ə atılır (bootstrap `/me`) | `PUBAPI:19-27`, `CTX:161` | bootstrap `/me`-ni `skipAuthRedirect` ilə çağırmaq və ya `onUnauthorized`-i yalnız qorunan yollarda yönləndirmək |
| AUTH-MOB-020 | Tətbiq 15 dəq+ arxa fonda qaldıqdan sonra qayıdanda çıxış edir | `session_refresh_interceptor.dart:19-24` | istisnanı `/auth/refresh|otp|logout`-a daraltmaq (`/auth/me` refresh olunsun) |
| AUTH-MOB-021 | Offline açılışda refresh token silinir | `session_refresh_coordinator.dart:44-47` | yalnız 401/400-də sil, şəbəkə xətasında saxla |
| AUTH-MOB-022 | Offline resume-da sessiya silinir | `auth_repository_impl.dart:84-92` | `NetworkFailure`-da silmə |
| AUTH-MOB-030 | `account_disabled`, `sms_unavailable` mobil OTP-də generic | `otp_flow_body.dart:51-60` | ARB mətnləri + mapping |

**Zəif yerlər (bug deyil, qərar lazımdır):** rate limit 409 vs 429; reset/şifrə dəyişmə `sessions_revoked_at` qoymur; admin panel ADMIN olmayan login-də cookie-ləri saxlayır; `/forgot-password` IP limitsiz; `otp_codes` və `refresh_tokens` heç vaxt təmizlənmir; iki tab eyni anda refresh edəndə sessiya bitir; web hesab silmə OTP-siz (mobil ilə fərq); profil "Təhlükəsizlik" kartı masaüstündə tək düymə ilə tam en (sıxlıq qaydası); hesab silmə axınının sahibi yoxdur.

**Yoxlanmayıb:** real SMS/WhatsApp çatdırılması; prod proxy arxasında `ClientIp`; Redis limit store; mobil ekranların real cihazda görünüşü (tap avtomatlaşdırması yoxdur — yalnız widget testləri); admin panel auth UI (testi yoxdur).

## 10. Dəyişiklik tarixçəsi

| Tarix | Əvvəl → indi | Commit |
|---|---|---|
| 2026-10-24 | `/me` yalnız access cookie ilə yeni access yazırdı (oğurlanmış cookie özünü əbədi uzadırdı) → yalnız eyni istifadəçinin canlı refresh cookie-si ilə | `9ea460fd` |
| 2026-10-24 | Telegram token varsa aktiv idi, webhook həmişə bağlayırdı → `app.telegram.enabled=false` defolt, webhook 404, web keçidi gizli | `b7a9a7cf` |
| 2026-11-09 | söndürülü → açıq (token ilə, əvvəlki kimi); isteğe bağlı `TELEGRAM_WEBHOOK_SECRET` — təyin olunanda webhook açarsız/yanlış açarla 401; açarsız işləyəndə açılışda log xəbərdarlığı; web keçidi görünür | `fix/telegram-reenable` |
| 2026-10-24 | "Bütün cihazlardan çıx" UI yox idi, mövcud access tokenlər 15 dəq yaşayırdı → web/mobil düymə; refresh + push ləğvi + `sessions_revoked_at`, `iat_ms` | `84f2bab0` |
| 2026-10-24 | Auth üçün yalnız köhnəlmiş `docs/AUTH.md` var idi → bu FLOW.md + CASES.md (kodda davranış dəyişikliyi yoxdur; yeni testlər, 🐞 qeydləri) | bu budaq |
| 2026-10-25 | Paralel OTP verify-lər 3 cəhd limitini keçir, bir kod 10 sessiya açırdı → hər müqayisə atomik "cəhd yeri" tutur (`claimAttempt`, REQUIRES_NEW), kod `UPDATE … WHERE used=false` ilə bir dəfə işlənir (AUTH-CONC-001/002); nömrə hər yazılışda ayrıca limit/hesab idi → `AzPhone.normalize` (+994XXXXXXXXX) send/verify girişində (AUTH-OTP-030) | `769192d7` |
| 2026-10-25 | Web: sessiyası bitmiş ziyarətçi public səhifədən `/login`-ə atılırdı → yalnız `isSessionGatedPath` səhifələrində yönləndirmə (AUTH-WEB-061); verify-də şəbəkə xətası "Kod yanlışdır" + kodu silirdi → bağlantı mesajı, kod qalır (AUTH-WEB-040); OTP xanaları adsız, SMS avto-doldurmasız idi → `aria-label` (az/en/ru) + `autocomplete="one-time-code"` (AUTH-WEB-053/054) | `e0c2467b` |
| 2026-10-25 | Mobil: 15 dəq+ arxa fondan sonra `/me` refresh olunmurdu → interceptor yalnız `otp/`, `refresh`, `logout`-u ötürür (AUTH-MOB-020); offline/5xx soyuq start və resume sessiyanı silirdi → yalnız server rəddi (400/401/403) silir (AUTH-MOB-021/022); `account_disabled`/`sms_unavailable` ümumi xəta göstərirdi → real səbəb, web ilə eyni mətn (AUTH-MOB-030) | `6f7a32f2` |

## Diler komandası və sessiya (2026-11-05)

**Əvvəl:** sessiyadakı `dealerId` yalnız salonun sahibinə verilirdi (`dealerRepository.findByUserId` = `dealers.user_id`).
**İndi:** salonun aktiv üzvü (MANAGER/STAFF) də həmin salonun `dealerId`-ni alır; dəvəti qəbul edəndə
`users.role` BUYER → DEALER, çıxarılanda (öz salonu yoxdursa) DEALER → BUYER. Rol JWT-də deyil, DB-dən
oxunur, ona görə dəyişiklik növbəti sorğuda qüvvəyə minir. Bax [`flows/dealer-team/FLOW.md`](../dealer-team/FLOW.md).

