# Agent changelog

Shared, append-only log for the domain agents in this directory (`catalog-agent`, `media-agent`, `listing-agent`, `auth-agent`, `dealer-agent`, `moderation-agent`). This is the one channel agents actually have to inform each other without going through a human relay — a subagent cannot message another subagent directly, but every agent reads this file before starting work and writes to it after finishing, so information crosses domains even across separate sessions.

**Every agent must:**
1. **Read this file before starting any non-trivial task** — check for recent entries from other agents that might affect the domain you're about to touch.
2. **Never make an undocumented change.** Before changing anything non-trivial, write a `## Planned` entry below describing what you're about to do and why. After the change lands, update it to `## Done` (or `## Reverted` / `## Blocked` if it didn't go as planned) with what actually changed.
3. **Log every change you make**, not only ones you think cross domains — you don't always know in advance what another agent depends on; a cheap log entry costs little, a missed one can waste another agent's whole session.
4. **Name affected domains explicitly** using the agent names above, so a reader can `grep` this file for their own domain's name and find everything relevant to them.

**Entry format** (newest at top):

```

## 2026-11-28 — listing + media + dealer + mobile: create-listing known bugs — Done (branch fix/create-listing-known-bugs, not committed)
- Web dealer contact: the salon's name/phone now win over the person's in the prefill (`CreateListingView`).
- By-order minimum 7 photos in one constant: `LISTING_MEDIA.minImagesByOrder` (web) / `ListingMediaLimits.MIN_IMAGES_BY_ORDER`
  (server, was a `< 7` literal in `CarService`). Form shows "minimum 7" and the photo error once (was twice, and "Minimum 3").
- No-catalog model: the engine block folds only when all four answers are filled.
- Shared form inside a scrolling container (admin `<main>`): `scrollToListingSection` scrolls the nearest scroll parent;
  `ListingMediaGallery`/`FileUpload` roots are `relative` (their `sr-only` inputs stretched the admin page to 2621 px);
  sticky bar uses `--listing-form-sticky-top`. `@cars/ui` `Tabs` scrolls horizontally (admin catalog only user).
- Admin limit: owner's decision — none (server already skipped `ListingAbuseGuard` in `createCarAsAdmin`); the info note
  no longer shows "Limitlər: saatda 5…" to role ADMIN.
- Mobile dealer contact: `ListingFormScreen` loads the salon for a DEALER session; `ListingContactSection(salonContact:)`
  fills and locks name/phone (new l10n key `listingContactDealerLocked`, az/en/ru).
- Guest draft claim (LISTING-SEC-006): left as is by decision — sending the draftId does not help, it is inside the photo URL.
  A real fix needs a separate draft secret (DB + server + web + mobile). Media domain: not touched.
- Limit texts (FLOW §9 #5): ⓘ note has a dealer variant (`listing.create.limitsNoteDealer` / mobile `listingLimitsNoteDealer`,
  active salon 50/200/50); the 429 messages no longer carry numbers (always true, also for import-draft publish).
- Description (FLOW §9 #7): `ListingDescriptionField` (create + edit) — counter, error over `LISTING_DESCRIPTION_MAX` = 4000
  (HTML included, = server `@Size`), `validateStep2` blocks publish with `description`.
- Mobile submit errors (FLOW §9 #19): `listingSubmitFailureText` maps the server code to web's words (was one generic line for every failure); unknown code keeps the general line and is logged.
- e2e stand: `NEXT_PUBLIC_WS_HOST` set, CSP allows `ws://` for a localhost WS host only (prod is wss, unaffected).
- Affects: listing-agent, media-agent (gallery/FileUpload `relative` only), dealer-agent (contact), auth-agent (none — ws-ticket fine).

## 2026-11-27 — media: one comparison of the three image kinds + limits parity test — Done (branch chore/media-rules-single-table)
- `ListingMediaLimits.MIN_COVER_EDGE_PX = 300` removed: it was never reached (COVER is checked by `CoverImageValidator`,
  ≥ 1010×323 + 2020:646 ± 5 %) and misled readers. `CoverImageValidator` uses `MAX_IMAGE_EDGE_PX` instead of a literal
  10 000 — same behaviour. No rule changed.
- New `MediaLimitsParityTest`: server limits vs web/admin (`packages/shared/src/media`) vs app (`listing_media_asset.dart`,
  `dealer_image_file.dart`); fails when a copy drifts (MEDIA-RULE-015).
