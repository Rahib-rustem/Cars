# ML Edge-Case Catalogue

> Every case has an id, the expected behaviour and the test that proves it.
> Status: 📝 specified (no code yet) · ✅ tested · 🐞 known bug · 🚫 not applicable (with reason).
> Test location shorthand: `U` = `tests/unit`, `I` = `tests/integration`, `C` = `tests/contract`, `M` = `tests/model`, `E` = `tests/e2e`.

## Summary

165 cases: ✅ 19 (M0: API-01, API-02, API-05, API-06, ERA-06; M1: API-08…API-12; M3: VIS-01, VIS-19, VIS-20; M2: BOOT-01…04, BOOT-06, BOOT-07) · 📝 146. This file is updated in the same
commit as the code that covers a case.

## ING — Event intake

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| ING-01 | Same event delivered twice | Second delivery is a no-op; one snapshot | I | 📝 |
| ING-02 | Two consumers poll concurrently | Each event processed by exactly one (SKIP LOCKED + leader lock) | I | 📝 |
| ING-03 | Consumer crashes after DB commit, before `processed_at` | Replay is idempotent; no duplicates | I | 📝 |
| ING-04 | Payload fails JSON Schema | Marked `DEAD` immediately (no retries), alert | U, I | 📝 |
| ING-05 | Unknown `schema_version` (newer than supported) | Not processed; retried with backoff (ML deploy may be pending); alert after 1 h | I | 📝 |
| ING-06 | Unknown `event_type` | `DEAD`, alert | U | 📝 |
| ING-07 | Events for the same listing arrive out of order | Older one recorded `SKIPPED_STALE` | U, I | 📝 |
| ING-08 | `moderation.decided` before `listing.submitted` for the same revision | Retried until the snapshot exists (max 10 min), then `DEAD` | I | 📝 |
| ING-09 | Event for an already erased listing/user | Ignored, recorded `SKIPPED_STALE` | U | 📝 |
| ING-10 | ML down for 24 h, 50 k events queued | Drains in order; backlog metric falls; no memory spike (batched) | I, load | 📝 |
| ING-11 | DB transient error mid-batch | Transaction rolled back; retried with backoff | I | 📝 |
| ING-12 | Listing resubmitted after edit | New revision → new snapshot; old snapshot and labels untouched | U, I | 📝 |
| ING-13 | Spring outbox flag disabled | No events, ML idle, readiness still OK | E | 📝 |

## OBS — Observer guarantee (Spring side)

ML is an observer only: the existing listing, moderation, admin and deletion flow must not change.
These cases are Spring tests (JUnit) written with ML-INT-02/03.

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| OBS-01 | Flag `app.ml.outbox.enabled=false` (default) | No outbox row, no extra query; behaviour identical to before ML | Spring unit | 📝 |
| OBS-02 | Outbox INSERT fails (table missing, constraint, lock timeout) | Savepoint rolled back, failure logged and counted; moderation / admin / delete commit with the same outcome and response | Spring integration | 📝 |
| OBS-03 | Payload cannot be serialised or fails the schema | Event skipped and logged; caller unaffected (publisher never throws) | Spring unit | 📝 |
| OBS-04 | Moderation transaction rolls back for its own reasons | No outbox row (no event for something that did not happen) | Spring integration | 📝 |
| OBS-05 | ML service down for hours | Spring unaffected; rows accumulate; ML catches up in order | E | 📝 |

## CAT — Catalogue in ML

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| CAT-01 | Catalogue unchanged between syncs | Same content hash; no new version | I | 📝 |
| CAT-02 | Two makes/models merged by the catalogue check | `catalog_remaps` (`merged`); labels follow the new id on dataset rebuild | I | 📝 |
| CAT-03 | Node deleted without successor | Its labels become `needs_review`; never silently dropped | I | 📝 |
| CAT-04 | Catalogue views unavailable (migration not yet deployed) | Sync skipped with alert; intake continues with names only | I | 📝 |
| CAT-05 | Name variants: case, diacritics, `Mercedes Benz` / `Mercedes-Benz`, Cyrillic | Resolved to one make id (`exact`) | U (hypothesis) | 📝 |
| CAT-06 | Colloquial alias ("Mers", "Kamri", "Prado") | Resolved via `catalog_aliases` (`alias`) | U | 📝 |
| CAT-07 | Unknown or ambiguous name | `unresolved`; no identity label from the seller | U | 📝 |
| CAT-08 | Year outside the generation's years, or doors/seats/fuel not in any modification | Constraint violation recorded; seller label down-weighted | U | 📝 |
| CAT-09 | Predicted model not under predicted make | Impossible by masking; test asserts hierarchy | U | 📝 |
| CAT-10 | Make still under catalogue verification | Fine-grained heads not trained for it; make-level head allowed | U | 📝 |

