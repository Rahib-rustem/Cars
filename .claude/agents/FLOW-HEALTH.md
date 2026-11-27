# Flow health register

A standing place to track what's actually working well vs. poorly in each domain's real flows — built up by the agents as they work, not a one-time audit. This exists because the project has **no runtime observability** (confirmed: no Sentry/Datadog/APM, only Spring Actuator `health`/`info` and plain log-level config — see `management.*`/`logging.*` in `backend/src/main/resources/application.properties`). Without error-tracking or metrics, the only realistic way to know a flow's health is to accumulate what agents and the user actually observe while working in it, over time, in one place.

**Every agent must:**
1. **Check this file for their domain before starting non-trivial work** — know what's already flagged as weak before touching it.
2. **Add an entry whenever they find a real weakness** (a bug, a fragile pattern, a missing test, a performance concern, duplicated/racing logic) — even if fixing it isn't in scope for the current task. Don't silently notice and move on.
3. **Add an entry when something is confirmed solid** too (verified-working, well-tested, good pattern worth reusing elsewhere) — this register is for both, not just complaints; a future agent needs to know what NOT to "fix."
4. **Update status when a flagged weakness gets addressed** — move it from `Open` to `Fixed` (with the commit/branch) or `Won't fix` (with why), don't leave stale entries.

**Entry format** (grouped by domain, newest first within each):

```
### <Positive|Weakness> — <short title>
Domain: <agent name>
Status: Open | Fixed | Won't fix | Confirmed-good
Flow: <which end-to-end flow this is part of>
Detail: <what was actually observed — concrete, not vague>
Evidence: <how you know — a test, a repro, a user report, a code read>
```