- Docs: `docs/flows/media/FLOW.md` §5.1 side-by-side table (listing photo / cover / logo: minimum, ratio, stored copy,
  preview, server rule), history row; CASES MEDIA-RULE-015.
- Affects: media-agent, dealer-agent (cover/logo), listing-agent.

## 2026-11-26 — moderation + admin + content: R4 / R1 / R2 from the real-data create-listing e2e — Done (branch fix/moderation-r1-r2-r4, not committed)
- R4: `ListingModerationService` wrote plain text into jsonb (`raw_json`, `moderation_raw_json`) on price-outlier and
  AI hard-cap → whole moderation transaction rolled back, no decision, no admin notification (AI-on only = prod).
  Now structured JSON (`kind: PRICE_OUTLIER | BUDGET_HARD_CAP`) and every jsonb write goes through `asJsonb`
  (non-JSON stored as `{"text": …}`). Admin card renders it via `priceOutlierSummary`. Note label fixed `price=`→`median=`.
- R1: `action.reject` was «İmtina» (same as `action.cancel`) — and "Cancel"/"Отменить" in en/ru. Now «Rədd et» /
  "Reject" / "Отклонить" — all four admin reject dialogs (listing, car detail, dealer, business application). e2e
  selectors and `BusinessApplicationsView.test` follow.
- R2: `FrontendRevalidateService` no longer posts inside the caller's transaction: after commit
  (`afterCompletion(COMMITTED)`), on `revalidateExecutor`, via `FrontendRevalidateClient` (2 s connect / 10 s read).
- Affects: moderation-agent, listing-agent, dealer-agent (reject button label), every revalidate caller (now async).
## 2026-11-26 — moderation: transaction resilience — Done (branch fix/moderation-tx-resilience, not committed)
- `ListingModerationService.logEvent` now writes each `ai_moderation_events` row in REQUIRES_NEW; before, a
  failed audit insert aborted the moderation transaction while its catch made it look harmless.
- `moderateAfterSubmitAsync` runs moderation in a TransactionTemplate and the `async_error`/FAILED fallback in a
  fresh one; before, the fallback shared the aborted transaction, and a commit-time failure skipped it entirely
  → listing undecided, no admin notified. Fallback failure is logged with its cause.
- Tests: `ListingModerationPipelineTest` +2 (red on the old code). Overlaps `fix/moderation-r1-r2-r4` in the same
  file (`logEvent`) — merge that one first, then resolve here.
- Affects: moderation-agent, listing-agent (status after a failed moderation).
## 2026-11-26 — listing: create-form choice buttons expose aria-pressed — Done (branch fix/chip-aria-pressed, not committed)
- R5: `ChipPicker`, `ExtrasPicker`, `BodyTypeMenu`, `GenerationPicker`, `ModificationPicker`, `ModelYearMenu` (both
  layouts), `CityGridPicker` (grid + popular) now set `aria-pressed`; only `ColorMenu` did before. Markup and
  behaviour otherwise unchanged. Test: `selectionPressedState.test.tsx`. Docs: `DESIGN_SYSTEM.md` §12.
- e2e may now assert `aria-pressed="true"` instead of reading classes.
- Affects: listing-agent (create form), any e2e that picks chips.
## 2026-11-26 — auth: CSRF refusals name themselves and are logged — Done (branch fix/csrf-denied-log, not committed)
- R3: `JsonAccessDeniedHandler` answered every refusal with a silent `auth.forbidden`. Now a `CsrfException` answers
  403 `auth.csrf_invalid` + WARN log (method, path, no-token vs mismatch, header/cookie present — never values); a
  role refusal stays `auth.forbidden` + INFO log. New `ErrorCode.AUTH_CSRF_INVALID`, `error.auth.csrf_invalid` az/en/ru.
- Tests: `SecurityConfigIntegrationTest` +2, two existing assertions moved to the new code. Docs: auth FLOW §3.
- Affects: auth-agent, media-agent (guest upload without CSRF now reads csrf_invalid), every web client error text.
## 2026-11-26 — listing: city picker logs its load error and offers a retry — Done (branch fix/city-picker-retry, not committed)
- `CityGridPicker` swallowed the `/api/cities` error and offered no retry (found in dealer e2e B1 on a long-lived
  stand; not reproduced on fresh stands). Now `console.error('[city-picker] …', err)` + «Yenidən cəhd et» in a
  `role="alert"` box, same pattern as MakePicker (2026-11-17). Test: `CityGridPicker.test.tsx` (red on the old code).
