"""python3 -m unittest scripts/test_recheck_generation_variants.py

One source generation id, two generations told apart by year (BMW 315 gen 32); a modification the source
lists under both variants stays on each of them (V121 sharedModifications, Ford Granada)."""
import copy
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("rgv", Path(__file__).with_name("recheck-generation-variants.py"))
rgv = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(rgv)


def _fuels(mid: str) -> dict:
    return {"1": {"name": "Benzin", "gears": {"1": {"name": "Arxa", "trans": {"1": {"name": "Mexaniki (MT)", "mods": {mid: "x"}}}}}}}


def _315() -> tuple[dict, dict, dict]:
    """After apply-verified-snapshots: one gen 32 "I (E21)" holding both variants' mods, with the
    1934–1937 variant's name and years written as the sedan's per-body labels."""
    gen = {"id": "32", "name": "I (E21)", "yearsLabel": "1975 – 1983", "yearFrom": 1975, "yearTo": 1983,
           "nameByCategory": {"1": "I", "8": "I"}, "yearsLabelByCategory": {"1": "1934 – 1937", "8": "1934 – 1937"},
           "categories": [{"id": "1", "name": "Sedan", "modifications": [{"id": "3936"}, {"id": "53061"}]},
                          {"id": "8", "name": "Rodster", "modifications": [{"id": "56750"}]}]}
    model = {"modelId": "2966", "generations": [gen]}
    variants = {"1934 - 1937, I": {"years": [1934], "bodies": {"1": "Sedan", "8": "Rodster"}, "asks": []},
                "1975 - 1983, I (E21)": {"years": [1975], "bodies": {"1": "Sedan"}, "asks": []}}
    answer = {"v": 1, "tree": {"1934 - 1937, I": {"1934": {"1": _fuels("53061"), "8": _fuels("56750")}},
                               "1975 - 1983, I (E21)": {"1975": {"1": _fuels("3936")}}}}
    return model, variants, answer


class SplitTest(unittest.TestCase):
    def test_the_kept_generation_drops_the_per_body_labels_that_moved_to_the_other_variant(self):
        model, variants, answer = _315()
        rgv.split(model, "32", variants, answer, apply=True)
        kept = next(g for g in model["generations"] if g["name"] == "I (E21)")
        moved = next(g for g in model["generations"] if g["name"] == "I")
        self.assertNotIn("nameByCategory", kept)
        self.assertNotIn("yearsLabelByCategory", kept)
        self.assertEqual(["3936"], [m["id"] for c in kept["categories"] for m in c["modifications"]])
        self.assertEqual({"53061", "56750"}, {m["id"] for c in moved["categories"] for m in c["modifications"]})
        self.assertEqual("1934 – 1937", moved["yearsLabel"])

    def test_a_per_body_label_of_the_kept_variant_itself_stays(self):
        model, variants, answer = _315()
        model["generations"][0]["nameByCategory"]["1"] = "I (E21) Sedan"
        rgv.split(model, "32", variants, answer, apply=True)
        kept = next(g for g in model["generations"] if g["name"] == "I (E21)")
        self.assertEqual({"1": "I (E21) Sedan"}, kept["nameByCategory"])


EU = "1972 - 1977, I"
US = "1975 - 1980, I (US)"


def _trans(*mods: str) -> dict:
    return {"1": {"name": "Benzin", "gears": {"1": {"name": "Arxa", "trans": {
        "1": {"name": "Mexaniki (MT)", "mods": {m: f"{m} l" for m in mods}}}}}}}


def _granada() -> tuple[dict, dict, dict]:
    """Ours: one generation id 32 «I (US)» holding every engine. Source: «I» 1972–1977 (sedan + coupe)
    lists eu1 and shared; «I (US)» 1975–1980 (sedan) lists us1 and shared."""
    model = {"modelId": "1293", "generations": [{
        "id": "32", "name": "I (US)", "yearsLabel": "1975 – 1980", "photoUrl": "catalog/photos/us.jpg",
        "categories": [
            {"id": "1", "name": "Sedan", "modifications": [{"id": "shared"}, {"id": "us1"}, {"id": "eu1"}]},
        ]}]}
    variants = {
        EU: {"years": [1972, 1973, 1974], "bodies": {"1": "Sedan"}, "asks": []},
        US: {"years": [1975, 1976], "bodies": {"1": "Sedan"}, "asks": []},
    }
    answer = {"tree": {
        EU: {"1972": {"1": _trans("eu1", "shared")}, "1974": {"1": _trans("eu1", "shared")}},
        US: {"1975": {"1": _trans("us1", "shared")}, "1976": {"1": _trans("us1", "shared")}},
    }}
    return model, variants, answer


class SharedModificationsTest(unittest.TestCase):
    def test_a_shared_engine_stays_one_row_and_the_other_variant_lists_it_with_its_years(self):
        model, variants, answer = _granada()
        lines = rgv.split(model, "32", variants, answer, apply=True)
        by_name = {g["name"]: g for g in model["generations"]}
        self.assertEqual({"I", "I (US)"}, set(by_name))
        ids = lambda g: sorted(m["id"] for c in g.get("categories") or [] for m in c["modifications"])
        # the row of the shared engine stays under the kept generation, with the kept variant's years
        self.assertEqual(["shared", "us1"], ids(by_name["I (US)"]))
        kept_shared = [m for c in by_name["I (US)"]["categories"] for m in c["modifications"] if m["id"] == "shared"][0]
        self.assertEqual([1975, 1976], kept_shared["offeredYears"])
        # the other variant owns its own engine and lists the shared one with ITS years
        self.assertEqual(["eu1"], ids(by_name["I"]))
        self.assertEqual([{"id": "shared", "offeredYears": [1972, 1974]}], by_name["I"]["sharedModifications"])
        self.assertNotIn("sharedModifications", by_name["I (US)"])
        self.assertTrue(any("↔ mod shared" in l for l in lines), lines)

    def test_dry_run_changes_nothing(self):
        model, variants, answer = _granada()
        before = copy.deepcopy(model)
        rgv.split(model, "32", variants, answer, apply=False)
        self.assertEqual(before, model)

    def test_shared_between_two_new_variants_lives_under_the_first_and_is_listed_by_the_second(self):
        model, variants, answer = _granada()
        third = "1981 - 1985, I (Brazil)"
        variants[third] = {"years": [1981], "bodies": {"1": "Sedan"}, "asks": []}
        answer["tree"][third] = {"1981": {"1": _trans("eu1")}}
        rgv.split(model, "32", variants, answer, apply=True)
        by_name = {g["name"]: g for g in model["generations"]}
        ids = lambda g: sorted(m["id"] for c in g.get("categories") or [] for m in c["modifications"])
        self.assertEqual(["eu1"], ids(by_name["I"]))  # first variant that lists it owns the row
        self.assertEqual([{"id": "eu1", "offeredYears": [1981]}], by_name["I (Brazil)"]["sharedModifications"])



if __name__ == "__main__":
    unittest.main()
