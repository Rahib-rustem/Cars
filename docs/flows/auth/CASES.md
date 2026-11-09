# Auth — test halları kataloqu (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `auth-agent`.

## Xülasə

- **Son yoxlama:** 2026-10-24, budaq `docs/auth-flow-and-cases`.
- **Cəmi hal:** 251 — ✅ 175 · 🧪 45 · ⚠️ 1 · ❌ 25 · 🚫 3 · 🐞 2 (2026-10-25: 11 🐞 `fix/auth-bugs`-da düzəldildi; qalan 2 — AUTH-OTP-031 admin OTP, AUTH-OTP-032 təkrar nömrələr — sahibin qərarını gözləyir)
- **İşə salınan dəstlər (hamısı yaşıl):**
  - BE: `mvn -q -f backend/pom.xml test -Dtest='AuthHttpIntegrationTest,AuthConcurrencyIntegrationTest,JwtUtilTest,AuthCookieServiceTest,OtpServiceDeliveryTest,AuthRateLimiterTest,ClientIpTest,AuthFlowIntegrationTest,SessionRevocationIntegrationTest,SecurityConfigIntegrationTest,MobileAuthControllerTest,AuthControllerValidationTest,AuthServicePasswordResetTest,TelegramServiceTest,TelegramWebhookControllerTest,MobileAccountControllerTest'` → 146 test, 0 uğursuz, 5 deaktiv (🐞 `_BUG` testləri).
  - 🐞 testləri `-Djunit.jupiter.conditions.deactivate='org.junit.*DisabledCondition'` ilə ayrıca işə salındı → 5/5 uğursuz (gözlənilən). İlk variantda paralel verify yeni nömrə üçün keçdi — o hal ayrıca ✅ sətrinə (AUTH-CONC-003) çevrildi, mövcud hesab halı 🐞 qaldı.
  - WEB: `cd apps/public && npx vitest run src/modules/auth src/shared/contexts/AuthContext src/shared/libs/api src/modules/account/views/BuyerProfileView.test.tsx src/shared/hooks/useLoginRedirect.test.tsx` → 11 fayl, 86 test, hamısı keçir (4 `it.fails` 🐞 — keçməsi xətanın hələ olduğunu təsdiq edir; biri ayrıca probe ilə yoxlandı).
  - MOB: `cd apps/mobile && flutter test test/features/auth test/core/auth test/core/network test/features/settings/presentation/settings_screen_test.dart` → 58 keçdi, 5 skip (🐞); `--run-skipped` ilə 5-i də uğursuz (gözlənilən).
  - E2E (stend 13000/18080): `E2E_PUBLIC_URL=http://localhost:13000 E2E_ADMIN_URL=http://localhost:13001 npx playwright test tests/public/auth-otp-ui.spec.ts tests/public/logout-all-devices.spec.ts --project=public` → 12/12 (biri `test.fail` 🐞).
  - Mutasiya: BE 17/17, WEB 7/7, MOB 5/5 mutasiya öldürüldü (hər mutasiyadan sonra `git diff` təmiz). Siyahı — sonda.

**Test faylı qısaltmaları:**
`HTTP` = `backend/src/test/java/com/cars/auth/AuthHttpIntegrationTest.java` ·
`FLOWIT` = `…/auth/AuthFlowIntegrationTest.java` · `REVOKE` = `…/auth/SessionRevocationIntegrationTest.java` ·
`CONC` = `…/auth/AuthConcurrencyIntegrationTest.java` · `JWT` = `…/auth/JwtUtilTest.java` ·
`COOKIE` = `…/auth/AuthCookieServiceTest.java` · `DELIV` = `…/auth/OtpServiceDeliveryTest.java` ·
`RL` = `…/auth/AuthRateLimiterTest.java` · `IP` = `…/common/ClientIpTest.java` ·
`SEC` = `…/config/SecurityConfigIntegrationTest.java` · `MAC` = `…/auth/MobileAuthControllerTest.java` ·
`VAL` = `…/auth/AuthControllerValidationTest.java` · `RESET` = `…/auth/AuthServicePasswordResetTest.java` ·
`TG` = `…/telegram/TelegramServiceTest.java` · `TGW` = `…/telegram/TelegramWebhookControllerTest.java` ·
`MACC` = `…/mobile/MobileAccountControllerTest.java` ·
`OAFS` = `apps/public/src/modules/auth/components/OtpAuthFlow.states.test.tsx` · `OAF` = `…/OtpAuthFlow.test.tsx` ·
`OTPIN` = `…/OtpInput.test.tsx` · `I18N` = `apps/public/src/modules/auth/authI18n.test.ts` ·
`CTX` = `apps/public/src/shared/contexts/AuthContext.test.tsx` · `CTXS` = `…/AuthContext.session.test.tsx` ·
`UNAUTH` = `apps/public/src/shared/libs/api/unauthorized.test.ts` · `CSRFD` = `…/csrfOnDemand.test.ts` · `SKIP` = `…/skipAuthRedirect.test.ts` ·
`REDIR` = `apps/public/src/shared/hooks/useLoginRedirect.test.tsx` · `PROF` = `apps/public/src/modules/account/views/BuyerProfileView.test.tsx` ·
`LIFE` = `apps/mobile/test/features/auth/data/auth_session_lifecycle_test.dart` · `REPO` = `…/auth/data/auth_repository_impl_test.dart` ·
`OTPB` = `…/auth/presentation/otp_flow_body_test.dart` · `OTPC` = `…/presentation/otp_controller_test.dart` · `OTPF` = `…/presentation/otp_forms_test.dart` ·
`SESS` = `…/presentation/session_controller_test.dart` · `COORD` = `apps/mobile/test/core/auth/session_refresh_coordinator_test.dart` ·
`STORE` = `…/core/auth/session_store_test.dart` · `SRI` = `apps/mobile/test/core/network/session_refresh_interceptor_test.dart` ·
`SETT` = `apps/mobile/test/features/settings/presentation/settings_screen_test.dart` ·
`E2E` = `apps/e2e/tests/public/auth-otp-ui.spec.ts` · `E2EALL` = `apps/e2e/tests/public/logout-all-devices.spec.ts`.

## OTP — göndərmə