- Affects: listing-agent, dealer-agent (same form in the dealer cabinet).
## 2026-11-26 — listing: contact number must use an issued AZ code — Done (branch fix/phone-prefix-validation, not committed)
- R7 (owner chose "mobile + city lines, no made-up codes"): `ValidationPatterns.AZ_CONTACT_PHONE` on
  `CreateCarRequest.contactPhone`; web `isAzContactPhone` in the form schema; app `isAzContactPhone` +
  inline error under the phone field (new ARB `listingContactPhoneInvalid`). Message now names city lines too.
- `ListingImportService` normalizes the salon phone before validation (spaced salon phones failed every row).
- Test fixtures: `DealerFixture` salon phone 58 → 50 (58 is not issued). Mobile OpenAPI contract regenerated.
- Open: OTP `AZ_MOBILE_PHONE` lacks 010 (Azercell) and 060 (Naxtel) — not changed, asked the owner.
- Merge note: `docs/create-listing-flow` e2e (validation.spec 23, real/wrong-choices 139) expect the old message.
- Affects: listing-agent, dealer-agent (import, salon phone), auth-agent (only the open OTP note).
## 2026-11-27 — auth: OTP accepts 010 (Azercell) and 060 (Naxtel) — Done (branch fix/otp-mobile-prefixes, not committed)
- `ValidationPatterns.AZ_MOBILE_PHONE` listed 6 of the 8 issued mobile codes; 010/060 owners could not request a
  code at all (owner OK 2026-11-27). Used by OtpRequest, OtpVerifyRequest, MobileOtpVerifyRequest.
- Tests: ValidationPatternsTest (060 moved from "rejected" to "accepted"); e2e business-official-flow now uses 011.
- Mobile OpenAPI contract regenerated. Docs: auth FLOW §3, BUSINESS_FLOW.
- Affects: auth-agent, dealer-agent (business application phone).
## 2026-11-27 — account + dealer: "my listings" that did not load say why and offer a retry — Done (branch fix/cabinet-listing-error-cause, not committed)
- R6: `BuyerAccountView` (/account) and `MyListingsView` (/dashboard/listings) showed only «Xəta baş verdi» when the
  list request got no answer — no cause, no retry, nothing logged. New `ListingsLoadError` (message + «Yenidən cəhd et»),
  fallback `account.listings.loadFailed` (az/en/ru), `console.error('[account|dashboard] loading my listings failed', err)`.
  A server answer with its own code still shows that message.
