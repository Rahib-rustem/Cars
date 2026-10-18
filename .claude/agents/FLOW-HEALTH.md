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
### Positive — mobile now has full web parity for guest-upload + video-trim
Domain: media-agent
Status: Confirmed-good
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
(no entries yet — add as found)

## auth
(no entries yet — add as found)

## dealer
(no entries yet — add as found)

## moderation
(no entries yet — add as found)