| ID | Hal (verilib → edilir → gözlənilir) | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-OTP-001 | Düzgün nömrə + CSRF → send → 200 `OTP sent`, kod cavabda yoxdur | müsbət | BE | inteqrasiya | `HTTP#webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout` | ✅ |
| AUTH-OTP-002 | Send → DB-də yalnız 64 simvol hash, ömür ≈5 dəq | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpSend_storesOnlyTheHashAndFiveMinuteExpiry` | 🧪 |
| AUTH-OTP-003 | Boş / sahə yox / qeyri-AZ / qısa / uzun / hərf → 400 `validation.phone|required` | mənfi | BE | inteqrasiya | `HTTP#otpSend_validation_emptyMissingAndWrongFormat` | ✅ |
| AUTH-OTP-004 | Pozulmuş JSON → 400 `request.body_invalid` | kənar | BE | inteqrasiya | `HTTP#otpSend_validation_emptyMissingAndWrongFormat` | ✅ |
| AUTH-OTP-005 | CSRF yoxdur → 403 `auth.forbidden` | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpSend_withoutCsrf_isForbidden` | 🧪 |
| AUTH-OTP-006 | CSRF header cookie ilə uyğun deyil → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpSend_withMismatchedCsrfHeader_isForbidden` | ✅ |
| AUTH-OTP-007 | Eyni nömrəyə 10 dəq-də 4-cü göndəriş → 409 `auth.otp_rate_limit`, sətir yazılmır | limit | BE | inteqrasiya | `HTTP#otpSend_perPhoneLimit_fourthWithinTenMinutes_is409`, `FLOWIT#otpSend_perPhoneRateLimit_blocksFourthSend` | 🧪 |
| AUTH-OTP-008 | 11 dəq əvvəlki 3 göndəriş → yeni send 200 | limit | BE | inteqrasiya | `HTTP#otpSend_perPhoneLimit_olderSendsOutsideTheWindowDoNotCount` | ✅ |
| AUTH-OTP-009 | Bir IP-dən 11-ci göndəriş → 409, heç nə yazılmır; başqa IP təsirlənmir | limit | BE | inteqrasiya | `HTTP#otpSend_perIpLimit_eleventhSendFromOneIp_is409` | 🧪 |
| AUTH-OTP-010 | Public peer + hər dəfə başqa `X-Forwarded-For` → yenə 11-cidə 409 | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpSend_publicRemoteAddress_ignoresSpoofedForwardedFor` | 🧪 |
| AUTH-OTP-011 | IP bloklu → DB-yə yazılmır, SMS yoxdur, 409 | limit | BE | unit | `DELIV#ipBlocked_is409_beforeAnythingIsStoredOrSent` | ✅ |
| AUTH-OTP-012 | Telegram bağlı, amma söndürülü → SMS | müsbət | BE | unit | `DELIV#telegramLinkedButSwitchedOff_isSkipped_smsIsUsed` | ✅ |
| AUTH-OTP-013 | Telegram açıq + bağlı → yalnız Telegram | müsbət | BE | unit | `DELIV#telegramEnabledAndLinked_deliversThere_noSms` | ✅ |
| AUTH-OTP-014 | Telegram uğursuz → WhatsApp uğursuz → SMS | şəbəkə | BE | unit | `DELIV#telegramFails_fallsThroughToWhatsApp_thenSms` | ✅ |
| AUTH-OTP-015 | WhatsApp qəbul etdi → SMS yoxdur | müsbət | BE | unit | `DELIV#whatsAppAccepted_noSms` | ✅ |
| AUTH-OTP-016 | Prod, SMS söndürülü və ya SNS yox → 503 `service.sms_unavailable` | şəbəkə | BE | unit | `DELIV#prod_smsOffOrMissing_is503_neverASilentSuccess` | ✅ |
| AUTH-OTP-017 | SNS istisna atır → 503 | şəbəkə | BE | unit | `DELIV#snsThrows_is503` | ✅ |
| AUTH-OTP-018 | Qeyri-prod, SMS söndürülü → 200; kod yalnız `expose-code` ilə | müsbət | BE | unit | `DELIV#nonProd_smsOff_succeedsWithoutDelivery_andHidesTheCodeUnlessOptedIn` | ✅ |
| AUTH-OTP-019 | Prod + `expose-code=true` → kod yenə qaytarılmır | təhlükəsizlik | BE | unit | `DELIV#prod_neverExposesTheCode_evenWhenTheFlagIsOn` | ✅ |
| AUTH-OTP-020 | Telegram token ilə açıq, tokensiz və ya `TELEGRAM_ENABLED=false` ilə söndürülü (2026-11-09-dan; əvvəl: defolt söndürülü) | təhlükəsizlik | BE | inteqrasiya | `TG#onWithAToken_offWithoutOne_orWhenSwitchedOff` | ✅ |
| AUTH-OTP-056 | Webhook açarı: təyin olunmayıbsa hər çağırış keçir; təyin olunanda dəqiq uyğun gəlməlidir (boş / bir simvol fərqli / boşluq → rədd) | təhlükəsizlik | BE | inteqrasiya | `TG#webhookSecret_unsetLetsEveryCallThrough_setMustMatchExactly` | ✅ |
| AUTH-OTP-057 | Açar təyin olunanda açarsız / yanlış açarla saxta webhook → 401, heç nə bağlanmır | təhlükəsizlik | BE | unit | `TGW#forgedCall_withoutTheSecret_isRejectedAndLinksNothing`, `TGW#forgedCall_withAWrongSecret_isRejectedAndLinksNothing` | ✅ |
| AUTH-OTP-021 | Söndürülü webhook-a saxta contact share → heç nə bağlanmır | təhlükəsizlik | BE | unit | `TGW#switchedOff_aForgedContactShareLinksNothing` | ✅ |
| AUTH-OTP-022 | Mobil send CSRF-siz → 200 | uyğunluq | BE | inteqrasiya | `HTTP#mobileOtp_noCsrfNeeded_tokensInBody_noCookies_thenBearerWorks` | ✅ |
| AUTH-OTP-023 | Real SMS (SNS) +994 nömrəyə çatır | müsbət | BE | e2e | — (stenddə AWS yoxdur; prod-da əl ilə yoxlanmalıdır) | ❌ |
| AUTH-OTP-024 | WhatsApp freeform OTP 24 saat pəncərəsindən kənar — "qəbul" edilib çatmır, SMS-ə düşmür | şəbəkə | BE | e2e | — (Meta hesabı lazımdır) | ❌ |
| AUTH-OTP-030 | Eyni nömrə `0XXXXXXXXX` yazılışında → eyni limitə düşməlidir | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpSend_sameNumberInAnotherFormat_sharesTheLimit_BUG`  — düzəldildi `769192d7` | ✅ |
| AUTH-OTP-032 | Bir nömrədə iki hesab → send 5xx olmamalıdır | kənar | BE | inteqrasiya | `HTTP#otpSend_phoneSharedByTwoAccounts_doesNotCrash_BUG` (açanda 500) | 🐞 |

## OTP — təsdiq

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-OTP-040 | Düzgün kod → 200, `ACCESS_TOKEN` (HttpOnly, `/`, 900 s, Lax) + `REFRESH_TOKEN` (`/api/auth`, 30 gün); body-də token yox | müsbət | BE | inteqrasiya | `HTTP#webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout`, `FLOWIT#otpFullFlow_createsBuyerAndIssuesSession` | ✅ |
| AUTH-OTP-041 | CSRF yoxdur → 403, kod yanmır | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpVerify_withoutCsrf_isForbidden` | 🧪 |
| AUTH-OTP-042 | Kod 5/7/0 simvol, nömrə səhv → 400 | mənfi | BE | inteqrasiya | `HTTP#otpVerify_validation_codeLengthAndPhone` | ✅ |
| AUTH-OTP-043 | Heç kod göndərilməyib → 401 `auth.otp_expired` | mənfi | BE | inteqrasiya | `HTTP#otpVerify_noCodeWasSent_is401OtpExpired` | ✅ |
| AUTH-OTP-044 | Vaxtı keçmiş kod → 401 `otp_expired`, cookie yox, hesab yaranmır | kənar | BE | inteqrasiya | `HTTP#otpVerify_expiredCode_is401OtpExpired_andNoSession` | ✅ |
| AUTH-OTP-045 | 3 səhv → `otp_invalid`; 4-cü (düzgün olsa da) → `otp_limit_exceeded`; `attempts=3` | limit | BE | inteqrasiya | `HTTP#otpVerify_wrongCode_401Invalid_thenAfterThreeTheLimit_evenForTheRightCode`, `FLOWIT#otpVerify_wrongCode_invalidThenLimitExceeded` | 🧪 |
| AUTH-OTP-046 | Resend-dən sonra köhnə kod işləmir, yenisi işləyir | kənar | BE | inteqrasiya | `HTTP#otpVerify_afterResend_onlyTheNewestCodeWorks` | ✅ |
| AUTH-OTP-047 | Eyni kod ikinci dəfə → 401 `otp_expired` | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpVerify_codeIsSingleUse`, `FLOWIT#otpVerify_usedCode_cannotBeReplayed` | 🧪 |
| AUTH-OTP-048 | Mövcud (DEALER) hesab → həmin hesab, ikinci hesab yox | müsbət | BE | inteqrasiya | `HTTP#otpVerify_existingAccount_signsIntoIt_noSecondAccount` | ✅ |
| AUTH-OTP-049 | Yeni nömrə → BUYER, placeholder email, boş parol, `phoneVerified` | müsbət | BE | inteqrasiya | `HTTP#otpVerify_newPhone_createsBuyerWithPlaceholderEmailAndNoPassword` | ✅ |
| AUTH-OTP-050 | Deaktiv hesab → 401 `account_disabled`, cookie yox, refresh yox, kod yanmır | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpVerify_disabledAccount_is401_noCookies_andTheCodeStaysUnused` | 🧪 |
| AUTH-OTP-051 | ADMIN hesabının nömrəsi ilə OTP → ADMIN sessiyası verilməməlidir | təhlükəsizlik | BE | inteqrasiya | `HTTP#otpVerify_adminPhone_mustNotIssueAnAdminSession_BUG` (açanda 200, `role:ADMIN`) | 🐞 |
| AUTH-OTP-052 | Diler OTP ilə girir → cavabda `dealerId` yoxdur, tam naviqasiyadan sonra `/me` gətirir | kənar | WEB | inteqrasiya | — | ❌ |
| AUTH-OTP-053 | Mobil verify: tokenlər body-də, cookie yox, `client_type=MOBILE`, cihaz sahələri saxlanır, Bearer ilə `/me` | müsbət | BE | inteqrasiya | `HTTP#mobileOtp_noCsrfNeeded_tokensInBody_noCookies_thenBearerWorks`, `MAC#otpVerify_returnsNativeTokenEnvelope_withoutAuthCookies` | ✅ |
| AUTH-OTP-054 | Mobil verify: `deviceId` boş / 129 simvol, `platform=WEB` → 400 | mənfi | BE | inteqrasiya | `HTTP#mobileVerify_validation_deviceFields` | ✅ |
| AUTH-OTP-055 | Mobil hesab silmə: OTP təkrar-autentifikasiyası silmədən əvvəl | təhlükəsizlik | BE | unit | `MACC#deleteRequiresOtpReauthenticationBeforePurge` | ✅ |

## Paralellik

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-CONC-001 | 10 paralel səhv təxmin → ən çox 3-ü müqayisə olunmalıdır | paralellik | BE | inteqrasiya | `CONC#parallelWrongGuesses_atMostThreeAreCompared_BUG` — düzəldildi `769192d7` | 🧪 |
| AUTH-CONC-002 | Mövcud hesab, bir kod, 10 paralel verify → 1 sessiya olmalıdır | paralellik | BE | inteqrasiya | `CONC#parallelVerifiesOfOneCode_existingAccount_exactlyOneSession_BUG` — düzəldildi `769192d7` | 🧪 |
| AUTH-CONC-003 | Yeni nömrə, bir kod, 10 paralel verify → 1 hesab, 1 sessiya | paralellik | BE | inteqrasiya | `CONC#parallelVerifiesOfOneCode_newPhone_oneAccountOneSession` | ✅ |
| AUTH-CONC-004 | Bir refresh token 10 paralel rotasiya → 1 uğur, 9 `refresh_reused`, sessiya bitir (bilinən güzəşt) | paralellik | BE | inteqrasiya | `CONC#parallelRefreshOfOneToken_oneRotates_theRestCountAsReuse_andTheSessionEnds` | 🧪 |
| AUTH-CONC-005 | İki brauzer tabı eyni anda 401 alıb refresh edir → istifadəçi çıxır | paralellik | E2E | e2e | — (BE səviyyəsi CONC-004) | ❌ |
| AUTH-CONC-006 | Bir tabda paralel 401-lər → bir refresh | paralellik | WEB | unit | `CSRFD#expired access token: one refresh (with its token fetched on demand), then the call succeeds` | 🧪 |
| AUTH-CONC-007 | Mobil paralel 401-lər → bir refresh, hər sorğu bir replay | paralellik | MOB | unit | `SRI#concurrent 401 responses refresh once and replay each request once`, `COORD#concurrent callers share one rotating refresh request` | 🧪 |