- Test: `listingsLoadError.test.tsx` (2 of 3 red on the old code; the third guards the coded-message path).
- Affects: listing-agent (cabinet), dealer-agent (dashboard listings).
## 2026-11-26 — dealer: test-dealer seed photos from Commons, no S3 — Done (branch fix/dealer-seed-commons-photos, not committed)
- The dev S3 bucket answers 403, so `scripts/seed/test-dealer.py` (used by the `dealer` e2e project's setup) failed on
  its first photo. Now 18 curated sets in `scripts/seed/test-dealer-photos/` (one real car each, 3–4 photos, Commons,
  ATTRIBUTION.md, 68 files ≈ 21 MB), copied locally; listing colour + media width/height come from the manifest.
- Seed listings moved to the year of the pictured car: Optima 2011, Malibu 2017, X-Trail 2018, Elantra 2013.
- `--remote-media` removed (bucket gone). Docs: E2E_STRATEGY.md.
- Affects: dealer-agent (seed + dealer e2e), media-agent (none of the upload path changed).
## 2026-11-25 — listing: create-listing FLOW + CASES and the full e2e flow — Done, not run (branch docs/create-listing-flow)
- New `docs/flows/create-listing/FLOW.md` + `CASES.md` (101 cases), written from the code. No app code changed.
- E2E: new `apps/e2e/tests/public/create-listing/` (buyer, validation, guest, API rules, screen states, no-catalog
  model) and `apps/e2e/tests/dealer/create-listing.spec.ts`; `helpers/createListingFlow.ts` gains `skip`,
  `publishButton`, `watchCreateCalls`, `uniqueMileage`, exported `pickFirstOption`; new `helpers/listingApi.ts`.
  Removed `create-listing.spec.ts` (superseded by LISTING-PUB-001) and `create-listing-comprehensive.spec.ts`
  (assertions that could never fail — FLOW-HEALTH listing). Not run, per owner instruction.
- Admin side added the same day (owner: "bütün case-lər" includes admin): FLOW §2 role × entry matrix, §3.7 admin form vs user
  flow, §3.8 moderation end, §9 #13–14; `LISTING-ADM-*` (15); e2e `public/create-listing/admin-api.spec.ts`,
  `admin/create-listing.spec.ts`; `support/admin.ts` gains `signInAdmin`. Owner rule: admin creates through the user flow.
- Six 🐞 pinned with `test.fail` (FLOW §9 #1–#4, #13, #14). Affects: listing-agent, dealer-agent (locked contact name),
  media-agent (by-order photo minimum text, guest draft claim), catalog-agent (no-catalog model engine fields).

## 2026-11-25 — listing, media, dealer: create-listing form moved into `@cars/listing-form` — Planned→in progress (branch feat/shared-listing-form, not committed)
- Owner decision: user, dealer and admin create a listing through ONE flow (same cascade, upload, validators). Step 1 of
  docs/REUSE_MAP.md A1: `apps/public/src/modules/dashboard/components/create-listing/` (55 files) and
  `hooks/useOrderListingEligible.ts` → `packages/listing-form/src/create-listing/` (git mv). The form gets the app's
  API client, i18n, session, link and OTP step from `ListingFormEnvProvider`; the site supplies them in
  `apps/public/src/modules/dashboard/components/PublicListingFormEnv.tsx`.
- Code moved unchanged (mechanical diff): catalog calls → `src/api/catalogApi.ts`, media upload → `src/api/mediaApi.ts`
  + `src/media/useMediaUpload.ts`, city loader → `src/api/citiesApi.ts`. Old site paths (`vehicleCatalogApi.ts`,
  `useMediaUpload.ts`, `useLoadCities.ts`) stay and bind to the package — same instance, so `meta()` and the city
  list are still one request per page and the image-size cache is still one map.
- Pure utils → `@cars/shared`: `phone/azPhone`, `media/fileHash`, `customs/customsFormat`, `cities` `POPULAR_CITIES`;
  `CustomsDutyBreakdownList` → `@cars/ui/customs` (`t` prop). Old paths re-export.
- **media:** no upload/photo-standard behaviour change; `listing-photo-standard` review needed before merge.
  **dealer:** salon/business views untouched (re-exports).
- Step 2: the create flow itself → `packages/listing-form/src/CreateListingForm.tsx`; site `CreateListingView` is a
  shell (POST /cars, contact prefill, redirect). **Admin "Yeni elan" → `/cars/new` (`AdminCreateListingView`) runs
  the same form** (salon picker, POST /admin/cars, published at once). `CarFormModal` is edit-only now; RTK
  `createCar` removed. Admin form client `apps/admin/src/services/client/adminHttp.ts` refreshes through the
  panel's single `trySilentRefresh` (now exported) — a second refresher would trip refresh-token reuse
  detection and end the admin session. **media (admin):** admin listing photos now go through `/media/photos`
  (server processing) like the site, not presign. **auth:** only `export` added to `trySilentRefresh`,
  `redirectToLogin`, `readAdminCsrfToken`; no behaviour change. New i18n keys `listing.result.published*`.
- Step 3: edit → `packages/listing-form/src/EditListingForm.tsx`; site `EditListingView` is a shell; **admin edit →
  `/cars/:id/edit` (`AdminEditListingView`)** from the cars table, the detail modal and the moderation queue.
  `CarFormModal`, `AdminListingVideoField` (+ its test) and RTK `createCar`/`updateCar` removed.
  **listing:** the old admin edit read `GET /admin/cars/{id}` (no `extraCodes`/`batteryCapacity`/`customsOrigin`)
  and erased those on every admin save — the shared form reads the full `GET /cars/{id}` (admin may see any
  status). New form field `creditRate` (admin-only, `env.allowCreditRate`; the site never sends it).
  **media:** INV-015/INV-018 now pinned by the package's `S3*`/`VTM` and `listingFormSchema.test.ts`.
  Unit: package 138/138, site 479/479, admin 24/24, ui 72/72, shared 127/127; type-check + lint clean. e2e not run.
## 2026-11-27 — e2e: light stand mode, local traces off, light real photos — Done (branch chore/e2e-stand-prod-build, not committed)
- `E2E_LIGHT=1 scripts/e2e/stack.sh up`: public site from `next build` + `next start`, memory caps, nice, dev site/admin
  frozen (SIGSTOP, thawed by `down`; :8080 untouched — catalog check). Prod CSP: stand media hosts passed in.
- Playwright `trace` off locally (`E2E_TRACE` to enable), unchanged in CI.
- Real-listing fixtures: `light/` 1280 px copies used by the suite; originals only in REAL-CRT-001.
- Measured: 28 create-listing/admin tests 5.6 min at 22–28 % free memory (was 40–50 min, 26 GB swap, frozen laptop).
- Ready suites in one command: `npm run e2e:suite -- <admin-listing|create-listing|real|dealer|dealers-real>`
  (`scripts/e2e/run.sh`: light stand up → suite → down, memory guard). Docs: TESTING.md § Hazır dəstlər.
- Local real-data sets (source-site data, gitignored): `qa-real-dealers` copied from the old dealer-audit worktree to
  the main checkout's `scripts/data/` (manifest paths rewritten) — every worktree finds it there via `realDataPath`.
- Affects: every agent that runs e2e locally.

## 2026-11-02 — media: app shows why a listing upload failed — Done (branch fix/mobile-upload-failure-reason)
- MEDIA-MOB-020 / INV-014: `ListingMediaController.upload` caught every error and kept only `failed`. Now the
  failed item carries `ListingMediaFailure` (server code + params via `FailureMapper`), and `ListingMediaSection`
  shows `listingMediaFailureText` — web's own words (az/en/ru) per code, real size + range for `image_dimensions`,
  a network line, general line for unknown codes. A retry clears the reason; a cancel has none.
- 13 new ARB keys `listingMediaError*`. No backend or rule change.
- Affects: media-agent, listing-agent (create-listing media section).

## 2026-11-02 — media + listing: app video trim and app guest upload — Done (branch feat/mobile-video-trim)
- Code written 2026-10-16 on `feature/mobile-media-parity` (fd45daff) was never merged into dev, so the 2026-10-31 audit
  (on dev) logged INV-016 "app has no trim". Moved onto current dev; INV-016 closed.
- App: a picked video always opens `ListingVideoTrimScreen` first (web rules: 5–90 s, up to 600 s with a cut, duration read
  at pick); trim range goes to confirm. A guest uploads for real at pick, scoped to `draft-{uuid}` (was a 550 ms fake,
  real upload only after OTP).
- Backend: `/api/mobile/v1/media/{draft,presign,confirm,photos,discard}` are now reachable without Bearer, mirroring
  `/api/media/*` exactly: guest needs a draftId (photos/discard: a UUID), guest kinds IMAGE/VIDEO only (service rule,
  unchanged), same IP limits. Differs from fd45daff: a guest photo goes to `/photos?draftId=` (server-only processing,
  photo standard unchanged), not presign; guest discard works.
- Mobile OpenAPI contract + Dart client regenerated (`MediaDraftResponse`, `createDraft`, `discard.draftId`).
- Affects: media-agent, listing-agent (guest draft handover at publish — same `CarService.attachMedia`, now tested from the
  app path), auth-agent (new anonymous mobile endpoints).

## 2026-10-31 — media: business document (PDF) upload closed — Done (branch fix/close-document-upload)
- Owner decision on INV-006: presign and signed-in confirm refuse `DOCUMENT` with `media.unsupported_type`
  (`MediaService.UPLOADABLE_KINDS` = IMAGE/VIDEO/LOGO/COVER). No form had sent a document since 2026-08-30, yet any
  signed-in user could store a 3 MB PDF. Old documents stay readable (`toReadableOwnDocumentUrl`), their
  `{id}/documents/` keys stay recognised; a new document string on an application/salon is refused because no
  confirmed DOCUMENT can be made any more.
- Removed dead code: web `validateBusinessDocumentFile`, `BUSINESS_DOCUMENT_MEDIA`, `BusinessDocumentMime`, the
  `'DOCUMENT'` kind in `useMediaUpload`; app `BusinessDocumentValidator` (+ its test); MediaService PDF branches.
  `MEDIA_DOCUMENT_TOO_LARGE` and its translations stay for old clients; DTO patterns unchanged (mobile contract).
- Affects: media-agent, dealer-agent (business application / salon documents are read-only now).

## 2026-10-31 — media: upload audit fixes — Done (branch docs/upload-inventory-audit, not committed)
- Removed legacy `POST /api/cars/{id}/media` + `DELETE …/{mediaId}` (unused; extension from file name, PDFs on
  listings, no standard). Old `cars/{id}/…` files are still recognised.
- `import-url`: new `RemoteImageFetcher` (httpclient5, resolve once → connect to the checked address; DNS rebinding
  closed), image kinds only, shares the presign per-user limit (every attempt counts), stored through the normal
  confirm path (an imported listing photo now gets the 1024×768 standard). Guests: IMAGE/VIDEO only.
- `FileUpload` link paste: only a browser fetch failure falls back to `import-url`; a refused upload no longer
  slips through it; `validateFile` runs on pasted files.
- Shared `validateLogoFile` + `validateDealerImageFile(file, kind)` (renamed module `validateDealerImageFile.ts`),
  used by web application/salon forms and admin dealer form; app `checkDealerImageFile(file, isLogo:)` checks the
  same sizes from the header. New key `error.media.logo_dimensions`; unused `dash.verify.error.image` removed.
- Admin: listing video (`AdminListingVideoField`); an admin edit no longer drops the owner's video; photo limit 25;
  `AdminMediaError` keeps the server's code (MEDIA-ADMIN-001).
- `docs/openapi/mobile-v1.json` regenerated (`/photos`, `discard.draftId` were missing; contract test failed on dev).
- Affects: media-agent, dealer-agent (logo/cover checks on application/salon/admin forms), listing-agent (admin
  listing form video), auth-agent (none). Open: INV-006 (DOCUMENT, owner decision), INV-014, INV-016; INV-011 deferred.

## 2026-10-31 — media: every upload place audited and listed — Done (branch docs/upload-inventory-audit, docs only)
- New `docs/flows/media/UPLOAD-INVENTORY.md`: every upload place (web 11, admin 10, backend 10), common
  rules S1–S11 for all uploads, compliance matrix, 16 findings INV-001…016. No code changed.
- Highest: legacy `POST /api/cars/{id}/media` (unused, takes the extension from the file name, no standard);
  `import-url` has no rate limit, re-resolves DNS after the SSRF check, accepts any `mediaType`, and does not
  store IMAGE in the listing standard; guests can presign LOGO/COVER/DOCUMENT; catalog image fields are free URLs.
- Affects: media-agent, dealer-agent (salon/application cover+logo checks), catalog-agent (INV-011),
  listing-agent (admin listing form), auth-agent (none).

## 2026-10-30 — media: listing photo standard fixed + guardian agent — Done (branch feature/server-side-photo-upload, not committed)
- Stored listing photo = 1024×768 box, aspect kept, never enlarged, JPEG quality 87, no EXIF — measured
  on the market's leading classifieds site (30+ photos). Was: 1024 px long edge (portrait 768×1024),
  quality ladder 0.76→0.60, ≤ 250 KB. Gallery 660 / card 460×343 variants and dealer logo 352×352 are next steps.
- One definition: `media/ListingPhotoStandard.java`; pinned by `ListingPhotoStandardTest`; document
  `docs/flows/media/LISTING-PHOTO-STANDARD.md` (change only by owner decision, same-commit rules there).
- Photos go raw in one `POST /api/media/photos` (mobile `/api/mobile/v1/media/photos`); browser resize
  (`resizeImage.ts`) deleted, mobile picker `maxWidth/maxHeight` removed.
- New agent `listing-photo-standard` (read-only guardian). Affects: media-agent, listing-agent,
  moderation-agent.

## 2026-10-18 — catalog: one owner agent per popular make + one for the rest — Done
- Added `catalog-make-<slug>` for the 12 popular makes (Mercedes, Hyundai, LADA, Kia, Toyota, BMW,
  Chevrolet, Ford, Changan, Opel, Nissan, Land Rover) and `catalog-make-others` for the remaining
  352. Each owns parity with the external source for its makes only, must verify through the API,
  must not touch curated `modelGroups`/`popular`/`sortOrder`, and writes `docs/catalog-parity/*.md`.
- Same day, two root causes found that these agents must keep in mind:
  1. Code bug (fixed): `VehicleCatalogService.supplementModificationsFromSpecs` fanned model-wide
     listing specs into every generation — 665 generations / 213 models offered fuel types they
     don't have (2012 Sorento showed Hybrid). Now only generations with no real mods are filled.
  2. Uncommitted import (not fixed yet): `vehicle-catalog.json` lost curated popular modelGroups
     for 19 makes (Hyundai 6→1, Kia 6→1, …) and 8 models in 5 makes.

## 2026-10-16 — <agent-name> — <short title>
Status: Planned | Done | Reverted | Blocked
Affects: <this agent>, <other agent(s) if any, or "none known">
What: <one or two sentences — the actual change, not just the task name>
Why: <the reason, so a reader can judge whether it's still relevant later>
Files: <key files touched, not an exhaustive diff>
```

Keep entries terse — this is a coordination log, not a design doc. Link to a real commit/PR/branch when one exists rather than re-explaining the change in prose.

---

## 2026-10-25 — media-agent → listing-agent, auth-agent — guests are thrown to /login on the create form (MEDIA-X-001)
Status: Open (reported, not fixed — not media code)
Affects: **listing-agent** (owner), auth-agent (AUTH-WEB-061 is the redirect half), media-agent (guest upload flow unusable)
What: since `a1b97590` (2026-10-24) `usePriceAssessment` runs on the create form; `POST /api/cars/price-assessment` has no permitAll rule → 401 for a guest → silent refresh 401 → `/login`. Seen in a real browser right after a guest's first photo; the existing `create-listing-edge-cases.spec.ts` guest test fails on dev for this reason. Fix: permitAll the endpoint (it is advisory, anonymous-safe) or call it with `skipAuthRedirect`.
Files: `apps/public/src/modules/dashboard/components/create-listing/usePriceAssessment.tsx:38`, `backend/.../config/SecurityConfig.java`. Test: `apps/e2e/tests/public/media/media-guest-security.spec.ts` (`MEDIA-X-001`, `test.fail`).

## 2026-10-24 — media-agent — flow document + full case catalog + missing tests
Status: Done (branch `docs/media-flow-and-cases`, not merged, not pushed)
Affects: media-agent; **listing-agent** (attach does not check ownership/confirm — MEDIA-SEC-004/005; guest photos keep public draft keys — MEDIA-SEC-001/002), **dealer-agent** (business/salon `logoUrl`/`documents` unvalidated — MEDIA-SEC-006/007; app uploads covers as IMAGE — MEDIA-PARITY-004), moderation-agent (owner can replace a moderated, watermarked photo — MEDIA-SEC-003), auth-agent (none changed)
What: `docs/flows/media/FLOW.md` (10 sections, file:line) + `CASES.md` (180 cases, 21 🐞). New tests: backend `MediaHttpIntegrationTest` (own context, real CSRF cookie, isolated storage), `MediaServiceAwsModeTest` (offline S3Presigner); web `useMediaUpload.test.ts`, `Step3Media.states.test.tsx`, `mediaI18n.test.ts`, `listingMediaRules.test.ts`, `FileUpload.test.tsx`, admin `upload.test.ts`; mobile `api_listing_media_upload_flow_test.dart`, `listing_media_failure_reason_test.dart`, `logo_cover_upload_test.dart`; e2e `media-guest-security.spec.ts` (+ fixture `photo-16x9-1920x1080.jpg`, fixtures v2). 37 mutation checks. `docs/MEDIA.md` points to FLOW.md with a wrong-vs-actual table. **No production code changed.** Worst findings: anyone can delete/replace a published guest photo; a listing can attach and then delete other users' files; web refuses ordinary 16:9 phone photos; guests are thrown to /login (MEDIA-X-001 above).
Why: owner's rule 2026-10-24 — every agent owns its flow doc and every test case (auth was the pilot).
Files: docs/flows/media/*, docs/MEDIA.md, .claude/agents/FLOW-HEALTH.md, test files, apps/e2e/fixtures/make-media-fixtures.py.
Best-practice check (2026-10-25): presigned direct PUT + server confirm is still AWS's recommended shape — no redesign. For MEDIA-SEC-002/003 the cheapest defence is S3 conditional writes (`If-None-Match: *` signed into the presigned PUT, enforceable by bucket policy); details in FLOW.md §9.

## 2026-10-24 — auth-agent — pilot flow document + full case catalog + missing tests
Status: Done (branch `docs/auth-flow-and-cases`, not merged, not pushed)
Affects: auth-agent; listing-agent, media-agent, dealer-agent read FLOW.md as consumers; **every agent writing MockMvc tests** (see FLOW-HEALTH: spring-security-test `csrf()` poisons a shared context)
What: `docs/flows/auth/FLOW.md` (10 sections, file:line evidence) + `docs/flows/auth/CASES.md` (all cases, 13 🐞). New tests: backend `AuthHttpIntegrationTest` (own context, real CSRF cookies), `AuthConcurrencyIntegrationTest` (own pool of 24), `JwtUtilTest`, `AuthCookieServiceTest`, `OtpServiceDeliveryTest`, `AuthRateLimiterTest`, `ClientIpTest`; web `OtpAuthFlow.states`, `OtpInput`, `authI18n`, `AuthContext.session`, `unauthorized`; mobile `auth_session_lifecycle_test` (real Dio stack), `otp_flow_body_test`; e2e `auth-otp-ui.spec.ts` (+ screenshots). 29 mutation checks. `docs/AUTH.md` points to FLOW.md, wrong parts corrected. **No production code changed** — 13 bugs logged in FLOW-HEALTH for the owner (worst: app signs users out after 15 min in background; admin OTP bypasses password; parallel OTP guessing).
Why: owner's rule 2026-10-24 — every agent owns its flow doc and every test case; auth is the pilot.
Files: docs/flows/auth/*, docs/AUTH.md, .claude/agents/FLOW-HEALTH.md, test files only.
Best-practice check: not redone — no design change in this task; the 🐞 fixes proposed in FLOW.md §9 (row-locked/conditional OTP consumption, narrower mobile refresh exclusion, keep tokens on network errors) are standard patterns, re-check when implementing.

## 2026-10-16 — catalog-agent — self-healing stall recovery in catalog-safe-refetch.py
Status: Done
Affects: catalog-agent
What: `scripts/catalog-safe-refetch.py`'s `fetch_one()` now runs each make's fetch under a watchdog (`_run_watched`) that streams output live and kills+retries (up to 3x) a make whose fetch goes 10 minutes without a new output line, before moving on and logging it as failed. Previously this required a human to notice (via `ps`/`lsof`) and manually kill+resume.
Why: the known turbo.az tarpit hang (see FLOW-HEALTH.md) hit 3 different makes in one gap-fill run (Isuzu, Chrysler, MG) — the last one went unnoticed for 2h43m because an unrelated long conversation elsewhere in the same session delayed the scheduled check-in. Manual monitoring alone proved unreliable; the fix makes the common case self-recovering instead.
Files: `scripts/catalog-safe-refetch.py`, `.claude/skills/catalog-gap-fill/SKILL.md` (updated to describe the new behavior)

## 2026-10-16 — media-agent — mobile guest-upload + video-trim parity with web
Status: Done (backend + Flutter implementation + tests; real-device verification still pending)
Affects: media-agent, listing-agent
What: `feature/mobile-media-parity` branch (off `dev`). Backend: `MobileMediaController` gained a `/draft` endpoint and nullable-user branching mirroring web's `MediaPresignController` (anonymous draftId-scoped presign/confirm, `discard` stays authenticated-only); `SecurityConfig` permits `/api/mobile/v1/media/{draft,presign,confirm}` anonymously. Flutter: removed `ListingMediaCoordinator`'s `isAnonymous` simulated-upload branch — every pick now calls the real `upload()`; a picked video always surfaces as `trimCandidate` first (new `ListingVideoTrimScreen`, pushed from `ListingFormScreen`) instead of uploading straight away, with the same "confirmed full range skips trim params" safety guard web uses; `ApiListingMediaUploader` mints/caches an anonymous draftId and threads it + `trimStartSeconds`/`trimEndSeconds` into presign/confirm; `ImagePickerListingMediaPicker` probes real video duration via `video_player` and no longer hard-caps camera recording at 90s (now capped at the 600s raw-eligible ceiling, same as web's upload). `listing_form_screen.dart`'s `mediaReady` gate simplified to `media.readyForSubmit` for both auth states (previously anonymous only required local image count, now meaningless since uploads are real either way).
Why: user explicitly asked for mobile to get exactly what was built for web earlier this session (guest-upload + video-trim), on a new branch without disturbing in-flight catalog work.
Files: `backend/.../media/MobileMediaController.java`, `backend/.../config/SecurityConfig.java`, `apps/mobile/lib/src/features/listings/{domain/listing_media_asset.dart, data/{api_listing_media_uploader.dart, image_picker_listing_media_picker.dart, private_listing_media_file_store.dart}, presentation/{listing_media_coordinator.dart, listing_media_controller.dart, listing_providers.dart, listing_form_screen.dart, widgets/{listing_media_section.dart, listing_video_trim_screen.dart (new)}}}`, ARB files (`az`/`en`/`ru`) + regenerated `app_localizations*.dart`, plus matching test files under `apps/mobile/test/features/listings/`.

## 2026-10-16 — catalog-agent — agent created, no changes yet
Status: Done
Affects: catalog-agent
What: Initial agent definition written (`.claude/agents/catalog-agent.md`), covering the vehicle-catalog domain's full file inventory, DB schema, and cross-domain notes.
Why: User requested per-domain specialized agents for this project.
Files: `.claude/agents/catalog-agent.md`
