"""python3 -m unittest scripts/test_verify_catalog_formdata_full.py

Proves the full catalog check (verify-catalog-formdata-full.py) actually catches a difference at
EVERY step a seller goes through: the site (our create-listing form's profile API) is faked as an
exact copy of the source tree → 0 differences; then one thing is broken per test and the check
must report exactly that step. A check that stays green under a mutation would be a false
"verified" — the failure mode this whole tool exists to end.
"""
import copy
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("vff", Path(__file__).with_name("verify-catalog-formdata-full.py"))
vff = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(vff)

SUV = "Offroader / SUV, 5 qapı"


def mod(mid, gen, fuel, gear, trans, name, cc, hp, seats, seats_options=None):
    return {"id": mid, "optionName": name, "generationId": gen, "categoryId": "21", "categoryName": SUV,
            "fuelTypeId": fuel[0], "fuelTypeName": fuel[1], "gearId": gear[0], "gearName": gear[1],
            "transmissionId": trans[0], "transmissionName": trans[1], "engineVolumeCc": cc, "powerHp": hp,
            "seats": seats, "seatsOptions": seats_options or [seats], "doors": 5}


BENZIN, HIBRID = ("1", "Benzin"), ("5", "Hibrid")
ON, TAM = ("2", "Ön"), ("3", "Tam")
AT = ("2", "Avtomat (AT)")

SRC = {"modelId": "3605", "generations": [
    {"id": "241", "name": "I Restaylinq 2", "yearsLabel": "2024 – 2026", "categories": [{"id": "21", "name": SUV, "modifications": [
        mod("81602", "241", HIBRID, ON, AT, "2.5 l / 165.0 kWh / 334 a.g.", 2500, 334, 8),
        mod("81603", "241", HIBRID, TAM, AT, "2.5 l / 165.0 kWh / 334 a.g.", 2500, 334, 8),
        mod("81604", "241", BENZIN, TAM, AT, "3.5 l / 291 a.g.", 3500, 291, 7),
    ]}]},
    {"id": "44", "name": "I Restaylinq", "yearsLabel": "2022 – i.z.", "categories": [{"id": "21", "name": SUV, "modifications": [
        mod("70001", "44", BENZIN, ON, AT, "3.8 l / 295 a.g.", 3800, 295, 8),
    ]}]},
]}
GEN241 = {"id": "241", "name": "I Restaylinq 2", "yearsLabel": "2024 – 2026", "photo": True}
GEN44 = {"id": "44", "name": "I Restaylinq", "yearsLabel": "2022 – i.z.", "photo": True}
# what the source's form lists per year: generations under the body, and each modification's years
GENS_BY_YEAR = {2025: [GEN241, GEN44], 2024: [GEN241, GEN44], 2023: [GEN44]}
MOD_YEARS = {"81602": [2024, 2025], "81603": [2024, 2025], "81604": [2024, 2025], "70001": [2023, 2024, 2025]}


def year_trees(src, mod_years):
    """crawl_model_every_year's yearTrees for SRC: per year, the options offered at every step."""
    mods = {m["id"]: m for g in src["generations"] for c in g["categories"] for m in c["modifications"]}
    trees = {}
    for y, gens in GENS_BY_YEAR.items():
        cat = trees.setdefault(str(y), {}).setdefault("21", {"name": SUV, "gens": {}})
        for g in gens:
            gt = cat["gens"].setdefault(g["id"], {"name": g["name"], "yearsLabel": g["yearsLabel"], "photo": g["photo"], "fuels": {}})
            for mid, m in mods.items():
                if m["generationId"] != g["id"] or y not in mod_years.get(mid, []):
                    continue
                f = gt["fuels"].setdefault(m["fuelTypeId"], {"name": m["fuelTypeName"], "gears": {}})
                ge = f["gears"].setdefault(m["gearId"], {"name": m["gearName"], "trans": {}})
                ge["trans"].setdefault(m["transmissionId"], {"name": m["transmissionName"], "mods": []})["mods"].append(mid)
    return trees