## SRCH — Natural-language search

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| SRCH-01 | "40 min", "40k", "40 000", "$30k", "30 min dollar" | Correct amount and currency | U (hypothesis) | 📝 |
| SRCH-02 | "2015-dən", "2015-2018 arası", "2018-ə qədər", "от 2015" | Correct year range | U | 📝 |
| SRCH-03 | Contradictory range ("2020-dən 2015-ə qədər") | Range swapped or dropped with a visible chip; never zero results silently | U | 📝 |
| SRCH-04 | Mileage in miles, price in EUR | Converted the same way as the filter form | U | 📝 |
| SRCH-05 | Typos and transliteration ("tayota prada", "мерс") | Resolved via spelling model + aliases | U, M | 📝 |
| SRCH-06 | Mixed languages in one query | Parsed; language tag `mixed` | U | 📝 |
| SRCH-07 | Low-confidence slot | Slot omitted, word kept in `unparsed` | U | 📝 |
| SRCH-08 | Parser timeout or error | Falls back to keyword search; user sees results | I, E | 📝 |
| SRCH-09 | Injection-looking input (`' OR 1=1`, `<script>`) | Treated as text; only schema-valid filters reach Spring | U, C | 📝 |
| SRCH-10 | Phone number or abuse in a query | Masked before logging; no filter produced from it | U | 📝 |
| SRCH-11 | Empty or one-word query ("BMW") | Make filter only; same result as the form | U | 📝 |
| SRCH-12 | Vague wish only ("ailə üçün maşın") | Attribute template applied as removable chips | U, M | 📝 |

## CAP — Capability release and product uses

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| CAP-01 | Capability uses classes {`front`, `rear`}; model predicts `roof_sunroof` with high confidence | Capability ignores the prediction; it stays in shadow logs only | U | 📝 |
| CAP-02 | Capability flag off, model version promoted | No product effect; behaviour identical to today (ADR-0009) | U, E | 📝 |
| CAP-03 | Kill switch `ML_DECISIONS_ENABLED=false` while two capabilities are `AUTO` | Both stop within 60 s without restart | I | 📝 |
| CAP-04 | Model version rolled back | Every capability using it moves to the previous version; others untouched | U | 📝 |
| CAP-05 | Cover is a `trunk` photo; listing has a `front_left` `full_vehicle` photo | Cover replaced by that photo; seller can switch it back and the override is kept | U, E | 📝 |
| CAP-05a | Cover is `rear`; no front view in the listing | Cover unchanged | U | 📝 |
| CAP-05b | Best front view is `partial_vehicle` or low quality | Not used as cover; seller's cover stays | U | 📝 |
| CAP-06 | Upload rejected by an ML check | User sees only the generic "file does not meet our standards" message; reason logged for admins (D-03) | E | 📝 |
| CAP-07 | Photo with a plate and a passer-by's face is uploaded | Public variant and every thumbnail are blurred; original only in private storage; listing shows the photo only after the blurred variant exists | I, E | 📝 |
| CAP-08 | Listing or account erased | Original and blurred variant both deleted | I | 📝 |
| CAP-09 | Plate detector misses a plate in shadow | Counted against recall gate; capability not promoted while recall < target | U | 📝 |
| CAP-10 | Text says "no accidents, original paint"; a photo is classified `damage_closeup` | Admin sees a contradiction badge with the quote and the photo; no automatic decision (D-09) | U, E | 📝 |

## BOOT — Bootstrap image data (ADR-0014)

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| BOOT-01 | Collector interrupted mid-run | Resumes from the last completed item; no duplicates | I | ✅ |
| BOOT-02 | Source connection stalls (idle keep-alive) | Per-request timeout; retried with backoff; run continues | I | ✅ |
| BOOT-03 | Same photo appears in two source listings | Embedded once (sha256); both label sets kept | U | ✅ |
| BOOT-04 | Any stored row or log line contains an external URL | Rejected before write; only our own path stored | U | ✅ |
| BOOT-05 | Source model name not in our catalogue | Left unlabeled for make/model; still usable for view; reported | U | 📝 |
| BOOT-06 | Source mark inside the vehicle crop | Masked in memory before embedding; both masked and unmasked embeddings kept for the invariance gate | U | ✅ |
| BOOT-07 | After a collector run | No image bytes in DB, R2, local disk, temp dirs or logs (scan test); only embeddings + labels | I | ✅ |
| BOOT-08 | Model changes prediction when mark region is masked on > 1 % of sample | Release gate fails | U | 📝 |
| BOOT-09 | Source probe on embeddings reaches balanced accuracy > 0.55 | Release gate fails | U | 📝 |
| BOOT-10 | Model passes on bootstrap test set but fails own-photo golden set | Not released | U | 📝 |
| BOOT-11 | Annotator opens a bootstrap example that the source has removed | Shown as unavailable; example keeps its labels or is dropped; nothing stored | U | 📝 |