## Sessiya və JwtAuthFilter

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-SESSION-001 | Başqa açarla imzalanmış JWT → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#accessToken_signedWithAnotherKey_isIgnored`, `JWT#tokenOfAnotherKey_orTamperedSignature_isRejected` | ✅ |
| AUTH-SESSION-002 | Payload-da `uid` başqasınınkı ilə əvəzlənib → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#accessToken_withTamperedPayload_isIgnored` | ✅ |
| AUTH-SESSION-003 | `alg:none` imzasız token → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#accessToken_unsignedAlgNone_isIgnored` | ✅ |
| AUTH-SESSION-004 | Vaxtı keçmiş JWT → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#accessToken_expired_isIgnored`, `JWT#expiredToken_throwsOnRead` | ✅ |
| AUTH-SESSION-005 | Zibil token / silinmiş istifadəçinin tokeni → 401 | mənfi | BE | inteqrasiya | `HTTP#accessToken_garbageOrOfADeletedUser_isIgnored` | ✅ |
| AUTH-SESSION-006 | Deaktiv hesab + etibarlı cookie → 401, cookie silinir | təhlükəsizlik | BE | inteqrasiya | `HTTP#disabledAccount_withAValidAccessCookie_is401_andTheCookieIsCleared` | 🧪 |
| AUTH-SESSION-007 | Rol DB-də dəyişib → növbəti sorğu yeni rolla (tokendəki rola güvənilmir) | təhlükəsizlik | BE | inteqrasiya | `HTTP#roleChangeAppliesOnTheNextRequest_tokenRoleIsNotTrusted` | ✅ |
| AUTH-SESSION-008 | Token `uid`-i başqa istifadəçi ilə → etibarsız | təhlükəsizlik | BE | unit | `JWT#token_carriesSubjectUidAndMillisecondIssueTime` | ✅ |
| AUTH-SESSION-009 | Mobil endpoint-də cookie / boş Bearer / Basic → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#cookieOnAMobileEndpoint_isNotAccepted` | 🧪 |
| AUTH-SESSION-010 | Web endpoint-də Bearer → 401 | təhlükəsizlik | BE | inteqrasiya | `SEC#mobileProtectedEndpoint_acceptsBearer_butWebEndpointDoesNot` | 🧪 |
| AUTH-SESSION-011 | Bearer email dəyişəndən sonra da etibarlı (`uid`) | kənar | BE | inteqrasiya | `SEC#mobileBearer_remainsValidWhenAuthenticatedUserUpdatesEmail` | ✅ |
| AUTH-SESSION-012 | Deaktiv hesabın Bearer-i → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#mobileBearer_ofADisabledAccount_is401` | 🧪 |
| AUTH-SESSION-013 | Prod: `JWT_SECRET` boş və ya bilinən dev dəyəri → start olmur | təhlükəsizlik | BE | unit | `JWT#secret_prodRequiresOne_andRefusesTheKnownDevDefault` | ✅ |
| AUTH-SESSION-014 | Qeyri-prod: sirr və fallback boş → start olmur | kənar | BE | unit | `JWT#secret_nonProdWithoutSecretAndWithoutFallback_failsFast` | ✅ |
| AUTH-SESSION-015 | `iat_ms`-siz köhnə token: logout-all saniyəsində verilibsə rədd | kənar | BE | unit | `JWT#isIssuedAfter_legacyTokenWithoutMsClaim_usesWholeSeconds`, `JWT#isIssuedAfter_noCutoff_true_atOrBefore_false` | ✅ |
| AUTH-SESSION-016 | Naməlum `/api/auth/**` → fail closed | təhlükəsizlik | BE | inteqrasiya | `SEC#unknownAuthEndpoint_failsClosedForAnonymousUsers` | ✅ |
| AUTH-SESSION-017 | Naməlum `/api/mobile/**` → fail closed | təhlükəsizlik | BE | inteqrasiya | `SEC#unknownMobileEndpoint_failsClosed` | ✅ |
| AUTH-SESSION-018 | Anonim `/api/auth/me`, `/api/mobile/v1/auth/me` → 401 | auth yoxdur | BE | inteqrasiya | `SEC#authenticatedAuthEndpoint_rejectsAnonymousUsers`, `SEC#mobileProtectedEndpoint_rejectsAnonymousUsers` | ✅ |
| AUTH-SESSION-019 | CORS: konfiqurasiya edilmiş origin qəbul, naməlum rədd | təhlükəsizlik | BE | inteqrasiya | `SEC#cors_allowsConfiguredWebOrigin_andRejectsUnknownOrigin` | ✅ |
| AUTH-SESSION-020 | Sessiyasız `/account/profile` → `/login?redirect=%2Faccount%2Fprofile` | auth yoxdur | E2E | e2e | `E2E#a private page without any session cookie goes to /login with the way back` | ✅ |
| AUTH-SESSION-021 | Rol uyğun gəlmir (BUYER → `/dashboard`) → bir `/me` təkrarı, sonra öz kabinetinə | səhv rol | WEB | komponent | — | ❌ |
| AUTH-SESSION-022 | ws-ticket: anonim 401, daxil 200 + ticket | auth yoxdur | BE | inteqrasiya | `HTTP#wsTicket_anonymous401_signedIn200` | ✅ |

## Cookie və CSRF

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-COOKIE-001 | Defolt atributlar: HttpOnly, Lax, Secure yox, domen yox; refresh `/api/auth` | təhlükəsizlik | BE | unit | `COOKIE#defaults_httpOnly_lax_notSecure_accessAtRoot_refreshNarrowedToApiAuth` | ✅ |
| AUTH-COOKIE-002 | `SameSite=None` yalnız Secure ilə, əks halda Lax; Strict; boş/naməlum → Lax | kənar | BE | unit | `COOKIE#sameSiteNone_onlyWithSecure_otherwiseFallsBackToLax` | 🧪 |
| AUTH-COOKIE-003 | `COOKIE_DOMAIN` trim ilə tətbiq olunur | kənar | BE | unit | `COOKIE#domain_isAppliedTrimmed` | ✅ |
| AUTH-COOKIE-004 | Silmə: eyni path-larda `Max-Age=0` | müsbət | BE | unit | `COOKIE#clear_expiresBothOnTheSamePaths` | ✅ |
| AUTH-COOKIE-005 | Boş/olmayan cookie → null | kənar | BE | unit | `COOKIE#read_blankOrMissingCookie_isNull` | ✅ |
| AUTH-COOKIE-006 | Real brauzer: `ACCESS_TOKEN`/`REFRESH_TOKEN` HttpOnly, JS oxuya bilmir, `cars_auth=1` | təhlükəsizlik | E2E | e2e | `E2E#phone → code (dev code pre-filled) → signed in and sent to ?redirect=` | ✅ |
| AUTH-CSRF-001 | `GET /api/auth/csrf` anonim → oxuna bilən `XSRF-TOKEN` (path `/`), cookie = token (maskasız) | müsbət | BE | inteqrasiya | `HTTP#webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout`, `SEC#csrfBootstrapEndpoint_remainsPublic` | ✅ |
| AUTH-CSRF-002 | `/api/mobile/**` CSRF-dən azad | uyğunluq | BE | inteqrasiya | `SEC#mobilePublicAuthEndpoint_isNotBlockedByCsrf` | ✅ |
| AUTH-CSRF-003 | Daxil olmuş brauzer mutasiyası CSRF-siz → 403 | təhlükəsizlik | BE | inteqrasiya | `SEC#browserMutation_stillRequiresCsrf` | ✅ |
| AUTH-CSRF-004 | Qonaq: `/csrf` → media draft POST işləyir; CSRF-siz 403 (media-agent asılılığı) | uyğunluq | BE | inteqrasiya | `SEC#mediaDraft_anonymousWithCsrfToken_succeeds`, `SEC#mediaDraft_anonymousWithoutCsrfToken_isForbidden` | ✅ |
| AUTH-CSRF-005 | Klient: GET-lər token almır; mutasiya cookie yoxdursa bir dəfə alır; cookie varsa almır | müsbət | WEB | unit | `CSRFD#GET requests never fetch a CSRF token`, `CSRFD#a mutating call without the cookie fetches it once, then sends it`, `CSRFD#with the cookie already present, no token request at all` | ✅ |
| AUTH-CSRF-006 | Köhnəlmiş cookie → 403 → yeni token, bir dəfə təkrar; həqiqi 403 bir dəfə təkrar, sonra xəta | şəbəkə | WEB | unit | `CSRFD#a stale cookie (403) takes a fresh token and retries the call once`, `CSRFD#a real 403 (forbidden) is retried only once, then surfaces` | ✅ |

