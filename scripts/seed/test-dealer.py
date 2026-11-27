#!/usr/bin/env python3
"""
Seed one fully active TEST dealer (salon) for manual checks of the dealer features
(analytics, market price, drafts, inquiries pipeline, reply templates, team, salon SEO pages).

    python3 scripts/seed/test-dealer.py --container cars-demo-dealer-postgres \
        --uploads .e2e-stack/uploads --media-base http://localhost:28080/media/files

    --print-sql      print the SQL instead of running it (review before touching a real DB)

Photos: scripts/seed/test-dealer-photos/ (one real car per set, Wikimedia Commons, free licenses —
ATTRIBUTION.md there), copied into --uploads. Each listing's year and colour follow the car in its
photos (test-dealer-photos.json). Before 2026-11-26 they were downloaded from the dev S3 bucket, which
now answers 403 — the seed failed on the first photo (and --remote-media pointed at those dead URLs).

Idempotent: everything tied to the seed phone numbers (+99450000010x / 11x) is deleted and
created again — except the accounts themselves, which are kept and reset (so their sessions stay
valid). Touches nothing else. Never run against prod.

Accounts (OTP sign-in; the e2e stand fills the code in by itself):
    +994 50 000 01 01  owner   — "Avtoline Test Motors" (live salon)
    +994 50 000 01 02  manager
    +994 50 000 01 03  staff
    +994 50 000 01 04  invited as manager, not yet answered (sees /devet)
    +994 50 000 01 05  owner of "Bazar Test Avto" — the market comparables
    +994 50 000 01 11…18 buyers (favorites, inquiries)
"""
import argparse
import json
import os
import random
import subprocess
import sys
import shutil
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO_DIR = os.path.join(HERE, "test-dealer-photos")
# photo set → {"color": catalog colour of that car, "photos": [{"file", "width", "height"}]}
PHOTOS = json.load(open(os.path.join(HERE, "test-dealer-photos.json")))

OWNER, MANAGER, STAFF, INVITEE, MARKET = (f"+9945000001{n:02d}" for n in (1, 2, 3, 4, 5))
UNREGISTERED_PHONE = "+994500000106"
BUYERS = [f"+9945000001{n}" for n in range(11, 19)]
ALL_PHONES = [OWNER, MANAGER, STAFF, INVITEE, MARKET, *BUYERS]

SPEC = {  # make|model → body, fuel, transmission, engine cc, hp, drivetrain, color
    "Kia|Sorento": ("Offroader / SUV, 5 qapı", "DIESEL", "AUTOMATIC", 2200, 199, "Tam", "Qara"),
    "Kia|Optima": ("Sedan", "GASOLINE", "AUTOMATIC", 2400, 185, "Ön", "Ağ"),
    "Kia|Rio": ("Sedan", "GASOLINE", "AUTOMATIC", 1600, 123, "Ön", "Gümüşü"),
    "Hyundai|Santa Fe": ("Offroader / SUV, 5 qapı", "GASOLINE", "AUTOMATIC", 2400, 185, "Tam", "Boz"),
    "Hyundai|Sonata": ("Sedan", "GASOLINE", "AUTOMATIC", 2500, 191, "Ön", "Ağ"),
    "Hyundai|Elantra": ("Sedan", "GASOLINE", "AUTOMATIC", 1800, 147, "Ön", "Qırmızı"),
    "Hyundai|Tucson": ("Offroader / SUV, 5 qapı", "GASOLINE", "AUTOMATIC", 2000, 156, "Ön", "Mavi"),
    "Toyota|Camry": ("Sedan", "GASOLINE", "AUTOMATIC", 2500, 203, "Ön", "Qara"),
    "Toyota|Highlander": ("Offroader / SUV, 5 qapı", "HYBRID", "AUTOMATIC", 2500, 243, "Tam", "Ağ"),
    "Toyota|Corolla": ("Sedan", "GASOLINE", "AUTOMATIC", 1600, 132, "Ön", "Gümüşü"),
    "Toyota|RAV4": ("Offroader / SUV, 5 qapı", "HYBRID", "AUTOMATIC", 2500, 219, "Tam", "Yaşıl"),
    "BMW|528": ("Sedan", "GASOLINE", "AUTOMATIC", 2000, 245, "Arxa", "Qara"),
    "BMW|X5": ("Offroader / SUV, 5 qapı", "DIESEL", "AUTOMATIC", 3000, 249, "Tam", "Ağ"),
    "Mercedes|E 300": ("Sedan", "GASOLINE", "AUTOMATIC", 2000, 245, "Arxa", "Ağ"),
    "Lexus|ES 300h": ("Sedan", "HYBRID", "AUTOMATIC", 2500, 215, "Ön", "Qara"),
    "Chevrolet|Malibu": ("Sedan", "GASOLINE", "AUTOMATIC", 1500, 163, "Ön", "Göy"),
    "Nissan|X-Trail": ("Offroader / SUV, 5 qapı", "GASOLINE", "AUTOMATIC", 2500, 171, "Tam", "Qəhvəyi"),
}