## MED — Media handling

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| MED-01 | Object missing in R2 (deleted between submit and fetch) | Asset `MISSING_SOURCE`; listing decided on remaining media; counted in metrics | I | 📝 |
| MED-02 | Corrupt/truncated image | `UNREADABLE`; never crashes worker | I | 📝 |
| MED-03 | Wrong extension (PNG named .jpg) | MIME from magic bytes; processed normally | U | 📝 |
| MED-04 | HEIC, WebP, AVIF | Decoded or `UNREADABLE` with reason; supported list documented | I | 📝 |
| MED-05 | Animated GIF/WebP | First frame + up to N frames sampled | I | 📝 |
| MED-06 | Decompression bomb / > 40 MP | Rejected before full decode (`too_large`) | I | 📝 |
| MED-07 | EXIF orientation 2–8 | Normalised before hashing-for-inference and inference | U, M | 📝 |
| MED-08 | Same image in many listings | Stored once (sha256); labels per subject still per snapshot where task is snapshot-level | I | 📝 |
| MED-09 | Near-duplicate (resized/re-compressed) | Same pHash cluster; same dataset split | U | 📝 |
| MED-10 | CMYK / 16-bit / alpha channel images | Converted to RGB consistently | U | 📝 |
| MED-11 | Tiny image (< 64 px) | Inference runs; flagged low-quality | U | 📝 |
| MED-12 | Video with no video stream / zero length | `UNREADABLE` | I | 📝 |
| MED-13 | Very long video (> 5 min) | Rejected `too_large` or sampled by policy (documented) | I | 📝 |
| MED-14 | Video rotation metadata | Frames rotated correctly | I | 📝 |
| MED-15 | ffmpeg hangs | Killed at timeout; `UNREADABLE (timeout)` | I | 📝 |
| MED-16 | Listing with zero media | Snapshot-level text tasks only; `image.*` skipped; decision notes missing media | U | 📝 |
| MED-17 | Video frames: one explicit frame among 16 safe ones | `video.nsfw` uses max (not mean) → flagged | U | 📝 |

## TXT — Text handling

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| TXT-01 | Phone in formats `+994 50 123 45 67`, `050-123-45-67`, `0501234567`, digits spelled out | Masked as `<PHONE>` | U (hypothesis) | 📝 |
| TXT-02 | E-mail / URL / Telegram / Instagram handle | Masked | U | 📝 |
| TXT-03 | Azerbaijani Latin, Cyrillic Azerbaijani, Russian, English, mixed | Language detected (`mixed` allowed); model receives normalised text | U | 📝 |
| TXT-04 | Empty / whitespace-only description | Text tasks skipped; no error | U | 📝 |
| TXT-05 | Extremely long text (> 10 k chars) | Truncated by documented rule before inference; full masked text stored | U | 📝 |
| TXT-06 | Emojis, zero-width chars, homoglyphs (Cyrillic `а` vs Latin `a`) used to evade | Normalised (NFKC + confusables) before inference | U | 📝 |
| TXT-07 | Same text across many listings | `text_hash` equal; flagged as duplicate text | U | 📝 |
| TXT-08 | Profanity inside a legitimate word (Scunthorpe problem) | Not flagged (golden-set examples) | M | 📝 |
| TXT-09 | Phone spelled out or split ("sıfır əlli bir iki üç…", "050 ... 12 / 34") | `text.contact_evasion = obfuscated` | M | 📝 |
| TXT-10 | Form says "not hit / not painted", text says "arxa qapı rənglənib" | `text.consistency` reports the contradiction with the span; no auto-reject | U, M | 📝 |
| TXT-11 | Text mentions a different make/model than the form (e.g. "Camry" vs form "Corolla") | Contradiction reported; ids resolved via catalogue | U | 📝 |
| TXT-12 | Text names a generation code or restyling ("E39", "restaylinq", "dorestaylinq") | Mapped to the catalogue generation; mismatch with form year reported | U | 📝 |

