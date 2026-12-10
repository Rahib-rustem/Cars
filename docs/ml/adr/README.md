# ML Architecture Decision Records

Format: context → decision → consequences → alternatives considered. An accepted ADR is never edited;
it is superseded by a new ADR that links back to it.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-separate-python-service.md) | Separate Python service for ML | Accepted |
| [0002](0002-outbox-integration.md) | Transactional outbox for Spring → ML integration | Accepted (failure semantics superseded by 0009) |
| [0003](0003-onnx-cpu-inference.md) | ONNX Runtime on CPU for production inference | Accepted |
| [0004](0004-shadow-mode-and-llm-gate.md) | Shadow mode first; LLM switched off only through a gate | Accepted |
| [0005](0005-licensing-policy.md) | Open, commercially usable code and weights only | Accepted (dataset rule superseded by 0014) |
| [0006](0006-data-ownership.md) | Dedicated `ml` schema and R2 prefixes | Accepted |
| [0007](0007-detection-first-shared-backbone.md) | Detection first, shared backbone with task heads | Accepted |
| [0008](0008-image-first-listing-form.md) | Image-first listing form (future) | Proposed |
| [0009](0009-observer-only-integration.md) | ML is integrated as an observer only (supersedes ADR-0002 failure semantics) | Accepted |
| [0010](0010-catalogue-as-label-space.md) | The vehicle catalogue is the label space and the knowledge base | Proposed |
| [0011](0011-natural-language-search.md) | Natural-language search with own models | Proposed |
| [0012](0012-capability-level-release.md) | Release by capability, not all at once | Accepted |
| [0013](0013-face-and-plate-blurring.md) | Blur faces and licence plates (training data and published photos) | Accepted |
| [0014](0014-bootstrap-image-data.md) | Bootstrap image data from the local market for training only (supersedes ADR-0005 dataset rule) | Accepted |