SRC["yearTrees"] = year_trees(SRC, MOD_YEARS)


def site_from_source():
    """Our form as an exact copy of the source — the state a perfect catalog would be in."""
    mods = []
    for g in SRC["generations"]:
        for c in g["categories"]:
            for m in c["modifications"]:
                o = {k: m[k] for k in ("id", "optionName", "fuelTypeId", "fuelTypeName", "gearId", "gearName",
                                      "transmissionId", "transmissionName", "engineVolumeCc", "powerHp", "seats",
                                      "seatsOptions", "doors")}
                o.update(gen=g["id"], cat=c["id"], years=set(MOD_YEARS[m["id"]]))
                mods.append(o)
    return {
        "years": sorted(GENS_BY_YEAR),
        "cats": {y: {"21": SUV} for y in GENS_BY_YEAR},
        "gens": {(y, "21"): [{"id": g["id"], "name": g["name"], "yearsLabel": g["yearsLabel"],
                              "photoUrl": "https://cdn/x.jpg" if g["photo"] else None} for g in gens]
                 for y, gens in GENS_BY_YEAR.items()},
        "mods": mods,
    }


def fake_profile(site):
    def opts(ms, idk, namek):
        seen = {}
        for m in ms:
            seen.setdefault(m[idk], m[namek])
        return [{"id": i, "name": n} for i, n in seen.items()]

    def profile(_api, _make, _model, year=None, categoryId=None, generationId=None,
                fuelTypeId=None, gearId=None, transmissionId=None):
        if year is None:
            return {"years": site["years"]}
        out = {"categories": [{"id": i, "name": n} for i, n in site["cats"].get(year, {}).items()]}
        if categoryId is None:
            return out
        out["generations"] = site["gens"].get((year, categoryId), [])
        if generationId is None:
            return out
        ms = [m for m in site["mods"] if m["gen"] == generationId and m["cat"] == categoryId
              and (m["years"] is None or year in m["years"])]
        out["fuelTypes"] = opts(ms, "fuelTypeId", "fuelTypeName")
        ms = [m for m in ms if fuelTypeId is None or m["fuelTypeId"] == fuelTypeId]
        out["gears"] = opts(ms, "gearId", "gearName")
        ms = [m for m in ms if gearId is None or m["gearId"] == gearId]
        out["transmissions"] = opts(ms, "transmissionId", "transmissionName")
        ms = [m for m in ms if transmissionId is None or m["transmissionId"] == transmissionId]
        out["modifications"] = ms
        out["seats"] = sorted({n for m in ms for n in (m.get("seatsOptions") or [m["seats"]]) if n})
        return out
    return profile


def run(site=None, src=None):
    return vff.compare_with_site("api", "1", "3605", src or SRC, profile=fake_profile(site or site_from_source()))


def find_mod(site, mid):
    return next(m for m in site["mods"] if m["id"] == mid)


