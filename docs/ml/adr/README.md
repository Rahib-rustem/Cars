# ML Architecture Decision Records

Format: context → decision → consequences → alternatives considered. An accepted ADR is never edited;
it is superseded by a new ADR that links back to it.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-separate-python-service.md) | Separate Python service for ML | Accepted |
| [0002](0002-outbox-integration.md) | Transactional outbox for Spring → ML integration | Accepted |
| [0003](0003-onnx-cpu-inference.md) | ONNX Runtime on CPU for production inference | Accepted |
| [0004](0004-shadow-mode-and-llm-gate.md) | Shadow mode first; LLM switched off only through a gate | Accepted |
| [0005](0005-licensing-policy.md) | Open, commercially usable code and weights only | Accepted |
| [0006](0006-data-ownership.md) | Dedicated `ml` schema and R2 prefixes | Accepted |
| [0007](0007-detection-first-shared-backbone.md) | Detection first, shared backbone with task heads | Accepted |
| [0008](0008-image-first-listing-form.md) | Image-first listing form (future) | Proposed |
