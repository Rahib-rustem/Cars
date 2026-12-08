# ADR-0008 — Image-first listing form (future)

- Status: Proposed (implementation deferred until models pass release gates)
- Date: 2026-12-08

## Context
The product owner plans to change listing creation: the seller uploads photos first and the form is
pre-filled from them. The current priority is training the models; the form changes only when the
models are good enough.

## Decision
- Design all vision tasks so their outputs map 1:1 to listing form fields (catalogue ids, catalogue colours,
  catalogue body types).
- Every prediction carries calibrated confidence and may abstain; the UX depends on confidence bands
  (filled / suggestions / empty).
- The seller confirms or corrects every pre-filled field; corrections become labels.
- The new form ships behind a feature flag on web and mobile, A/B-compared with the current form.

## Gates before implementation
- `image.view`, `image.make`, `image.body_type`, `image.color` in ASSIST or AUTO with field-level
  accuracy targets agreed by the product owner (e.g. make top-1 ≥ 95 % at the "filled" threshold).
- Upload-time checks (phase 2) meet the p95 ≤ 500 ms budget.
- A separate specification `docs/ml/specs/image-first-listing.md` is approved (flows for web and mobile,
  error states, offline/slow network, accessibility).

## Consequences
- + Faster listing creation, fewer catalogue mistakes, better data quality.
- + Every confirmed listing improves the models (feedback loop).
- − Two forms in parallel during the transition.