# The test salon's stock: key, make, model, year, price USD, mileage, status, days ago, creator,
# photo set. Prices sit against the market dealer's comparables so every position shows up.
DEALER_STOCK = [
    ("sorento20", "Kia", "Sorento", 2020, 25900, 64000, "ACTIVE", 41, "owner", "Kia|Sorento|2020"),    # below market
    ("sorento21", "Kia", "Sorento", 2021, 30500, 38000, "ACTIVE", 33, "manager", "Kia|Sorento|2021"),  # at market
    ("optima", "Kia", "Optima", 2011, 10500, 168000, "ACTIVE", 52, "staff", "Kia|Optima|2011"),       # too few comparables
    ("santafe", "Hyundai", "Santa Fe", 2019, 27900, 72000, "ACTIVE", 27, "owner", "Hyundai|Santa Fe|2019"),  # above
    ("sonata", "Hyundai", "Sonata", 2020, 21500, 54000, "ACTIVE", 18, "manager", "Hyundai|Sonata|2020"),
    ("camry", "Toyota", "Camry", 2019, 22500, 81000, "ACTIVE", 45, "owner", "Toyota|Camry|2019"),      # at market
    ("highlander", "Toyota", "Highlander", 2022, 46000, 23000, "ACTIVE", 9, "staff", "Toyota|Highlander|2022"),
    ("bmw528", "BMW", "528", 2014, 14900, 139000, "ACTIVE", 58, "owner", "BMW|528|2014"),               # below
    ("x5", "BMW", "X5", 2018, 42000, 88000, "ACTIVE", 24, "manager", "BMW|X5|2018"),
    ("e300", "Mercedes", "E 300", 2017, 31000, 97000, "ACTIVE", 36, "owner", "Mercedes|E 300|2017"),   # above
    ("es300h", "Lexus", "ES 300h", 2020, 32000, 61000, "ACTIVE", 14, "owner", "Lexus|ES 300h|2020"),
    ("malibu", "Chevrolet", "Malibu", 2017, 14800, 86000, "PENDING_REVIEW", 1, "staff", "Chevrolet|Malibu|2017"),
    ("xtrail", "Nissan", "X-Trail", 2018, 19900, 74000, "REJECTED", 4, "staff", "Nissan|X-Trail|2018"),
    ("elantra", "Hyundai", "Elantra", 2013, 9300, 151000, "SOLD", 50, "manager", "Hyundai|Elantra|2013"),
    ("corolla", "Toyota", "Corolla", 2017, 13900, 112000, "EXPIRED", 44, "owner", "Toyota|Corolla|2017"),
    # bulk-import drafts — no photos yet; the Tucson is 55 days old (deleted at 60, warned at 53)
    ("rio", "Kia", "Rio", 2023, 15500, 12000, "DRAFT", 2, "manager", None),
    ("tucson", "Hyundai", "Tucson", 2022, 24900, 31000, "DRAFT", 55, "owner", None),
    ("rav4", "Toyota", "RAV4", 2021, 29900, 47000, "DRAFT", 2, "manager", None),
]