class FullCheckCatchesEveryStep(unittest.TestCase):
    def assertCaught(self, diffs, *needles):
        self.assertTrue(diffs, "mutation went unnoticed — the check would have reported 'identical'")
        joined = "\n".join(diffs)
        for n in needles:
            self.assertIn(n, joined)

    def test_identical_copy_has_no_difference(self):
        self.assertEqual(run(), [])

    def test_1_years(self):
        site = site_from_source()
        site["years"] = [2024, 2025]
        self.assertCaught(run(site), "illər", "2023")

    def test_2_body_missing_and_renamed(self):
        site = site_from_source()
        site["cats"][2023] = {}
        self.assertCaught(run(site), "2023 → ban", "mənbədə əlavə")
        site = site_from_source()
        site["cats"][2024]["21"] = "Offroader / SUV, 3 qapı"
        self.assertCaught(run(site), "ban adı", "3 qapı")

    def test_3_generation_years_label_and_photo(self):
        site = site_from_source()
        site["gens"][(2024, "21")][0] = {**site["gens"][(2024, "21")][0], "yearsLabel": "2024 – i.z."}
        diffs = run(site)
        self.assertCaught(diffs, "2024 › " + SUV + " → nəsil (ad + illər)")
        # label drift is a generation finding, not a reason to skip the rest of that generation
        self.assertFalse(any("→ yanacaq" in d for d in diffs), diffs)
        site = site_from_source()
        site["gens"][(2025, "21")][1] = {**site["gens"][(2025, "21")][1], "photoUrl": None}
        self.assertCaught(run(site), "nəsil şəkli")

    def test_3b_years_label_drift_still_catches_fuel(self):
        """«2024 – 2026» vs «2024 – i.z.» used to unpair the generation and hide a missing Benzin."""
        site = site_from_source()
        site["gens"][(2024, "21")][0] = {**site["gens"][(2024, "21")][0], "yearsLabel": "2024 – i.z."}
        site["mods"] = [m for m in site["mods"] if not (m["gen"] == "241" and m["fuelTypeId"] == "1")]
        self.assertCaught(run(site), "2024 › " + SUV + " → nəsil (ad + illər)", "→ yanacaq", "Benzin")

    def test_3c_unique_name_pairs_when_ids_differ(self):
        site = site_from_source()
        site["gens"][(2024, "21")][0] = {**site["gens"][(2024, "21")][0], "id": "888",
                                         "yearsLabel": "2024 – i.z."}
        for m in site["mods"]:
            if m["gen"] == "241":
                m["gen"] = "888"
        site["mods"] = [m for m in site["mods"] if not (m["gen"] == "888" and m["fuelTypeId"] == "1")]
        self.assertCaught(run(site), "→ nəsil (ad + illər)", "→ yanacaq", "Benzin")

    def test_3d_unpaired_extra_generation_is_not_invented(self):
        """A site-only generation with a different id and name is reported as extra, not paired."""
        site = site_from_source()
        site["gens"][(2024, "21")] = list(site["gens"][(2024, "21")]) + [
            {"id": "999", "name": "II", "yearsLabel": "2024 – 2026", "photoUrl": None}]
        diffs = run(site)
        self.assertCaught(diffs, "nəsil (ad + illər)", "II (2024 – 2026)")
        self.assertFalse(any("999" in d and "yanacaq" in d for d in diffs), diffs)

    def test_4_fuel(self):
        site = site_from_source()
        site["mods"] = [m for m in site["mods"] if not (m["gen"] == "241" and m["fuelTypeId"] == "1")]
        self.assertCaught(run(site), "→ yanacaq", "Benzin")

    def test_5_drivetrain_the_palisade_case(self):
        site = site_from_source()
        site["mods"] = [m for m in site["mods"] if m["id"] != "81603"]  # hybrid AWD gone → only Ön
        self.assertCaught(run(site), "Hibrid → ötürücü", "Tam")

    def test_6_transmission_name(self):
        site = site_from_source()
        find_mod(site, "81604")["transmissionName"] = "Avtomat"
        self.assertCaught(run(site), "qutu adı")

    def test_7_modification_missing_extra_name_cc_hp(self):
        site = site_from_source()
        site["mods"].append({**find_mod(site, "81604"), "id": "99999"})
        self.assertCaught(run(site), "→ modifikasiya", "saytda əlavə")
        site = site_from_source()
        find_mod(site, "70001")["optionName"] = "3.8 l / 290 a.g."
        self.assertCaught(run(site), "modifikasiya adı")
        site = site_from_source()
        find_mod(site, "81604")["engineVolumeCc"] = 3470  # 3.47 l is shown as "3.5 l" — the same
        self.assertEqual(run(site), [])
        find_mod(site, "81604")["engineVolumeCc"] = 3342  # 3.3 l ≠ 3.5 l
        self.assertCaught(run(site), "mühərrik həcmi", "3342")
        site = site_from_source()
        find_mod(site, "81604")["powerHp"] = 290
        self.assertCaught(run(site), "at gücü")

    def test_8_seats_value_and_multiple_source_options(self):
        site = site_from_source()
        find_mod(site, "70001")["seats"] = 7
        self.assertCaught(run(site), "yer sayı")
        src = copy.deepcopy(SRC)
        src["generations"][1]["categories"][0]["modifications"][0]["seatsOptions"] = [7, 8]
        self.assertCaught(run(src=src), "yer sayı: mənbə [7, 8] · sayt [8]", "təklif olunan yer sayları")
        # seat counts the source offers only in some years are compared per year
        src = copy.deepcopy(SRC)
        src["generations"][1]["categories"][0]["modifications"][0]["seatsByYear"] = {"2023": [7], "2024": [8], "2025": [8]}
        self.assertCaught(run(src=src), "2023 › ", "yer sayı: mənbə [7] · sayt [8]")

    def test_9_doors(self):
        site = site_from_source()
        find_mod(site, "81602")["doors"] = None
        self.assertCaught(run(site), "qapı sayı")

    def test_10_every_year_not_only_the_first(self):
        site = site_from_source()
        find_mod(site, "70001")["years"] = {2024, 2025}  # missing only in 2023, gen 44's oldest year here
        self.assertCaught(run(site), "2023 › ")
        # and in a year that is neither the first walked nor the generation's first year
        site = site_from_source()
        find_mod(site, "70001")["years"] = {2023, 2024}
        self.assertCaught(run(site), "2025 › ")
        site = site_from_source()
        find_mod(site, "81604")["years"] = {2025}
        self.assertCaught(run(site), "2024 › ")

    def test_source_offers_a_modification_only_in_some_years(self):
        # the source walked for EVERY year: 70001 offered only in 2024 → our form must not offer it in 2023/2025
        src = copy.deepcopy(SRC)
        src["yearTrees"] = year_trees(src, {**MOD_YEARS, "70001": [2024]})
        diffs = run(src=src)
        self.assertCaught(diffs, "2023 › ", "2025 › ")
        self.assertFalse([d for d in diffs if d.startswith("2024 ")], diffs)

    def test_source_conflict_is_reported(self):
        # a modification id the source lists under two different paths must fail the model
        src = copy.deepcopy(SRC)
        src["sourceConflicts"] = ["2024 body 21 gen 44: mod 70001 under ('1','3','2','x') but earlier under ('1','2','2','x')"]
        self.assertCaught(vff.with_source_probe(src, run(src=src)), "mənbədə ziddiyyət")
        self.assertEqual(vff.with_source_probe(SRC, run()), [])

    def test_source_offers_nothing_but_our_form_offers_years(self):
        # BMW 02 case: the source's form has no catalog for the model — ours must not offer one either
        empty = {"modelId": "5308", "generations": [], "yearTrees": {}}
        site = {"years": [1971, 1972], "cats": {}, "gens": {}, "mods": []}
        self.assertCaught(run(site, src=empty), "illər", "saytda əlavə [1971, 1972]")
        self.assertEqual(run({"years": [], "cats": {}, "gens": {}, "mods": []}, src=empty), [])

    def test_model_missing_on_site(self):
        def profile(*_a, **_k):
            raise vff.SiteModelMissing("1:3605")
        self.assertEqual(vff.compare_with_site("api", "1", "3605", SRC, profile=profile),
                         ["model saytda yoxdur (formada seçilə bilmir)"])