## Refresh

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-REFRESH-001 | Web: refresh cookie + CSRF → yeni cookie cütü, refresh dəyişir | müsbət | BE | inteqrasiya | `HTTP#webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout` | ✅ |
| AUTH-REFRESH-002 | Cookie yoxdur → 401 `refresh_invalid`; zibil token → `refresh_invalid` | mənfi | BE | inteqrasiya | `HTTP#webRefresh_errors`, `FLOWIT#refresh_garbageToken_rejected` | ✅ |
| AUTH-REFRESH-003 | CSRF yoxdur → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#webRefresh_errors` | 🧪 |
| AUTH-REFRESH-004 | Vaxtı keçib → 401 `refresh_expired` | kənar | BE | inteqrasiya | `HTTP#webRefresh_errors`, `FLOWIT#refresh_expiredToken_rejected` | ✅ |
| AUTH-REFRESH-005 | Deaktiv → 401 `account_disabled`, bütün cihaz sessiyaları ləğv | təhlükəsizlik | BE | inteqrasiya | `HTTP#webRefresh_errors`, `FLOWIT#refresh_disabledAccount_revokesAllDeviceSessions` | 🧪 |
| AUTH-REFRESH-006 | Rotasiya edilmiş tokenin təkrarı → 401 `refresh_reused`, o ailə ölür, digər cihaz yaşayır | təhlükəsizlik | BE | inteqrasiya | `HTTP#webRefresh_reuseOfARotatedCookie_is401Reused_andEndsThatSession`, `FLOWIT#refresh_rotatesToken_and_reuseRevokesOnlyCompromisedSessionFamily` | 🧪 |
| AUTH-REFRESH-007 | Mobil: body ilə rotasiya, reuse 401 | müsbət | BE | inteqrasiya | `HTTP#mobileRefresh_rotates_reuseIs401_logoutRevokes`, `MAC#refresh_requiresBodyToken_andRotatesThroughAuthService` | ✅ |
| AUTH-REFRESH-008 | Mobil: eyni cihazda yenidən giriş köhnə sessiyanı əvəzləyir, digər cihaz yaşayır | kənar | BE | inteqrasiya | `FLOWIT#mobileReLogin_replacesExistingSessionForSameDevice_only` | ✅ |
| AUTH-REFRESH-009 | Mobil: `refreshToken` yoxdur → 400 | mənfi | BE | unit | `MAC#refresh_rejectsMissingToken`, `SEC#mobilePublicAuthEndpoint_isNotBlockedByCsrf` | ✅ |
| AUTH-REFRESH-010 | Refresh token DB-də yalnız hash kimi | təhlükəsizlik | BE | inteqrasiya | — | ❌ |
| AUTH-REFRESH-011 | Klient: credential URL-ləri (otp/send, otp/verify, login, refresh, reset) 401-də refresh/redirect etmir | təhlükəsizlik | WEB | unit | `UNAUTH#a credential attempt that answers 401 (%s) is returned as is: no refresh, no redirect` | 🧪 |
| AUTH-REFRESH-012 | Klient: refresh rədd → `onUnauthorized` bir dəfə | müsbət | WEB | unit | `UNAUTH#refresh rejected (session ended elsewhere): onUnauthorized once, the call fails`, `SKIP#ordinary authenticated calls keep refresh-then-redirect behaviour` | ✅ |
| AUTH-REFRESH-013 | Klient: refresh uğurlu, təkrar sorğu yenə 401 → ikinci refresh yox | kənar | WEB | unit | `UNAUTH#refreshed but the retried call 401s again: onUnauthorized, no second refresh` | ✅ |
| AUTH-REFRESH-014 | Klient: 5xx / şəbəkə xətası çıxış sayılmır | şəbəkə | WEB | unit | `UNAUTH#5xx and network errors are never treated as signed-out` | ✅ |
| AUTH-REFRESH-015 | Klient: `skipAuthRedirect` çağırışı 401-də refresh/redirect etmir | kənar | WEB | unit | `SKIP#a public call that gets 401 just fails: no refresh, no redirect to login` | ✅ |
| AUTH-REFRESH-016 | Real brauzer: access cookie yoxdur, refresh canlı → səhifə səssiz refresh edir, yeni access cookie | müsbət | E2E | e2e | `E2E#expired access cookie, live refresh cookie: the page silently refreshes and loads` | ✅ |

## /me

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-ME-001 | Yalnız access cookie → 200, amma cookie uzadılmır | təhlükəsizlik | BE | inteqrasiya | `REVOKE#me_withAccessCookieOnly_answersButDoesNotRenewTheCookie` | 🧪 |
| AUTH-ME-002 | Canlı refresh cookie ilə → access uzadılır | müsbət | BE | inteqrasiya | `REVOKE#me_withLiveRefreshCookie_renewsTheAccessCookie` | 🧪 |
| AUTH-ME-003 | Ləğv olunmuş refresh ilə → uzadılmır | təhlükəsizlik | BE | inteqrasiya | `REVOKE#me_afterLogout_doesNotRenewWithTheRevokedRefreshCookie` | 🧪 |
| AUTH-ME-004 | Başqasının refresh cookie-si ilə → uzadılmır | başqasının resursu | BE | inteqrasiya | `REVOKE#me_withSomeoneElsesRefreshCookie_doesNotRenew` | 🧪 |
| AUTH-ME-005 | Mobil `/me` Bearer ilə → profil | müsbət | BE | inteqrasiya | `HTTP#mobileOtp_noCsrfNeeded_tokensInBody_noCookies_thenBearerWorks` | ✅ |

## Çıxış

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-LOGOUT-001 | Web logout → iki cookie silinir, refresh ailəsi ləğv | müsbət | BE | inteqrasiya | `HTTP#webOtpFlow_realCsrfCookie_sendVerifyMeRefreshLogout` | ✅ |
| AUTH-LOGOUT-002 | Köhnə (rotasiya olunmuş) token ilə logout → bütün ailə ləğv | təhlükəsizlik | BE | inteqrasiya | `FLOWIT#logoutWithRotatedToken_revokesItsWholeSessionFamily` | ✅ |
| AUTH-LOGOUT-003 | CSRF-siz 403; sessiyasız və naməlum token ilə 200 + cookie silmə | mənfi | BE | inteqrasiya | `HTTP#webLogout_needsCsrf_butNotASession` | 🧪 |
| AUTH-LOGOUT-004 | Real brauzer: Hesab menyusu → Çıxış → server `/me` 401, `auth_user` silinir | müsbət | E2E | e2e | `E2E#logout from the user menu ends the session on the server` | ✅ |
| AUTH-LOGOUT-005 | `CTX.logout`: CSRF → POST → lokal sessiya + `cars_auth` silinir | müsbət | WEB | komponent | `CTXS#takes a CSRF token, posts /auth/logout, then clears the cached user and the hint cookie` | ✅ |
| AUTH-LOGOUT-006 | Logout sorğusu uğursuz → yenə lokal çıxış | şəbəkə | WEB | komponent | `CTXS#a failed logout request still signs this browser out locally` | ✅ |
| AUTH-LOGOUT-007 | Mobil: server xətasında da lokal tokenlər silinir, anonim, xəta saxlanır | şəbəkə | MOB | unit | `REPO#logout always clears local credentials when server fails`, `SESS#logout becomes anonymous even when remote revoke fails` | ✅ |
| AUTH-LOGOUT-008 | Mobil logout: body boş → 400; logout-dan sonra refresh 401 | mənfi | BE | inteqrasiya | `HTTP#mobileRefresh_rotates_reuseIs401_logoutRevokes` | ✅ |
| AUTH-LOGOUT-009 | Hesab silindikdən sonra mobil lokal sessiya API çağırışı olmadan silinir | müsbət | MOB | unit | `SESS#deleted account clears local session without another API revoke` | ✅ |

