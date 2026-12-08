# ADR-0007 — Detection first, shared backbone with task heads

- Status: Accepted
- Date: 2026-12-08

## Context
The product needs many facts from each photo: what is in it, which side of the vehicle, make, model,
generation, colour, body type, quality. Inference runs on CPU. Training data is scarce at the start.

## Decision
1. Run an object detector first (RT-DETR or D-FINE, Apache-2.0) to establish what is in the image and to
   crop the primary vehicle.
2. Run one shared image backbone on the whole image and on the crop; every task is a small head on the
   resulting embeddings.
3. Start with a frozen backbone and linear probes; fine-tune the backbone only when data allows.
4. Embeddings are stored and reused for duplicate detection, "same vehicle" checks and active learning.

## Consequences
- + One heavy forward pass per image/crop instead of one per task; CPU latency stays within budget.
- + New tasks cost only a head; heads train in minutes on cached embeddings.
- + Crops remove background noise for make/colour.
- − Changing the backbone invalidates cached embeddings and all heads (MAJOR model version bump).
- − Requires an embeddings store (pgvector, PostgreSQL licence) — see ML-DATA-08.

## Alternatives considered
- **One independent model per task:** simpler isolation, 5–7× CPU cost. Rejected.
- **No detector (whole-image classification only):** cannot locate the vehicle, cannot handle multiple
  vehicles or crops for colour/make. Rejected.
- **Ultralytics YOLO:** AGPL-3.0. Rejected (ADR-0005).
