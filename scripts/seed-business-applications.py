#!/usr/bin/env python3
"""
Seed realistic pending business applications for local/dev QA.

Creates 6 Avtosalon (SHOWROOM) + 6 İdxalçı (IMPORTER) applications via the
public OTP + dealer API flow, each with a PDF supporting document and a real
contact person name on the buyer account.

Logo / cover belong to salon profile AFTER admin approves a SHOWROOM application
(see /dashboard/verification) — they are intentionally not part of this seed.

Requires:
  - Backend running (default http://localhost:8080)
  - app.otp.expose-code-in-response=true (dev profile)
  - Local Postgres (for setting applicant names after OTP)

Usage:
  python3 scripts/seed-business-applications.py
  python3 scripts/seed-business-applications.py --reset-dealers
  python3 scripts/seed-business-applications.py --api http://localhost:8080/api
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]

# Minimal valid PDF (one blank page) — production-like document attachment.
MINI_PDF = (
    b"%PDF-1.4\n"
    b"1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n"
    b"2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n"
    b"3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>endobj\n"
    b"xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n"
    b"0000000058 00000 n \n0000000115 00000 n \n"
    b"trailer<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n"
)

# Real / external source-style showrooms (including previous seeded salons).
SHOWROOMS: list[dict[str, Any]] = [
    {
        "phone": "+994501201101",
        "firstName": "Rəşad",
        "lastName": "Məmmədov",
        "companyName": "BAIC Azərbaycan",
        "taxId": "1403594821",
        "city": "Bakı",
        "address": "Bakı ş., Nərimanov r., Heydər Əliyev pr., 115",
        "website": "https://baic.az",
        "contactPersonName": "Rəşad Məmmədov",
        "notes": "BAIC markasının Azərbaycanda rəsmi nümayəndəliyi. VÖEN və nümayəndəlik sənədi əlavə olunub.",
        "docName": "voen-baic-azerbaijan.pdf",
    },
    {
        "phone": "+994501201102",
        "firstName": "Elvin",
        "lastName": "Hüseynov",
        "companyName": "Berlin Avto",
        "taxId": "1404127832",
        "city": "Bakı",
        "address": "Baki ş., Binəqədi qəs., Heydər Əliyev küç., 38",
        "website": "https://berlinavto.az",
        "contactPersonName": "Elvin Hüseynov",
        "notes": "Kredit, lizinq və barter şərtləri ilə işləyən avtosalon.",
        "docName": "voen-berlin-avto.pdf",
    },
    {
        "phone": "+994501201103",
        "firstName": "Nigar",
        "lastName": "Quliyeva",
        "companyName": "111 Xəzər",
        "taxId": "1002784513",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Babək pr., 11 məhəllə 23/63",
        "website": "",
        "contactPersonName": "Nigar Quliyeva",
        "notes": "16 ildir fəaliyyət göstərən avtosalon.",
        "docName": "voen-111-xezer.pdf",
    },
    {
        "phone": "+994501201104",
        "firstName": "Orxan",
        "lastName": "Əliyev",
        "companyName": "Otokoç Azerbaijan",
        "taxId": "1503891264",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Xocalı pr., 37 (Dəmirçi Plaza)",
        "website": "https://otokoc.az",
        "contactPersonName": "Orxan Əliyev",
        "notes": "Rəsmi servisdən alınmış avtomobillərin satışı.",
        "docName": "voen-otokoc-azerbaijan.pdf",
    },
    {
        "phone": "+994501201105",
        "firstName": "Səbinə",
        "lastName": "İsmayılova",
        "companyName": "Auto Mall",
        "taxId": "1405678901",
        "city": "Bakı",
        "address": "Bakı ş., Badamdar qəs., Maşın bazarı",
        "website": "",
        "contactPersonName": "Səbinə İsmayılova",
        "notes": "Yeni və ikinci əl avtomobil satışı.",
        "docName": "voen-auto-mall.pdf",
    },
    {
        "phone": "+994501201106",
        "firstName": "Kamran",
        "lastName": "Rzayev",
        "companyName": "Okean",
        "taxId": "1402233445",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Babək pr., 21",
        "website": "",
        "contactPersonName": "Kamran Rzayev",
        "notes": "Okean Avto 2011 MMC — daxili kredit şərtləri ilə.",
        "docName": "voen-okean-avto.pdf",
    },
]

IMPORTERS: list[dict[str, Any]] = [
    {
        "phone": "+994551301201",
        "firstName": "Farid",
        "lastName": "Abdullayev",
        "companyName": "Eurocar",
        "taxId": "1409988771",
        "city": "Bakı",
        "address": "Bakı ş., Nəsimi r., Azadlıq pr., 45",
        "website": "https://eurocar.az",
        "contactPersonName": "Farid Abdullayev",
        "notes": "Avropa markaları üzrə sifarişlə idxal.",
        "makes": ["BMW", "Mercedes", "Audi"],
        "docName": "voen-eurocar.pdf",
    },
    {
        "phone": "+994551301202",
        "firstName": "Aysel",
        "lastName": "Nəbiyeva",
        "companyName": "Autonova Car",
        "taxId": "1408765432",
        "city": "Bakı",
        "address": "Yasamal r., İsmayıl bəy Qutqaşınlı küç., Altes Plaza, blok A, mərtəbə 6",
        "website": "",
        "contactPersonName": "Aysel Nəbiyeva",
        "notes": "Sifarişlə avtomobil gətirmə xidməti.",
        "makes": ["Toyota", "Lexus", "Hyundai"],
        "docName": "voen-autonova-car.pdf",
    },
    {
        "phone": "+994551301203",
        "firstName": "Tural",
        "lastName": "Bayramov",
        "companyName": "Seres Azərbaycan",
        "taxId": "1707654321",
        "city": "Bakı",
        "address": "Badamdar qəs., Badamdar şosesi, 1c",
        "website": "https://seres.az",
        "contactPersonName": "Tural Bayramov",
        "notes": "SERES rəsmi distribütoru — Volt Group.",
        "makes": ["Seres"],
        "docName": "voen-seres-azerbaijan.pdf",
    },
    {
        "phone": "+994551301204",
        "firstName": "Ləman",
        "lastName": "Həsənova",
        "companyName": "Kinetic Electro Cars",
        "taxId": "1006543210",
        "city": "Bakı",
        "address": "Bakı ş., Xətai r., Babək pr. 22/20",
        "website": "",
        "contactPersonName": "Ləman Həsənova",
        "notes": "Elektrik və hibrid avtomobillərin sifarişlə çatdırılması.",
        "makes": ["BYD", "Tesla", "Zeekr"],
        "docName": "voen-kinetic-electro.pdf",
    },
    {
        "phone": "+994551301205",
        "firstName": "Vüsal",
        "lastName": "Karimov",
        "companyName": "AzCar Motors",
        "taxId": "1505432109",
        "city": "Bakı",
        "address": "Bakı ş., Nərimanov r., Azadlıq pr., 116",
        "website": "",
        "contactPersonName": "Vüsal Karimov",
        "notes": "VW qrupu markaları üzrə sifariş.",
        "makes": ["Volkswagen", "Skoda", "Seat"],
        "docName": "voen-azcar-motors.pdf",
    },
    {
        "phone": "+994551301206",
        "firstName": "Günel",
        "lastName": "Əhmədova",
        "companyName": "123 Avto",
        "taxId": "1404321098",
        "city": "Bakı",
        "address": "Binəqədi-Novxanı şossesi",
        "website": "",
        "contactPersonName": "Günel Əhmədova",
        "notes": "Koreya və Çin markaları üzrə sifarişlə idxal.",
        "makes": ["Kia", "Hyundai", "Chery"],
        "docName": "voen-123-avto.pdf",
    },
]


def load_db_env() -> dict[str, str]:
    env_path = ROOT / ".env.local"
    values: dict[str, str] = {}
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, val = line.partition("=")
            values[key.strip()] = val.strip().strip('"').strip("'")
    return {
        "host": values.get("DB_HOST") or os.environ.get("DB_HOST", "localhost"),
        "port": values.get("DB_PORT") or os.environ.get("DB_PORT", "5432"),
        "name": values.get("DB_NAME") or os.environ.get("DB_NAME", "carsdb"),
        "user": values.get("DB_USERNAME") or os.environ.get("DB_USERNAME", "cars"),
        "password": values.get("DB_PASSWORD") or os.environ.get("DB_PASSWORD", "cars"),
    }


def run_sql(sql: str) -> None:
    db = load_db_env()
    env = os.environ.copy()
    env["PGPASSWORD"] = db["password"]
    cmd = [
        "psql",
        "-h", db["host"],
        "-p", db["port"],
        "-U", db["user"],
        "-d", db["name"],
        "-v", "ON_ERROR_STOP=1",
        "-c", sql,
    ]
    subprocess.run(cmd, check=True, env=env, capture_output=True, text=True)


def reset_dealers_and_pending_apps() -> None:
    """Remove existing dealers (cascade cars) and pending business applications."""
    run_sql(
        """
        DELETE FROM importer_applications;
        DELETE FROM dealers;
        DELETE FROM otp_codes;
        UPDATE users
        SET role = 'BUYER'
        WHERE role = 'DEALER'
          AND id NOT IN (SELECT user_id FROM dealers WHERE user_id IS NOT NULL);
        """
    )
    print("Reset: deleted all dealers and business applications")


def set_user_name(phone: str, first_name: str, last_name: str) -> None:
    safe_phone = phone.replace("'", "''")
    safe_first = first_name.replace("'", "''")
    safe_last = last_name.replace("'", "''")
    run_sql(
        f"""
        UPDATE users
        SET first_name = '{safe_first}', last_name = '{safe_last}'
        WHERE phone = '{safe_phone}';
        """
    )


def api_json(
    method: str,
    url: str,
    body: dict[str, Any] | None = None,
    token: str | None = None,
) -> Any:
    data = None if body is None else json.dumps(body).encode("utf-8")
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"{method} {url} → {e.code}: {detail}") from e


def put_bytes(url: str, content: bytes, content_type: str, token: str) -> None:
    headers = {"Content-Type": content_type}
    # Local media PUT requires JWT; S3 presigned URLs must NOT send Authorization.
    if "/api/media/local/" in url:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=content, headers=headers, method="PUT")
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            if resp.status not in (200, 201, 204):
                raise RuntimeError(f"PUT {url} → {resp.status}")
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"PUT {url} → {e.code}: {detail}") from e


def login_otp(api: str, phone: str) -> str:
    send = api_json("POST", f"{api}/auth/otp/send", {"phone": phone})
    code = send.get("code") if isinstance(send, dict) else None
    if not code:
        raise RuntimeError(
            "OTP code missing in response. Enable app.otp.expose-code-in-response (dev profile)."
        )
    verified = api_json(
        "POST",
        f"{api}/auth/otp/verify",
        {"phone": phone, "code": code},
    )
    token = verified.get("token") or verified.get("accessToken")
    if not token:
        raise RuntimeError(f"No token after OTP verify: {verified}")
    return token


def upload_bytes(
    api: str,
    token: str,
    *,
    filename: str,
    content: bytes,
    content_type: str,
    media_type: str,
) -> str:
    presign = api_json(
        "POST",
        f"{api}/media/presign",
        {
            "filename": filename,
            "contentType": content_type,
            "mediaType": media_type,
            "fileSize": len(content),
        },
        token=token,
    )
    put_bytes(presign["uploadUrl"], content, content_type, token)
    return presign["publicUrl"]


def upload_application_documents(api: str, token: str, row: dict[str, Any]) -> list[str]:
    """Upload a supporting PDF for admin business-application review (not salon branding)."""
    base = row["docName"].rsplit(".", 1)[0]
    pdf_url = upload_bytes(
        api,
        token,
        filename=row["docName"] if row["docName"].endswith(".pdf") else f"{base}.pdf",
        content=MINI_PDF,
        content_type="application/pdf",
        media_type="DOCUMENT",
    )
    return [pdf_url]


def submit_application(
    api: str,
    token: str,
    *,
    business_type: str,
    row: dict[str, Any],
    documents: list[str],
) -> dict[str, Any]:
    body: dict[str, Any] = {
        "companyName": row["companyName"],
        "taxId": row["taxId"],
        "city": row["city"],
        "address": row.get("address") or None,
        "website": row.get("website") or None,
        "contactPersonName": row["contactPersonName"],
        "notes": row.get("notes") or None,
        "businessType": business_type,
        "makes": row.get("makes") or [],
        "documents": documents,
    }
    return api_json("POST", f"{api}/dealers/me/importer-application", body, token=token)


def seed_one(api: str, row: dict[str, Any], business_type: str) -> dict[str, Any]:
    phone = row["phone"]
    token = login_otp(api, phone)
    set_user_name(phone, row["firstName"], row["lastName"])
    docs = upload_application_documents(api, token, row)
    app = submit_application(
        api,
        token,
        business_type=business_type,
        row=row,
        documents=docs,
    )
    return {
        "phone": phone,
        "applicant": row["contactPersonName"],
        "companyName": row["companyName"],
        "taxId": row["taxId"],
        "city": row["city"],
        "businessType": business_type,
        "applicationId": app.get("id"),
        "status": app.get("status"),
        "documents": docs,
        "makes": row.get("makes") or [],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed business applications for QA")
    parser.add_argument(
        "--api",
        default="http://localhost:8080/api",
        help="API base URL (default: http://localhost:8080/api)",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.35,
        help="Delay between users to avoid OTP rate quirks (seconds)",
    )
    parser.add_argument(
        "--reset-dealers",
        action="store_true",
        help="Delete all existing dealers + pending applications before seeding",
    )
    args = parser.parse_args()
    api = args.api.rstrip("/")

    if args.reset_dealers:
        try:
            reset_dealers_and_pending_apps()
        except subprocess.CalledProcessError as exc:
            print(f"DB reset failed: {exc.stderr or exc}", file=sys.stderr)
            return 1

    results: list[dict[str, Any]] = []
    errors: list[str] = []

    print(f"Seeding against {api}")
    for row in SHOWROOMS:
        try:
            result = seed_one(api, row, "SHOWROOM")
            results.append(result)
            print(
                f"  ✓ SHOWROOM  {result['companyName']}  "
                f"({result['applicant']})  id={result['applicationId']}"
            )
        except Exception as exc:  # noqa: BLE001 — collect all seed failures
            msg = f"SHOWROOM {row['companyName']}: {exc}"
            errors.append(msg)
            print(f"  ✗ {msg}", file=sys.stderr)
        time.sleep(args.delay)

    for row in IMPORTERS:
        try:
            result = seed_one(api, row, "IMPORTER")
            results.append(result)
            print(
                f"  ✓ IMPORTER  {result['companyName']}  "
                f"({result['applicant']})  makes={','.join(result['makes'])}  "
                f"id={result['applicationId']}"
            )
        except Exception as exc:  # noqa: BLE001
            msg = f"IMPORTER {row['companyName']}: {exc}"
            errors.append(msg)
            print(f"  ✗ {msg}", file=sys.stderr)
        time.sleep(args.delay)

    print("\nSummary")
    print(json.dumps({"created": len(results), "failed": len(errors), "apps": results}, indent=2, ensure_ascii=False))
    if errors:
        print("\nFailures:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print(
        "\nNext: open admin → Biznes müraciətləri, approve/reject each. "
        "Approved dealers appear under Avtosalonlar və İdxalçılar."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