## LBL — Labels

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| LBL-01 | Admin overrides LLM | Effective label = ADMIN | U | 📝 |
| LBL-02 | Admin reverses own decision later | New label supersedes old; history kept | U, I | 📝 |
| LBL-03 | Two annotators disagree | `CONFLICT`; excluded from training; sent to third annotator | U | 📝 |
| LBL-04 | Seller picks wrong make/model | SELLER label down-weighted; model disagreement routes to active-learning queue | U | 📝 |
| LBL-05 | Listing of a model not in the catalogue | No `image.make_model` label (class unknown) | U | 📝 |
| LBL-06 | Taxonomy changes (new class) | New `taxonomy_version`; old labels kept, mapped or excluded by explicit mapping | U | 📝 |
| LBL-07 | Label value not matching `label_schema` | Rejected before insert | U | 📝 |
| LBL-08 | Admin decision with no prior snapshot (listing created before ML) | Recorded `SKIPPED_STALE`; no orphan label | U | 📝 |

## INF — Inference and decisions

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| INF-01 | No active model for a task | Task skipped; decision notes it; no failure | U | 📝 |
| INF-02 | Model artefact sha256 mismatch | Model refused; readiness false; alert | I | 📝 |
| INF-03 | Model promoted while worker is inferring | In-flight requests finish on the old model; next uses the new; no mixed results in one snapshot | I | 📝 |
| INF-04 | Score exactly at threshold | Documented rule (≥ blocks) applied | U | 📝 |
| INF-05 | Interior-only listing | Not "not a vehicle"; goes to REVIEW if no exterior shot | U | 📝 |
| INF-06 | Photo of a toy / scale model / render | `other_vehicle` or `not_vehicle` per golden-set guidance | M | 📝 |
| INF-07 | Motorcycle / truck / bus listing (allowed categories) | `other_vehicle` not treated as violation where category allows it | U | 📝 |
| INF-08 | Car photo with a person in swimwear | Assessed by `image.nsfw` thresholds; golden-set examples define expected result | M | 📝 |
| INF-09 | Crash/damage photos (blood-free) | Not `gore` | M | 📝 |
| INF-10 | Screenshot of another marketplace listing | `image.quality = screenshot/watermark_other_site` (phase 3) | M | 📝 |
| INF-11 | Same snapshot re-processed | Predictions deduplicated by unique key | I | 📝 |
| INF-12 | Kill switch on | All modes behave as SHADOW instantly | U, E | 📝 |
| INF-13 | Worker OOM mid-batch | Task retried (`acks_late`); no partial decision persisted | I | 📝 |

## DSET — Datasets and training

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| DSET-01 | Same seller across splits | Impossible (grouped split) | U (hypothesis) | 📝 |
| DSET-02 | Golden item appears in train | Build fails | U | 📝 |
| DSET-03 | Rebuild with same inputs | Identical manifest hash | U | 📝 |
| DSET-04 | Class below minimum count | Merged into `other` or build fails per task config | U | 📝 |
| DSET-05 | Erased subject in a frozen dataset | Tombstoned; excluded from next build; erasure_log entry | I | 📝 |
| DSET-06 | Severe class imbalance | Class weights / sampling recorded in config and model card | U | 📝 |
| DSET-07 | Data after `cutoff_at` | Excluded | U | 📝 |

## REG — Model registry and promotion

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| REG-01 | Promote without passing gates | `409 PROMOTION_GATE_FAILED` with failing gates | U, I | 📝 |
| REG-02 | Second `AUTO` model for the same task | Prevented (partial unique index + domain rule) | U, I | 📝 |
| REG-03 | Forbidden transition (e.g. RETIRED → AUTO) | `409 INVALID_STATE_TRANSITION` | U | 📝 |
| REG-04 | Rollback | Previous version restored; affected AUTO decisions re-queued | I | 📝 |
| REG-05 | Base model licence not on allow-list | Registration refused | U | 📝 |

## ERA — Erasure and privacy

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| ERA-01 | Listing deleted by owner | Snapshots, labels, predictions removed; unreferenced media deleted from R2 within 24 h | I, E | 📝 |
| ERA-02 | Account deleted | All the user's listings erased as ERA-01 | I | 📝 |
| ERA-03 | Media shared with another (non-erased) listing | File kept (ref count > 0) | I | 📝 |
| ERA-04 | Erasure event arrives before the listing was ever ingested | Recorded; later events for it ignored | U | 📝 |
| ERA-05 | Erasure fails midway (R2 error) | Retried; `erasure_log.status` reflects partial state; alert on lag | I | 📝 |
| ERA-06 | Raw text / seller id in logs | Never (log-scrubbing test on captured logs) | U `tests/unit/test_logging.py` | ✅ |
| ERA-07 | Erasure event lost (outbox insert failed) | Daily reconciliation erases the orphaned ML data within 24 h | I | 📝 |