# Another live salon's stock — the comparables behind the market price (≥ 5 per bucket).
MARKET_STOCK = [
    *[("Kia", "Sorento", y, p, "Kia|Sorento|" + str(y)) for y, p in
      [(2020, 28000), (2020, 29000), (2021, 29500), (2021, 30000), (2020, 31000), (2021, 32000)]],
    *[("Hyundai", "Santa Fe", 2019, p, "Hyundai|Santa Fe|2019") for p in (22500, 23000, 24000, 24500, 25000)],
    *[("Toyota", "Camry", 2019, p, "Toyota|Camry|2019") for p in (21000, 22000, 22500, 23000, 23500)],
    *[("BMW", "528", y, p, f"BMW|528|{y}") for y, p in
      [(2013, 16500), (2014, 17000), (2015, 17500), (2014, 18000), (2015, 18500)]],
    *[("Mercedes", "E 300", 2017, p, "Mercedes|E 300|2017") for p in (25000, 26000, 26500, 27000, 28000)],
]

EXTRAS = "Yüngül lehimli disklər,ABS,Yağış sensoru,Mərkəzi qapanma,Park radarı,Kondisioner,Arxa görüntü kamerası"


def q(value):
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def slugify(text):
    import re
    import unicodedata
    t = text.lower()
    for a, b in (("ə", "e"), ("ö", "o"), ("ü", "u"), ("ğ", "g"), ("ş", "sh"), ("ç", "ch"), ("ı", "i")):
        t = t.replace(a, b)
    t = unicodedata.normalize("NFD", t)
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", t)).strip("-")


def photo_urls(args, photo_set):
    """Copies the set's photos into the stand's media dir (once) and returns their public URLs."""
    out = []
    for photo in PHOTOS[photo_set]["photos"]:
        rel = "seed-test-dealer/" + photo["file"].replace("/", "-")
        dest = os.path.join(args.uploads, rel)
        if not os.path.exists(dest):
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.copyfile(os.path.join(PHOTO_DIR, photo["file"]), dest + ".part")
            os.replace(dest + ".part", dest)
        out.append(args.media_base.rstrip("/") + "/" + rel)
    return out


