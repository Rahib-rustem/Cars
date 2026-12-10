# Runtime image for ml-api / ml-migrate (later also ml-consumer, ml-worker, ml-beat).
# No PyTorch here: production inference uses ONNX Runtime on CPU (docs/ml/adr/0003-onnx-cpu-inference.md).
# Build context: the ml/ directory.

# ── build: resolve the locked dependencies into a virtualenv ───────────────────────────────
FROM python:3.12-slim-bookworm AS build
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/opt/venv
WORKDIR /src
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev --no-editable

# ── runtime: venv + app only, non-root, no build tools ─────────────────────────────────────
FROM python:3.12-slim-bookworm AS runtime
RUN groupadd --system --gid 10001 ml \
 && useradd --system --uid 10001 --gid ml --home-dir /app --shell /usr/sbin/nologin ml
COPY --from=build /opt/venv /opt/venv
WORKDIR /app
COPY --chown=root:root alembic.ini ./
COPY --chown=root:root migrations ./migrations
ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    ML_ENVIRONMENT=production \
    ML_LOG_FORMAT=json \
    ORT_DISABLE_TELEMETRY=1
USER ml
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=4 \
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/healthz', timeout=2).status == 200 else 1)"]
CMD ["python", "-m", "avtoline_ml.entrypoints.api"]
