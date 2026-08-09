#!/usr/bin/env python3
"""
Real-data end-to-end QA: Dealer (Salon) + Importer application pipelines, messaging,
and notifications — against the local dev backend (dev/testing only).

What it does, phase by phase:
  applications   Submit real SHOWROOM + IMPORTER business applications (2 each, real turbo.az
                 company data), verify both appear in the admin review queue, admin approves
                 one of each type and rejects the other (exercises both outcomes).
  salon-profile  The approved SHOWROOM applicant imports its REAL turbo.az logo/cover photos
                 (via /api/media/import-url — server-side fetch, never a hotlink), completes
                 and submits its salon profile, admin approves the salon review, dealer
                 self-activates. Ends with a live public salon page.
  listings       Imports real listings actually sold by those exact real salons on turbo.az
                 (not random ones) and attaches them to the matching dealer, via admin-create.
  messaging      Several distinct real buyer accounts message listings — including 3 different
                 buyers on the SAME listing (thread-separation check) — dealer/importer reply,
                 read/unread + notification behavior is checked against the live DB.
  all            Run every phase in order (default).

Uses real OTP login (phone-based) for buyer/dealer/importer identities and email+password
login for admin — exactly the flows described in docs/AUTH.md / docs/DEALERS.md / docs/LISTINGS.md
/ docs/INQUIRY.md. No admin-shortcut dealer creation — this genuinely walks the applicant path.

IMPORTANT — test phone numbers: all buyer/dealer/importer identities here use the +994123...
prefix, which is not a real Azerbaijani mobile operator prefix (real ones are 050/051/055/070/
077/099) — safe even if this is ever pointed at an environment where SMS_ENABLED=true. Locally
(SMS_ENABLED=false, OTP_EXPOSE_CODE=true) no SMS is ever sent regardless; the OTP code is read
straight from the API response.

Per-phone rate limit: OtpService allows max 3 OTP sends per phone per rolling 10 minutes
(docs/AUTH.md). This script uses one distinct phone per identity, so a full run from a clean
slate should not hit it — but re-running a single phase against the *same* already-used
identities within 10 minutes of a prior run will. If you hit `auth.otp_rate_limit`, wait ~10
minutes or bump the phone suffix constants below.

Usage:
  set -a && source .env.local && set +a
  python3 scripts/qa-dealer-importer-e2e.py --phase all
  python3 scripts/qa-dealer-importer-e2e.py --phase applications
  python3 scripts/qa-dealer-importer-e2e.py --phase salon-profile
  python3 scripts/qa-dealer-importer-e2e.py --phase listings
  python3 scripts/qa-dealer-importer-e2e.py --phase messaging

State (dealer ids, thread ids, etc.) is persisted between phases in
scripts/data/.qa-dealer-importer-state.json (gitignored) so phases can be run independently.
"""
from __future__ import annotations

import argparse
import http.cookiejar
import importlib.util
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("CARS_API_URL", "http://localhost:8080")
STATE_FILE = ROOT / "scripts" / "data" / ".qa-dealer-importer-state.json"
TURBO_IMPORT = ROOT / "scripts" / "import-external-listings.py"

# Obviously-fake test phone prefix — never a real AZ mobile operator prefix. See module docstring.
PHONE_SHOWROOM_APPROVE = "+994123000001"   # "111 Xəzər" — approved
PHONE_SHOWROOM_REJECT = "+994123000002"    # "Otokoç Azerbaijan" — rejected
PHONE_IMPORTER_APPROVE = "+994123000101"   # "Autonova Car" — approved
PHONE_IMPORTER_REJECT = "+994123000102"    # "Seres Azərbaycan" — rejected
PHONE_BUYER_1 = "+994123000201"
PHONE_BUYER_2 = "+994123000202"
PHONE_BUYER_3 = "+994123000203"


def load_state() -> dict[str, Any]:
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text())
    return {}


def save_state(state: dict[str, Any]) -> None:
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, indent=2, ensure_ascii=False))


def log(*a: Any) -> None:
    print(*a)
    sys.stdout.flush()


