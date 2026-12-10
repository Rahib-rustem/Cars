# ADR-0004 — Shadow mode first; LLM switched off only through a gate

- Status: Accepted
- Date: 2026-12-08

## Context
Gemini currently performs policy moderation. The product owner decided not to switch it off yet: own
models are developed in parallel and their accuracy is tracked through statistics and logs.
New AI features (recognition, price, description) are built on own models, not on LLMs.

## Decision
1. Every new model starts in `SHADOW`: its output is stored and compared with Gemini and admin decisions,
   and has no effect.
2. Promotion `SHADOW → ASSIST → AUTO` requires the statistical gates in MODEL_LIFECYCLE §5 and explicit
   human approval.
3. Gemini is switched off **per check** only when, for that check, the ML model is in `AUTO` and over
   at least 60 days:
   - agreement with admin decisions ≥ Gemini's agreement with admin decisions − 1 pp;
   - harm recall (vs admin) ≥ Gemini's;
   - false-reject rate (vs admin) ≤ Gemini's;
   - no critical incident attributable to ML.
   The gate report is reviewed and signed off by the product owner.
4. A kill switch returns all ML tasks to shadow behaviour instantly.

## Consequences
- + No regression in moderation quality during the transition.
- + Decisions are evidence-based; Gemini provides labels while it runs.
- − Gemini cost continues until gates pass.

## Alternatives considered
- **Switch off LLM immediately:** every listing would go to admins until models are ready. Rejected by the product owner.
- **Keep LLM forever as a second opinion:** possible for rare hard cases; decided later per check.