Periodic review: when an agent does a best-practice research pass (see each agent's own "Best-practice research" section), also skim this file's `Open` entries for their domain — some may be resolved by whatever change comes out of that research.

---

## catalog
### Weakness — duplicate profile fetch on every cascade step
Domain: catalog-agent / listing-agent (shared finding)
Status: Open
Flow: create-listing vehicle cascade picker
Detail: `useVehicleCascadeProfile` is independently instantiated in `CreateListingView`, `ListingDetailsForm`, `Step2Specs`, and `EditListingView` — four call sites, each firing its own copy of the same profile fetch on every cascade step.
Evidence: direct code read, confirmed via `grep -rn "useVehicleCascadeProfile(" apps/public/src`.

### Weakness — `--force-refetch` can silently regress shard coverage
Domain: catalog-agent
Status: Fixed (mitigated)
Flow: turbo.az generation/modification backfill
Detail: `fetch-external-autocatalog.py --force-refetch` replaces a shard wholesale from fresh (non-exhaustive) discovery — a re-run can fail to resurface a model a previous run found, net-losing coverage while looking like a gain overall. Confirmed in practice on Chrysler (lost "Vision"/"Cirrus" while gaining "Valiant RV1").
Evidence: direct before/after shard diff during 2026-10-13 gap-fill session.
Fix: `scripts/catalog-safe-refetch.py` wraps any force-refetch with a git-HEAD diff + merge-back of anything the fresh discovery missed.

### Weakness — large-scale fetches can hang for hours against turbo.az
Domain: catalog-agent
Status: Fixed (mitigated) — self-healing retry shipped in `scripts/catalog-safe-refetch.py`; underlying tarpit root cause still not diagnosed
Flow: turbo.az generation/modification backfill
Detail: a `--multi-seed` run against a make with hundreds of modification-discovery targets (Mercedes, 288 targets) silently stalled for 2.5+ hours — 0% CPU, one ESTABLISHED TCP connection to Cloudflare, no error, no timeout firing in the way the 90s-per-request timeout should have bounded it. Root cause not fully diagnosed (suspected tarpitting under sustained load, not confirmed).
Evidence: direct observation, 2026-10-13 — killed after 2h44m at 195/288 targets with the shard file untouched (confirms no partial write either).
Update 2026-10-16: the same stall shape also hits much smaller makes, not just Mercedes-scale catalogs — Isuzu (54 targets) stalled at 40/54, Chrysler (94 targets) stalled at ~40/94, and MG (56 targets) stalled at 50/56 for 2h43m (that last one only caught late because it happened during an unrelated long conversation elsewhere in the same session — see the process-monitoring finding below). All three on the same single ESTABLISHED-but-idle Cloudflare connection pattern. Root cause still not confirmed (possibly a connection-reuse/keep-alive limit on turbo.az's Cloudflare edge).
Fix: `catalog-safe-refetch.py`'s `fetch_one()` now runs each make's fetch under a watchdog (`_run_watched`) that tracks time since the last output line; 600s of silence (well past the normal ~2-3 min per-target cadence) kills the process and retries the same make, up to 3 attempts, before giving up and moving to the next make. This closes the loop without needing a human to notice and intervene — the previous mitigation (manual `ps`/`lsof` check + kill + resume) is now the fallback for the rare case all 3 retries stall, not the primary defense.

### Weakness — a scheduled background-job check-in can be delayed for hours by an unrelated long conversation
Domain: catalog-agent (process/monitoring discipline, not code)
Status: Open — partially addressed by the self-healing fix above (reduces how much it matters), not eliminated
Flow: any long-running background job monitored via ScheduleWakeup
Detail: a `ScheduleWakeup` fallback was armed at a 30-minute interval to catch a stalled catalog-fetch job, but a ~2.5 hour unrelated conversation (an unrelated feature-exploration/test spike) ran in the same session before the job was checked again — the scheduled check-in did not effectively interrupt that conversation in time. A background job's safety net is only as good as how promptly its check-in actually gets acted on, not just whether one is scheduled.
Evidence: direct observation, 2026-10-16 — MG (127) stalled for 2h43m before being caught, well past both the 30-minute wakeup interval and the (then not yet built) 10-minute self-healing threshold.
Mitigation: the self-healing retry (see above) now means a stall self-recovers within ~10-30 minutes regardless of whether a human/agent notices at all, which is the real fix — ScheduleWakeup is now a secondary check (did the whole pipeline process die, not just one make stall) rather than the only thing standing between a stall and hours of lost time.

### Weakness — `npm run catalog:sync` may be breaking curated-popular-model ordering
Domain: catalog-agent / listing-agent (shared finding)
Status: Open
Flow: create-listing make/model picker's "popular models first" ordering
Detail: after running `catalog:sync` (2026-10-16, added 41 new models from turbo.az including 3 new BMW models), `VehicleCatalogServiceTest.pickerModelsForMake_*` (3 tests) started failing — expected curated-popular models (e.g. BMW's "5-series, 3-series, X5, 7-series") to sort first, got alphabetical/raw order instead ("02 (E10), 1M, 2000 C/CS, 3/15"). Popularity is DB-seeded (V77/V78 migrations, `vehicle_models.popular`) and cross-referenced against the JSON catalog's raw model list (`VehicleCatalogService` ~line 436/500) — not yet root-caused whether the fresh catalog.json fetch reshuffled `modelGroups` structure in a way that breaks the cross-reference, or something else. Not investigated further yet — flagged instead of fixed to avoid derailing the mobile-parity task this was found during.
Evidence: `mvn test` run 2026-10-16, `com.cars.vehicle.VehicleCatalogServiceTest` — 3/29 tests failing, full backend suite otherwise green (754 run, 3 failures, 2 skipped).

## media
All entries below dated 2026-10-25 were found while writing `docs/flows/media/FLOW.md` + `CASES.md`. Each 🐞 has an
expected-behaviour test that is disabled/skipped/`it.fails`/`test.fail` and was seen failing for the real reason;
remove the marker together with the fix. One-line fixes: FLOW.md §9. **No production code was changed.**

### Fixed (2026-10-26, branch fix/media-security, media_uploads registry V110) — was — published guest photos can be deleted or replaced by anyone (MEDIA-SEC-001/002)
Domain: media-agent (listing-agent consumes)
Status: Open — security, high
Flow: guest upload → publish
Detail: guest photos stay at `draft-{uuid}/photos/{id}` after publish and the draftId is in the public URL. A stranger calls `/api/media/confirm {publicUrl, draftId, mediaType:VIDEO}` → validation fails → `confirmUploadAt` deletes the object (live photo 404). Or presigns with the draftId + `uploadKey`=photo id → gets the same key → PUT replaces the live photo.
Evidence: `MediaHttpIntegrationTest#guestPhotoOnALiveListing_*_BUG`, real stand `media-guest-security.spec.ts` (`test.fail`; 200→404, hash changed).

### Fixed (2026-10-26, branch fix/media-security, media_uploads registry V110) — was — a listing can attach anyone's uploads, and deleting it deletes them (MEDIA-SEC-004/005)
Domain: media-agent / listing-agent
Status: Open — security, high
Flow: create listing → delete listing
Detail: `assertOwnedStorageUrl` checks only the URL shape. User A posts B's URLs → 200; A deletes the listing → `purgeStoredMedia` deletes B's files. A URL that was PUT but never confirmed (no validation/normalisation) is also accepted. `CarServiceOrderListingIntegrationTest` itself attaches `999999/photos/...` of a non-existent user.
Evidence: `MediaHttpIntegrationTest#attachingSomeoneElsesUploads_*_BUG`, `#attachingANeverConfirmedUpload_*_BUG`; stand e2e MEDIA-SEC-004.

### Fixed (2026-10-26, branch fix/media-security, media_uploads registry V110) — was — owner can overwrite a moderated, watermarked photo via uploadKey (MEDIA-SEC-003)
Domain: media-agent
Status: Open — security (moderation bypass)
Flow: presign with `uploadKey`
Detail: deterministic key → same object; the listing keeps `system_watermarked=true` and is not re-moderated. The comment at `MediaService.assertOwnedStorageUrl` ("nothing allows overwriting") is wrong. Cheapest defence: S3 conditional write `If-None-Match: *` on the presigned PUT (+ bucket policy), refuse presign for keys already in `car_media`.
Evidence: `MediaHttpIntegrationTest#ownerReusesUploadKey_*_BUG`.

### Fixed (2026-10-26, branch fix/media-security, media_uploads registry V110) — was — logo/document URLs unvalidated; signed read link for any key; look-alike bucket (MEDIA-SEC-006..009)
Domain: media-agent / dealer-agent
Status: Open — security
Flow: business application, salon profile, document read
Detail: `logoUrl` and `documents` are stored as free strings (covers are confirmed); `toReadableUrl` signs a 30-min GET for whatever key a string maps to; `isOurStorageUrl` accepts `*.amazonaws.com/` URLs merely containing our bucket name.
Evidence: `MediaHttpIntegrationTest#businessApplication_*_BUG`, `#salonDraft_*_BUG`; `MediaServiceAwsModeTest#*_BUG`.

### Weakness — guests are thrown to /login on the create form (MEDIA-X-001)
Domain: listing-agent (+ auth-agent AUTH-WEB-061) — breaks media-agent's guest flow
Status: Open — high user impact, regression from `a1b97590` (2026-10-24)
Flow: guest create listing
Detail: `usePriceAssessment` now runs on the create form; `POST /api/cars/price-assessment` is not public → 401 → silent refresh 401 → `onUnauthorized` → `/login`, form lost. Seen in a real browser right after a guest's first photo; the existing `create-listing-edge-cases.spec.ts` guest test now fails for this reason.
Evidence: `media-guest-security.spec.ts#MEDIA-X-001` (`test.fail`), screenshot `guest-after-price-entered-1280.png`.

### Fixed (2026-10-26, branch fix/photo-16x9) — was weakness — ordinary 16:9 phone photos are refused on web (MEDIA-WEB-030)
Domain: media-agent
Status: Open — high user impact
Flow: web photo pick
Detail: `resizeImageIfNeeded` shrinks every photo to a 1024 px long edge **before** `validateListingImageFile` checks the 640 px short edge: 1920×1080 → 1024×576 → "too small or too big". Any aspect wider than 1.6:1 fails. The rules themselves are fine; the order is the bug. The same path makes the 45 MP error say "too small".
Evidence: real browser (1920×1080 and 4000×2250 refused), `media-guest-security.spec.ts#MEDIA-WEB-030` (`test.fail`).
Root cause removed (2026-10-30, branch feature/server-side-photo-upload; stored standard 1024×768 box, JPEG 87 — docs/flows/media/LISTING-PHOTO-STANDARD.md): the photo was shaped in two places (browser resize, then the server's normalisation), and the mobile picker also capped photos at 1024 px — the same 16:9 → 1024×576 refusal on the app. Now web and mobile send the raw photo in one `POST …/media/photos`; only the server validates and normalises it, and the preview is the server's stored copy. `resizeImage.ts` deleted. Tests written (`MediaHttpIntegrationTest#photos_*`, `useMediaUpload.test.ts`, mobile `api_listing_media_upload_flow_test.dart`) — all passing 2026-10-31 (backend media 217, web 146+38+6, mobile listings 218, real-browser media e2e 23).

### Weakness — guest pasting a logo link on /avtosalonlar/qosul is thrown to /login (MEDIA-WEB-020)
Domain: media-agent
Status: Open
Flow: business application, FileUpload link paste
Detail: `deferUpload` covers picked files only; a pasted link uploads at once → CORS fetch fails → `import-url` 401 for a guest → `/login`.
Evidence: `FileUpload.test.tsx` (`it.fails`), stand e2e (`401 /api/media/import-url → /login`).

### Weakness — real cause lost: mobile upload failures, admin uploads, 5 media codes (MEDIA-MOB-020, MEDIA-ADMIN-001, MEDIA-I18N-004/005)
Domain: media-agent
Status: Open
Detail: app marks a refused upload red with an icon, no text; admin `upload.ts` throws "confirm failed"; `video_trim_*`, `draft_required`, `draft_rate_limit` have no text (generic "upload failed"); `document_too_large` says 10 MB, limit is 3 MB. Also: web PUT retries 4xx (MEDIA-WEB-012); app uploads covers as IMAGE not COVER (MEDIA-PARITY-004).
Evidence: `listing_media_failure_reason_test.dart` (skip), `upload.test.ts` / `useMediaUpload.test.ts` / `mediaI18n.test.ts` (`it.fails`), `logo_cover_upload_test.dart` (skip).
Update 2026-10-31 (fix/mobile-cover-as-cover): the app's salon/business logo and cover uploads now show each media code's own reason (az/en/ru) and send covers as COVER (MEDIA-PARITY-004 fixed, `logo_cover_upload_test.dart` no longer skipped). Listing-photo failures in the app (MEDIA-MOB-020) and admin (MEDIA-ADMIN-001) are still open.
Update 2026-11-02 (fix/mobile-upload-failure-reason): MEDIA-MOB-020 fixed — the app keeps the code + params on the failed item and shows web's text (az/en/ru) in the media section. Admin was fixed 2026-10-31. Still open: MEDIA-I18N-004/005 (web texts).

### Weakness — upload error shows ~445 px below the photo slots (MEDIA-VIS-010)
Domain: media-agent
Status: Open — owner decision
Detail: the alert renders after the video block; at 1280×900 a user looking at the slots does not see why the photo vanished. Measured in the stand (1280: slot y=1164, alert y=1608; 390: 1665/2149).
Evidence: `media-guest-security.spec.ts` log + screenshots.

### Weakness — e2e stand: every request is one IP, so the guest draft limit (60/h) is hit by test volume
Domain: media-agent (test infra)
Status: Open
Detail: after a few full media runs `/api/media/draft` answers 429; `stack.sh restart-backend` resets the in-memory counter. Consider `MEDIA_DRAFT_IP_MAX=1000` in `stack.sh` like `OTP_IP_MAX_SENDS`. Also seen: the stand's public app opens `ws://localhost:8080/ws/notifications` — the real dev port (403s in the console).
Evidence: draft 429 during this session; console log of the stand.

### Positive — media guards are mutation-checked
Domain: media-agent
Status: Confirmed-good
Detail: 37 guards switched off one by one (18 backend, 14 web/shared/ui, 4 mobile, 1 admin), each broke at least one test (CASES.md "Mutasiya yoxlamaları"). Ownership prefixes, IP/user limits, local PUT gate, magic bytes, size/edge rules, rejected-upload deletion, attach key shape, SSRF, orphan reference check, normalisation, watermark idempotency, client draftId threading, PUT retry, duplicate/25-limit checks.
Evidence: `scratchpad/media_mutate.py`, `media_mutate_web.py`; `git diff` clean after each.

### Positive — mobile now has full web parity for guest-upload + video-trim
Domain: media-agent
Status: Confirmed-good **on `feature/mobile-media-parity` only — not merged into dev (checked 2026-10-25); dev's app has no draft endpoint and no trim**
Flow: mobile create-listing media pick/upload (`feature/mobile-media-parity` branch)
Detail: `MobileMediaController`/`SecurityConfig` now mirror web's draft/presign/confirm parity (anonymous draftId-scoped uploads, CSRF-exempt since `/api/mobile/**` is exempt entirely — unlike web, which needs the `/auth/csrf` cookie dance first). On the Flutter side, `ListingMediaCoordinator` no longer has an `isAnonymous` simulated-upload branch — every pick (guest or signed-in) calls the same real `upload()`. A picked video always surfaces as `trimCandidate` first (never uploads straight away), mirroring web's VideoTrimModal always opening; `ListingVideoTrimScreen` lets the user narrow a sub-range, with the same "confirmed full range uploads the untouched source, no trim params sent" safety guard as web. `ApiListingMediaUploader` mints+caches an anonymous draftId (dedup'd against concurrent first uploads), threading it and any `trimStartSeconds`/`trimEndSeconds` into presign/confirm.
Evidence: 12 new/rewritten backend unit tests (`MobileMediaControllerTest`) + 3 new `SecurityConfigIntegrationTest` real-filter-chain tests, all passing; Flutter: `flutter analyze` clean, full `test/features/listings/` suite green (208 tests) including new coverage in `listing_media_asset_test.dart`, `listing_media_controller_test.dart`, `listing_media_coordinator_test.dart` (trim-candidate surfacing, full-range skip, failed-confirm retry, cancel), and `api_listing_media_uploader_test.dart` (draft mint/cache/dedupe, draftId + trim threading, via a fake `HttpClientAdapter`).

### Weakness — `ListingVideoTrimScreen` has no widget test (video_player can't be faked here yet)
Domain: media-agent
Status: Open
Flow: mobile create-listing video pick/trim
Detail: the new trim screen (`listing_video_trim_screen.dart`) drives a real `VideoPlayerController.file(...)` for preview/looping — this project has no existing `VideoPlayerPlatform` test fake (checked: none in `test/`, and `video_player_platform_interface` ships no public fake either), and building one from scratch to cover every method `initialize()`/`play()`/`seekTo()` touches was judged disproportionate to what it would actually catch, given the screen's real logic (clamping math, full-range detection, confirm/cancel) already has full coverage one layer down in `ListingMediaCoordinator`'s tests. The screen itself has only been verified by `flutter analyze` + manual reasoning, not run on a real device/simulator yet in this session.
Evidence: searched `test/` for any `video_player`/`VideoPlayerPlatform` usage — none found; confirmed via package inspection that `video_player_platform_interface` exports no test double.

## listing
All found 2026-11-25 while writing `docs/flows/create-listing/FLOW.md` + `CASES.md` (code read; the e2e tests that
pin them are written but not run yet — owner's instruction). Numbers are FLOW §9.

### Weakness — the create-listing validation e2e cases could never fail
Domain: listing-agent
Status: Fixed (branch docs/create-listing-flow, not run yet)
Flow: create-listing publish
Detail: the 6 cases in `create-listing-comprehensive.spec.ts` asserted `expect(modal).not.toBeVisible()` right after the
click — true at that instant, before the request returned, so they passed even when the listing was published. The
"negative price" case typed "-500", which the field turns into "500" (a valid price). Replaced by
`tests/public/create-listing/validation.spec.ts`: exact message + no POST /api/cars.
Evidence: `parseGroupedDigits` strips "-" (`packages/shared/src/index.ts:305`); Playwright's negated visibility passes at once.

### Weakness — dealer form shows the person's name in the locked contact field (🐞 #1)
Domain: listing-agent / dealer-agent
Status: Open
Flow: create-listing (dealer)
Detail: `mergeContactPrefill` keeps the first value; the session name ("Rauf Test (sahib)") wins over the salon name,
while the server stores the salon name. The locked field promises one thing, the listing shows another.
Evidence: `CreateListingView.tsx:102-127`, `listingFormSchema.ts:417`; e2e `LISTING-DLR-002` (`test.fail`).

### Weakness — by-order photo minimum shown as 3 (🐞 #2) and the photo error rendered twice (🐞 #3)
Domain: listing-agent / media-agent
Status: Open
Flow: create-listing media step
Detail: by-order needs 7 photos but the gallery hint, the warning and the error all say "Minimum 3". The same error
alert is rendered by both CreateListingView and Step3Media.
Evidence: `Step3Media.tsx:376,387,392`, `CreateListingView.tsx:381`; e2e `LISTING-ORD-004`, `LISTING-VAL-012` (`test.fail`).

### Weakness — no-catalog model: picking the gearbox hides engine/horsepower that are still required (🐞 #4, probable)
Domain: listing-agent / catalog-agent
Status: Open (unconfirmed — test not run)
Flow: create-listing vehicle step, model without generations
Detail: `EngineSpecCascade` renders only while `!(fuelType && transmission)`; `validateStep1` still requires engine size
and horsepower — their messages would have no field to sit on.
Evidence: `ListingDetailsForm.tsx:1045`, `listingFormSchema.ts:186-187`; e2e `LISTING-NOCAT-002` (`test.fail`).

### Weakness — limit texts hard-code the private-seller numbers; order_not_authorized names the wrong cause
Domain: listing-agent
Status: Open
Flow: create-listing errors
Detail: `listing.create.limitsNote`, `error.listing.create_rate_limit`, `error.listing.pending_limit` say 5/10/5; an
active salon's limits are 50/200/50. `error.listing.order_not_authorized` says "for this make" — the check is
"private seller or salon not live", it never looks at the make.
Evidence: `ListingAbuseGuard.java:63-81`, `CarService.java:591-593`, `errorMessages.ts:87,92,97`.

### Weakness — open trust gaps on create
Domain: listing-agent / media-agent
Status: Open (owner decision needed)
Flow: create-listing publish
Detail: (a) a guest draft upload (`ownerUserId=null`) can be claimed by any publishing account — the draftId is not
checked (`MediaUploadRegistry.java:175`); (b) a private seller may show any contact number, not tied to the verified
one; (c) the server does not require a city; (d) no client limit on the description (server 4000 incl. HTML, error
names no field); (e) web has no idempotency key — a retry after a timeout relies on the duplicate guard.
Evidence: FLOW §8, §9 #7, #11, #12; e2e `LISTING-GST-005`, `LISTING-API-010` document today's behaviour.

### Weakness — the admin panel has its own, duplicated listing form — and it likely cannot create at all (🐞 #13, #14)
Domain: listing-agent (admin UI)
Status: Open — owner decision 2026-11-25: one create flow for users and admin; approach awaits OK
Flow: create-listing (admin)
Detail: `apps/admin/.../CarFormModal.tsx` re-implements the form: free-text make/model/colour (no catalog ids), no
generation/modification/market, no condition flags, no currency, presign upload without the duplicate-photo guard,
its own validation. Its `toRequest` never sends contactName/contactPhone, which `CreateCarRequest` requires → saving
from the panel answers 400. `createCarAsAdmin` has no backend test.
Evidence: `CarFormModal.tsx:36-66,140-176`, `CreateCarRequest.java:72-79`, `AdminController.java:58-61`; e2e
`LISTING-ADM-001`, `LISTING-ADM-002` (`test.fail`).

### Positive — the server owns every trust-bearing field
Domain: listing-agent
Status: Confirmed-good (code read; e2e written)
Flow: create-listing publish
Detail: dealer name/phone, Salon/Rəsmi/VIN badges, status and by-order costs are computed server-side whatever the
client sends; a failed media claim rolls the whole create back.
Evidence: `CarService.java:321-325,361-363,607-627`, `MediaUploadRegistry.java:163-183`; `CSOL`, e2e `LISTING-DLR-003`,
`LISTING-API-008`, `LISTING-SEC-003`.

## auth
All found 2026-10-24 while writing `docs/flows/auth/FLOW.md` + `CASES.md`. Each 🐞 has an
expected-behaviour test that is disabled/skipped/`it.fails` and was seen failing; remove the marker
together with the fix. Proposed fixes: FLOW.md §9.

### Fixed (2026-10-25, `769192d7`, branch fix/auth-bugs) — was weakness — parallel OTP guesses bypass the 3-attempt limit (AUTH-CONC-001)
Domain: auth-agent
Status: Open
Flow: OTP verify (web + mobile)
Detail: `OtpService.consumeOtp` reads `attempts` without a row lock; 10 parallel wrong guesses were all compared against one code (limit is 3). Brute force scales with parallelism.
Evidence: `AuthConcurrencyIntegrationTest#parallelWrongGuesses_atMostThreeAreCompared_BUG` (run with @Disabled deactivated: 10/10 compared).

### Fixed (2026-10-25, `769192d7`, branch fix/auth-bugs) — was weakness — one OTP code yields several sessions in parallel (AUTH-CONC-002)
Domain: auth-agent
Status: Open
Flow: OTP verify, existing account
Detail: `used` is checked/set without a lock — 10 parallel verifies of one code for an existing account produced 10 sessions. (New phone is safe: the unique placeholder email makes the losers roll back — `parallelVerifiesOfOneCode_newPhone_oneAccountOneSession` ✅.)
Evidence: `AuthConcurrencyIntegrationTest#parallelVerifiesOfOneCode_existingAccount_exactlyOneSession_BUG`.

### Weakness — ADMIN accounts sign in by SMS code, bypassing the password (AUTH-OTP-031)
Domain: auth-agent
Status: Open — owner decision
Flow: OTP verify
Detail: `OtpService.verifyOtp` never checks the role; an ADMIN user whose `users.phone` matches gets a full ADMIN session (cookie usable on `/api/admin/**` through the public origin). Admin staff are created with a phone (`AdminStaffService.createStaff`).
Evidence: `AuthHttpIntegrationTest#otpVerify_adminPhone_mustNotIssueAnAdminSession_BUG` (200, `role:ADMIN`).

### Fixed (2026-10-25, `769192d7`, branch fix/auth-bugs) — was weakness — phone not normalised server-side (AUTH-OTP-030)
Domain: auth-agent
Status: Open
Flow: OTP send/verify
Detail: The DTO accepts `0501234567`, `501234567`, `994501234567`, `+994501234567`; rows and users are keyed by the exact string → per-phone limit is per spelling (up to 12 sends / 10 min instead of 3), and a direct API caller can create a second account for the same number. Both clients normalise to E.164, so normal UI use is fine.
Evidence: `AuthHttpIntegrationTest#otpSend_sameNumberInAnotherFormat_sharesTheLimit_BUG`.

### Weakness — two accounts on one phone make OTP answer 500 (AUTH-OTP-032)
Domain: auth-agent
Status: Open
Flow: OTP send/verify
Detail: `users.phone` has no unique constraint; `findByPhone` throws on duplicates → 500 on send and verify, that number can never sign in.
Evidence: `AuthHttpIntegrationTest#otpSend_phoneSharedByTwoAccounts_doesNotCrash_BUG`.

### Fixed (2026-10-25, `e0c2467b`, branch fix/auth-bugs) — was weakness — web: a network failure on verify says "Kod yanlışdır" (AUTH-WEB-040)
Domain: auth-agent
Status: Open
Flow: web /login code step
Detail: `OtpAuthFlow.handleVerifyOtp` falls back to `auth.error.otp.invalid` for any error without a body (timeout, offline, 502) and clears the boxes — the user is told the code is wrong when it never reached the server.
Evidence: `OtpAuthFlow.states.test.tsx` (`it.fails` … AUTH-WEB-040), probe confirmed the text.

### Fixed (2026-10-25, `e0c2467b`, branch fix/auth-bugs) — was weakness — web: a session that ended elsewhere throws the visitor off a public page (AUTH-WEB-061)
Domain: auth-agent
Status: Open
Flow: AuthContext bootstrap
Detail: with a cached `auth_user`, the bootstrap `GET /auth/me` goes through api-client → 401 → silent refresh 401 → `onUnauthorized` → `window.location.href='/login'`, on ANY page (e.g. `/elanlar`). Seen in a real browser after "sign out of all devices" from the app: three `/me`+`/refresh` 401 rounds, then `/login`.
Evidence: `unauthorized.test.ts` (`it.fails`), `apps/e2e/tests/public/auth-otp-ui.spec.ts` (`test.fail`).

### Fixed (2026-10-25, `e0c2467b`, branch fix/auth-bugs) — was weakness — web OTP boxes: no accessible names, no SMS autofill (AUTH-WEB-053/054)
Domain: auth-agent
Status: Open
Flow: web /login code step
Detail: the six inputs have no label/aria-label; no `autocomplete="one-time-code"` (the app has `AutofillHints.oneTimeCode`).
Evidence: `OtpInput.test.tsx` (`it.fails` ×2).

### Fixed (2026-10-25, `6f7a32f2`, branch fix/auth-bugs) — was weakness — app signs the user out after >15 min in the background (AUTH-MOB-020)
Domain: auth-agent
Status: Open — high user impact
Flow: mobile resume
Detail: `resume()` → `/api/mobile/v1/auth/me`; `SessionRefreshInterceptor` skips every `/api/mobile/v1/auth/` path, so the expired access token is never refreshed, `validateSession` fails and clears the session.
Evidence: `apps/mobile/test/features/auth/data/auth_session_lifecycle_test.dart` (skip; `--run-skipped` fails) — through the real interceptor stack.

### Fixed (2026-10-25, `6f7a32f2`, branch fix/auth-bugs) — was weakness — app deletes the session when offline (AUTH-MOB-021/022)
Domain: auth-agent
Status: Open
Flow: mobile cold start / resume
Detail: `SessionRefreshCoordinator._run` clears tokens on any error (network included); `validateSession` clears on any failure. Opening the app without network = signed out for good.
Evidence: same lifecycle test file (2 skipped, fail with `--run-skipped`).

### Fixed (2026-10-25, `6f7a32f2`, branch fix/auth-bugs) — was weakness — app OTP hides the real reason for disabled account / SMS down (AUTH-MOB-030)
Domain: auth-agent
Status: Open
Flow: mobile OTP
Detail: `otp_flow_body.dart` maps `auth.account_disabled` and `service.sms_unavailable` to the generic "Giriş zamanı xəta baş verdi"; web shows the real text.
Evidence: `otp_flow_body_test.dart` (skip ×2, fail with `--run-skipped`).

### Weakness — design trade-offs to decide (not bugs)
Domain: auth-agent
Status: Open — owner decision
Detail: (1) two tabs refreshing with the same cookie at once end the session (strict reuse detection; `AuthConcurrencyIntegrationTest#parallelRefreshOfOneToken_…` pins it); (2) `otp_codes` and `refresh_tokens` are never cleaned — `deleteExpiredAndUsed` / `deleteExpiredOrRevokedBefore` have no caller; (3) `/forgot-password` has no IP limit; reset/change-password don't stamp `sessions_revoked_at`; (4) OTP rate limit answers 409, login 429; (5) admin panel rejects a non-ADMIN login on the client but the backend already wrote session cookies; (6) web account deletion needs no OTP, mobile does; account deletion has no owning agent; (7) profile "Təhlükəsizlik" card at 1280 is a full-width card holding one button (form-density rule).
Evidence: code read, FLOW.md §9; screenshots `profile-security-1280.png`.

### Weakness — test infra: spring-security-test `csrf()` poisons a shared Spring context
Domain: auth-agent (affects every agent writing MockMvc tests)
Status: Open
Flow: backend tests
Detail: `SecurityMockMvcRequestPostProcessors.csrf()` permanently swaps the context's CSRF repository for a session-based test one; afterwards no request in that cached context gets an `XSRF-TOKEN` cookie. `SecurityConfigIntegrationTest`'s real-cookie tests share a context with `SessionRevocationIntegrationTest` (which uses `csrf()`) and only pass because of class order. `AuthHttpIntegrationTest` therefore has its own context and a real-cookie `csrf()` helper.
Evidence: reproduced 2026-10-24 (`GET /api/auth/csrf` answered header `X-CSRF-TOKEN`, no cookie, after a `csrf()` test ran first).

### Positive — auth guards are mutation-checked
Domain: auth-agent
Status: Confirmed-good
Detail: 29 guards (17 backend, 7 web, 5 mobile) were switched off one by one and each broke at least one test (CASES.md "Mutasiya yoxlamaları"): disabled-account checks, cookie/Bearer separation, refresh reuse family kill, OTP attempt/single-use/hash/limits, CSRF, login limiter, ClientIp, logout-all cut-off, `/me` renewal, SameSite, client refresh/redirect rules.
Evidence: `scratchpad/mutate.py` runs, all KILLED, `git diff` clean after each.

## dealer
(no entries yet — add as found)

## moderation
(no entries yet — add as found)

### Weakness — upload places did not all follow the same rules
Domain: media-agent
Status: Fixed (most) — branch docs/upload-inventory-audit 2026-10-31; INV-006 closed (fix/close-document-upload); INV-016 closed 2026-11-02 (feat/mobile-video-trim); INV-014 closed 2026-11-02 (fix/mobile-upload-failure-reason); INV-011 deferred
Flow: every file upload (web, app, admin, backend)
Detail: a full audit found 16 gaps — the strongest are the unused legacy multipart endpoint, `import-url`
(no limit, DNS rebinding, any mediaType, IMAGE not standardised), guest presign of dealer kinds, a dead
DOCUMENT kind, and free-text catalog image URLs. Web salon profile and admin dealer form skip the
logo/cover client checks the application form has.
Evidence: code read 2026-10-31, `docs/flows/media/UPLOAD-INVENTORY.md` §2–§4 with file:line for each.

### Weakness — admin listing edit silently deleted the owner's video
Domain: listing-agent, media-agent
Status: Fixed — branch docs/upload-inventory-audit 2026-10-31
Flow: admin → listings → edit → save
Detail: the admin form never sent `videoUrl`; `CarService.replaceMedia` replaces all media on an update, so every
admin save of a listing with a video removed it (the file was then swept as orphaned).
Evidence: code read (`CarFormModal.toRequest`, `CarService.replaceMedia`); now pinned by
`AdminListingVideoField.test.tsx#admin listing save carries the video`.
Update 2026-11-25 (feat/shared-listing-form): the admin form is gone — admin edits through the site's form
(`EditListingForm`), pinned by `listingFormSchema.test.ts#editing a saved listing re-sends what it has`. The same
move fixed a sibling loss the old form had: it read `GET /admin/cars/{id}` (no `extraCodes`/`batteryCapacity`/
`customsOrigin`) and so erased them on every admin save; the shared form reads the full `GET /cars/{id}`.