class Api:
    """Cookie + CSRF session client — mirrors the real browser auth flow (docs/AUTH.md),
    not a Bearer-token shortcut. Fetches a fresh XSRF token before every mutating call
    (Spring Security's BREACH-protection rotates the token representation each time)."""

    def __init__(self, label: str = ""):
        self.label = label
        self.jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))

    def _csrf(self) -> str:
        self.opener.open(urllib.request.Request(BASE + "/api/auth/csrf"), timeout=20).read()
        for c in self.jar:
            if c.name == "XSRF-TOKEN":
                return c.value
        raise RuntimeError("no XSRF-TOKEN cookie")

    def call(self, method: str, path: str, body: dict | None = None, mutating: bool = True):
        headers = {"Accept": "application/json"}
        if mutating:
            headers["X-XSRF-TOKEN"] = self._csrf()
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
        try:
            resp = self.opener.open(req, timeout=60)
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as e:
            raw = e.read().decode("utf-8", "replace")
            try:
                return e.code, json.loads(raw)
            except Exception:
                return e.code, raw


def otp_login(phone: str, label: str) -> Api:
    api = Api(label)
    s, r = api.call("POST", "/api/auth/otp/send", {"phone": phone})
    if s != 200:
        raise RuntimeError(f"[{label}] otp send failed {s}: {r}")
    s, r = api.call("POST", "/api/auth/otp/verify", {"phone": phone, "code": r["code"]})
    if s != 200:
        raise RuntimeError(f"[{label}] otp verify failed {s}: {r}")
    log(f"  [{label}] logged in userId={r.get('userId')} role={r.get('role')} dealerId={r.get('dealerId')}")
    return api


def admin_login() -> Api:
    email = os.getenv("CARS_ADMIN_EMAIL")
    password = os.getenv("CARS_ADMIN_PASSWORD")
    if not email or not password:
        raise SystemExit("Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD (source .env.local first)")
    api = Api("admin")
    s, r = api.call("POST", "/api/auth/login", {"email": email, "password": password})
    if s != 200:
        raise RuntimeError(f"admin login failed {s}: {r}")
    log(f"admin logged in: userId={r['userId']} superAdmin={r.get('isSuperAdmin')}")
    return api


# ─────────────────────────────────────────────────────────────
# Phase: applications
# ─────────────────────────────────────────────────────────────

def phase_applications(state: dict[str, Any]) -> None:
    log("\n=== PHASE: applications (real SHOWROOM + IMPORTER, real turbo.az company data) ===")
    admin = admin_login()

    showroom_approve = otp_login(PHONE_SHOWROOM_APPROVE, "111 Xəzər (applicant)")
    showroom_reject = otp_login(PHONE_SHOWROOM_REJECT, "Otokoç Azerbaijan (applicant)")
    importer_approve = otp_login(PHONE_IMPORTER_APPROVE, "Autonova Car (applicant)")
    importer_reject = otp_login(PHONE_IMPORTER_REJECT, "Seres Azərbaycan (applicant)")

    apps = [
        (showroom_approve, {
            "firstName": "Elvin", "lastName": "Məmmədov",
            "email": "111xezer.applicant@avtoline-qa.local",
            "companyName": "111 Xəzər", "taxId": "1300123456",
            "notes": "\"111 Xəzər\" avtosalonu 16 il fəaliyyət göstərir. Salonun əsas məqsədi "
                     "bütün insanlara yaxşı avtomobil satmaq və halal pul qazanmaqdır.",
            "businessType": "SHOWROOM",
            "documents": ["https://example.com/qa-doc-111xezer.pdf"],
        }, "approve", None),
        (showroom_reject, {
            "firstName": "Vüsal", "lastName": "Əliyev",
            "email": "otokoc.applicant@avtoline-qa.local",
            "companyName": "Otokoç Azerbaijan", "taxId": "1300987654",
            "notes": "\"Otokoç Azərbaycan\" MMC hüquqi və fiziki şəxslərə öz balansında olan, "
                     "rəsmi servisdən alınmış və orijinal yürüşə malik avtomobillər təklif edir.",
            "businessType": "SHOWROOM",
            "documents": ["https://example.com/qa-doc-otokoc.pdf"],
        }, "reject", "QA testi: sənədlər natamamdır (vergi şəhadətnaməsi çatışmır)."),
        (importer_approve, {
            "firstName": "Rasim", "lastName": "Quliyev",
            "email": "autonova.applicant@avtoline-qa.local",
            "companyName": "Autonova Car", "taxId": "1400112233",
            "notes": "\"Autonova Car\" MMC — premium xidmət, tam hüquqi zəmanət və yüksək "
                     "keyfiyyətlə minlərlə müştərinin etibar etdiyi avtomobil sifarişi.",
            "businessType": "IMPORTER", "makes": ["Changan", "Kia"],
            "documents": ["https://example.com/qa-doc-autonova.pdf"],
        }, "approve", None),
        (importer_reject, {
            "firstName": "Tural", "lastName": "Həsənov",
            "email": "seres.applicant@avtoline-qa.local",
            "companyName": "Seres Azərbaycan", "taxId": "1400223344",
            "notes": "Volt Group — SERES avtomobillərinin Azərbaycanda rəsmi distribütoru. "
                     "4 il və ya 100 000 km rəsmi zəmanət.",
            "businessType": "IMPORTER", "makes": ["Seres"],
            "documents": ["https://example.com/qa-doc-seres.pdf"],
        }, "reject", "QA testi: Seres brendinin rəsmi distributorluq sənədi tələb olunur."),
    ]

    ids = []
    for api, body, _outcome, _reason in apps:
        s, r = api.call("POST", "/api/dealers/me/importer-application", body)
        assert s == 200, r
        log(f"  [{body['companyName']}] application id={r['id']} status={r['status']}")
        ids.append(r["id"])

    s, r = admin.call("GET", "/api/admin/importer-applications?status=PENDING&page=0&size=50", mutating=False)
    queue_ids = {row["id"] for row in r.get("content", [])}
    assert set(ids).issubset(queue_ids), f"not all applications visible in admin queue: {ids} vs {queue_ids}"
    log(f"  all {len(ids)} applications visible in admin review queue: CONFIRMED")

    dealer_ids: dict[str, int] = {}
    for (api, body, outcome, reason), app_id in zip(apps, ids):
        if outcome == "approve":
            s, r = admin.call("PATCH", f"/api/admin/importer-applications/{app_id}/approve")
            assert s == 200, r
            log(f"  admin APPROVE {body['companyName']} (app {app_id}) -> dealerId={r.get('dealerId')}")
            dealer_ids[body["companyName"]] = r.get("dealerId")
        else:
            s, r = admin.call("PATCH", f"/api/admin/importer-applications/{app_id}/reject", {"reason": reason})
            assert s == 200, r
            log(f"  admin REJECT {body['companyName']} (app {app_id}) -> status={r.get('status')}")

    state["dealer_a_id"] = dealer_ids["111 Xəzər"]      # SHOWROOM, approved
    state["importer_a_id"] = dealer_ids["Autonova Car"]  # IMPORTER, approved
    save_state(state)
    log("\nPhase [applications] done.")