_pspec = importlib.util.spec_from_file_location("posting", Path(__file__).with_name("fetch-external-posting-catalog.py"))
posting = importlib.util.module_from_spec(_pspec)
_pspec.loader.exec_module(posting)


class EveryYearCrawl(unittest.TestCase):
    """crawl_model_every_year asks the source again for every year — a sub-tree that changes from
    year to year (here: 2023 also offers Hibrid, and only 2024 offers seat count 8) is recorded per
    year instead of being assumed equal to the first year's."""

    def fake_source(self, q, catalog_item_id=None):
        self.calls.append((dict(q), catalog_item_id))
        y = (q.get("generation_years") or [None])[0]
        if catalog_item_id:
            return {"seats_count": [{"id": 7}] + ([{"id": 8}] if y == 2024 else [])}
        if "transmission_id_eq" in q:
            return {"modification": [{"catalog_item_id": 500 if q["fuel_type_id_eq"] == "1" else 501,
                                      "name": "2.0 l / 150 a.g." if q["fuel_type_id_eq"] == "1" else "1.6 l / 141 a.g."}]}
        if "gear_id_eq" in q:
            return {"transmission_id": [{"id": 2, "name": "Avtomat (AT)"}]}
        if "fuel_type_id_eq" in q:
            return {"gear_id": [{"id": 2, "name": "Ön"}]}
        if "generation_id_eq" in q:
            return {"fuel_type_id": [{"id": 1, "name": "Benzin"}] + ([{"id": 5, "name": "Hibrid"}] if y == 2023 else [])}
        if "category_id_eq" in q:
            return {"generation_id": [{"id": 9, "name": "2022 - 2024, I"}]}
        if y:
            return {"category_id": [{"id": 1, "name": "Sedan"}]}
        return {"generation_years": [2024, 2023], "title": {"model": "X"}}

    def setUp(self):
        self.calls = []
        self.real = posting.fetch_form_data
        posting.fetch_form_data = self.fake_source

    def tearDown(self):
        posting.fetch_form_data = self.real

    def test_each_year_walked_and_recorded_on_its_own(self):
        out = posting.crawl_model_every_year("1", "2", delay=0)
        t = out["yearTrees"]
        self.assertEqual(sorted(t["2024"]["1"]["gens"]["9"]["fuels"]), ["1"])
        self.assertEqual(sorted(t["2023"]["1"]["gens"]["9"]["fuels"]), ["1", "5"])
        mods = {m["id"]: m for g in out["generations"] for c in g["categories"] for m in c["modifications"]}
        self.assertEqual(mods["500"]["offeredYears"], [2023, 2024])
        self.assertEqual(mods["501"]["offeredYears"], [2023])  # hybrid: only where the source offered it
        self.assertEqual(mods["500"]["seatsByYear"], {"2024": [7, 8], "2023": [7]})
        self.assertEqual(mods["500"]["seatsOptions"], [7, 8])
        # the generation's fuel step was asked for BOTH years (not skipped after the first)
        fuel_steps = [q for q, _ in self.calls if "generation_id_eq" in q and "fuel_type_id_eq" not in q]
        self.assertEqual(sorted(q["generation_years"][0] for q in fuel_steps), [2023, 2024])
        self.assertEqual(out["sourceConflicts"], [])


