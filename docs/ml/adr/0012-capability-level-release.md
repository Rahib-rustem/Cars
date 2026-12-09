# ADR-0012: Release by capability, not all at once

- Status: Accepted (product decision D-01, 2026-12-09)
- Related: [ADR-0004](0004-shadow-mode-and-llm-gate.md), [ADR-0009](0009-observer-only-integration.md),
  [MODEL_LIFECYCLE §5](../MODEL_LIFECYCLE.md#5-release-stages)

## Context

A model release is judged as a whole: one task, one version, one stage. A task such as `image.view`
has 25 classes. Some classes (`front`, `rear`) are learnt fast and well; others (`roof_sunroof`,
`undercarriage`) stay weak for a long time. Waiting until every class of every task is good delays every
benefit. The product owner wants a capability to go live in production as soon as **that capability**
works well, while everything else keeps running in shadow.

## Decision

1. **The release unit is a capability**: one product use of one task, limited to the classes it needs.
   Examples:

   | Capability | Task | Classes used | Product effect |
   |---|---|---|---|
   | `cover.auto_replace` | `image.view` | `front`, `front_left`, `front_right`, `rear`, `trunk`, `not_vehicle` | Replace a cover photo that is not a front view with the best front view of the same listing |
   | `privacy.blur_published` | `image.detection` | `licence_plate`, `face` | Blur plates and faces on published photos ([ADR-0013](0013-face-and-plate-blurring.md)) |
   | `autofill.make` | `image.make` | released makes only | Pre-fill make in the listing form (M8) |
   | `admin.contradiction_hint` | `text.condition_claims` + `image.view` | `damage_closeup`, claim types | Warning badge for admins (D-09) |

2. **Gates are measured per capability**, on the classes the capability uses, on its own golden set and
   in shadow. A capability can be `SHADOW`, `ASSIST` or `AUTO` independently of the task's other uses.
3. **Per-class precision gate**: a class is enabled for a capability only when its precision at the
   operating threshold meets the capability's target. Predictions for classes not enabled are ignored
   by that capability (they stay in shadow logs).
4. **Each capability has its own flag and kill switch** in Spring, default off. Turning it on is an
   explicit, recorded human approval ([MODEL_LIFECYCLE §5](../MODEL_LIFECYCLE.md#5-release-stages)).
   `ML_DECISIONS_ENABLED=false` still switches every capability off at once.
5. Until a capability is approved, ADR-0009 applies unchanged: ML only observes.

## Consequences

- The first production benefit can come from a narrow, easy capability (for example `cover.auto_replace`
  using only `front`/`rear`), long before the whole vision stack is ready.
- The registry and the decision policy need a capability table (capability → task, classes, threshold,
  stage, flag). One model version can serve several capabilities at different stages.
- Reporting and rollback are per capability; rolling back a model version moves every capability that
  uses it back to the previous version.

## Alternatives considered

- **Release per task (all classes)**: simpler, but the weakest class blocks the strongest. Rejected.
- **Release everything together**: highest risk, slowest value. Rejected.