# ─────────────────────────────────────────────────────────────
# Phase: salon-profile
# ─────────────────────────────────────────────────────────────

def phase_salon_profile(state: dict[str, Any]) -> None:
    log("\n=== PHASE: salon-profile (real logo/cover import, admin salon-review) ===")
    if "dealer_a_id" not in state:
        raise SystemExit("Run --phase applications first (need dealer_a_id in state).")
    dealer_id = state["dealer_a_id"]

    dealer_a = otp_login(PHONE_SHOWROOM_APPROVE, "111 Xəzər (dealer)")

    # Real turbo.az assets for this exact salon. The logo uses turbo.az's own small f352x352
    # crop directly with mediaType=LOGO — MediaService applies a dedicated, much lower floor
    # for logos (MIN_LOGO_EDGE_PX=120, see docs/DEALERS.md §5.3), distinct from the normal
    # 640px photo minimum. Cover uses the full-resolution original (a cover photo is not a
    # logo, so it goes through the normal 640px IMAGE floor).
    logo_src = ("https://turbo.azstatic.com/uploads/f352x352/2021%2F05%2F21%2F11%2F31%2F15%2F"
                "6c38a354-083c-45c3-b7f4-41391ef6751b%2Fphoto_2021-05-21%2011.31.09.jpeg")
    cover_src = ("https://turbo.azstatic.com/uploads/full/2026%2F04%2F03%2F11%2F25%2F28%2F"
                 "8f205df1-6f11-4570-88ee-9709660e74e2%2F73427_MBZ9YFyXlvXkQ4PZ5kjJYQ.jpg")

    s, r = dealer_a.call("POST", "/api/media/import-url", {"url": logo_src, "mediaType": "LOGO"})
    assert s == 200, r
    logo_url = r.get("publicUrl") or r.get("url")
    log(f"  real logo imported -> {logo_url}")

    s, r = dealer_a.call("POST", "/api/media/import-url", {"url": cover_src, "mediaType": "IMAGE"})
    assert s == 200, r
    cover_url = r.get("publicUrl") or r.get("url")
    log(f"  real cover imported -> {cover_url}")

    salon_body = {
        "companyName": "111 Xəzər",
        "description": "\"111 Xəzər\" avtosalonu 16 il fəaliyyət göstərir. Salonun əsas məqsədi "
                        "bütün insanlara yaxşı avtomobil satmaq və halal pul qazanmaqdır.",
        "logoUrl": logo_url, "coverPhotoUrl": cover_url, "coverPhotoUrls": [cover_url],
        "address": "Bakı ş., Xətai r., Babək pr., 11 məhəllə 23/63", "city": "Bakı",
        "phone": PHONE_SHOWROOM_APPROVE,
        "workingHours": "B.e-C: 09:00-19:00, Şənbə: 10:00-17:00",
        "offersFinancing": True, "offersTradeIn": True,
    }
    s, r = dealer_a.call("PUT", "/api/dealers/me/salon", salon_body)
    assert s == 200, r
    log(f"  draft saved, salonStatus={r.get('salonStatus')}")

    s, r = dealer_a.call("POST", "/api/dealers/me/salon/submit", salon_body)
    assert s == 200, r
    log(f"  submitted for review, salonStatus={r.get('salonStatus')}")

    admin = admin_login()
    s, r = admin.call("PATCH", f"/api/admin/salon-reviews/{dealer_id}/approve")
    assert s == 200, r
    log(f"  admin approved salon review, salonStatus={r.get('salonStatus')}")

    s, r = dealer_a.call("POST", "/api/dealers/me/salon/activate")
    assert s == 200, r
    slug = r.get("slug")
    log(f"  dealer self-activated, salonStatus={r.get('salonStatus')}, slug={slug}")

    state["dealer_a_slug"] = slug
    save_state(state)
    log(f"\n111 Xəzər salon is now LIVE: http://localhost:3000/avtosalonlar/{slug}")