class YearIsSentAsAClosedRange(unittest.TestCase):
    """The source reads q[generation_years][] as [from, to]; one value means "from that year on".
    Until 2026-11-03 the crawl sent the year once, so Kia Optima 2005 Sedan came back with every
    generation up to 2018 – 2020 (8) instead of the 3 the posting page shows, and the wrong years
    went into offeredYears. This fake answers exactly like the source does for both forms."""

    GENS = {"32": (2000, 2006, "I (GD)"), "45": (2005, 2008, "II (MG)"), "232": (2018, 2020, "IV Restaylinq (JF)")}

    def fake_source(self, q, catalog_item_id=None):
        self.calls.append(dict(q))
        years = q.get("generation_years") or []
        lo = int(years[0]) if years else None
        hi = int(years[1]) if len(years) > 1 else 9999  # one value: open range, like the source
        live = {gid: g for gid, g in self.GENS.items() if lo is None or (g[0] <= hi and g[1] >= lo)}
        if catalog_item_id:
            return {"seats_count": [{"id": 5}]}
        if "transmission_id_eq" in q:
            return {"modification": [{"catalog_item_id": int(q["generation_id_eq"]) * 10, "name": "2.0 l / 150 a.g."}]}
        if "gear_id_eq" in q:
            return {"transmission_id": [{"id": 2, "name": "Avtomat (AT)"}]}
        if "fuel_type_id_eq" in q:
            return {"gear_id": [{"id": 2, "name": "Ön"}]}
        if "generation_id_eq" in q:
            return {"fuel_type_id": [{"id": 1, "name": "Benzin"}]}
        if "category_id_eq" in q:
            return {"generation_id": [{"id": int(gid), "name": f"{g[0]} - {g[1]}, {g[2]}"} for gid, g in live.items()]}
        if years:
            return {"category_id": [{"id": 1, "name": "Sedan"}]}
        return {"generation_years": [2019, 2005], "title": {"model": "Optima"}}

    def setUp(self):
        self.calls = []
        self.real = posting.fetch_form_data
        posting.fetch_form_data = self.fake_source

    def tearDown(self):
        posting.fetch_form_data = self.real

    def test_every_year_step_sends_the_year_as_from_and_to(self):
        posting.crawl_model_every_year("8", "119", delay=0)
        sent = [q["generation_years"] for q in self.calls if "generation_years" in q]
        self.assertTrue(sent)
        for years in sent:
            self.assertEqual(len(years), 2, years)
            self.assertEqual(years[0], years[1], years)

    def test_a_year_gets_only_the_generations_of_that_year(self):
        out = posting.crawl_model_every_year("8", "119", delay=0)
        self.assertEqual(sorted(out["yearTrees"]["2005"]["1"]["gens"]), ["32", "45"])
        self.assertEqual(sorted(out["yearTrees"]["2019"]["1"]["gens"]), ["232"])
        mods = {m["id"]: m for g in out["generations"] for c in g["categories"] for m in c["modifications"]}
        self.assertEqual(mods["2320"]["offeredYears"], [2019])  # IV Restaylinq: not offered in 2005

    def test_year_range_is_closed(self):
        self.assertEqual(posting.year_range(2005), [2005, 2005])


