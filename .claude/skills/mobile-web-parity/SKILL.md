---
name: mobile-web-parity
description: Use this skill whenever the user asks to bring a web feature to the Flutter mobile app, make mobile match web, port something web already has, or says things like "mobildə də et", "mobile app-da bunu et", "mobil üçün eyni", or "add X to mobile too" — for ANY feature web already has (media upload, trim/edit flows, validation rules, auth flows, anything). Also use when asked to audit or confirm whether mobile and web are at parity for a given feature. This is the repeatable investigation-then-port process for the Avtoline monorepo specifically — don't rediscover the file-mapping and shared-DTO conventions from scratch each time.
---

# Mobile ↔ web feature parity

Avtoline is a monorepo: Next.js web (`apps/public`), Flutter mobile (`apps/mobile`), and one Spring backend (`backend`) that both clients share. Web gets built first almost always, and "port it to mobile" means something much more specific than "build the same end-user behavior" — it means copying the *architecture decisions*, not just the UX, because mobile and web share backend DTOs and validation constants. Guessing a threshold instead of reading it from the real source is how parity silently drifts.

## Why this needs a process, not improvisation

The failure mode seen repeatedly on this project: mobile already has *something* that looks like the feature (e.g. a simulated/fake version built earlier, before web's real architecture existed), and it's easy to assume it just needs minor polish. Always verify by reading mobile's current implementation start to finish before assuming what state it's in — it may need a small patch, or it may need the same branch of logic web had *before* its own last rewrite removed.

## Step 1 — Read web's real behavior, not its name

Find the web feature's actual component/hook and read the whole thing, not just the part the task description mentions. Specifically extract:
- **Exact constants** (size limits, durations, thresholds) — these live in `packages/shared/src/**` (e.g. `LISTING_MEDIA` in `packages/shared/src/media/constants.ts`), not duplicated per-app. Read the real file; don't infer a round number.
- **Exact UX decisions**, especially ones that sound redundant ("always show the trim UI, not just when over the limit" is a real, deliberate web decision — the comment above it usually explains why).
- **Safety guards** — web often has a guard for "the user didn't actually change anything, don't do the expensive thing" (e.g. uploading the untouched source instead of re-encoding on a no-op trim). These are easy to miss if you only look at the happy path.
- **Which backend endpoint(s)/DTOs** it calls, and whether behavior branches on auth state.

## Step 2 — Check what mobile's backend counterpart looks like

Web and mobile usually hit *different* controllers (`XController` vs `MobileXController`) that wrap the *same* service layer, so the service-layer logic is probably already correct and shared — the gap is almost always in the controller/security-config layer, not the service.

- Find the mobile controller's counterpart to the web one. If it's missing endpoints web has (e.g. a guest/draft-mint endpoint), add them mirroring the web controller's branching, not reinventing it.
- **Dual-gate check**: an endpoint being reachable without auth requires *both* the controller's own `@PreAuthorize`/nullable-principal logic *and* `SecurityConfig`'s separate `requestMatchers(...).permitAll()` rule to agree — missing either one breaks it, and they're easy to update in only one place by accident.
- If you add/change a field on a shared request/response DTO (Java class both web and mobile's OpenAPI spec expose), mobile's Dart client is **generated**, not hand-written — run `scripts/generate-mobile-api.sh` after the backend change lands, or the Dart models silently lack the new field and nothing will tell you until runtime.

## Step 3 — Map every file before touching code

List web's file → mobile's analogous file explicitly, by role, before writing anything:

| Web role | Mobile role |
|---|---|
| Page/section component (e.g. `Step3Media.tsx`) | Screen/section widget (e.g. `listing_media_section.dart`) |
| Modal/sub-flow component | A pushed full-screen route (mobile usually can't do a web-sized modal with complex gestures comfortably — pushing a screen is the mobile-native equivalent) |
| Custom hook holding client state (`useMediaUpload`) | `ChangeNotifier` controller/coordinator |
| Direct `apiClient.post(...)` calls | Generated API client class (`avtoline_mobile_api`) wrapped in a small `Api*Uploader`/`Api*Repository` class |
| Validation helper (`packages/shared/src/media/validateMediaFile.ts`) | A `hasAllowed*` getter on the mobile domain model, using the *same* constants |

If mobile has no file for a web role yet, that's the new file to create — in the matching layer, not bolted onto whatever's closest.

## Step 4 — Implement, mirroring the real architecture

- Port the actual decision logic (always-offer vs conditional, the no-op safety guard, the exact min/max window), referencing the same shared constants web uses — don't re-derive a similar-looking number.
- If web threads some per-session state through a closure/ref (e.g. a lazily-minted, cached, dedup'd draftId), mobile's equivalent is usually a mutable field + a `Future<T>?` cache on the long-lived class that owns the API client, with the same "mint once, dedupe concurrent first calls" shape.
- Match web's *validation ordering* in whatever the mobile equivalent of an "add" gate is (type → size → duration → duplicate → limit, or whatever web's real order is) — tests sometimes depend on which failure wins when multiple are true.

## Step 5 — l10n

New user-facing strings go in all three ARB files (`apps/mobile/lib/src/app/localization/arb/app_{az,en,ru}.arb`) at matching line positions, then regenerate:

```
flutter gen-l10n
```

This rewrites the committed `app_localizations*.dart` files — always run it rather than hand-editing the generated Dart.

## Step 6 — Test at every layer web tests at

Check what layers web's own tests cover for this feature (domain validation, controller unit tests, hook/data-layer tests, integration) and mirror that structure in Flutter, not just one layer:
- Domain model: pure logic tests (`test/features/.../domain/*_test.dart`).
- Controller/coordinator: behavior tests with fake dependencies.
- Data-layer API class: a fake `HttpClientAdapter` on a real `Dio` instance reproduces real request/response wiring without a live backend — see any existing `*_uploader_test.dart` for the pattern (record each request's decoded JSON body keyed by its **full** request path, e.g. `/api/mobile/v1/media/presign`, not a shortened guess — a key mismatch silently makes every assertion read as "field missing" even when the real request was correct).
- Widget/screen: if the widget depends on a platform channel `flutter test` can't fake (video/camera/etc.), use the `flutter-device-verify` skill instead of skipping verification — don't leave it untested, just test it at the right layer.

Then run the **whole** app's test suite, not just the touched folder — `flutter test` (no path) and `flutter analyze` (no path) — a shared gate (like a `mediaReady` computed flag) living outside the files you touched is a common ripple point.

## Step 7 — Branch & commit discipline

- New feature branch off `dev`, never off whatever's currently checked out, unless told otherwise.
- Stage and commit only the files within this feature's scope — `git status`/`git diff --cached --stat` before committing to confirm unrelated in-flight work (catalog data, other agents' files, etc.) didn't get swept in by a broad `git add`.
- Never push without asking first, even after a long verified streak on this project.
