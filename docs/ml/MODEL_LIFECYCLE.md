# Model Lifecycle

> Related: [DATA_MODEL §3.9, §3.13](DATA_MODEL.md) · [TESTING §6](TESTING.md#6-model-quality-tests) · [ADR-0004](adr/0004-shadow-mode-and-llm-gate.md)

## 1. Overview

```mermaid
stateDiagram-v2
  [*] --> TRAINED: register (offline gates passed)
  TRAINED --> REJECTED: review fails
  TRAINED --> SHADOW: approve
  SHADOW --> ASSIST: online gates passed + human approval
  SHADOW --> RETIRED
  ASSIST --> AUTO: online gates passed + human approval
  ASSIST --> RETIRED
  AUTO --> RETIRED: rollback / replaced
  RETIRED --> [*]
  REJECTED --> [*]
```

Allowed transitions are encoded in `domain/models` and covered by unit tests; anything else is
`INVALID_STATE_TRANSITION`.

## 2. Data

1. **Capture** — every submission becomes a snapshot; media copied to `ml-dataset/` (phase 0 onwards).
2. **Label** — labels accumulate from ADMIN, LLM, SELLER and MODEL sources automatically; ANNOTATOR labels
   come from Label Studio queues:
   - *Golden set queue*: stratified random sample, two annotators, disagreements resolved by a third.
   - *Conflict queue*: subjects whose effective label is `CONFLICT`.
   - *Active-learning queue*: subjects where the current model is least confident or disagrees with LLM/admin.
   - *Audit queue*: 2 % random sample of admin decisions (admins make mistakes too).
3. **Dataset build** — `build_dataset --task X --cutoff T` freezes a version: applies the label policy,
   split rules ([DATA_MODEL §3.13](DATA_MODEL.md#313-dataset-versions)), excludes erased/tombstoned items,
   writes a parquet manifest + hash. Builds are deterministic: same inputs → same manifest hash.

### Minimum data before training a task

| Task | Minimum |
|---|---|
| `image.detection`, `image.nsfw`, `image.violence` | Pretrained first; fine-tune at ≥ 300 verified images per class (boxes for detection) |
| `image.view` | ≥ 200–500 verified images per class (~5–10 k total) |
| `image.color`, `image.body_type` | ≥ 3 k listings with seller labels |
| `text.topic`, `text.toxicity` | ≥ 500 labelled texts per class, all three languages represented |
| `image.make_model` | ≥ 50 images per class; classes below that are merged into `other` |
| Golden set (any task) | ≥ 200 items per class, or the full population if smaller (documented) |

## 3. Training

- Code in `ml/training`, run from a versioned YAML config; seed fixed; config, git SHA, dataset version
  and environment logged to MLflow.
- Starting points (all licence-checked, see [ADR-0005](adr/0005-licensing-policy.md)):

| Task | Phase-1 model | Later |
|---|---|---|
| `image.detection` | RT-DETR / D-FINE, COCO-pretrained | Fine-tune with plate/text/logo boxes |
| `image.view`, `image.color`, `image.body_type`, `image.quality` | CLIP zero-shot pre-labels | Linear probe heads on shared backbone ([ADR-0007](adr/0007-detection-first-shared-backbone.md)) |
| `image.nsfw` | Open NSFW classifier (Apache-2.0) | Fine-tune on our labels |
| `image.violence` | OpenCLIP zero-shot | Fine-tune |
| `text.*` | — | XLM-RoBERTa base fine-tune (az/ru/en) |
| `image.make_model` | — | ConvNeXt / EVA via `timm`, fine-tuned |
| `listing.price` | — | LightGBM on tabular features |

- Hardware: CPU/Mac for zero-shot evaluation and small fine-tunes; Runpod GPU (hourly) for large runs.

## 4. Evaluation (offline gates → `TRAINED`)

A model is registered only if **all** pass on the frozen golden set:

| Gate | Rule |
|---|---|
| Harm recall | Recall on harmful classes (`explicit`, `gore`, `not_vehicle`; for identity tasks: precision at the autofill threshold) ≥ task target (default 0.95) |
| False-block rate | False-positive rate on benign classes ≤ task target (default 0.02) |
| No regression | Macro-F1 ≥ current `ASSIST/AUTO` model − 0.01 |
| Slices | No slice (seller type, language, image source: phone/screenshot, day/night) worse than overall by > 5 pp |
| Calibration | Expected calibration error ≤ 0.05 (after temperature scaling) |
| ONNX parity | Max abs diff PyTorch vs ONNX logits ≤ 1e-3 on 500 inputs |
| Latency | p95 CPU latency within budget ([ARCHITECTURE §5](ARCHITECTURE.md#5-quality-attributes-non-functional-requirements)) |
| Robustness | Prediction stable under resize, JPEG re-encode, EXIF rotation, small crops |
| Model card | `model-card.md` complete: data, metrics, licence, known limitations |

Thresholds per class are chosen on the VAL split (not golden) to hit the harm-recall target, and stored in `model_versions.thresholds`.

## 5. Release stages

| Stage | Effect | Entry gate (online, measured on ≥ N decisions in shadow) |
|---|---|---|
| `SHADOW` | Logs only | Offline gates passed + human approval |
| `ASSIST` | Shown to admins as a hint; admin still decides | ≥ 1 000 listings in shadow over ≥ 14 days; agreement with admin ≥ 90 %; harm recall vs admin ≥ 0.95 |
| `AUTO` | ML auto-rejects (and later auto-approves) above thresholds; low-confidence → admin | ≥ 30 days in ASSIST; false-reject rate vs admin ≤ 1 %; harm recall ≥ 0.98; zero critical incidents |
| LLM off | Gemini no longer called for that check | See [ADR-0004](adr/0004-shadow-mode-and-llm-gate.md) |

All numbers are proposed defaults, set per capability in its approval (D-01); they are configuration,
not code. Every promotion is recorded (who, when, metrics snapshot) and requires explicit
human approval.

### 5.1 Release by capability ([ADR-0012](adr/0012-capability-level-release.md))

Stages apply to a **capability** (one product use of a task, limited to the classes it needs), not to
the whole task. Example: `cover.auto_replace` may go `AUTO` using only `front`/`rear` classes of
`image.view` while the other 23 classes stay in shadow. Each capability has its own golden set, gate
report, flag (default off) and kill switch.

### 5.2 What "ready for production" means for one capability

1. **Data**: minimum verified examples per used class ([§2](#minimum-data-before-training-a-task)),
   a frozen golden set never used for training.
2. **Offline gates** ([§4](#4-evaluation-offline-gates--trained)) on the used classes, including the
   per-class precision target of the capability.
3. **Shadow in production**: ≥ 14 days and ≥ 1 000 real cases; the capability's decision is compared
   with what actually happened (admin decision, seller's own choice).
4. **Product integration** behind a flag in Spring/UI, with fallback to today's behaviour.
5. **Rollback tested**: kill switch flips the capability off without restart.
6. **Human approval** with the gate report attached.

## 6. Monitoring after release

- Prediction distribution drift (PSI per class, weekly) and input drift (image size, brightness, language mix).
- Rolling agreement with admin decisions; alert when it drops > 5 pp below the release baseline.
- Weekly audit sample reviewed in Label Studio.
- **Abstention analysis** (D-08): every case where a model abstained (confidence below threshold) is
  logged with a reason bucket (`bad_angle`, `partial_vehicle`, `low_light`, `rare_class`,
  `catalogue_gap`, `confusable_twin`, `other`). Weekly report: coverage (share of cases where the
  model answers at the target precision) per class and the top abstention buckets. The largest buckets
  drive the next annotation batch (active learning) and data collection, so coverage grows release by
  release while precision stays at target.

## 7. Rollback

- Rollback = `retire` the active version; the previous version for the task returns to its prior stage
  (pointer swap in the registry). Workers pick up the change within 60 s (registry poll) without restart.
- `AUTO` decisions taken by a retired model are re-queued for admin review if the rollback reason is a quality issue.
- Kill switch: `ML_DECISIONS_ENABLED=false` forces every task to `SHADOW` behaviour instantly.

## 8. Retraining cadence

Monthly, or earlier when drift or agreement alerts fire. A retrained model goes through the same path from `TRAINED`.
