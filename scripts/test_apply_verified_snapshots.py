"""python3 -m unittest scripts/test_apply_verified_snapshots.py

Per-body generation labels the source's posting form shows: years (V111) and names (V112)."""
import copy
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("avs", Path(__file__).with_name("apply-verified-snapshots.py"))
avs = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(avs)


def _mod(mid: str) -> dict:
    return {"id": mid, "optionName": "2.0 l / 150 a.g."}


def _k3_trees() -> dict:
    """Kia K3 as the source's form walks it: gen 45 is "II (China Market) (2019 – 2022)" under the
    sedan (1) and "II (BD) (2018 – 2021)" under the 5-door hatchback (2)."""
    sedan = {"name": "Sedan", "gens": {"45": {"name": "II (China Market)", "yearsLabel": "2019 – 2022"}}}
    hatch = {"name": "Hetçbek, 5 qapı", "gens": {"45": {"name": "II (BD)", "yearsLabel": "2018 – 2021"}}}
    return {"2020": {"1": sedan, "2": hatch}, "2021": {"1": copy.deepcopy(sedan), "2": copy.deepcopy(hatch)}}


def _k3_gen(**extra) -> dict:
    return {"id": "45", "name": "II (China Market)", "yearsLabel": "2019 – 2022", "yearFrom": 2019, "yearTo": 2022,
            "categories": [{"id": "1", "name": "Sedan", "modifications": [_mod("75539")]},
                           {"id": "2", "name": "Hetçbek, 5 qapı", "modifications": [_mod("77138")]}], **extra}


class LabelsByBodyTest(unittest.TestCase):
    def test_years_differing_from_the_generation_are_kept_per_body(self):
        self.assertEqual({"2": "2018 – 2021"}, avs.labels_by_body(_k3_trees(), "45", "2019 – 2022"))

    def test_names_differing_from_the_generation_are_kept_per_body(self):
        self.assertEqual({"2": "II (BD)"}, avs.labels_by_body(_k3_trees(), "45", "II (China Market)", "name"))

    def test_nothing_differs_gives_none(self):
        trees = _k3_trees()
        trees["2020"]["2"]["gens"]["45"]["name"] = "II (China Market)"
        trees["2021"]["2"]["gens"]["45"]["name"] = "II (China Market)"
        self.assertIsNone(avs.labels_by_body(trees, "45", "II (China Market)", "name"))

    def test_unknown_generation_gives_none(self):
        self.assertIsNone(avs.labels_by_body(_k3_trees(), "99", "x", "name"))


class MergeFormParityTest(unittest.TestCase):
    def _snap(self) -> dict:
        return {"model": {"generations": [_k3_gen()], "yearTrees": _k3_trees()}}

    def test_adds_per_body_name_and_years(self):
        ours = {"generations": [_k3_gen()]}
        changes, later = avs.merge_form_parity(ours, self._snap())
        g = ours["generations"][0]
        self.assertEqual({"2": "II (BD)"}, g["nameByCategory"])
        self.assertEqual({"2": "2018 – 2021"}, g["yearsLabelByCategory"])
        self.assertEqual("II (China Market)", g["name"])  # the generation's own name is untouched
        self.assertTrue(any("bana görə ad" in c for c in changes), changes)
        self.assertEqual([], later)

    def test_already_in_sync_changes_nothing_twice(self):
        ours = {"generations": [_k3_gen()]}
        avs.merge_form_parity(ours, self._snap())
        changes, _ = avs.merge_form_parity(ours, self._snap())
        self.assertFalse(any("bana görə" in c for c in changes), changes)

    def test_offered_years_include_a_body_shown_under_its_own_name(self):
        """BMW 118 gen 45: sedan "II (F52)" 2016–2019, hatchback "II (F20/F21)" 2011–2015 — both are offered."""
        sedan = {"name": "Sedan", "gens": {"45": {"name": "II (F52)", "yearsLabel": "2016 – 2019"}}}
        hatch = {"name": "Hetçbek, 5 qapı", "gens": {"45": {"name": "II (F20/F21)", "yearsLabel": "2011 – 2015"}}}
        gen = {"id": "45", "name": "II (F52)", "yearsLabel": "2016 – 2019", "yearFrom": 2016, "yearTo": 2019,
               "categories": [{"id": "1", "name": "Sedan", "modifications": [_mod("1")]},
                              {"id": "2", "name": "Hetçbek, 5 qapı", "modifications": [_mod("2")]}]}
        snap = {"model": {"yearQuery": "closed-range", "generations": [gen],
                          "yearTrees": {"2014": {"2": hatch}, "2017": {"1": sedan}}}}
        ours = {"generations": [copy.deepcopy(gen)]}
        avs.merge_form_parity(ours, snap)
        self.assertEqual({"2": "II (F20/F21)"}, ours["generations"][0]["nameByCategory"])
        self.assertEqual([2014, 2017], ours["generations"][0]["offeredYears"])

    def test_offered_years_skip_a_name_the_generation_does_not_carry(self):
        trees = {"2014": {"2": {"gens": {"45": {"name": "other"}}}}, "2017": {"1": {"gens": {"45": {"name": "II"}}}}}
        self.assertEqual([2017], avs.offered_years(trees, "45", "II", None))
        self.assertEqual([2014, 2017], avs.offered_years(trees, "45", "II", {"2": "other"}))

    def test_a_stale_per_body_name_is_dropped_when_the_source_no_longer_shows_it(self):
        ours = {"generations": [_k3_gen(nameByCategory={"2": "old"})]}
        snap = self._snap()
        for year in snap["model"]["yearTrees"].values():
            year["2"]["gens"]["45"]["name"] = "II (China Market)"
        avs.merge_form_parity(ours, snap)
        self.assertNotIn("nameByCategory", ours["generations"][0])


if __name__ == "__main__":
    unittest.main()
