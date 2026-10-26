#!/usr/bin/env python3
"""
Deterministic media fixtures for the e2e media suite (docs/E2E_STRATEGY.md, phase 1).

Every file has KNOWN properties (format, pixel size, EXIF orientation, bytes, video duration) so a
test can assert the exact outcome — e.g. an EXIF-rotated photo must be served upright with
swapped width/height — instead of only "the upload did not error". Limits come from
backend/src/main/java/com/cars/media/ListingMediaLimits.java.

Output: apps/e2e/fixtures/media/  (gitignored — regenerated on demand, some files are > 10 MB)
        apps/e2e/fixtures/media/manifest.json

Needs ffmpeg (+ cwebp for WebP). Usage:  python3 apps/e2e/fixtures/make-media-fixtures.py [--force]
"""

from __future__ import annotations

import json
import os
import shutil
import struct
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent / "media"
VERSION = 2  # bump when a fixture definition changes → regenerated

# ListingMediaLimits (keep in sync; a test asserts them against the backend's own errors)
MIN_IMAGE_EDGE_PX = 640
MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000
MIN_VIDEO_SECONDS = 5
MAX_VIDEO_SECONDS = 90
MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM = 600


def ff(*args: str) -> None:
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


def car_scene(w: int, h: int, label: str) -> str:
    """A non-trivial picture (test pattern + a red marker in the TOP-LEFT corner + a per-label
    coloured block) so orientation is checkable, photos differ from each other (near-duplicate
    guards), and the image-quality probe sees real detail. No drawtext: not in every ffmpeg."""
    seed = sum(map(ord, label))
    color = "0x%06x" % ((seed * 2654435761) & 0xFFFFFF)
    bx, by = (seed * 37) % max(1, w // 2) + w // 4, (seed * 53) % max(1, h // 2) + h // 4
    return (
        f"testsrc2=size={w}x{h}:rate=1,"
        f"drawbox=x=0:y=0:w={w // 6}:h={h // 6}:color=red@1:t=fill,"
        f"drawbox=x={bx}:y={by}:w={w // 8}:h={h // 8}:color={color}@1:t=fill"
    )


def image(path: Path, w: int, h: int, label: str, *, q: int = 3) -> None:
    ff("-f", "lavfi", "-i", car_scene(w, h, label), "-frames:v", "1", "-q:v", str(q), str(path))


def with_exif_orientation(src: Path, dst: Path, orientation: int) -> None:
    """Insert a minimal APP1/Exif segment carrying only the Orientation tag (0x0112)."""
    data = src.read_bytes()
    assert data[:2] == b"\xff\xd8", "not a JPEG"
    tiff = b"MM\x00\x2a" + struct.pack(">I", 8)                       # big-endian TIFF, IFD0 at 8
    ifd = struct.pack(">H", 1) + struct.pack(">HHI", 0x0112, 3, 1) + struct.pack(">HH", orientation, 0)
    ifd += struct.pack(">I", 0)                                        # no next IFD
    payload = b"Exif\x00\x00" + tiff + ifd
    app1 = b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload
    dst.write_bytes(data[:2] + app1 + data[2:])


def video(path: Path, seconds: int, *, w: int = 1280, h: int = 720, audio: bool = True, codec: str = "libx264") -> None:
    args = ["-f", "lavfi", "-i", f"testsrc2=size={w}x{h}:rate=30:duration={seconds}"]
    if audio:
        args += ["-f", "lavfi", "-i", f"sine=frequency=440:duration={seconds}"]
    args += ["-c:v", codec, "-pix_fmt", "yuv420p", "-preset", "ultrafast", "-crf", "35"]
    if audio:
        args += ["-c:a", "aac", "-shortest"]
    ff(*args, str(path))


def main() -> int:
    force = "--force" in sys.argv
    manifest_path = OUT / "manifest.json"
    if manifest_path.exists() and not force:
        if json.loads(manifest_path.read_text()).get("version") == VERSION:
            print(f"fixtures up to date ({OUT})")
            return 0
    if not shutil.which("ffmpeg"):
        print("ffmpeg is required", file=sys.stderr)
        return 2
    OUT.mkdir(parents=True, exist_ok=True)
    m: dict[str, dict] = {}

    def add(name: str, **props) -> None:
        p = OUT / name
        props["bytes"] = p.stat().st_size
        m[name] = props

    # ── valid photos ──
    for i in (1, 2, 3, 4):
        image(OUT / f"photo-{i}-1600x1200.jpg", 1600, 1200, f"PHOTO {i}")
        add(f"photo-{i}-1600x1200.jpg", kind="image", mime="image/jpeg", width=1600, height=1200, valid=True)
    image(OUT / "photo-png-1280x960.png", 1280, 960, "PNG")
    add("photo-png-1280x960.png", kind="image", mime="image/png", width=1280, height=960, valid=True)
    if shutil.which("cwebp"):
        tmp = OUT / "_webp-src.png"
        image(tmp, 1400, 1050, "WEBP")
        subprocess.run(["cwebp", "-quiet", "-q", "85", str(tmp), "-o", str(OUT / "photo-webp-1400x1050.webp")], check=True)
        tmp.unlink()
        add("photo-webp-1400x1050.webp", kind="image", mime="image/webp", width=1400, height=1050, valid=True)
    image(OUT / "photo-min-edge-640x640.jpg", 640, 640, "MIN")
    add("photo-min-edge-640x640.jpg", kind="image", mime="image/jpeg", width=640, height=640, valid=True,
        note="exactly at MIN_IMAGE_EDGE_PX — must be accepted")

    # EXIF orientation 6 = stored landscape, displayed rotated 90° CW → must be served 1200x1600
    base = OUT / "_exif-src.jpg"
    image(base, 1600, 1200, "EXIF 6")
    with_exif_orientation(base, OUT / "photo-exif-rotated-6.jpg", 6)
    base.unlink()
    add("photo-exif-rotated-6.jpg", kind="image", mime="image/jpeg", width=1600, height=1200, exifOrientation=6,
        displayWidth=1200, displayHeight=1600, valid=True)

    # ── invalid photos ──
    image(OUT / "photo-too-small-600x450.jpg", 600, 450, "SMALL")
    add("photo-too-small-600x450.jpg", kind="image", mime="image/jpeg", width=600, height=450, valid=False,
        reason="min edge < 640")
    image(OUT / "photo-16x9-1920x1080.jpg", 1920, 1080, "WIDE")
    add("photo-16x9-1920x1080.jpg", kind="image", mime="image/jpeg", width=1920, height=1080, valid=True,
        note="ordinary 16:9 phone photo (short edge 1080 >= 640) — must be accepted")
    image(OUT / "photo-too-many-pixels-9000x5000.jpg", 9000, 5000, "HUGE", q=10)
    add("photo-too-many-pixels-9000x5000.jpg", kind="image", mime="image/jpeg", width=9000, height=5000, valid=False,
        reason="45 MP > 40 MP")
    # > 10 MB: noise does not compress
    ff("-f", "lavfi", "-i", "nullsrc=s=4800x3600,format=rgb24,geq=r='random(1)*255':g='random(2)*255':b='random(3)*255'", "-frames:v", "1", "-q:v", "1",
       str(OUT / "photo-too-big-bytes.jpg"))
    if (OUT / "photo-too-big-bytes.jpg").stat().st_size <= MAX_IMAGE_BYTES:
        print("warning: photo-too-big-bytes.jpg is not above 10 MB", file=sys.stderr)
    add("photo-too-big-bytes.jpg", kind="image", mime="image/jpeg", width=4800, height=3600, valid=False,
        reason="> 10 MB")
    (OUT / "fake-image.jpg").write_text("this is not an image, only named like one\n" * 50)
    add("fake-image.jpg", kind="image", mime="image/jpeg", valid=False, reason="magic bytes are text")
    (OUT / "document.pdf").write_bytes(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n")
    add("document.pdf", kind="other", mime="application/pdf", valid=False, reason="not an accepted type")

    # ── videos ──
    video(OUT / "video-30s-720p.mp4", 30)
    add("video-30s-720p.mp4", kind="video", mime="video/mp4", seconds=30, width=1280, height=720, valid=True)
    video(OUT / "video-30s-720p.mov", 30)
    add("video-30s-720p.mov", kind="video", mime="video/quicktime", seconds=30, width=1280, height=720, valid=True)
    video(OUT / "video-10s-silent.mp4", 10, audio=False)
    add("video-10s-silent.mp4", kind="video", mime="video/mp4", seconds=10, valid=True, note="no audio track")
    video(OUT / "video-4s-too-short.mp4", 4)
    add("video-4s-too-short.mp4", kind="video", mime="video/mp4", seconds=4, valid=False, reason="< 5 s")
    video(OUT / "video-120s-needs-trim.mp4", 120, w=640, h=360)
    add("video-120s-needs-trim.mp4", kind="video", mime="video/mp4", seconds=120, valid=False,
        reason="> 90 s — must be trimmed (≤ 600 s source allowed)")
    video(OUT / "video-700s-too-long.mp4", 700, w=320, h=180, audio=False)
    add("video-700s-too-long.mp4", kind="video", mime="video/mp4", seconds=700, valid=False,
        reason="> 600 s source — rejected even with trimming")

    manifest_path.write_text(json.dumps({"version": VERSION, "limits": {
        "MIN_IMAGE_EDGE_PX": MIN_IMAGE_EDGE_PX, "MAX_IMAGE_BYTES": MAX_IMAGE_BYTES, "MAX_IMAGE_PIXELS": MAX_IMAGE_PIXELS,
        "MIN_VIDEO_SECONDS": MIN_VIDEO_SECONDS, "MAX_VIDEO_SECONDS": MAX_VIDEO_SECONDS,
        "MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM": MAX_RAW_VIDEO_SECONDS_BEFORE_TRIM}, "files": m}, indent=2) + "\n")
    print(f"{len(m)} fixtures → {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
