# ADR-0001 — Separate Python service for ML

- Status: Accepted
- Date: 2026-12-08

## Context
The product owner decided that ML work is done in Python and that own models are built gradually.
The backend is Spring Boot (Java) and stays. The ML ecosystem (PyTorch, Hugging Face, ONNX tooling,
Label Studio, MLflow) is Python-first.

## Decision
Build ML as a separate Python 3.12 service in `ml/` (FastAPI + Celery), deployed next to the backend
with Docker Compose. Spring remains the system of record and the only component that changes listing state.

## Consequences
- + Native access to the ML ecosystem; training and serving code share preprocessing.
- + Failure isolation: ML outages cannot take down listings.
- − A second runtime to operate (images, CI, monitoring).
- − Integration contract must be maintained (mitigated by ADR-0002 and contract tests).

## Alternatives considered
- **ML inside Spring (DJL / ONNX Runtime Java):** inference possible, but training, data tooling and
  labelling still need Python; preprocessing would be duplicated in two languages. Rejected.
- **Rewrite the backend in Python:** large risk and no product value now. Out of scope.