## Bütün cihazlardan çıx

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-LOGOUTALL-001 | Web: bu brauzer, digər brauzer və tətbiq dərhal 401, refresh mümkün deyil | təhlükəsizlik | BE | inteqrasiya | `REVOKE#webLogoutAll_endsThisBrowserOtherBrowsersAndTheApp` | 🧪 |
| AUTH-LOGOUTALL-002 | Bütün push abunəlikləri ləğv | müsbət | BE | inteqrasiya | `REVOKE#logoutAll_stopsPushNotificationsOnEveryPhone` | ✅ |
| AUTH-LOGOUTALL-003 | Mobil logout-all web sessiyasını da bitirir | uyğunluq | BE | inteqrasiya | `REVOKE#mobileLogoutAll_alsoEndsTheWebSession` | 🧪 |
| AUTH-LOGOUTALL-004 | Eyni saniyədə yenidən giriş işləyir; sonrakı giriş işləyir | kənar | BE | inteqrasiya | `REVOKE#aSignInRightAfterLogoutAll_inTheSameSecond_works`, `REVOKE#aSignInAfterLogoutAll_works` | ✅ |
| AUTH-LOGOUTALL-005 | Web: anonim 401, CSRF-siz 403 | auth yoxdur | BE | inteqrasiya | `REVOKE#webLogoutAll_requiresASignedInUserAndCsrf` | ✅ |
| AUTH-LOGOUTALL-006 | Mobil: Bearer yox 401, cookie ilə 401 | auth yoxdur | BE | inteqrasiya | `HTTP#mobileLogoutAll_needsBearer` | ✅ |
| AUTH-LOGOUTALL-007 | Real stend: iki brauzer + tətbiq Bearer — hamısı dərhal çıxır, refresh 401 | müsbət | E2E | e2e | `E2EALL#sign out of all devices ends the other browser and the app at once` | ✅ |
| AUTH-LOGOUTALL-008 | Web UI: sual → təsdiq → server → `/login` | UI-vəziyyət | WEB | komponent | `PROF#asks first, then signs out everywhere and goes to the login page` | ✅ |
| AUTH-LOGOUTALL-009 | Web UI: imtina → heç nə | UI-vəziyyət | WEB | komponent + e2e | `PROF#cancelling the question signs out nowhere`, `E2E#section, confirm dialog and a server failure — visible reason, still signed in` | ✅ |
| AUTH-LOGOUTALL-010 | Web UI: server xətası → real səbəb, daxil qalır | şəbəkə | WEB | komponent + e2e | `PROF#a failed request says why and keeps the user here, signed in`, `E2E#section, confirm dialog and a server failure — visible reason, still signed in` | ✅ |
| AUTH-LOGOUTALL-011 | `CTX.logoutAll`: uğurda lokal silinir; uğursuzda qalır və xəta çağırana qayıdır | UI-vəziyyət | WEB | komponent | `CTX#asks the server to end every session, then signs this browser out`, `CTX#when the server does not confirm, the user stays signed in and the caller gets the error` | 🧪 |
| AUTH-LOGOUTALL-012 | Web UI: düymə yüklənərkən deaktiv (təkrar klik) | təkrar klik | WEB | komponent | — | ❌ |
| AUTH-LOGOUTALL-013 | Mobil UI: sual → təsdiq → bu telefon da çıxır | UI-vəziyyət | MOB | widget | `SETT#asks first, then signs this phone out too` | ✅ |
| AUTH-LOGOUTALL-014 | Mobil UI: imtina | UI-vəziyyət | MOB | widget | `SETT#cancelling signs out nowhere` | ✅ |
| AUTH-LOGOUTALL-015 | Mobil UI: offline → "heç bir cihaz çıxmadı", daxil qalır | şəbəkə | MOB | widget | `SETT#offline: says no device was signed out and stays signed in` | ✅ |
| AUTH-LOGOUTALL-016 | Mobil UI: server xətası kodu ekranda | şəbəkə | MOB | widget | `SETT#a server error keeps its code on screen` | ✅ |
| AUTH-LOGOUTALL-017 | Mobil UI: qonaq bölməni görmür | UI-vəziyyət | MOB | widget | `SETT#a guest sees no security section` | ✅ |
| AUTH-LOGOUTALL-018 | Mobil repo: server təsdiqləməsə tokenlər qalır; təsdiqləsə silinir | şəbəkə | MOB | unit | `REPO#logout-all keeps this device signed in when the server did not confirm`, `REPO#logout-all clears this device once the server confirmed` | 🧪 |

## Parol girişi (admin panel) və bootstrap

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-LOGIN-001 | Düzgün email/parol → 200, rol, iki cookie | müsbət | BE | inteqrasiya | `HTTP#login_success_setsBothCookies_failure401_disabled401`, `FLOWIT#login_correctPassword_issuesSession_wrongPassword_rejected` | ✅ |
| AUTH-LOGIN-002 | Səhv parol → 401 `invalid_credentials` | mənfi | BE | inteqrasiya | `HTTP#login_success_setsBothCookies_failure401_disabled401` | ✅ |
| AUTH-LOGIN-003 | Naməlum email → eyni 401 (hesab mövcudluğu açılmır) | təhlükəsizlik | BE | inteqrasiya | `HTTP#login_success_setsBothCookies_failure401_disabled401` | ✅ |
| AUTH-LOGIN-004 | Deaktiv → 401 `account_disabled` | təhlükəsizlik | BE | inteqrasiya | `HTTP#login_success_setsBothCookies_failure401_disabled401`, `FLOWIT#login_disabledAccount_rejected` | ✅ |
| AUTH-LOGIN-005 | OTP hesabı (boş parol) heç bir parolla girmir | təhlükəsizlik | BE | inteqrasiya | `HTTP#login_otpOnlyAccountHasNoPassword_anyPasswordIsRejected` | ✅ |
| AUTH-LOGIN-011 | Diler/alıcı düzgün parolla → 403 `password_login_admin_only`, cookie yoxdur | təhlükəsizlik | BE | inteqrasiya | `HTTP#login_dealerOrBuyerWithAPassword_isRefused_otpIsTheirOnlySignIn` | 🧪 |
| AUTH-LOGIN-006 | Bir email-ə 10 uğursuzluq → düzgün parol da 429; böyük hərflə də | limit | BE | inteqrasiya | `HTTP#login_tenFailuresForOneEmail_thenEvenTheRightPasswordIs429` | 🧪 |
| AUTH-LOGIN-007 | Bir IP-dən 10 uğursuzluq (müxtəlif email) → başqa email də 429; başqa IP-dən 200 | limit | BE | inteqrasiya | `HTTP#login_tenFailuresFromOneIp_blockAnotherEmailFromThatIp` | 🧪 |
| AUTH-LOGIN-008 | Uğur email sayğacını sıfırlayır, IP sayğacını yox | limit | BE | unit | `RL#login_successClearsTheEmailButNotTheIpCounter` | ✅ |
| AUTH-LOGIN-009 | Validasiya (boş, səhv email) + CSRF-siz 403 | mənfi | BE | inteqrasiya + unit | `HTTP#login_validationAndCsrf`, `VAL#login_withInvalidBody_returnsValidationErrors` | ✅ |
| AUTH-LOGIN-010 | Admin panel: ADMIN olmayan düzgün login → backend 403, cookie yazılmır (2026-11-05-dən əvvəl cookie-lər yazılırdı) | səhv rol | BE | inteqrasiya | `HTTP#login_dealerOrBuyerWithAPassword_isRefused_otpIsTheirOnlySignIn` | 🧪 |
| AUTH-LOGIN-011 | Admin panel bootstrap: `/me` ADMIN deyilsə credentials silinir | səhv rol | ADMIN | komponent | — | ❌ |
| AUTH-LOGIN-012 | Admin panel 401 → bir səssiz refresh → `/login` (auth səhifələrində yox) | UI-vəziyyət | ADMIN | unit | — | ❌ |
| AUTH-LOGIN-013 | Admin login ekranı: yüklənir/xəta/429 mətni, 1280 + 390 | vizual | ADMIN | vizual | — | ❌ |
| AUTH-ADMINBOOT-001 | Admin varsa → 403 `admin_bootstrap_closed` | təhlükəsizlik | BE | inteqrasiya | `FLOWIT#adminBootstrap_closedOnceAnAdminExists` | ✅ |
| AUTH-ADMINBOOT-002 | `setup-status` anonim açıqdır; `register` CSRF-siz 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#adminSetupStatus_isPublic_andRegisterNeedsCsrf` | ✅ |
| AUTH-ADMINBOOT-003 | Prod + sirr yoxdur → bağlı (`registrationAllowed=false`) | təhlükəsizlik | BE | unit | — | ❌ |
| AUTH-ADMINBOOT-004 | Səhv sirr → 403 `admin_bootstrap_secret_invalid` | təhlükəsizlik | BE | unit | — | ❌ |
| AUTH-ADMINBOOT-005 | İki paralel bootstrap → bir admin (DB kilidi) | paralellik | BE | inteqrasiya | — | ❌ |

## Limitlər (unit)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-RATE-001 | OTP IP limiter: N-də bloklanır, açar trim, başqa IP azad | limit | BE | unit | `RL#otpIp_blocksAtTheConfiguredCount_perIp` | 🧪 |
| AUTH-RATE-002 | Naməlum/boş IP bir kovaya düşür | kənar | BE | unit | `RL#otpIp_unknownIp_sharesOneEmptyKeyBucket` | ✅ |
| AUTH-RATE-003 | Login limiter: email böyük-kiçik hərfə həssas deyil; IP üzrə spray bloklanır | limit | BE | unit | `RL#login_blocksByEmail_caseInsensitive_orByIp` | ✅ |
| AUTH-RATE-004 | `ClientIp`: public peer `X-Forwarded-For`-dan üstündür | təhlükəsizlik | BE | unit | `IP#publicPeer_wins_overAnyForwardedHeader` | 🧪 |
| AUTH-RATE-005 | `ClientIp`: private peer → XFF-in birincisi; header yoxdursa peer | kənar | BE | unit | `IP#privatePeer_takesTheFirstForwardedAddress`, `IP#privatePeer_withoutHeader_isThePeer` | ✅ |
| AUTH-RATE-006 | Private diapazonlar (10/8, 172.16/12, 192.168/16, 169.254/16, loopback) | kənar | BE | unit | `IP#privateRanges` | ✅ |
| AUTH-RATE-007 | Redis store (prod) ilə limitlər çox instansiyada | limit | BE | inteqrasiya | — (testlər in-memory store ilə) | ❌ |
| AUTH-RATE-008 | Prod proxy (ALB/CloudFront) arxasında real müştəri IP-si | təhlükəsizlik | BE | e2e | — | ❌ |

