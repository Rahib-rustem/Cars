# Avtoline ML — Documentation Set

> Status: **Draft v1** · Date: 2026-12-08 · Owner: ML team
> Source of product decisions: [`docs/planning/ai-ml-open-questions.md`](../planning/ai-ml-open-questions.md)

This folder is the **complete design** of Avtoline's in-house ML system: architecture, data model,
code structure, model lifecycle, testing, operations and the work plan. These documents are agreed
before code is written; once code exists, the documents must match it (a mismatch is a defect).

## Goals

1. **Minimise manual admin moderation**: our own models decide "publish / reject / send to admin"
   from a listing's photos, videos and text.
2. **Image-first listing creation** (future): the seller uploads photos first; make, model, generation,
   colour, body type and year range are autofilled. **Current priority: training the models.**
3. **Price suggestion** and **description drafting** (later phase).

## Key decisions

| # | Decision | ADR |
|---|---|---|
| 1 | ML is a separate **Python** service (`ml/`); the Spring Boot backend stays | [ADR-0001](adr/0001-separate-python-service.md) |
| 2 | Spring → ML integration via a **transactional outbox** (phase 1); synchronous HTTP only in phase 2 | [ADR-0002](adr/0002-outbox-integration.md) |
| 3 | Production inference runs on **ONNX Runtime, CPU**; PyTorch is used for training only | [ADR-0003](adr/0003-onnx-cpu-inference.md) |
| 4 | Gemini is **not switched off**; own models run in **shadow mode** and are compared statistically | [ADR-0004](adr/0004-shadow-mode-and-llm-gate.md) |
| 5 | Only **open, commercially usable** code and model weights | [ADR-0005](adr/0005-licensing-policy.md) |
| 6 | ML data lives in a dedicated Postgres **`ml` schema** and dedicated R2 prefixes | [ADR-0006](adr/0006-data-ownership.md) |
| 7 | Object detection first, then one shared backbone with small task heads | [ADR-0007](adr/0007-detection-first-shared-backbone.md) |
| 8 | Future listing form starts with photo upload and autofills fields from them | [ADR-0008](adr/0008-image-first-listing-form.md) |

## Documents (reading order)

| File | Contents |
|---|---|
| [VISION_PIPELINE.md](VISION_PIPELINE.md) | What we train on photos: detection, view, make/model/generation, colour, quality; data sources; training order; future image-first form |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Components, end-to-end flows, boundaries, integration points |
| [DATA_MODEL.md](DATA_MODEL.md) | The `ml` schema: every table, column, index, invariant; label sources; data lifecycle |
| [SERVICE_STRUCTURE.md](SERVICE_STRUCTURE.md) | Folder layout, code layers, dependency rules, coding standards |
| [API_CONTRACT.md](API_CONTRACT.md) | Outbox events (JSON Schema), internal HTTP API, error codes |
| [MODEL_LIFECYCLE.md](MODEL_LIFECYCLE.md) | Data → training → evaluation → shadow → active → rollback |
| [TESTING.md](TESTING.md) | Test strategy, test types, CI gates |
| [OPERATIONS.md](OPERATIONS.md) | Deployment, monitoring, alerting, security, privacy, cost |
| [CASES.md](CASES.md) | Catalogue of edge cases, each mapped to a test |
| [TODO.md](TODO.md) | Milestones, tasks, acceptance criteria, dependencies |
| [adr/](adr/) | Architecture decision records |

## Glossary

| Term | Meaning |
|---|---|
| **Model** | A file learned from data (e.g. `image-view-v3.onnx`) that maps an input to a prediction |
| **Task** | One problem a model solves: `image.detection`, `image.view`, `image.make`, `text.topic` … ([catalogue](DATA_MODEL.md#task-catalogue)) |
| **Inference** | Getting a prediction from a trained model |
| **Training / fine-tuning** | Learning model weights from data; fine-tuning adapts an existing pretrained model to our data |
| **Label** | The "correct answer" for a subject (e.g. image → `front_left`) plus who provided it |
| **Snapshot** | An immutable copy of a listing as it was at submission time |
| **Shadow mode** | The model runs and its output is recorded, but it influences no decision |
| **Golden set** | A frozen, human-verified test set used to compare every model version |
| **Outbox** | An event table written by Spring inside its own transaction and consumed by ML |

## Non-goals

- ML never modifies a listing or its status. Only Spring applies decisions (and in phase 1 none are applied).
- ML is never exposed to the public internet and never responds to end users directly.
- ML never calls an LLM. Gemini/OpenAI calls stay in Spring.
- ML never ingests data scraped from turbo.az or any other third-party site.
