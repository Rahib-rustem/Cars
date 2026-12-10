"""Export the CLIP ViT-B/32 image encoder (OpenCLIP, LAION-2B) to ONNX + model card (ML-VIS-03).

Run on a training host, never in the runtime image:

    uv run --group train python -m training.pipelines.export_image_encoder [--images DIR]

Pinned revision, MIT licence. Fails unless ONNX embeddings match PyTorch (cosine) for single images
and batches, and unless our ``center_crop`` preprocessing matches the checkpoint's processor.
"""

import argparse
import json
import os
import platform
import sys
from datetime import UTC, datetime
from pathlib import Path

import numpy as np

os.environ.setdefault("ORT_DISABLE_TELEMETRY", "1")

import onnxruntime as ort
import torch
import transformers
from transformers import CLIPImageProcessor, CLIPVisionModelWithProjection

from avtoline_ml.infrastructure.runtime.image_encoder import (
    EncoderCard,
    InputMode,
    l2_normalise,
    preprocess,
)
from avtoline_ml.infrastructure.runtime.session import file_sha256
from training.pipelines._common import load_images, synthetic_images

ML_ROOT = Path(__file__).resolve().parents[2]

NAME = "encoder.clip_vit_b32_laion2b"
REPO = "laion/CLIP-ViT-B-32-laion2B-s34B-b79K"
REVISION = "1a25a446712ba5ee05982a381eed697ef9b435cf"
LICENSE = "MIT"
INPUT_NAME = "pixel_values"
OPSET = 18

MIN_COSINE = 0.9999  # torch vs onnx, per image
PREPROCESS_TOLERANCE = 0.05  # normalised units; bicubic resize rounding differs slightly
BATCH_SIZES = (1, 4)


class _Wrapper(torch.nn.Module):
    def __init__(self, model: CLIPVisionModelWithProjection) -> None:
        super().__init__()
        self.model = model

    def forward(self, pixel_values: torch.Tensor) -> torch.Tensor:
        return self.model(pixel_values=pixel_values).image_embeds


def export(out_dir: Path, card_dir: Path, images_dir: Path | None = None) -> dict[str, object]:
    model = CLIPVisionModelWithProjection.from_pretrained(REPO, revision=REVISION).eval()
    processor = CLIPImageProcessor.from_pretrained(REPO, revision=REVISION)
    size = int(processor.crop_size["height"])
    dim = int(model.config.projection_dim)

    out_dir.mkdir(parents=True, exist_ok=True)
    onnx_path = out_dir / f"{NAME}.onnx"
    wrapper = _Wrapper(model)
    batch = torch.export.Dim("batch", min=1, max=64)
    torch.onnx.export(
        wrapper,
        (torch.rand(2, 3, size, size),),
        str(onnx_path),
        input_names=[INPUT_NAME],
        output_names=["image_embeds"],
        opset_version=OPSET,
        dynamo=True,
        external_data=False,
        dynamic_shapes={"pixel_values": {0: batch}},
    )

    card_fields = {
        "name": NAME,
        "artifact": {"sha256": file_sha256(onnx_path)},
        "input": {
            "name": INPUT_NAME,
            "size": size,
            "mean": list(processor.image_mean),
            "std": list(processor.image_std),
        },
        "output": {"dim": dim},
    }
    tmp_card = out_dir / f"{NAME}.card.tmp.json"
    tmp_card.write_text(json.dumps(card_fields), encoding="utf-8")
    card_obj = EncoderCard.load(tmp_card)
    tmp_card.unlink()

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    own = load_images(images_dir)
    images = synthetic_images() + own
    min_cos, max_pre_diff = 1.0, 0.0
    for image in images:
        ours = preprocess(image, card_obj, InputMode.CENTER_CROP)
        theirs = processor(images=image, return_tensors="np")["pixel_values"][0]
        max_pre_diff = max(max_pre_diff, float(np.abs(ours - theirs).max()))
    for bs in BATCH_SIZES:
        for start in range(0, len(images) - bs + 1, bs):
            group = images[start : start + bs]
            for mode in InputMode:
                pixels = np.stack([preprocess(im, card_obj, mode) for im in group])
                with torch.no_grad():
                    t = l2_normalise(wrapper(torch.from_numpy(pixels)).numpy())
                (o,) = session.run(None, {INPUT_NAME: pixels})
                o = l2_normalise(np.asarray(o, dtype=np.float32))
                min_cos = min(min_cos, float((t * o).sum(axis=1).min()))

    checks: dict[str, float | int] = {
        "images_synthetic": len(images) - len(own),
        "images_local": len(own),
        "min_cosine_torch_vs_onnx": min_cos,
        "max_preprocess_diff_vs_processor": max_pre_diff,
    }
    if min_cos < MIN_COSINE or max_pre_diff > PREPROCESS_TOLERANCE:
        onnx_path.unlink(missing_ok=True)
        msg = f"parity failed: {checks}"
        raise SystemExit(msg)

    card: dict[str, object] = {
        "name": NAME,
        "task": "image.embedding",
        "source": {"repo": REPO, "revision": REVISION, "license": LICENSE},
        "artifact": {
            "file": onnx_path.name,
            "sha256": card_fields["artifact"]["sha256"],  # type: ignore[index]
            "bytes": onnx_path.stat().st_size,
            "opset": OPSET,
        },
        "input": {
            **card_fields["input"],  # type: ignore[dict-item]
            "layout": "NCHW",
            "batch": "dynamic (1-64)",
            "modes": {
                "center_crop": "resize shortest side (bicubic) + centre crop; full frames",
                "pad": "pad to square with mean colour + resize (bicubic); vehicle crops",
            },
        },
        "output": {"name": "image_embeds", "dim": dim, "normalise": "L2 in runtime"},
        "parity": checks,
        "exported_with": {
            "torch": torch.__version__,
            "transformers": transformers.__version__,
            "onnxruntime": ort.__version__,
            "python": platform.python_version(),
        },
        "exported_at": datetime.now(UTC).isoformat(timespec="seconds"),
    }
    card_dir.mkdir(parents=True, exist_ok=True)
    (card_dir / f"{NAME}.json").write_text(json.dumps(card, indent=2) + "\n", encoding="utf-8")
    return card


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ML_ROOT / "artifacts" / "models")
    parser.add_argument("--cards", type=Path, default=ML_ROOT / "models" / "cards")
    parser.add_argument("--images", type=Path, default=None, help="folder of local photos")
    args = parser.parse_args(argv)
    card = export(args.out, args.cards, args.images)
    sys.stdout.write(json.dumps({"artifact": card["artifact"], "parity": card["parity"]}) + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