class EmptyStepMidModel(EveryYearCrawl):
    """A block that starts in the middle of a model (the source answers 200 with empty lists) must
    not leave a truncated tree that is then compared/recorded as if it were the source's answer."""

    def setUp(self):
        super().setUp()
        self.wait = posting.EMPTY_STEP_RETRY_WAIT_S
        posting.EMPTY_STEP_RETRY_WAIT_S = 0
        self.empty_left = 0

    def tearDown(self):
        posting.EMPTY_STEP_RETRY_WAIT_S = self.wait
        super().tearDown()

    def fake_source(self, q, catalog_item_id=None):
        if "fuel_type_id_eq" in q and "gear_id_eq" not in q and self.empty_left > 0:
            self.empty_left -= 1
            self.calls.append((dict(q), catalog_item_id))
            return {"gear_id": []}
        return super().fake_source(q, catalog_item_id)

    def test_one_empty_answer_is_asked_again_and_the_crawl_completes(self):
        self.empty_left = 1
        out = posting.crawl_model_every_year("1", "2", delay=0)
        self.assertEqual(sorted(out["yearTrees"]["2024"]["1"]["gens"]["9"]["fuels"]["1"]["gears"]), ["2"])

    def test_empty_twice_raises_and_nothing_is_returned(self):
        self.empty_left = 2
        with self.assertRaises(posting.EmptyStepError) as ctx:
            posting.crawl_model_every_year("1", "2", delay=0)
        self.assertIn("gear_id", str(ctx.exception))