## Parol axınları (yalnız admin, 2026-11-05)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-RESET-001 | Naməlum email → eyni generic cavab, link yoxdur | təhlükəsizlik | BE | inteqrasiya | `HTTP#passwordReset_leftover_unknownEmailIsGeneric_badTokenRejected` | ✅ |
| AUTH-RESET-002 | Zibil token: validate `valid:false`; reset → 401 `reset_token_invalid` | mənfi | BE | inteqrasiya | `HTTP#passwordReset_leftover_unknownEmailIsGeneric_badTokenRejected` | ✅ |
| AUTH-RESET-003 | Email söndürülü: qeyri-prod `devResetUrl` var, prod-da heç vaxt | təhlükəsizlik | BE | unit | `RESET#forgotPassword_emailDisabled_notProd_includesDevResetUrl`, `RESET#forgotPassword_emailDisabled_prodProfile_neverLeaksResetUrl` | ✅ |
| AUTH-RESET-004 | Kanal seçimi: Telegram / admin həmişə email / fallback | müsbət | BE | unit | `RESET#forgotPassword_telegramLinkedAndEnabled_sendsViaTelegram_notEmail`, `RESET#forgotPassword_adminClient_alwaysEmail_evenIfTelegramLinked`, `RESET#forgotPassword_telegramSendFails_fallsBackToEmail`, `RESET#forgotPassword_noTelegramLinked_sendsEmail` | ✅ |
| AUTH-RESET-005 | Uğurlu reset: refresh-lər ləğv; access tokenlər ≤15 dəq işləyir (`sessions_revoked_at` yoxdur) | təhlükəsizlik | BE | inteqrasiya | — | ❌ |
| AUTH-RESET-006 | Diler "Şifrəni dəyiş" endpoint-i silinib → 404 | təhlükəsizlik | BE | inteqrasiya | `HTTP#changePassword_endpointIsGone` | 🧪 |
| AUTH-RESET-007 | `/forgot-password`-ə IP limiti (yoxdur) | limit | BE | inteqrasiya | — | ❌ |
| AUTH-RESET-008 | Web `/forgot-password`, `/reset-password` səhifələri silinib; diler hesabında parol forması yoxdur | UI-vəziyyət | WEB | komponent | `DealerAccountView.test#has no password section` | 🧪 |
| AUTH-RESET-009 | Diler/alıcı email-i ilə forgot-password → generic cavab, token yaranmır, email getmir | təhlükəsizlik | BE | unit | `AuthServicePasswordResetTest#forgotPassword_nonAdmin_getsTheSameAnswer_butNoTokenIsIssued` | 🧪 |

## Hesab silmə — auth tərəfi

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-DELETE-001 | Silmə bütün refresh-ləri ləğv edir, nömrənin OTP sətirlərini silir | təhlükəsizlik | BE | inteqrasiya | — (`UserDataDeletionServiceIntegrationTest` bunu yoxlamır) | ❌ |
| AUTH-DELETE-002 | Silinmiş istifadəçinin access tokeni → 401 | təhlükəsizlik | BE | inteqrasiya | `HTTP#accessToken_garbageOrOfADeletedUser_isIgnored` | ✅ |
| AUTH-DELETE-003 | Web silmə OTP tələb etmir (mobil edir) — owner qərarı | uyğunluq | WEB | — | — | ❌ |

## Web UI — OTP forması

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-WEB-001 | İlk vəziyyət: boş tel sahəsi, "Kod al" aktiv, avtoqeydiyyat qeydi | UI-vəziyyət | WEB | komponent | `OAFS#initial state: phone field, "Kod al" enabled, auto-register note, no error` | ✅ |
| AUTH-WEB-002 | Yazarkən `050 123 45 67` formatı; `+994…`, `0…`, `994…` hamısı qəbul | kənar | WEB | komponent | `OAFS#formats while typing and accepts every local spelling of a number` | ✅ |
| AUTH-WEB-003 | Natamam nömrə → "Düzgün nömrə daxil edin", sorğu yoxdur | mənfi | WEB | komponent + e2e | `OAFS#an incomplete number shows the reason and never calls the API`, `E2E#an incomplete number is rejected on the page, nothing is sent` | ✅ |
| AUTH-WEB-004 | E.164 göndərilir | müsbət | WEB | komponent | `OAFS#sends the normalised E.164 number` | ✅ |
| AUTH-WEB-005 | Göndərilərkən sahə + düymə deaktiv, ikinci klik sorğu yaratmır | təkrar klik | WEB | komponent | `OAFS#while sending: field and button are disabled, a second click sends nothing more` | ✅ |
| AUTH-WEB-006 | Enter göndərir | a11y | WEB | komponent | `OAFS#Enter in the phone field sends` | ✅ |
| AUTH-WEB-007 | Server rədd (409 rate limit, 400 phone, 503 SMS) → real səbəb, telefon addımında qalır | UI-vəziyyət | WEB | komponent + e2e | `OAFS#a server rejection (%s) shows its real reason and stays on the phone step`, `E2E#the 4th code for one phone within 10 minutes: "too often" message` | ✅ |
| AUTH-WEB-008 | Send-də şəbəkə xətası → "Kod göndərilmədi…" | şəbəkə | WEB | komponent | `OAFS#a network failure on send says the code was not sent` | ✅ |
| AUTH-WEB-009 | Kod addımı: hara göndərildi, 60 s geri sayım, resend gizli, təsdiq deaktiv, 6 xana | UI-vəziyyət | WEB | komponent | `OAFS#shows where the code went, a 60 s resend countdown and the confirm button disabled` | ✅ |
| AUTH-WEB-010 | 60 s sonra "Kodu yenidən göndər" eyni nömrəyə | müsbət | WEB | komponent | `OAFS#after 60 s the resend link appears and sends again to the same number` | ✅ |
| AUTH-WEB-011 | Kodu yapışdırmaq 6 xananı doldurur, yalnız rəqəm | kənar | WEB | komponent | `OAFS#paste fills all six boxes, digits only, and enables confirm`, `OTPIN#paste keeps only digits, caps at six, focuses the last filled box` | ✅ |
| AUTH-WEB-012 | Dev backend: banner + avtomatik doldurma | UI-vəziyyət | WEB | komponent + e2e | `OAFS#a dev backend that echoes the code: banner shown and code pre-filled`, `E2E#phone → code (dev code pre-filled) → signed in and sent to ?redirect=` | ✅ |
| AUTH-WEB-013 | Uğur → `onSuccess(response)`, düzgün body | müsbət | WEB | komponent | `OAFS#success hands the server response to onSuccess` | ✅ |
| AUTH-WEB-014 | Təsdiqə iki klik → bir verify | təkrar klik | WEB | komponent | `OAFS#a double click on confirm verifies once` | 🧪 |
| AUTH-WEB-015 | Rədd kodu (`otp_invalid`, `otp_expired`, `otp_limit_exceeded`, `account_disabled`) → real səbəb, xanalar boşalır | UI-vəziyyət | WEB | komponent + e2e | `OAFS#a rejected code (%s) shows its real reason, clears the boxes, keeps the code step`, `E2E#a wrong code shows the real reason and empties the boxes` | ✅ |
| AUTH-WEB-016 | "Nömrəni dəyişdir" → telefon addımı, nömrə saxlanır | ləğv | WEB | komponent | `OAFS#"change number" returns to the phone step with the number kept` | ✅ |
| AUTH-WEB-017 | en / ru mətnləri (komponent) | i18n | WEB | komponent | `OAFS#%s: labels and buttons come from the %s dictionary` | ✅ |
| AUTH-WEB-018 | en / ru: `/login` locale cookie-yə uyğun (real brauzer) | i18n | E2E | e2e | `E2E#en / ru: the login page follows the locale cookie` | ✅ |
| AUTH-WEB-019 | Telegram keçidi bot adı olanda görünür, olmayanda gizli (2026-11-09-dan; əvvəl: həmişə gizli) | UI-vəziyyət | WEB | komponent | `OAF#offers the bot link on the code step when a bot username is configured`, `OAF#offers no link when no bot username is configured`, `OAF#offers no link while Telegram is switched off, even with a bot username` | 🧪 |
| AUTH-WEB-020 | Uğurdan sonra `?redirect=` ünvanına tam naviqasiya | müsbət | E2E | e2e | `E2E#phone → code (dev code pre-filled) → signed in and sent to ?redirect=` | ✅ |
| AUTH-WEB-021 | `?redirect=` xarici sayt → `/` | təhlükəsizlik | WEB + E2E | unit + e2e | `REDIR#rejects an unsafe redirect: %s`, `REDIR#keeps a valid internal destination`, `E2E#?redirect= to another site is ignored — after sign-in the user stays on Avtoline` | ✅ |
| AUTH-WEB-022 | Login formasında "ləğv" düyməsi yoxdur ("Ana səhifə" keçidi) | ləğv | WEB | — | — | 🚫 |
| AUTH-WEB-040 | Verify-də şəbəkə xətası → bağlantı problemi deyilməli, "Kod yanlışdır" yox | şəbəkə | WEB | komponent | `OAFS#a network failure on verify says it is a connection problem, not a wrong code (🐞 AUTH-WEB-040)` — düzəldildi `e0c2467b` | ✅ |
| AUTH-WEB-050 | OTP xanaları: rəqəm → növbəti xana, hərf atılır | UI-vəziyyət | WEB | komponent | `OTPIN#typing a digit fills the box and moves focus to the next one; letters are dropped` | ✅ |
| AUTH-WEB-051 | Backspace boş xanada əvvəlkini silir; oxlar fokus dəyişir | a11y | WEB | komponent | `OTPIN#backspace on an empty box clears the previous one and moves back; arrows move` | ✅ |
| AUTH-WEB-052 | `disabled` bütün xanaları deaktiv edir | UI-vəziyyət | WEB | komponent | `OTPIN#disabled disables every box`, `OTPIN#six numeric boxes` | ✅ |
| AUTH-WEB-053 | Hər xananın accessible name-i olmalıdır | a11y | WEB | komponent | `OTPIN#every box has an accessible name (🐞 AUTH-WEB-053)` — düzəldildi `e0c2467b` | ✅ |
| AUTH-WEB-054 | `autocomplete="one-time-code"` (SMS-dən avto-doldurma, mobil ilə paritet) | uyğunluq | WEB | komponent | `OTPIN#suggests the SMS one-time code to the browser (🐞 AUTH-WEB-054)` — düzəldildi `e0c2467b` | ✅ |

