# ADR-0003 — ONNX Runtime on CPU for production inference

- Status: Accepted
- Date: 2026-12-08

## Context
Production runs on a single VDS without a GPU. Expected volume is low (hundreds to a few thousand
listings per day). Training needs GPUs only occasionally.

## Decision
Train with PyTorch; export every model to ONNX; serve with ONNX Runtime on CPU (int8 quantisation where
it passes the parity and quality gates). The runtime image does not contain PyTorch.

## Consequences
- + Small images (no torch/CUDA), low memory, predictable latency, no GPU cost.
- + One runtime for image and text models.
- − Export step and parity tests are mandatory for every model.
- − Very large models are out of scope for CPU serving; revisit with a GPU host if a task needs one.

## Alternatives considered
- **PyTorch in production:** ~2 GB images, higher memory. Rejected.
- **Hosted inference (Runpod serverless, cloud APIs):** recurring cost and data leaving our infrastructure. Rejected for now.
- **TorchScript / TensorRT:** TorchScript is in maintenance mode; TensorRT needs a GPU. Rejected.
