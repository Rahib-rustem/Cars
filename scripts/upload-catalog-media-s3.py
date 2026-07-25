#!/usr/bin/env python3
"""
Upload Avtoline catalog media to S3 and optionally delete local copies.

Local layout (after migrate-catalog-media.py):
  backend/data/uploads/catalog/{photos|thumbs|icons|logos}/…

S3 keys (under existing public-read prefix uploads/*):
  uploads/catalog/photos/…
  uploads/catalog/thumbs/…
  uploads/catalog/icons/…
  uploads/catalog/logos/…

Public URL example:
  https://{bucket}.s3.{region}.amazonaws.com/uploads/catalog/thumbs/{hash}.jpg

Usage (credentials from .env.local):
  set -a && source .env.local && set +a
  python3 scripts/upload-catalog-media-s3.py
  python3 scripts/upload-catalog-media-s3.py --dry-run
  python3 scripts/upload-catalog-media-s3.py --delete-local   # after successful sync
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_LOCAL = ROOT / "backend/data/uploads/catalog"


def require_env(name: str) -> str:
    val = (os.environ.get(name) or "").strip()
    if not val:
        raise SystemExit(f"Missing env {name}. Source .env.local first.")
    return val


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--local-dir", type=Path, default=DEFAULT_LOCAL)
    ap.add_argument("--bucket", default=os.environ.get("AWS_S3_BUCKET", "").strip())
    ap.add_argument("--region", default=os.environ.get("AWS_REGION", "eu-central-1").strip())
    ap.add_argument("--prefix", default="uploads/catalog", help="S3 key prefix (no trailing slash)")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--delete-local", action="store_true", help="Remove local catalog dir after sync")
    ap.add_argument("--skip-confirm", action="store_true")
    args = ap.parse_args()

    bucket = args.bucket or require_env("AWS_S3_BUCKET")
    region = args.region or require_env("AWS_REGION")
    # Ensure AWS keys exist when not dry-run
    if not args.dry_run:
        require_env("AWS_ACCESS_KEY_ID")
        require_env("AWS_SECRET_ACCESS_KEY")

    local = args.local_dir
    if not local.is_dir():
        raise SystemExit(f"Local catalog dir not found: {local}")

    files = [p for p in local.rglob("*") if p.is_file() and not p.name.startswith(".")]
    print(f"local files: {len(files)}")
    print(f"destination: s3://{bucket}/{args.prefix}/  (region={region})")

    cmd = [
        "aws",
        "s3",
        "sync",
        str(local) + "/",
        f"s3://{bucket}/{args.prefix}/",
        "--region",
        region,
        "--only-show-errors",
    ]
    if args.dry_run:
        cmd.append("--dryrun")

    print("running:", " ".join(cmd))
    result = subprocess.run(cmd, cwd=str(ROOT))
    if result.returncode != 0:
        print("aws s3 sync failed", file=sys.stderr)
        return result.returncode

    sample = f"https://{bucket}.s3.{region}.amazonaws.com/{args.prefix}/thumbs/"
    print(f"sync ok. sample base: {sample}<hash>.jpg")

    if args.delete_local and not args.dry_run:
        if not args.skip_confirm:
            print(f"Deleting local {local} …")
        shutil.rmtree(local)
        # recreate empty placeholder so migrate --resume has a home
        local.mkdir(parents=True, exist_ok=True)
        print("local catalog media deleted (empty dir left).")

    print(
        "Backend must resolve catalog/* via S3 "
        f"(https://{bucket}.s3.{region}.amazonaws.com/uploads/ + catalog/…)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