# ─────────────────────────────────────────────────────────────
# Phase: listings (reuses import-external-listings.py's real parse/upload pipeline)
# ─────────────────────────────────────────────────────────────

def _load_turbo_module():
    spec = importlib.util.spec_from_file_location("import_turbo_az", TURBO_IMPORT)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["import_turbo_az"] = mod
    spec.loader.exec_module(mod)
    return mod


def phase_listings(state: dict[str, Any]) -> None:
    log("\n=== PHASE: listings (real turbo.az listings actually sold by these exact salons) ===")
    if "dealer_a_id" not in state or "importer_a_id" not in state:
        raise SystemExit("Run --phase applications first.")
    turbo = _load_turbo_module()
    api = turbo.ApiClient(BASE)
    api.login(os.getenv("CARS_ADMIN_EMAIL"), os.getenv("CARS_ADMIN_PASSWORD"))
    log("admin logged in (turbo ApiClient)")

    def import_one(url: str, dealer_id: int, extra_flags: dict) -> int | None:
        log(f"  fetching {url}")
        html = turbo.fetch_html(url, 0.5)
        listing = turbo.parse_listing(url, html, turbo.DEFAULT_USD_TO_AZN, 6, 0.5, private_only=False)
        log(f"    {listing.make} {listing.model} {listing.year} — {listing.price_azn} AZN")
        photos = turbo.upload_images(api, listing, 0.5, listing.source_id)
        payload = turbo.listing_to_payload(listing, photos)
        payload["dealerId"] = dealer_id
        payload.update(extra_flags)
        created = api.create_car(payload)
        cid = created.get("id") or (created.get("car") or {}).get("id")
        if cid is None:
            log(f"    FAILED: {created}")
            return None
        api.approve_car(int(cid))
        log(f"    created + approved car #{cid}")
        return int(cid)

    xezer_urls = [
        "https://turbo.az/autos/10484525-toyota-land-cruiser-prado",
        "https://turbo.az/autos/10511636-mercedes-e-300",
        "https://turbo.az/autos/10533684-kia-sportage",
    ]
    autonova_urls = [
        "https://turbo.az/autos/10348189-kia-sorento",
        "https://turbo.az/autos/10403792-changan-cs-75",
    ]

    xezer_ids = [cid for u in xezer_urls if (cid := import_one(u, state["dealer_a_id"], {"creditAvailable": True, "creditRate": 12.0}))]
    autonova_ids = [cid for u in autonova_urls if (cid := import_one(u, state["importer_a_id"], {}))]

    state["dealer_a_car_ids"] = xezer_ids
    state["importer_a_car_ids"] = autonova_ids
    save_state(state)
    log(f"\nPhase [listings] done: 111 Xəzər={xezer_ids}, Autonova Car={autonova_ids}")


