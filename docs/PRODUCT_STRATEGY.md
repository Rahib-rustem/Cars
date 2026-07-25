# Avtoline — Product Strategy (current phase)

> Source of truth for what we ship **now** vs what waits.  
> Cursor agents: also enforced via `.cursor/rules/product-strategy.mdc`.

---

## Phase goal

Prepare to deploy on **AWS** and ship a **stable buyer ↔ seller** marketplace.  
Do **not** expand into showroom / importer / salon products until the core funnel is reliable and users are flowing in.

**North star:** get people onto the platform. Emphasize that listing is **free**. Later unlock other products (avtosalon, importer, etc.).

---

## In scope (MVP — ship without problems)

| Area | Expectation |
|------|-------------|
| **Auth** | Mobile number + OTP verification (buyer-first login) |
| **Listings** | Create listing, edit listing |
| **Moderation** | Untrusted → manual admin review; trusted → automatic path (when policy allows) |
| **Discovery** | Strong listing filters / search |
| **SEO** | Strong indexing for listing and catalog pages (acquisition channel) |
| **Positioning** | Make **free** obvious on primary surfaces (nav CTA, home meta, create flow) |

Showroom / salon / importer UI may exist in the codebase but stays **paused** on public (`PUBLIC_SHOWROOM_PROGRAM_ENABLED = false`) until this phase succeeds.

---

## Out of scope (later)

- Avtosalon / official showroom program (public)
- Importer / “sifarişlə” business flows as a growth bet
- New monetization or paid listing tiers (unless explicitly decided)
- Expanding AI marketing to buyers while `PUBLIC_AI_FEATURES_ENABLED` is false

Admin may still manage dealers/salon for ops; that must not block or confuse the public buyer/seller MVP.

---

## Priority order when choosing work

1. **Reliability of the core funnel** — OTP → create → moderate → public ACTIVE → edit → filters  
2. **AWS readiness for that funnel** — SNS (OTP SMS), S3 (media), Redis (rate limits), cookies/domains  
3. **Acquisition messaging** — “pulsuz / free” + SEO  
4. **Only then** — showroom, importer, and other products  

If a task helps salon/importer but risks or delays the MVP funnel, **defer it**.

---

## Launch readiness (checklist lens)

Before real traffic on AWS:

### P0 — blockers for real users

- [x] Prod cannot silently “send” OTP without SMS (`ProdLaunchGuard`, prod `SMS_ENABLED` default true, no DEV OTP log path in prod)  
- [ ] OTP SMS delivers to `+994` via SNS (ops verify on AWS)  
- [ ] Listing photo upload works (S3 + CORS + confirm) — create requires ≥3 photos  
- [ ] Redis/ElastiCache: `REDIS_HOST` is real endpoint when `REDIS_ENABLED=true` (not localhost)

### P1 — MVP polish / acquisition

- [x] “Free / pulsuz” on primary CTAs + home meta + create/empty states (az / en / ru)  
- [x] Hide importer “Sifarişlə” / order listings (flag `PUBLIC_ORDER_LISTINGS_ENABLED` + backend `ORDER_LISTINGS_ENABLED`)  
- [ ] Moderation queue shows seller `listingTrust` (faster untrusted vs trusted ops)  
- [ ] Decide AI keys vs temporarily disable AI moderation for quieter manual queue  
- [ ] `REVALIDATE_SECRET` + listing ISR after approve; `JWT_SECRET` filled in prod

### Already solid for MVP

- Public catalog / sitemap: `ACTIVE` only; create/edit not blocked by showroom pause  
- Filters + listing SEO (meta, JSON-LD, robots) in place  
- Cookie/domain examples for `avtoline.az` in `.env.production.example`

---

## Related docs

- Domains & cookies: `docs/DOMAINS.md`  
- Auth: `docs/AUTH.md`  
- AWS: `docs/AWS.md`  
- SEO: `docs/SEO.md`  
- Media: `docs/MEDIA.md`  
- Dealers (later phase): `docs/DEALERS.md`  