## VIS — Vision pipeline

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| VIS-01 | Several cars in one photo (parking lot, showroom) | Primary = largest central box; others ignored for identity; `same_vehicle` unaffected | U | ✅ |
| VIS-02 | Car only partially visible (cropped by frame) | Detection kept; identity confidence lower → may abstain | M | 📝 |
| VIS-03 | Car on a poster/billboard/screen in the background | Not primary if a real car is central; `photo_of_screen` when it is the subject | M | 📝 |
| VIS-04 | Reflection of the car in a window | Single primary vehicle; no duplicate identity votes | M | 📝 |
| VIS-05 | Horizontally flipped (mirrored) photo | View head predicts the mirrored side; training augmentation swaps left/right labels | U, M | 📝 |
| VIS-06 | Interior-only photos (no exterior in the whole listing) | `listing.is_vehicle` false → REVIEW (not REJECT) | U | 📝 |
| VIS-07 | Night photo, heavy rain/snow, dirty car | Colour may abstain; view and make still attempted | M | 📝 |
| VIS-08 | Two-tone, wrapped or matte car | Colour abstains or returns top-2 | M | 📝 |
| VIS-09 | Body kit / heavily modified car | Identity confidence lower → abstain rather than wrong fill | M | 📝 |
| VIS-10 | Rebadged twins (e.g. Chevrolet/Daewoo, Lada/Renault) | Abstain at make level unless the badge is visible | M | 📝 |
| VIS-11 | Restyled vs pre-restyle generation | Generation head distinguishes; low margin → returns both | M | 📝 |
| VIS-12 | Make/model not in training data (rare or new) | `other` / abstain; never forced into a known class | M | 📝 |
| VIS-13 | Seller choice contradicts photos with high confidence | `listing.seller_mismatch` → REVIEW; no auto-change of seller data | U | 📝 |
| VIS-14 | Photos of two different cars in one listing | `listing.same_vehicle` flags the outlier images | U, M | 📝 |
| VIS-15 | Same photo used by another seller | `listing.duplicate_photos` fraud signal | I | 📝 |
| VIS-16 | Phone number written on paper inside the car / on the windscreen | `text_region` + OCR → `phone` → rule-evasion reason | M | 📝 |
| VIS-17 | Licence plate visible | Plate box found; dataset copy always blurred; public photo blurred once `privacy.blur_published` is live (ADR-0013) | M | 📝 |
| VIS-18 | Toy car, scale model, 3D render | `other_vehicle` / `stock_or_render`; not treated as a real listing photo | M | 📝 |
| VIS-19 | Motorcycle, truck, bus listing | Detection class matches category; not "not a vehicle" | U | ✅ |
| VIS-20 | Very small car in a wide landscape shot | Crop upscaled within limits; low confidence → abstain | M | ✅ |

## API — Internal API

| Id | Case | Expected behaviour | Test | Status |
|---|---|---|---|---|
| API-01 | Missing / wrong internal token | 401, constant-time compare | U `tests/unit/test_auth.py` + container smoke | ✅ |
| API-02 | Token rotation (two valid tokens) | Both accepted during the window | U `tests/unit/test_auth.py` | ✅ |
| API-03 | Stats for an empty range | 200 with zero counts, not 404 | I | 📝 |
| API-04 | Phase-2 check exceeds 800 ms | Spring proceeds (fail-open); ML logs the slow call | E | 📝 |
| API-05 | Not ready (dependency down, schema not migrated; later: models loading) | `/readyz` 503; `/healthz` 200 | U `test_health.py`, I `test_readiness.py` | ✅ |
| API-06 | OpenAPI changed without snapshot update | Contract test fails | C `tests/contract/test_openapi_snapshot.py` | ✅ |
| API-07 | Breaking event-schema change without version bump | CI fails | C | 📝 |
| API-08 | Event schema is not valid draft 2020-12, or its `$id` does not match the file name | Contract test fails | C `tests/contract/test_event_schemas.py` | ✅ |
| API-09 | Media referenced by URL or by a path with `..` instead of an own-bucket key | Payload rejected by the schema | C `test_event_schemas.py` | ✅ |
| API-10 | Spring sends a field outside the contract (contact phone, raw moderation message) | Payload rejected (closed objects); Spring contract test fails | C `test_event_schemas.py` | ✅ |
| API-11 | Spring adds a Java enum constant (fuel type, stage, decision…) without a schema change | Enum-parity test fails | C `test_event_schemas.py` | ✅ |
| API-12 | An invalid example fails for a different reason than intended | Test pins the expected keyword per example and fails | C `test_event_schemas.py` | ✅ |