## Web — AuthContext və 401 davranışı

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-WEB-060 | Qonaq (cache və ipucu yox) → `/me` çağırılmır | müsbət | WEB | komponent | `CTX#a true guest (no cached profile, no hint cookie) settles to logged-out fast, without ever calling /auth/me` | ✅ |
| AUTH-WEB-061 | Sessiyası başqa yerdə bitmiş ziyarətçi public səhifədə qalmalıdır | UI-vəziyyət | WEB + E2E | unit + e2e | `UNAUTH#on a public page the bootstrap /auth/me 401 does not force /login (🐞 AUTH-WEB-061)`, `E2E#a session that ended elsewhere does not throw the visitor off a public page (🐞 AUTH-WEB-061)` — düzəldildi `e0c2467b` | ✅ |
| AUTH-WEB-062 | Cache-dən dərhal bərpa, sonra `/me` təsdiqi | müsbət | WEB | komponent | `CTX#a returning visitor with a cached profile in localStorage is restored synchronously (useLayoutEffect, before the network call resolves) and then confirmed via /auth/me — this is what replaces the old server-cookie hint that used to force dynamic rendering` | ✅ |
| AUTH-WEB-063 | `/me` 401 → cache silinir | müsbət | WEB | komponent | `CTX#a stale cached profile is cleared when /auth/me confirms the session is actually gone (401)` | ✅ |
| AUTH-WEB-064 | `/me` 403 → cache silinir | mənfi | WEB | komponent | `CTXS#a 403 from /auth/me also counts as signed out` | ✅ |
| AUTH-WEB-065 | `/me` şəbəkə xətası → cache qalır | şəbəkə | WEB | komponent | `CTX#an inconclusive /auth/me failure (network error, not a confirmed 401/403) leaves the cached session alone` | 🧪 |
| AUTH-WEB-066 | `/me` 4 s-dən gec → yüklənmə bitir, cache qalır | şəbəkə | WEB | komponent | `CTXS#a /auth/me slower than 4 s stops the loading state but keeps the cached user` | ✅ |
| AUTH-WEB-067 | Korlanmış cache → silinir, qonaq | kənar | WEB | komponent | `CTXS#a corrupt cached user is dropped and treated as a guest` | ✅ |
| AUTH-WEB-068 | Yalnız `cars_auth` ipucu → `/me` çağırılır | kənar | WEB | komponent | `CTX#a hint cookie without a cached profile (e.g. cleared localStorage, cookie survived) still triggers /auth/me` | ✅ |
| AUTH-WEB-069 | `isSessionReady` yalnız təsdiqdən sonra; bitmiş sessiya heç vaxt ready olmur | UI-vəziyyət | WEB | komponent | `CTX#isSessionReady stays false until /auth/me (incl. a silent refresh) confirms the cached session`, `CTX#a session that turns out gone never becomes ready` | ✅ |
| AUTH-WEB-070 | Bootstrap `/me` CSRF almır | müsbət | WEB | komponent | `CTX#bootstrap does not fetch a CSRF token for its GET /auth/me` | ✅ |
| AUTH-WEB-071 | `login(response)` istifadəçini yazır, `cars_auth`, yüklənmə bitir | müsbət | WEB | komponent | `CTXS#login(response) stores the user, sets the hint cookie and ends loading at once` | ✅ |
| AUTH-WEB-072 | `onUnauthorized` qorunan səhifədə → `auth_user` silinir, `/login` | müsbət | WEB | unit | `UNAUTH#on a protected page: drops the cached user and goes to /login` | ✅ |
| AUTH-WEB-073 | `onUnauthorized` `/login`-də → yönləndirmə yox | kənar | WEB | unit | `UNAUTH#on %s: no redirect loop` | 🧪 |

## Mobil — sessiya

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-MOB-001 | Soyuq start: refresh rotasiya, yeni cüt saxlanır, yeni Bearer ilə `/me` → daxil | müsbət | MOB | inteqrasiya (real Dio) | `LIFE#cold start: stored refresh token → rotated pair saved → /me with the new Bearer → signed in`, `REPO#restores a persisted session and rotates its tokens` | ✅ |
| AUTH-MOB-002 | Refresh token yoxdur → anonim, şəbəkə çağırışı yox | müsbət | MOB | inteqrasiya | `LIFE#cold start without a stored refresh token: anonymous, no network call at all`, `SESS#cold start without credentials becomes anonymous` | ✅ |
| AUTH-MOB-003 | Server refresh-i rədd edir → tokenlər silinir, anonim | təhlükəsizlik | MOB | inteqrasiya | `LIFE#cold start with a refresh token the server rejects (reused/expired/logged out everywhere): local tokens are deleted, anonymous`, `COORD#failed refresh clears all session material` | 🧪 |
| AUTH-MOB-004 | Adi çağırış 401 → bir refresh + yeni Bearer ilə replay | müsbət | MOB | inteqrasiya | `LIFE#an ordinary signed-in call whose access token expired is refreshed once and replayed with the new Bearer` | ✅ |
| AUTH-MOB-005 | Access token yoxdursa Authorization başlığı göndərilmir | təhlükəsizlik | MOB | inteqrasiya | `LIFE#no access token in memory: no Authorization header is sent` | 🧪 |
| AUTH-MOB-006 | Canlı tokenlə resume → `/me`, refresh yox | müsbət | MOB | inteqrasiya | `LIFE#app resumed with a live access token: /me confirms, nothing is refreshed` | ✅ |
| AUTH-MOB-007 | OTP verify tokenləri saxlayır, cihaz məlumatı göndərilir | müsbət | MOB | unit | `REPO#persists token envelope and returns safe user model` | ✅ |
| AUTH-MOB-008 | Refresh yazıla bilməsə hər iki token silinir; access yalnız refresh yazılandan sonra | kənar | MOB | unit | `STORE#activates access token only after refresh token is persisted`, `STORE#clears both stores when refresh persistence fails` | ✅ |
| AUTH-MOB-009 | Resume validasiyası 401 → anonim | UI-vəziyyət | MOB | unit | `SESS#failed foreground validation closes the local session`, `SESS#cold start restores an authenticated session` | ✅ |
| AUTH-MOB-010 | Refresh token Keychain/Keystore-da (`first_unlock_this_device`) | təhlükəsizlik | MOB | — | — (platforma; konfiqurasiya `network_providers.dart:22-29` oxunub, test yoxdur) | ❌ |
| AUTH-MOB-020 | 15 dəq+ arxa fondan qayıdış (access bitib) → refresh edib daxil qalmalıdır | UI-vəziyyət | MOB | inteqrasiya | `LIFE#app resumed after >15 min in the background: …` — düzəldildi `6f7a32f2` | 🧪 |
| AUTH-MOB-021 | Offline soyuq start → refresh token qalmalıdır | şəbəkə | MOB | inteqrasiya | `LIFE#cold start while offline: the refresh token is kept, …` — düzəldildi `6f7a32f2` | 🧪 |
| AUTH-MOB-022 | Offline resume → sessiya qalmalıdır | şəbəkə | MOB | inteqrasiya | `LIFE#app resumed while offline: the session is kept` — düzəldildi `6f7a32f2` | ✅ |