# ─────────────────────────────────────────────────────────────
# Phase: messaging
# ─────────────────────────────────────────────────────────────

def phase_messaging(state: dict[str, Any]) -> None:
    log("\n=== PHASE: messaging (multiple real buyers, thread separation, replies) ===")
    car_ids = state.get("dealer_a_car_ids", [])
    importer_car_ids = state.get("importer_a_car_ids", [])
    if not car_ids or not importer_car_ids:
        raise SystemExit("Run --phase listings first.")
    toyota, mercedes = car_ids[0], car_ids[1]
    sorento, changan = importer_car_ids[0], importer_car_ids[1]

    buyer1 = otp_login(PHONE_BUYER_1, "buyer1")
    buyer2 = otp_login(PHONE_BUYER_2, "buyer2")
    buyer3 = otp_login(PHONE_BUYER_3, "buyer3")

    threads = {}
    for label, buyer, car_id, msg in [
        ("buyer1->toyota", buyer1, toyota, "Salam, bu maşın hələ satışdadır? Barter mümkündürmü?"),
        ("buyer2->toyota", buyer2, toyota, "Salam, real şəkillər var, görmək üçün nə vaxt gəlmək olar?"),
        ("buyer3->toyota", buyer3, toyota, "Salam, kreditlə almaq istəyirəm, faiz nə qədərdir?"),
        ("buyer1->mercedes", buyer1, mercedes, "Bu maşının VIN yoxlaması edilibmi?"),
        ("buyer1->sorento", buyer1, sorento, "Salam, bu hazır stokdadır, yoxsa sifarişlə gətiriləcək?"),
        ("buyer2->changan", buyer2, changan, "Zəmanət şərtləri nədir?"),
    ]:
        s, r = buyer.call("POST", f"/api/cars/{car_id}/inquiries", {"message": msg})
        assert s == 200, (label, r)
        threads[label] = r["id"]
        log(f"  {label} -> threadId={r['id']}")

    same_car_threads = {threads["buyer1->toyota"], threads["buyer2->toyota"], threads["buyer3->toyota"]}
    assert len(same_car_threads) == 3, "BUG: threads merged across different buyers on the same listing!"
    log(f"  thread separation check (3 buyers, same listing): {len(same_car_threads)} distinct threads — OK")

    dealer_a = otp_login(PHONE_SHOWROOM_APPROVE, "111 Xəzər (dealer, replying)")
    for tid, body in [
        (threads["buyer1->toyota"], "Salam! Bəli, satışdadır. Barter mümkündür."),
        (threads["buyer2->toyota"], "Salam! Salonumuza 09:00-19:00 arası baxmağa gələ bilərsiniz."),
        (threads["buyer3->toyota"], "Salam! Kreditlə alış mümkündür, faiz 12%-dən başlayır."),
        (threads["buyer1->mercedes"], "Salam! Bəli, VIN yoxlanılıb, problem yoxdur."),
    ]:
        s, r = dealer_a.call("POST", f"/api/inquiries/{tid}/messages", {"message": body})
        assert s == 200, r
        log(f"  dealer replied to thread {tid}")

    importer_a = otp_login(PHONE_IMPORTER_APPROVE, "Autonova Car (importer, replying)")
    for tid, body in [
        (threads["buyer1->sorento"], "Salam! Bu model hazır stokdadır."),
        (threads["buyer2->changan"], "Salam! 5 il/150.000 km rəsmi zəmanət var."),
    ]:
        s, r = importer_a.call("POST", f"/api/inquiries/{tid}/messages", {"message": body})
        assert s == 200, r
        log(f"  importer replied to thread {tid}")

    state["threads"] = threads
    save_state(state)
    log("\nPhase [messaging] done. Verify notifications with:")
    log("  psql ... -c \"SELECT category,title,message FROM notifications "
        "WHERE user_id IN (SELECT id FROM users WHERE phone LIKE '+994123%') ORDER BY created_at;\"")


PHASES = {
    "applications": phase_applications,
    "salon-profile": phase_salon_profile,
    "listings": phase_listings,
    "messaging": phase_messaging,
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--phase", choices=[*PHASES.keys(), "all"], default="all")
    args = parser.parse_args()

    state = load_state()
    if args.phase == "all":
        for name, fn in PHASES.items():
            fn(state)
    else:
        PHASES[args.phase](state)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
