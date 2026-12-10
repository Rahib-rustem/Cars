# ADR-0005 — Open, commercially usable code and weights only

- Status: Accepted · dataset rule for training photos superseded by [ADR-0014](0014-bootstrap-image-data.md)
- Date: 2026-12-08

## Context
Avtoline is a commercial product. Model **code** and model **weights** can carry different licences;
some pretrained weights (and the datasets they were trained on) restrict commercial use.

## Decision
- Python dependencies: allow-list `MIT`, `BSD-2-Clause`, `BSD-3-Clause`, `Apache-2.0`, `ISC`, `PSF-2.0`,
  `MPL-2.0`, `LGPL-*` (dynamic linking only). Enforced in CI (`pip-licenses`).
- Model weights: allowed only if the weight licence permits commercial use; the licence (SPDX id) and
  source are recorded in `model_versions.base_license` and the model card. Weights trained on
  non-commercial datasets are not used. Registration fails otherwise (REG-05).
- Known exclusions: Ultralytics YOLO (v5/v8/v11) is AGPL-3.0 — not used. Stanford Cars, CompCars and
  VMMRdb are research/non-commercial datasets — not used, and weights trained on them are not used.
- Datasets: only our own data and datasets whose licence permits commercial use. No scraping of
  third-party sites (including turbo.az).
- Infrastructure: Redis (RSAL/SSPL/AGPL since 7.4/8) is acceptable for internal use; Valkey (BSD) is the
  drop-in fallback if licensing becomes a concern.

## Consequences
- + No legal exposure from model provenance.
- − Some strong pretrained weights are unavailable; we fine-tune more.