## Mobil — OTP UI

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-MOB-030 | `account_disabled`, `sms_unavailable` → real səbəb, generic yox | UI-vəziyyət | MOB | widget | `OTPB#$code shows its real reason, not the generic sign-in error` — düzəldildi `6f7a32f2` | ✅ |
| AUTH-MOB-031 | Telefon → kod → `onAuthenticated`, normallaşdırılmış nömrə | müsbət | MOB | widget | `OTPB#phone → code → onAuthenticated with the normalised number`, `OTPC#normalizes phone and completes the OTP state machine` | ✅ |
| AUTH-MOB-032 | Göndərilərkən forma kilidli, ikinci tap sorğu yaratmır | təkrar klik | MOB | widget | `OTPB#while the code is being sent the form is locked` | ✅ |
| AUTH-MOB-033 | `otp_invalid` / `otp_expired` / `otp_limit_exceeded` → öz mətni, kod addımında qalır | UI-vəziyyət | MOB | widget | `OTPB#verify rejected with ${entry.key} shows its own message and stays on the code step`, `OTPC#keeps code step and exposes typed failure on invalid code` | 🧪 |
| AUTH-MOB-034 | Rate limit (409) → "bir qədər gözləyin" | limit | MOB | widget | `OTPB#send rate-limited (409 auth.otp_rate_limit) says to wait` | ✅ |
| AUTH-MOB-035 | Şəbəkə yoxdur → "İnternet bağlantısı yoxdur" | şəbəkə | MOB | widget | `OTPB#no network on send says so` | ✅ |
| AUTH-MOB-036 | Xəta banneri bağlanır | UI-vəziyyət | MOB | widget | `OTPB#the error banner can be dismissed` | ✅ |
| AUTH-MOB-037 | en / ru | i18n | MOB | widget | `OTPB#$locale: the phone step is translated` | ✅ |
| AUTH-MOB-038 | Qaranlıq tema + 1.6× şrift, 360 px — overflow yoxdur | vizual | MOB | widget | `OTPB#dark theme + 1.6× text: renders without overflow on 360 px` | ✅ |
| AUTH-MOB-039 | 320 px-də formalar overflow-suz | vizual | MOB | widget | `OTPF#phone and code forms render at 320px without overflow` | ✅ |
| AUTH-MOB-040 | Dev kodu yalnız development flavor-da; "Doldur" | UI-vəziyyət | MOB | unit + widget | `OTPC#exposes the dev OTP code only when showDevCode is set`, `OTPC#surfaces the dev OTP code when showDevCode is true`, `OTPF#does not show a dev OTP banner when devCode is null` | ✅ |
| AUTH-MOB-041 | `+`-sız nömrə eyni E.164-ə; həll olunmayan nömrə şəbəkəyə getmir | kənar | MOB | unit + widget | `OTPC#a phone typed without the leading "+" still normalizes to the exact …`, `OTPC#an unresolvable phone is rejected before ever reaching the network — …`, `OTPF#the phone field accepts a number without a leading "+" and rejects one with too few digits` | ✅ |
| AUTH-MOB-042 | Resend geri sayımı (web-də 60 s) | uyğunluq | MOB | widget | — (mobil-də yoxdur) | ❌ |
| AUTH-MOB-043 | Real cihaz/simulyatorda OTP ekranı (açıq/qaranlıq) | vizual | MOB | vizual | — (tap avtomatlaşdırması yoxdur; yalnız widget testləri) | ❌ |

## i18n

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-I18N-001 | `auth.*`, `account.security.*`, `error.auth.*` açarları az/en/ru-da eyni | i18n | WEB | unit | `I18N#the same auth keys exist in all three languages` | ✅ |
| AUTH-I18N-002 | Heç bir auth mətni boş deyil | i18n | WEB | unit | `I18N#%s: no auth text is blank (except the intentionally empty hint/suffix)` | ✅ |
| AUTH-I18N-003 | en/ru-da az mətni tərcüməsiz qalmayıb | i18n | WEB | unit | `I18N#%s: no auth text left identical to Azerbaijani (untranslated)` | ✅ |
| AUTH-I18N-004 | Backend-in auth kodlarının hər birinin 3 dildə mətni var | i18n | WEB | unit | `I18N#%s: every auth error code the backend can answer has a message` | ✅ |
| AUTH-I18N-005 | Mobil ARB auth açarları az/en/ru paritet | i18n | MOB | unit | — | ❌ |
| AUTH-I18N-006 | Backend OTP SMS mətni yalnız az (bildiriş i18n-i təxirə salınıb) | i18n | BE | — | — (owner qərarı: notification i18n təxirdə) | 🚫 |

## Vizual (real brauzer, stend, 1280 + 390)

Ekran görüntüləri: `/private/tmp/claude-501/-Users-rahib-Desktop-generals-cars/f2dc5586-51a9-48b1-9a7b-b24034f91654/scratchpad/auth-visual/` (`E2E_SHOT_DIR` ilə `E2E`).

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| AUTH-VIS-001 | Login — telefon addımı: kart mərkəzdə, 390-da kənarlar 16 px, düymə tam en, şərtlər keçidi | vizual | E2E | vizual (1280 + 390) | `E2E#phone → code …` (`login-phone-step-*`) | ✅ |
| AUTH-VIS-002 | Login — kod addımı: 6 xana 390-da sığır (328 px), dev banner, geri sayım, "Nömrəni dəyişdir" | vizual | E2E | vizual (1280 + 390) | `E2E` → `login-code-step-*.png` | ✅ |
| AUTH-VIS-003 | Login — səhv kod: qırmızı xanalar boş, xəta alert-i, təsdiq deaktiv (solğun) | vizual | E2E | vizual (1280 + 390) | `E2E` → `login-code-error-*.png` | ✅ |
| AUTH-VIS-004 | Login — natamam nömrə: sahə altında qırmızı mətn | vizual | E2E | vizual (1280 + 390) | `E2E` → `login-phone-error-*.png` | ✅ |
| AUTH-VIS-005 | Login — rate limit: sahə altında real səbəb | vizual | E2E | vizual (1280 + 390) | `E2E` → `login-rate-limit-*.png` | ✅ |
| AUTH-VIS-006 | Profil → Təhlükəsizlik: başlıq, izah, sağda ikinci dərəcəli düymə; 1280-da kart tam en, içində yalnız bir düymə (sıxlıq qaydası pozulur — FLOW-HEALTH) | vizual | E2E | vizual (1280 + 390) | `E2E` → `profile-security-*.png` | ⚠️ |
| AUTH-VIS-007 | Profil → dialoq: başlıq, izah, "İmtina" + qırmızı təsdiq; 390-da dialoq ekrana sığır | vizual | E2E | vizual (1280 + 390) | `E2E` → `profile-security-dialog-*.png` | ✅ |
| AUTH-VIS-008 | Profil → xəta: kart içində qırmızı alert real səbəblə, düymə yenidən aktiv | vizual | E2E | vizual (1280 + 390) | `E2E` → `profile-security-error-*.png` | ✅ |

## Mutasiya yoxlamaları (🧪)

Hər biri: kodda qoruyucu söndürüldü → göstərilən test(lər) uğursuz oldu → kod `git checkout` ilə bərpa edildi, `git diff` təmiz.
Skriptlər: `scratchpad/mutate.py` (BE), `mutate_web.py` (WEB); mobil eyni üsulla.

| Mutasiya | Söndürülən qoruyucu | Öldürən test |
|---|---|---|
| M01 | `JAF` deaktiv yoxlaması | `HTTP#disabledAccount_…`, `HTTP#mobileBearer_ofADisabledAccount_is401` |
| M02 | mobil yolda cookie qəbulu | `HTTP#cookieOnAMobileEndpoint_isNotAccepted`, `HTTP#mobileLogoutAll_needsBearer` |
| M03 | web yolda Bearer qəbulu | `SEC#mobileProtectedEndpoint_acceptsBearer_butWebEndpointDoesNot` |
| M04 | reuse-da ailənin ləğvi | `HTTP#webRefresh_reuseOfARotatedCookie_…`, `CONC#parallelRefreshOfOneToken_…` |
| M05 | OTP cəhd limiti | `HTTP#otpVerify_wrongCode_…` |
| M06 | `used=true` | `HTTP#otpVerify_codeIsSingleUse` |
| M07 | nömrə limiti 3→300 | `HTTP#otpSend_perPhoneLimit_fourthWithinTenMinutes_is409` |
| M08 | IP limiti | `HTTP#otpSend_perIpLimit_…`, `RL` |
| M09 | `/api/auth/**` CSRF istisnası | 5 CSRF testi `HTTP` |
| M10 | login limiti | `HTTP#login_tenFailures…` (2) |
| M11 | `ClientIp` XFF-ə güvənir | `HTTP#otpSend_publicRemoteAddress_…`, `IP` |
| M12 | OTP xam saxlanır | `HTTP#otpSend_storesOnlyTheHashAndFiveMinuteExpiry` |
| M13 | OTP verify deaktiv yoxlaması | `HTTP#otpVerify_disabledAccount_…` |
| M14 | `sessions_revoked_at` kəsimi | `REVOKE#webLogoutAll_…`, `REVOKE#mobileLogoutAll_…` |
| M15 | `/me` canlı refresh yoxlaması | `REVOKE#me_*` (3) |
| M16 | refresh deaktiv yoxlaması | `HTTP#webRefresh_errors`, `FLOWIT#refresh_disabledAccount_…` |
| M17 | SameSite=None → Secure tələbi | `COOKIE#sameSiteNone_…` |
| W01 | `otp/` credential URL siyahısından | `UNAUTH` |
| W02 | auth səhifəsində yönləndirməmə | `UNAUTH#on %s: no redirect loop` |
| W03 | tək refresh uçuşu | `CSRFD#expired access token …` |
| W04 | logoutAll yalnız uğurda silir | `CTX#when the server does not confirm …` |
| W05 | təsdiq düyməsinin `isLoading`+`disabled` | `OAFS#a double click on confirm verifies once` |
| W06 | bootstrap yalnız 401/403-də silir | `CTX#an inconclusive /auth/me failure …` |
| W07 | Telegram keçidi bayrağı | `OAF#offers the bot link …`, `OAF#offers no link …` |
| A01 | mobil tək refresh uçuşu | `COORD`, `SRI` |
| A02 | Bearer başlığı | `LIFE` (3) |
| A03 | rədd edilmiş refresh-də silmə | `COORD`, `LIFE` |
| A04 | logoutAll uğursuzda tokenləri saxla | `REPO#logout-all keeps …` |
| A05 | `otp_expired` mətni | `OTPB#verify rejected with auth.otp_expired …` |
