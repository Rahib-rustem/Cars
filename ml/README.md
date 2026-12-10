# avtoline-ml

Python ML service for Avtoline. Design and plan: [`docs/ml/`](../docs/ml/README.md).

## Requirements

- [uv](https://docs.astral.sh/uv/) (installs Python 3.12 itself)
- Docker (integration tests use Testcontainers)

## Common commands

```bash
uv sync                                   # install dependencies
uv run ruff check . && uv run ruff format --check .
uv run mypy                               # strict type check
uv run lint-imports                       # layer rules (docs/ml/SERVICE_STRUCTURE.md §3)
uv run pytest -m "not integration"        # unit + contract tests (fast)
uv run pytest -m integration              # Postgres/Redis via Testcontainers
uv run alembic upgrade head               # apply `ml` schema migrations (uses ML_DB_* env)
uv run python -m avtoline_ml.entrypoints.api   # run the API on :8000
```

Configuration is read only from environment variables with the `ML_` prefix — see
`src/avtoline_ml/config.py` and `.env.example`.
