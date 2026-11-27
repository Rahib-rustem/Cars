# AI Guide — Listing Auto-Moderation

Avtoline uses AI for **one primary job**: after a listing is submitted (form validation already passed), automatically check that the content follows marketplace rules — real car ads only, no unethical text/images, no scam/spam.

AI is **not** used while the user fills the form.  
AI is **not** used for search, price advice, or description generation.

---

## Product goal

| Who | What happens |
| --- | --- |
| Seller submits listing | Local rules run first (photo count, price range, no phone/URL in text, …) |
| Then AI runs | Text + images (video planned) checked against Avtoline rules |
| **Trusted** seller + AI `APPROVE` | Listing can go **ACTIVE** automatically |
| Untrusted seller + AI `APPROVE` | Still waits for **admin** review |
| AI `REJECT` | Listing rejected; seller notified with reason |
| AI `REVIEW` / uncertain / AI down | Admin queue (`PENDING_REVIEW`) |

---

## Pipeline (after submit)

```
Form OK → POST listing
    │
    ▼
[1] ListingRuleChecker (local, $0)
    min photos, price range, catalog fields, no phone/URL in description, …
    FAIL → REJECT (no AI call)
    │
    ▼
[2] OpenAI Moderation API (free)
    hate / harassment / sexual / violence on text blob
    FLAGGED → REJECT
    │
    ▼
[3] Google Gemini Flash (primary policy + vision)
    text specs + description + up to 6 images
    Checks: NSFW, non-car content, watermark/other-site screenshots,
            stock/AI fake photos, scam signals, contact-in-text, etc.
    │
    ├─ unavailable → [3b] OpenAI gpt-4o-mini text fallback (if enabled)
    │
    ▼
[4] Trust gate
    TRUSTED + APPROVE + auto_publish ON → ACTIVE
    else → PENDING_REVIEW (admin)
```

Code entry point: `ListingModerationService.moderateAfterSubmit`  
(called from `CarService` after create/update submit).

---

## Providers & cost

| Step | Service | Model / tool | Cost |
| ---- | ------- | ------------ | ---- |
| Rules | Local Java | — | **$0** |
| Safety | OpenAI Moderation | `omni-moderation-latest` | **$0** (unlimited) |
| Policy + images | Google Gemini | `gemini-2.5-flash` (default via `ai_settings`) | Paid — typically **~$0.001–0.01** per listing (depends on image count) |
| Fallback | OpenAI Chat | `gpt-4o-mini` | Paid — only if Gemini fails; text-only |

### Rough monthly spend (moderation only)

| Volume | Estimate |
| ------ | -------- |
| ~100 listings/day | **~$3–30/month** (mostly Gemini + images) |
| ~1,000 listings/day | **~$30–300/month** |

Hard caps: admin `ai_monthly_budget_usd` / `ai_hard_cap_usd` + provider dashboard limits.  
Every paid call is logged to `ai_usage_log`.

---

## What AI must reject (policy summary)

Aligned with Gemini prompt in `GeminiModerationClient`:

- Pornographic / sexual / NSFW text or media
- Hate, threats, discrimination
- Scam / phishing / stolen-vehicle signals
- Screenshots of other sites, watermarks, phone numbers written on photos
- Synthetic / stock photos that are not the real car for sale
- Non-vehicle ads (platform is cars only)
- Contact info in description (phone, WhatsApp, Instagram, other URLs)
- Deposit-only / fake “full price”
- Spam / duplicate junk

`REVIEW` when uncertain (blurry media, borderline watermark, incomplete angles).

---

## Video (planned)

Today Gemini receives **text + images only** (max 6).  
Video frame moderation (extract frames → same policy) is **not implemented yet** — next moderation enhancement.

---

## Admin controls

- Panel: **AI & Services** (`settings.manage`)
- Toggle: `ai_moderation_enabled`
- Toggle: `moderation_auto_publish_trusted` (trusted users auto-go live on APPROVE)
- Toggle: `openai_fallback_enabled`
- Model override: `gemini_model`
- Billing / MTD spend / health for Gemini + OpenAI

Events: `ai_moderation_events` (stage, decision, provider, tokens, cost, latency). Each row is
written in its own transaction (2026-11-26): a failed audit row no longer aborts the moderation, and
a moderation that fails (even on commit) is recorded as `async_error`/`FAILED` in a fresh transaction
and reaches the admin queue — see `LISTINGS.md` §3 step 5.

---

## Explicitly out of scope

| Idea | Status |
| ---- | ------ |
| AI Price Advisor / “Great Deal” badges | **Removed — not used** (public). The dealer-only market position on "my listings" (2026-11-05) is not AI: it reuses `PriceOutlierService`'s comparables and median, ±10% — [`flows/dealer-market-price`](./flows/dealer-market-price/FLOW.md). `Car.priceBadge` stays unused |
| Natural-language AI search | **Not used — normal filters only** |
| AI description generator | **Not used** |
| VIN AI | N/A (optional free NHTSA decode is separate from this AI stack) |

---

## Rules

1. Never run AI during form typing — only after submit.
2. Never block browsing/search on AI — search has no AI dependency.
3. Never expose API keys or raw model costs to the frontend.
4. Always degrade: AI failure → admin queue, not a broken site.
5. Cap spend externally (provider dashboard) as well as in-app settings.