class ListsCheck(unittest.TestCase):
    PROPS = {"makes": [
        {"id": 1, "name": "Hyundai", "models": [{"group": {}, "models": [
            {"id": 3605, "name": "Palisade", "kind": "cars"}, {"id": 99, "name": "Sonata", "kind": "cars"},
            {"id": 777, "name": "Porter", "kind": "commercial"}]},
            {"group": {"id": 5, "name": "Ioniq"}, "models": [{"id": 888, "name": "Ioniq 9", "kind": "cars"}]}]},
        {"id": 900, "name": "NewMake", "models": [{"group": {}, "models": [{"id": 1, "name": "X", "kind": "cars"}]}]},
        {"id": 901, "name": "MotoOnly", "models": [{"group": {}, "models": [{"id": 2, "name": "M", "kind": "moto"}]}]},
    ]}

    def setUp(self):
        self.real = vff.site_json

    def tearDown(self):
        vff.site_json = self.real

    def site(self, models, groups=None):
        """models: the form's model list; groups: model id → series group name (none = ungrouped)."""
        groups = groups or {}

        def site_json(_api, path):
            if path.endswith("/makes/grouped"):
                return {"popular": [{"id": "1", "name": "Hyundai"}], "other": []}
            out = {}
            for m in models:
                out.setdefault(groups.get(m["id"]), []).append(m)
            return [{"id": None, "name": g, "models": ms} for g, ms in out.items()]
        vff.site_json = site_json

    def test_identical_lists(self):
        props = copy.deepcopy(self.PROPS)
        props["makes"] = props["makes"][:1] + props["makes"][2:]  # no NewMake
        self.site([{"id": "3605", "name": "Palisade"}, {"id": "99", "name": "Sonata"}, {"id": "888", "name": "Ioniq 9"}],
                  groups={"888": "Ioniq"})
        diffs, missing = vff.compare_lists("api", props)
        self.assertEqual(diffs, [])
        self.assertEqual(missing, {})

    def test_every_list_difference(self):
        self.site([{"id": "3605", "name": "Palisade"}, {"id": "99", "name": "Sonata NF"}, {"id": "777", "name": "Porter"},
                   {"id": "555", "name": "Ghost"}])
        diffs, missing = vff.compare_lists("api", self.PROPS)
        joined = "\n".join(diffs)
        self.assertIn("marka: mənbədə var, saytda yox — NewMake", joined)
        self.assertIn("model: mənbədə var, saytda yox — Ioniq 9", joined)
        self.assertIn("model adı (id 99)", joined)
        self.assertIn("«commercial» növündədir", joined)
        self.assertIn("saytda var, mənbədə yoxdur — Ghost", joined)
        self.assertNotIn("MotoOnly", joined)
        self.assertIn("1:888", missing)

    def test_model_inside_a_series_group_is_found_and_its_group_compared(self):
        props = copy.deepcopy(self.PROPS)
        props["makes"] = props["makes"][:1]
        self.site([{"id": "3605", "name": "Palisade"}, {"id": "99", "name": "Sonata"}, {"id": "888", "name": "Ioniq 9"}],
                  groups={"888": "Ioniq", "99": "Sonata"})
        diffs, missing = vff.compare_lists("api", props)
        self.assertEqual(missing, {})  # Ioniq 9 sits in a group — found, not "missing"
        self.assertEqual(diffs, ["Hyundai → Sonata (id 99) qrupu: mənbə «—» · sayt «Sonata»"])


if __name__ == "__main__":
    unittest.main()


