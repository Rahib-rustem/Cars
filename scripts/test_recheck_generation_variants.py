"""python3 -m unittest scripts/test_recheck_generation_variants.py

One source generation id, two generations told apart by year (BMW 315 gen 32)."""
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


if __name__ == "__main__":
    unittest.main()
