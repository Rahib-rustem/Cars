"""ONNX Runtime adapters (ADR-0003): model loading with sha256 check, inference."""

import os

# Nothing leaves our infrastructure: ONNX Runtime usage telemetry is off before it is first imported
# (the Dockerfile sets the same variable; this covers local runs and tests).
os.environ.setdefault("ORT_DISABLE_TELEMETRY", "1")
