#!/usr/bin/env python3
"""
Migrate catalog media off external CDN into Avtoline local media storage.

1. Scans vehicle-generations/*.json + vehicle-catalog.json for azstatic URLs
2. Downloads into data/uploads/catalog/{photos|thumbs|icons|logos}/…
3. Rewrites JSON to relative keys: catalog/photos/{hash}.jpg, catalog/logos/{hash}.png
4. Also mirrors body-category silhouettes into apps/public/public/body-categories/{id}.png

Backend resolves catalog/* via app.media.local.public-url → /media/files/catalog/…

Usage:
  python3 scripts/migrate-catalog-media.py --dry-run
  python3 scripts/migrate-catalog-media.py --icons-only
  python3 scripts/migrate-catalog-media.py --logos-only
  python3 scripts/migrate-catalog-media.py --resume --delay 0.05
  python3 scripts/migrate-catalog-media.py --limit 20   # smoke test
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SHARDS = ROOT / "backend/src/main/resources/data/vehicle-generations"
DEFAULT_CATALOG = ROOT / "backend/src/main/resources/data/vehicle-catalog.json"
DEFAULT_STORAGE = ROOT / "backend/data/uploads/catalog"
DEFAULT_MANIFEST = ROOT / "backend/data/uploads/catalog/.migrate-manifest.json"
DEFAULT_BODY_OUT = ROOT / "apps/public/public/body-categories"

EXTERNAL_HOST_RE = re.compile(
    r"https?://(?:turbo\.azstatic\.com|[^/\"]+\.azstatic\.com)[^\s\"\\]*",
    re.IGNORECASE,
)

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/150.0.0.0 Safari/537.36"
)

# id → CDN filename (same set as bodyCategoryIcons.ts)
BODY_CATEGORY_FILES: dict[str, str] = {
    "1": "sedan-38b1401b73f9509f62b5ce62967049eb762e8c1e0129e059b665cc111faf7a24.png",
    "2": "hatchback_5_doors-d3274986c9bf24a0574522ec25a1426da0e0b17f6725ebefef5d7dc1405c87cf.png",
    "3": "coupe-dae29e0023321a849f92e70fb2a14d476faf9b7f758494f7dcf03cf77cfe8bb7.png",
    "4": "estate_5_doors-71f617726bca6fd6f066a4d09030f510d432d937405bed2c7bd02fe4893929e9.png",
    "5": "minivan-16cb636136cf1e4f19d1e0d5825bc0786f04df88171b613221ad617156bb39ee.png",
    "6": "pickup_double_cab-3f8a2159eaebfe8dd50580a7259a510f1f6b8509222b950c499d3466317faec5.png",
    "8": "roadster-33cca2c5335a79b3908e1181b31f36a814ebc1b1d101c7519da929cb6db43559.png",
    "11": "cabriolet-ad9f5c445c3a907491934042a766d2ba8370486e4a3ac92ef699104084c88dbc.png",
    # Category id "14" = "Furqon" (cargo/panel van) in the current real-catalog id
    # scheme, used by 312 generations. The CDN filename says "van" because it was
    # scraped under the external source's old public-catalog numbering, where id
    # 14 was separately named "Van" there — a coincidental id collision across two
    # different external-source API generations, not a renumbering of the same
    # category. Do not move this to "19" (our current "Van" id, unused in
    # generation data).
    "14": "van-1bcf63c08cbecca1f7edd8f7e184f53d8fa2c6dfbb96443e93c43eb468c3ed51.png",
    "21": "suv_5_doors-28adeec88a3a72e97be2ace86ad9b191ea42da270d2e3c341c21440c14c62d36.png",
    "28": "liftback-29b9fdd354f058ee862adf973ed626797003bca38c582e79525e9ee43e752261.png",
    "61": "fastback-bc261ac8a9e08923dcb4e32b15840df9960946620e2a49847a19cc984565d5fe.png",
    "62": "phaeton-1cf678beaca2d24db0d90ca7adb9f7913f27297844ed7611fb9e0bcdb5cc3a5f.png",
    "63": "hatchback_3_doors-0c13add8a2477242cbc428bfdc43d366d280dcced15ade02659cf1396b40caf4.png",
    "64": "hatchback_4_doors-cdd97f21a3b61511cf3739fcc7a8ac2fbbf9223dfde883eacdab41698a040c02.png",
    "65": "compact_van-2ce04edbc26dd66350749089839c1d03d5cc59e88e610abb146e1689de20f677.png",
    "66": "limousine-a1016ef3b717120e6835273579410a3d0d31791860723d05f3f7594c0666ee12.png",
    "67": "microvan-717669731b242ebc884a62cd997bf1c06b87567bac01b9a6757ba5b7db335e3b.png",
    "68": "suv_3_doors-e7bd6baca8308ad611ba8ce1d5c61be614f2b23a2e641e9d5d10a63db5a9c191.png",
    "69": "suv_open-8d02915ba595bb55c9b69f8a3506302b608d7f161a9cd1ad26f0e2476237539b.png",
    "70": "pickup-18ce5d79039583aaa881940d65eb744f0e5ba60a72214ee24a600495af00df1c.png",
    "71": "pickup_single_cab-e1003efbbc680e34d9a05463c9fe542053d1c360f742e8f3543b5ab00ef82e65.png",
    "72": "suv_coupe-8562ceb06d8dab35c3846e54da03eb057f58f32a06663d926d5051430c44056d.png",
    "73": "speedster-894ddf58745e1542ef2e50ba485792718b236e7104c09b3475fc8811bc90dc6b.png",
    "74": "targa-2182f8eec7cdb68388e9275051223e3ad57ebac1095ccafd48b5d5e3a92d641b.png",
    "75": "estate_3_doors-7a70860affaacf86027e4bc7c17b952b0b721037643ccba11514ffc5cf48971d.png",
}

BODY_CDN_BASE = "https://turbo.azstatic.com/assets/shared/category"


def classify(url: str) -> str:
    path = urllib.parse.urlparse(url).path.lower()
    if "/uploads/makelogo/" in path:
        return "logos"
    if "/assets/shared/category/" in path or ("/category/" in path and path.endswith(".png")):
        return "icons"
    if "/uploads/thumbnail/" in path:
        return "thumbs"
    return "photos"


def ext_for(url: str, kind: str) -> str:
    path = urllib.parse.unquote(urllib.parse.urlparse(url).path)
    suffix = Path(path).suffix.lower()
    if suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        return suffix
    return ".png" if kind in {"icons", "logos"} else ".jpg"


def storage_key(url: str) -> str:
    """Stable relative key under catalog/ (served as /media/files/catalog/…)."""
    kind = classify(url)
    digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:20]
    return f"catalog/{kind}/{digest}{ext_for(url, kind)}"


def load_manifest(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return dict(data.get("urlToKey") or {})
    except (json.JSONDecodeError, OSError):
        return {}


def save_manifest(path: Path, url_to_key: dict[str, str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "version": 1,
        "count": len(url_to_key),
        "urlToKey": url_to_key,
    }
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(path)


def collect_urls_from_file(path: Path) -> set[str]:
    if not path.exists():
        return set()
    text = path.read_text(encoding="utf-8", errors="ignore")
    return {m.group(0) for m in EXTERNAL_HOST_RE.finditer(text)}


def collect_urls(shards_dir: Path, catalog_path: Path | None = None) -> set[str]:
    found: set[str] = set()
    for p in sorted(shards_dir.glob("*.json")):
        if p.name.startswith("."):
            continue
        found |= collect_urls_from_file(p)
    if catalog_path is not None:
        found |= collect_urls_from_file(catalog_path)
    return found


def download_one(
    url: str,
    dest: Path,
    *,
    timeout: float = 45.0,
    retries: int = 3,
) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "Referer": "https://turbo.az/",
    }
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = resp.read()
            if not data:
                raise OSError("empty body")
            tmp = dest.with_suffix(dest.suffix + ".part")
            tmp.write_bytes(data)
            tmp.replace(dest)
            return
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError) as e:
            last_err = e
            time.sleep(min(2.0 * attempt, 8.0))
    raise RuntimeError(f"download failed: {url}: {last_err}")


def migrate_body_icons(
    out_dir: Path,
    *,
    dry_run: bool,
    delay: float,
) -> tuple[int, int]:
    out_dir.mkdir(parents=True, exist_ok=True)
    ok = fail = 0
    for cid, filename in BODY_CATEGORY_FILES.items():
        url = f"{BODY_CDN_BASE}/{filename}"
        dest = out_dir / f"{cid}.png"
        if dry_run:
            print(f"  [dry] body {cid} → {dest.relative_to(ROOT)}")
            ok += 1
            continue
        try:
            download_one(url, dest)
            print(f"  body {cid} ok ({dest.stat().st_size} bytes)")
            ok += 1
        except Exception as e:  # noqa: BLE001
            print(f"  body {cid} FAIL: {e}", file=sys.stderr)
            fail += 1
        if delay:
            time.sleep(delay)
    return ok, fail


def rewrite_text(text: str, url_to_key: dict[str, str]) -> tuple[str, int]:
    replacements = 0

    def repl(m: re.Match[str]) -> str:
        nonlocal replacements
        url = m.group(0)
        key = url_to_key.get(url)
        if not key:
            return url
        replacements += 1
        return key

    return EXTERNAL_HOST_RE.sub(repl, text), replacements


def rewrite_file(path: Path, url_to_key: dict[str, str], *, dry_run: bool) -> int:
    if not path.exists():
        return 0
    text = path.read_text(encoding="utf-8")
    new_text, n = rewrite_text(text, url_to_key)
    if n == 0 or new_text == text:
        return 0
    if dry_run:
        print(f"  [dry] {path.name}: would rewrite {n} urls")
        return n
    path.write_text(new_text, encoding="utf-8")
    print(f"  {path.name}: rewrote {n} urls")
    return n


def rewrite_all(
    shards_dir: Path,
    catalog_path: Path,
    url_to_key: dict[str, str],
    *,
    dry_run: bool,
) -> int:
    total = 0
    for p in sorted(shards_dir.glob("*.json")):
        if p.name.startswith("."):
            continue
        total += rewrite_file(p, url_to_key, dry_run=dry_run)
    total += rewrite_file(catalog_path, url_to_key, dry_run=dry_run)
    return total


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--shards-dir", type=Path, default=DEFAULT_SHARDS)
    ap.add_argument("--catalog", type=Path, default=DEFAULT_CATALOG)
    ap.add_argument("--storage-dir", type=Path, default=DEFAULT_STORAGE)
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    ap.add_argument("--body-out", type=Path, default=DEFAULT_BODY_OUT)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--resume", action="store_true", help="Reuse manifest + existing files")
    ap.add_argument("--icons-only", action="store_true", help="Only body-category PNGs")
    ap.add_argument("--logos-only", action="store_true", help="Only make logos from vehicle-catalog.json")
    ap.add_argument("--skip-body", action="store_true")
    ap.add_argument("--skip-rewrite", action="store_true", help="Download only")
    ap.add_argument("--rewrite-only", action="store_true", help="Rewrite JSON from manifest")
    ap.add_argument("--limit", type=int, default=0, help="Max unique URLs to download (0=all)")
    ap.add_argument("--delay", type=float, default=0.05)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--skip-photos", action="store_true", help="Skip generation photos/thumbs")
    args = ap.parse_args()

    if not args.skip_body and not args.rewrite_only and not args.logos_only:
        print("=== body-category icons → public/body-categories ===")
        bok, bfail = migrate_body_icons(args.body_out, dry_run=args.dry_run, delay=args.delay)
        print(f"body icons: ok={bok} fail={bfail}")
        if args.icons_only:
            return 0 if bfail == 0 else 1

    url_to_key = load_manifest(args.manifest) if (args.resume or args.rewrite_only) else {}
    uploads_root = args.storage_dir.parent  # data/uploads

    def abs_path(key: str) -> Path:
        return uploads_root / key

    if args.rewrite_only:
        print("=== rewrite JSON from manifest ===")
        n = rewrite_all(args.shards_dir, args.catalog, url_to_key, dry_run=args.dry_run)
        print(f"rewrote {n} url occurrences")
        return 0

    print("=== scan for external media URLs ===")
    if args.logos_only:
        urls = sorted(u for u in collect_urls_from_file(args.catalog) if classify(u) == "logos")
    else:
        urls = sorted(collect_urls(args.shards_dir, args.catalog))
        if args.skip_photos:
            urls = [u for u in urls if classify(u) in {"icons", "logos"}]
    if args.limit > 0:
        urls = urls[: args.limit]
    print(f"unique urls to process: {len(urls)}")

    pending: list[str] = []
    for u in urls:
        key = url_to_key.get(u) or storage_key(u)
        # Reclassify if old manifest put makelogo under photos/
        if classify(u) == "logos" and not key.startswith("catalog/logos/"):
            key = storage_key(u)
        url_to_key[u] = key
        if not abs_path(key).exists() or abs_path(key).stat().st_size == 0:
            pending.append(u)

    print(f"already on disk: {len(urls) - len(pending)}; to download: {len(pending)}")

    if args.dry_run:
        for u in pending[:15]:
            print(f"  [dry] {u[:90]}… → {url_to_key[u]}")
        if len(pending) > 15:
            print(f"  … and {len(pending) - 15} more")
        if not args.skip_rewrite:
            print("=== rewrite preview ===")
            rewrite_all(args.shards_dir, args.catalog, url_to_key, dry_run=True)
        return 0

    ok = fail = 0
    lock_save_every = 25
    done_since_save = 0

    def work(url: str) -> tuple[str, bool, str]:
        key = url_to_key[url]
        try:
            download_one(url, abs_path(key))
            if args.delay:
                time.sleep(args.delay)
            return url, True, ""
        except Exception as e:  # noqa: BLE001
            return url, False, str(e)

    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = [pool.submit(work, u) for u in pending]
        for i, fut in enumerate(as_completed(futures), 1):
            url, success, err = fut.result()
            if success:
                ok += 1
            else:
                fail += 1
                url_to_key.pop(url, None)
                print(f"  FAIL [{i}/{len(pending)}]: {err}", file=sys.stderr)
            done_since_save += 1
            if done_since_save >= lock_save_every:
                save_manifest(args.manifest, url_to_key)
                done_since_save = 0
            if i % 50 == 0 or (pending and i == len(pending)):
                print(f"  progress {i}/{len(pending)} ok={ok} fail={fail}")

    save_manifest(args.manifest, url_to_key)
    print(f"downloads: ok={ok} fail={fail}; manifest={len(url_to_key)}")

    if not args.skip_rewrite:
        print("=== rewrite JSON ===")
        ready = {
            u: k
            for u, k in url_to_key.items()
            if abs_path(k).exists() and abs_path(k).stat().st_size > 0
        }
        n = rewrite_all(args.shards_dir, args.catalog, ready, dry_run=False)
        print(f"rewrote {n} url occurrences")

    left_shards = len(collect_urls(args.shards_dir, None))
    left_catalog = len(collect_urls_from_file(args.catalog))
    print(f"remaining external URLs — shards: {left_shards}, catalog: {left_catalog}")
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
