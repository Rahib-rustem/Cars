---
name: catalog-gap-fill
description: Use this skill whenever the user asks to sync, backfill, or fix gaps in the vehicle catalog against turbo.az — phrases like "kataloqu tamamla", "turbo.az ilə tutuşdur", "generasiyaları doldur", "fix missing models/generations/modifications", or any request to run catalog fetch/sync scripts. Also use when asked to check catalog coverage or completeness. This wraps this project's existing scripts/catalog-safe-refetch.py and scripts/audit-vehicle-generation-gaps.py into the specific safe, ordered, resumable sequence this project has already learned the hard way — don't call fetch-external-autocatalog.py directly or improvise the make ordering.
---

# Vehicle-catalog gap-fill pipeline

The vehicle-generations data (`backend/src/main/resources/data/vehicle-generations/*.json`) is fetched from turbo.az by best-effort discovery, not a guaranteed-exhaustive crawl. Three real failure modes have already happened on this project and all have known fixes baked into the tooling below — use the tooling, don't re-derive the fix.

## The failure modes this pipeline exists to avoid

1. **Silent regression**: `fetch-external-autocatalog.py --force-refetch` replaces a make's whole shard from a fresh (non-exhaustive) discovery pass. A re-run can fail to resurface a model a *previous* run found, net-losing coverage while looking like a gain overall (confirmed in practice: Chrysler lost "Vision"/"Cirrus" while gaining a different model). **Never call `fetch-external-autocatalog.py --force-refetch` directly.** Always go through `scripts/catalog-safe-refetch.py <makeId> [<makeId> ...]`, which diffs the fresh fetch against the git-committed (HEAD) version of the same shard and merges back anything the fresh run missed — this can only ever gain coverage, never lose it.

2. **Tarpit hangs against turbo.az's Cloudflare edge** — not just on huge catalogs. One ESTABLISHED-but-idle TCP connection, 0% CPU, progress counter frozen, no error. Originally seen on Mercedes (288 discovery targets, hung 2.5+ hours), but confirmed afterward on ordinary-sized makes too (Isuzu/54 targets, Chrysler/94, MG/56 all hit it independently). **The wrapper now self-heals this**: each make's fetch is watched for new output, and a 10-minute silence (well past the normal ~2-3 min per-target cadence) kills and retries that same make, up to 3 times, before moving on and logging it as failed — no manual intervention needed for this specific failure mode any more. (Still worth a sanity `ps aux | grep -i catalog-safe-refetch` + `lsof -p <pid> | grep ESTABLISHED` if something seems off, but the retry loop runs on its own.)

3. **Multi-hour hangs on huge catalogs specifically**: passing `--make-id` to the underlying fetch script forces multi-seed discovery on (unconditionally — there's no way to get true single-seed mode while using `--make-id`). For a make with hundreds of discovery targets (Mercedes: 288), even the self-healing retry above can burn a lot of wall-clock time retrying a fundamentally huge job 3 times over. The safe wrapper accepts an optional `--max-seeds N` flag (prepended, before the make IDs) that caps how many seed models get discovered per make, keeping a huge catalog's target count bounded regardless of its real size:
   ```
   python3 scripts/catalog-safe-refetch.py --max-seeds 1 4   # Mercedes, lighter
   ```
   Omit `--max-seeds` for every other make — it isn't needed and changes nothing when left out.

## The full sequence

1. **Audit first, always** — know the real gap before fetching anything:
   ```
   python3 scripts/audit-vehicle-generation-gaps.py --json <scratchpad>/generation-gaps-before.json
   ```
2. **Small/medium-catalog makes together**, via the safe wrapper, no `--max-seeds`:
   ```
   python3 scripts/catalog-safe-refetch.py <id1> <id2> ...
   ```
3. **Defer the large-catalog makes** to their own, later run through the same wrapper:
   BMW=3, Porsche=32, Lexus=14, Volkswagen=24, Geely=72, Changan=163 (sourced from `vehicle-catalog.json`'s `makes` list — re-verify if the catalog has grown since).
4. **Mercedes (id 4) last, with `--max-seeds 1`** — it's the single largest catalog on the site and has hung before at the default seed cap.
5. **Audit again** after everything, for final numbers — compare against step 1's JSON to confirm real gain, not just "ran without error."

## Running it — this takes hours, run it detached and monitored, not foreground

A gap-fill run across many makes is not something to run as a blocking foreground Bash call — it can run for hours. Launch it as a detached background shell:
```
nohup <script-or-chain> > <scratchpad>/catalog-pipeline.log 2>&1 &
disown
```
Then track completion two ways, not just one:
- A background Bash wait polling the log for a `Done.`/`PIPELINE DONE` sentinel (gives an in-session notification). When re-arming this after any restart, use a line-count baseline (`wc -l` the log first, then only grep lines *after* that count) — the log accumulates across every restart, and an old failure/"did not end in Done" message sitting earlier in the same file causes an instant false-positive match otherwise.
- A `ScheduleWakeup` fallback at ~20–30 min, as a second, independent layer — **two different things can silently kill the job without the usual notification ever firing**: (a) this project's sandbox has been observed to reset and kill nohup'd background processes without warning, and (b) a long stretch of back-and-forth on something else in the same conversation can delay a scheduled wakeup from actually being acted on for hours (confirmed in practice: a 2h43m gap went unnoticed this way, well past the self-healing retry loop's own ~30-minute worst case for one stuck make). Don't assume "I'll check in 20 minutes" is reliable if something else is about to occupy the conversation for a while — check immediately before starting that other thing, not after.

## Resuming after an interruption

If a run got killed (sandbox reset, manual stop, crash):
1. Read the log's last progress lines to see which make was in flight and how far the full make list had gotten.
2. Resume with **only the remaining make IDs** (the one in flight plus whatever hadn't started) — not the whole original list. Re-running an already-completed make isn't harmful (the wrapper's merge-back makes it a safe no-op at worst), just a waste of the delay/discovery time it already spent.
3. The shard for the make that was mid-flight when killed may be partially written or untouched — either way, re-running it through the safe wrapper is the correct, safe fix; that's exactly the scenario the wrapper's merge-back guard protects.