def build_sql(args):
    rnd = random.Random(20261105)
    today = date.today()
    s = []
    w = s.append
    w("DO $seed$")
    w("DECLARE")
    w("  v_owner BIGINT; v_manager BIGINT; v_staff BIGINT; v_invitee BIGINT; v_market_owner BIGINT;")
    w("  v_dealer BIGINT; v_market BIGINT; v_car BIGINT; v_inq BIGINT; v_inv BIGINT;")
    w("  v_buyers BIGINT[] := '{}'; v_cars JSONB := '{}'::jsonb;")
    w("BEGIN")
    phones = ", ".join(q(p) for p in ALL_PHONES)
    # ── clean the previous run (only rows tied to the seed accounts) ───────────────────────
    w(f"""  CREATE TEMP TABLE seed_users ON COMMIT DROP AS SELECT id FROM users WHERE phone IN ({phones});
  CREATE TEMP TABLE seed_cars ON COMMIT DROP AS SELECT id FROM cars
    WHERE owner_id IN (SELECT id FROM seed_users)
       OR dealer_id IN (SELECT id FROM dealers WHERE user_id IN (SELECT id FROM seed_users));
  DELETE FROM inquiry_messages WHERE inquiry_id IN (SELECT id FROM inquiries
    WHERE car_id IN (SELECT id FROM seed_cars) OR buyer_id IN (SELECT id FROM seed_users));
  DELETE FROM inquiries WHERE car_id IN (SELECT id FROM seed_cars) OR buyer_id IN (SELECT id FROM seed_users);
  DELETE FROM favorites WHERE car_id IN (SELECT id FROM seed_cars) OR user_id IN (SELECT id FROM seed_users);
  DELETE FROM car_media WHERE car_id IN (SELECT id FROM seed_cars);
  DELETE FROM cars WHERE id IN (SELECT id FROM seed_cars);
  DELETE FROM dealer_invitations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id IN (SELECT id FROM seed_users))
     OR phone IN ({phones}, {q(UNREGISTERED_PHONE)});
  DELETE FROM dealer_operators WHERE user_id IN (SELECT id FROM seed_users)
     OR dealer_id IN (SELECT id FROM dealers WHERE user_id IN (SELECT id FROM seed_users));
  DELETE FROM notifications WHERE user_id IN (SELECT id FROM seed_users);
  DELETE FROM notification_preferences WHERE user_id IN (SELECT id FROM seed_users);
  DELETE FROM dealers WHERE user_id IN (SELECT id FROM seed_users);""")
    # The seed accounts themselves are kept (matched by phone, fields reset below): their sessions
    # stay valid across re-seeds, so a test suite re-run does not need new OTP codes — the backend
    # allows 3 per number per 10 minutes.

    def user(var, phone, first, last, role):
        w(f"  SELECT id INTO {var} FROM users WHERE phone = {q(phone)} ORDER BY id LIMIT 1;")
        w(f"  IF {var} IS NULL THEN")
        w(f"    INSERT INTO users (first_name, last_name, email, password, phone, role, enabled, phone_verified, created_at, updated_at)"
          f" VALUES ({q(first)}, {q(last)}, {q('seed-' + phone.lstrip('+') + '@avtoline.test')}, '', {q(phone)}, {q(role)},"
          f" TRUE, TRUE, now() - interval '120 days', now()) RETURNING id INTO {var};")
        w(f"  ELSE")
        w(f"    UPDATE users SET first_name = {q(first)}, last_name = {q(last)}, role = {q(role)}, enabled = TRUE,"
          f" disabled = FALSE, updated_at = now() WHERE id = {var};")
        w(f"  END IF;")

    user("v_owner", OWNER, "Rauf", "Test (sahib)", "DEALER")
    user("v_manager", MANAGER, "Leyla", "Test (menecer)", "DEALER")
    user("v_staff", STAFF, "Murad", "Test (satıcı)", "DEALER")
    user("v_invitee", INVITEE, "Nigar", "Test (dəvətli)", "BUYER")
    user("v_market_owner", MARKET, "Bazar", "Test", "DEALER")
    buyer_names = [("Elvin", "Məmmədov"), ("Aysel", "Hüseynova"), ("Tural", "Əliyev"), ("Günel", "Qasımova"),
                   ("Orxan", "İsmayılov"), ("Səbinə", "Quliyeva"), ("Kamran", "Rzayev"), ("Lalə", "Nəbiyeva")]
    for i, (phone, (fn, ln)) in enumerate(zip(BUYERS, buyer_names)):
        user("v_car", phone, fn, ln, "BUYER")
        w("  v_buyers := v_buyers || v_car;")

    cover = photo_urls(args, "Mercedes|C 300|2019") + photo_urls(args, "BMW|528|2015")[:1]
    w(f"""  INSERT INTO dealers (company_name, description, tagline, website, address, addresses, city, country, phone, whatsapp,
      working_hours, offers_financing, offers_trade_in, offers_warranty, offers_test_drive, slug, tier, verified, verified_at,
      salon_status, business_type, operates_salon, cover_photo_url, cover_photo_urls, email, user_id, created_at, updated_at)
    VALUES ('Avtoline Test Motors',
      'Test salonu: yoxlama üçün bütün diler funksiyaları dolu məlumatla. Kredit, trade-in, zəmanət və test sürüşü.',
      'Yoxlanılmış avtomobillər, şəffaf qiymət', 'https://example.com',
      'Bakı, Nərimanov r., Atatürk pr. 25', '["Bakı, Nərimanov r., Atatürk pr. 25", "Bakı, Xətai r., Babək pr. 12"]'::jsonb,
      'Bakı', 'AZ', {q(OWNER)}, {q(OWNER)},
      'B.e.–Şənbə 09:00–19:00, Bazar 10:00–16:00', TRUE, TRUE, TRUE, TRUE,
      'avtoline-test-motors', 'TIER_1', TRUE, now() - interval '100 days',
      'ACTIVE', 'SHOWROOM', TRUE, {q(cover[0])}, {q(json.dumps(cover))}::jsonb, 'salon@avtoline.test', v_owner,
      now() - interval '110 days', now())
    RETURNING id INTO v_dealer;""")
    w(f"""  INSERT INTO dealers (company_name, description, address, addresses, city, country, phone, slug, tier, verified,
      salon_status, business_type, operates_salon, user_id, created_at, updated_at)
    VALUES ('Bazar Test Avto', 'Bazar qiymətini göstərmək üçün müqayisə elanları.', 'Bakı, Yasamal r.', '["Bakı, Yasamal r."]'::jsonb,
      'Bakı', 'AZ', {q(MARKET)}, 'bazar-test-avto', 'TIER_1', TRUE, 'ACTIVE', 'SHOWROOM', TRUE, v_market_owner,
      now() - interval '200 days', now())
    RETURNING id INTO v_market;""")

    # ── team ─────────────────────────────────────────────────────────────────────────────
    w("""  INSERT INTO dealer_operators (dealer_id, user_id, role, status, invited_by, created_at)
    VALUES (v_dealer, v_manager, 'MANAGER', 'ACTIVE', v_owner, now() - interval '60 days'),
           (v_dealer, v_staff, 'STAFF', 'ACTIVE', v_owner, now() - interval '40 days');""")
    w(f"""  INSERT INTO dealer_invitations (dealer_id, phone, role, status, invited_by, sms_sent, expires_at, created_at)
    VALUES (v_dealer, {q(INVITEE)}, 'MANAGER', 'PENDING', v_owner, FALSE, now() + interval '5 days', now() - interval '2 days')
    RETURNING id INTO v_inv;
  INSERT INTO dealer_invitations (dealer_id, phone, role, status, invited_by, sms_sent, expires_at, created_at)
    VALUES (v_dealer, {q(UNREGISTERED_PHONE)}, 'STAFF', 'PENDING', v_owner, TRUE, now() + interval '6 days', now() - interval '1 day');""")
    w("""  INSERT INTO notifications (user_id, type, category, title, message, link, metadata, read, created_at)
    VALUES (v_invitee, 'INFO', 'TEAM_INVITATION', 'Komandaya dəvət', '"Avtoline Test Motors" sizi komandasına dəvət edir.',
      '/devet', jsonb_build_object('invitationId', v_inv), FALSE, now() - interval '2 days');""")

    # ── cars ─────────────────────────────────────────────────────────────────────────────
    def car(dealer_var, make, model, year, price, mileage, status, days_ago, creator_var, photo_set, contact, key=None):
        body, fuel, trans, cc, hp, drive, color = SPEC[f"{make}|{model}"]
        if photo_set:
            color = PHOTOS[photo_set]["color"]  # the colour of the car in the photos
        created = f"now() - interval '{days_ago} days' - interval '{rnd.randint(1, 600)} minutes'"
        reject = q("Şəkillərdə avtomobilin dövlət nömrəsi oxunur. Nömrəni gizlədib yenidən göndərin.") if status == "REJECTED" else "NULL"
        desc = (f"{make} {model} {year}. Salonda baxmaq mümkündür. Texniki baxışdan keçib, "
                f"servis tarixçəsi var. Kredit və trade-in mümkündür.")
        # A live listing older than 30 days must have been bumped since, or the hourly expiry job
        # (CarService.expireStaleListings) turns it EXPIRED right after the seed.
        w(f"""  INSERT INTO cars (make, model, year, price, price_currency, mileage, mileage_unit, color, fuel_type, transmission,
      condition, status, body_type, engine_size, horsepower, seats, description, location, country, view_count, dealer_id,
      created_at, updated_at, bumped_at, is_official, has_showroom, vin_verified, available_by_order, credit_available,
      barter_possible, has_hit, painted, for_parts, rejection_reason, drivetrain, extras, contact_name, contact_phone,
      customs_included, created_by_user_id)
    VALUES ({q(make)}, {q(model)}, {year}, {price}, 'USD', {mileage}, 'km', {q(color)}, {q(fuel)}, {q(trans)},
      'USED', {q(status)}, {q(body)}, {cc}, {hp}, 5, {q(desc)}, 'Bakı', 'AZ', 0, {dealer_var},
      {created}, {created}, {"now() - interval '35 days'" if status == "EXPIRED" else (f"now() - interval '{rnd.randint(1, 20)} days'" if status == "ACTIVE" and days_ago > 25 else "NULL")}, FALSE, TRUE, FALSE, FALSE, TRUE,
      FALSE, FALSE, FALSE, FALSE, {reject}, {q(drive)}, {q(EXTRAS)}, {q(contact[0])}, {q(contact[1])},
      FALSE, {creator_var})
    RETURNING id INTO v_car;""")
        w(f"  UPDATE cars SET slug = v_car || '-' || {q(slugify(f'{make} {model} {year}'))} WHERE id = v_car;")
        if photo_set:
            for i, (url, photo) in enumerate(zip(photo_urls(args, photo_set), PHOTOS[photo_set]["photos"])):
                w(f"  INSERT INTO car_media (url, s3_key, media_type, is_primary, display_order, car_id, created_at, width, height)"
                  f" VALUES ({q(url)}, {q(url.split('/media/files/')[-1])},"
                  f" 'IMAGE', {q(i == 0)}, {i}, v_car, now(), {photo['width']}, {photo['height']});")
        if key:
            w(f"  v_cars := v_cars || jsonb_build_object({q(key)}, v_car);")

    for make, model, year, price, photo_set in MARKET_STOCK:
        car("v_market", make, model, year, price, rnd.randint(40, 160) * 1000, "ACTIVE", rnd.randint(5, 80),
            "v_market_owner", photo_set, ("Bazar Test Avto", MARKET))
    creators = {"owner": "v_owner", "manager": "v_manager", "staff": "v_staff"}
    for key, make, model, year, price, mileage, status, days_ago, who, photo_set in DEALER_STOCK:
        car("v_dealer", make, model, year, price, mileage, status, days_ago, creators[who], photo_set,
            ("Avtoline Test Motors", OWNER), key)

    # ── daily activity (last 60 Baku days, rising in the last week) + favorites ─────────────
    live = [r for r in DEALER_STOCK if r[6] in ("ACTIVE", "SOLD", "EXPIRED")]
    for key, *_rest in live:
        days_ago = _rest[6]
        popularity = rnd.uniform(6, 45)
        rows = []
        for d in range(min(days_ago, 60), -1, -1):
            day = today - timedelta(days=d)
            factor = (1.35 if d < 7 else 1.0) * (1.25 if day.weekday() >= 5 else 1.0)
            views = max(0, int(rnd.gauss(popularity * factor, popularity * 0.25)))
            reveals = sum(1 for _ in range(views) if rnd.random() < 0.07)
            rows.append(f"((v_cars->>{q(key)})::bigint, {q(day.isoformat())}::date, {views}, {reveals})")
        w("  INSERT INTO listing_daily_stats (car_id, day, views, phone_reveals) VALUES\n    " + ",\n    ".join(rows) + ";")
    w("""  UPDATE cars c SET view_count = s.total FROM (SELECT car_id, SUM(views) AS total FROM listing_daily_stats GROUP BY car_id) s
    WHERE c.id = s.car_id AND c.dealer_id = v_dealer;""")
    for key in [r[0] for r in DEALER_STOCK if r[6] == "ACTIVE"]:
        for b in rnd.sample(range(len(BUYERS)), rnd.randint(0, 4)):
            w(f"  INSERT INTO favorites (user_id, car_id, created_at) VALUES (v_buyers[{b + 1}], (v_cars->>{q(key)})::bigint,"
              f" now() - interval '{rnd.randint(0, 25)} days' - interval '{rnd.randint(1, 900)} minutes');")

    # ── inquiries in every pipeline stage ─────────────────────────────────────────────────
    # (buyer, listing, stage, note, unread for the salon, [(sender, who, text, hours ago)])
    inquiries = [
        (1, "sorento20", "NEW", None, True, [("BUYER", None, "Salam, maşın hələ satılır? Kreditlə almaq olar?", 2)]),
        (7, "sorento21", "NEW", None, True, [("BUYER", None, "Qiymətdə endirim mümkündür?", 5)]),
        (2, "santafe", "CONTACTED", None, True, [
            ("BUYER", None, "Salam, rəngi şəkildəki kimidir? Vuruğu var?", 30),
            ("SELLER", "v_manager", "Salam! Bəli, rəng eynidir, vuruğu yoxdur. Salona gəlib baxa bilərsiniz.", 28),
            ("BUYER", None, "Sabah saat 12-də gələ bilərəm?", 3)]),
        (3, "camry", "NEGOTIATING", "Kredit istəyir, 30% ilkin ödəniş. Cümə günü zəng etmək.", False, [
            ("BUYER", None, "Kreditlə neçəyə başa gəlir?", 72),
            ("SELLER", "v_owner", "İlkin ödəniş 30%, 36 ay. Ətraflı hesablamanı göndərirəm.", 70),
            ("BUYER", None, "Yaxşı, həyat yoldaşımla danışıb xəbər edəcəm.", 48)]),
        (4, "bmw528", "CONTACTED", None, False, [
            ("BUYER", None, "Motor yağ yeyir?", 50),
            ("SELLER", "v_staff", "Xeyr, motor tam qaydasındadır, diaqnostika hesabatı var.", 49)]),
        (5, "elantra", "SOLD", "Nağd ödədi, 9 500 USD. Sənədlər təhvil verildi.", False, [
            ("BUYER", None, "Bu gün baxmağa gələ bilərəm?", 400),
            ("SELLER", "v_manager", "Əlbəttə, 15:00-a qədər salondayıq.", 399),
            ("BUYER", None, "Razılaşdıq, sabah götürürəm.", 380)]),
        (6, "e300", "CLOSED", "Cavab vermir, iki dəfə zəng olundu.", False, [
            ("BUYER", None, "Son qiymət nə qədərdir?", 200),
            ("SELLER", "v_owner", "Salam! Son qiymət 30 500 USD-dir.", 199)]),
        (8, "camry", "NEW", None, True, [("BUYER", None, "Trade-in edirsiniz? Mənim 2015 Corolla-m var.", 1)]),
    ]
    for buyer, key, stage, note, unread, msgs in inquiries:
        first = msgs[0][2]
        last = msgs[-1]
        fn, ln = buyer_names[buyer - 1]
        changed = "NULL" if stage == "NEW" else f"now() - interval '{max(1, last[3] - 1)} hours'"
        w(f"""  INSERT INTO inquiries (message, contact_name, contact_email, contact_phone, read, car_id, buyer_id, created_at,
      last_message_at, last_sender, buyer_read, dealer_status, dealer_note, dealer_status_changed_at)
    VALUES ({q(last[2])}, {q(fn + ' ' + ln)}, {q(BUYERS[buyer - 1] + '@otp.placeholder')}, {q(BUYERS[buyer - 1])}, {q(not unread)},
      (v_cars->>{q(key)})::bigint, v_buyers[{buyer}], now() - interval '{msgs[0][3]} hours',
      now() - interval '{last[3]} hours', {q(last[0])}, {q(last[0] == 'BUYER')}, {q(stage)}, {q(note)}, {changed})
    RETURNING id INTO v_inq;""")
        for sender, who, text, hours in msgs:
            w(f"  INSERT INTO inquiry_messages (inquiry_id, sender, body, created_at, sent_by_user_id) VALUES"
              f" (v_inq, {q(sender)}, {q(text)}, now() - interval '{hours} hours', {who or 'NULL'});")
        if unread:
            w(f"""  INSERT INTO notifications (user_id, type, category, title, message, link, metadata, read, created_at)
    VALUES (v_owner, 'INFO', 'INQUIRY_RECEIVED', 'Yeni sorğu', {q('"' + key + '" elanınıza yeni sorğu var.')},
      '/dashboard/inquiries', jsonb_build_object('inquiryId', v_inq), FALSE, now() - interval '{last[3]} hours');""")
    # nicer notification text: real car titles
    w("""  UPDATE notifications n SET message = '"' || c.make || ' ' || c.model || '" elanınıza yeni sorğu var.'
    FROM inquiries i JOIN cars c ON c.id = i.car_id
    WHERE n.user_id = v_owner AND n.category = 'INQUIRY_RECEIVED' AND i.id = (n.metadata::jsonb->>'inquiryId')::bigint;""")

    # ── reply templates, weekly report, preferences ───────────────────────────────────────
    templates = [
        ("Salam", "Salam! Müraciətiniz üçün təşəkkür edirik. Avtomobil satışdadır, salona gəlib baxa bilərsiniz."),
        ("Kredit", "Kredit 36 aya qədər, ilkin ödəniş 20%-dən. Sənədlər: şəxsiyyət vəsiqəsi və iş yerindən arayış."),
        ("Ünvan", "Ünvanımız: Bakı, Atatürk pr. 25. İş saatları: B.e.–Şənbə 09:00–19:00."),
        ("Trade-in", "Trade-in edirik. Avtomobilinizin ili, yürüşü və bir neçə şəklini göndərin, qiymət deyək."),
    ]
    for i, (title, body) in enumerate(templates):
        w(f"  INSERT INTO dealer_reply_templates (dealer_id, title, body, sort_order) VALUES (v_dealer, {q(title)}, {q(body)}, {i});")
    last_monday = today - timedelta(days=today.weekday() or 7)
    w(f"""  INSERT INTO dealer_weekly_reports (dealer_id, week_start, sent_at) VALUES (v_dealer, {q((last_monday - timedelta(days=7)).isoformat())}, {q(last_monday.isoformat() + ' 09:00')})
    ON CONFLICT DO NOTHING;
  INSERT INTO notifications (user_id, type, category, title, message, link, metadata, read, created_at)
    SELECT v_owner, 'INFO', 'WEEKLY_REPORT', 'Həftəlik hesabat',
      'Keçən həftə elanlarınız ' || COALESCE(SUM(s.views), 0) || ' baxış, ' || COALESCE(SUM(s.phone_reveals), 0)
        || ' telefon açılışı və 3 sorğu topladı.',
      '/dashboard', jsonb_build_object('views', COALESCE(SUM(s.views), 0), 'phoneReveals', COALESCE(SUM(s.phone_reveals), 0), 'inquiries', 3),
      FALSE, {q(last_monday.isoformat() + ' 09:00')}::timestamp
    FROM listing_daily_stats s JOIN cars c ON c.id = s.car_id
    WHERE c.dealer_id = v_dealer AND s.day BETWEEN {q((last_monday - timedelta(days=7)).isoformat())} AND {q((last_monday - timedelta(days=1)).isoformat())};
  INSERT INTO notifications (user_id, type, category, title, message, link, metadata, read, created_at)
    VALUES (v_owner, 'WARNING', 'LISTING_DRAFT_EXPIRING', 'Qaralamalar silinəcək',
      '1 qaralama elan 7 gün sonra silinəcək. Foto əlavə edib yayımlayın və ya redaktə edin ki, saxlanılsın.',
      '/dashboard/listings?status=DRAFT', '{{"count": 1}}', FALSE, now() - interval '2 days');
  INSERT INTO notification_preferences (user_id, category, enabled) VALUES (v_owner, 'WEEKLY_REPORT', TRUE)
    ON CONFLICT (user_id, category) DO UPDATE SET enabled = TRUE;""")
    w("  RAISE NOTICE 'seeded dealer % (owner user %), market dealer %', v_dealer, v_owner, v_market;")
    w("END")
    w("$seed$;")
    return "\n".join(s)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--container", help="docker container running the target Postgres (db carsdb)")
    ap.add_argument("--uploads", help="backend local media dir (MEDIA_LOCAL_PATH) to copy photos into")
    ap.add_argument("--media-base", help="public URL of that dir, e.g. http://localhost:28080/media/files")
    ap.add_argument("--print-sql", action="store_true")
    args = ap.parse_args()
    if not (args.uploads and args.media_base):
        ap.error("--uploads and --media-base are required")
    sql = build_sql(args)
    if args.print_sql:
        print(sql)
        return
    if not args.container:
        ap.error("--container is required (or --print-sql)")
    res = subprocess.run(["docker", "exec", "-i", args.container, "psql", "-U", "postgres", "-d", "carsdb",
                          "-v", "ON_ERROR_STOP=1", "-q"], input=sql, text=True, capture_output=True)
    sys.stdout.write(res.stdout)
    sys.stderr.write(res.stderr)
    sys.exit(res.returncode)


if __name__ == "__main__":
    main()