class SourceReplayAfterInterruption(EveryYearCrawl):
    """A model stopped mid-way (network drop, block, sleeping Mac) continues from the answers it
    already got instead of asking the source everything again (2026-10-25: an 857-request model was
    restarted from zero after a DNS failure)."""

    def setUp(self):
        super().setUp()
        import tempfile
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "1-2.jsonl"

    def tearDown(self):
        self.tmp.cleanup()
        super().tearDown()

    def crawl_through(self, fetch):
        posting.fetch_form_data = fetch
        try:
            return posting.crawl_model_every_year("1", "2", delay=0)
        finally:
            posting.fetch_form_data = self.fake_source

    def test_a_stopped_model_continues_where_it_stopped_and_ends_the_same(self):
        whole = self.crawl_through(self.fake_source)
        total = len(self.calls)

        # run 1: the network drops after 7 answers
        self.calls = []
        budget = [7]

        def flaky(q, **kw):
            if budget[0] == 0:
                raise OSError("nodename nor servname provided")
            budget[0] -= 1
            return self.fake_source(q, **kw)

        counts1 = {"sent": 0, "replayed": 0}
        with self.assertRaises(OSError):
            self.crawl_through(vff.replaying(flaky, vff.SourceReplayCache(self.path), counts1))
        self.assertEqual(counts1["sent"], 7)

        # run 2 (a new process): those 7 come from the file, only the rest goes to the source
        self.calls = []
        counts2 = {"sent": 0, "replayed": 0}
        resumed = self.crawl_through(vff.replaying(self.fake_source, vff.SourceReplayCache(self.path), counts2))
        self.assertEqual(counts2["replayed"], 7)
        self.assertEqual(counts2["sent"], total - 7)
        self.assertEqual(len(self.calls), total - 7)
        self.assertEqual(resumed, whole)

    def test_empty_answers_are_not_kept_so_the_retry_reaches_the_source(self):
        cache = vff.SourceReplayCache(self.path)
        cache.put({"a": 1}, {}, {"gear_id": []})
        cache.put({"a": 2}, {}, {"gear_id": [{"id": 2}]})
        reloaded = vff.SourceReplayCache(self.path)
        self.assertIsNone(reloaded.get({"a": 1}, {}))
        self.assertEqual(reloaded.get({"a": 2}, {}), {"gear_id": [{"id": 2}]})

    def test_old_answers_are_never_replayed(self):
        import json
        self.path.write_text(json.dumps({"key": vff.SourceReplayCache.key({"a": 1}, {}),
                                         "at": "2020-01-01T00:00:00+00:00", "body": {"gear_id": [{"id": 2}]}}) + "\n")
        self.assertIsNone(vff.SourceReplayCache(self.path).get({"a": 1}, {}))

    def test_a_line_cut_by_a_crash_is_skipped(self):
        cache = vff.SourceReplayCache(self.path)
        cache.put({"a": 2}, {}, {"gear_id": [{"id": 2}]})
        with self.path.open("a") as f:
            f.write('{"key": "x", "at": "2026-')
        self.assertEqual(vff.SourceReplayCache(self.path).get({"a": 2}, {}), {"gear_id": [{"id": 2}]})

    def test_wait_for_network_returns_once_the_host_resolves_again(self):
        import socket
        from unittest import mock
        answers = [OSError("nodename nor servname provided"), OSError("again"), [("ok",)]]

        def resolve(*_a):
            r = answers.pop(0)
            if isinstance(r, Exception):
                raise r
            return r

        with mock.patch.object(socket, "getaddrinfo", side_effect=resolve), \
                mock.patch.object(vff, "NETWORK_POLL_S", 0):
            self.assertTrue(vff.wait_for_network("https://source.example/api/form_data.json"))
        self.assertEqual(answers, [])  # polled until it came back, not given up after the first miss

    def test_wait_for_network_gives_up_after_the_limit(self):
        import socket
        from unittest import mock
        with mock.patch.object(socket, "getaddrinfo", side_effect=OSError("down")), \
                mock.patch.object(vff, "NETWORK_POLL_S", 0), mock.patch.object(vff, "NETWORK_WAIT_MAX_S", 0):
            self.assertFalse(vff.wait_for_network("https://source.example/api/form_data.json"))

    def test_discard_after_recording_means_the_next_check_asks_afresh(self):
        cache = vff.SourceReplayCache(self.path)
        cache.put({"a": 2}, {}, {"gear_id": [{"id": 2}]})
        cache.discard()
        self.assertFalse(self.path.exists())
        self.assertIsNone(vff.SourceReplayCache(self.path).get({"a": 2}, {}))
