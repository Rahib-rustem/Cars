# ADR-0013: Blur faces and licence plates

- Status: Accepted (product decision D-05, 2026-12-09); published-photo blurring ships as capability
  `privacy.blur_published` under [ADR-0012](0012-capability-level-release.md)
- Related: [ADR-0006](0006-data-ownership.md), [ADR-0009](0009-observer-only-integration.md),
  [OPERATIONS §6](../OPERATIONS.md#6-privacy), TODO ML-DATA-07, ML-PRIV-01

## Context

Listing photos often show licence plates and, sometimes, people (seller, passers-by). Both are personal
data. The product owner decided that faces and plates must not be shown, neither in training data nor
on the public site.

## Decision

1. **Training data**: every dataset copy has plates and clearly visible faces blurred before it is
   stored in the dataset prefix. Training never sees an unblurred plate or face. Applies from the first
   dataset build (ML-DATA-07).
2. **Published photos** (capability `privacy.blur_published`):
   - Detection runs on each uploaded image: `licence_plate` (ML-VIS-07) and `face` (pretrained
     detector, licence per [ADR-0005](0005-licensing-policy.md)).
   - The media service publishes a **blurred derivative** under our own storage path; the original is
     kept private in our storage (needed for moderation, disputes and erasure) and is never served
     publicly. No external hosts or URLs are involved.
   - Blur is irreversible on the derivative (strong Gaussian blur or pixelation over an expanded box),
     not an overlay a client could remove.
   - Thumbnails and every resized variant are made from the blurred derivative.
3. **Gate before going live**: plate recall ≥ 0.98 and face recall ≥ 0.95 on the golden set, measured
   in shadow on real uploads; false blur on non-plate regions ≤ 2 % of images. A missed plate is worse
   than an extra blur, so thresholds favour recall.
4. Until the gate is met and the capability flag is approved, published photos are unchanged
   (ADR-0009). Admins always see the original.

## Consequences

- Storage holds two variants per image (private original, public blurred). Erasure deletes both.
- Upload pipeline adds detection latency; blurring runs asynchronously and the listing shows the photo
  only after the blurred variant exists, so an unblurred photo is never public.
- Existing published photos need a one-off backfill job when the capability is switched on.

## Alternatives considered

- **Ask sellers to blur themselves**: unreliable. Rejected.
- **Blur only in training data**: does not meet the product requirement. Rejected.
- **Client-side blur in the browser/app**: original would still be served. Rejected.
