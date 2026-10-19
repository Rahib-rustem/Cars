"""python3 -m unittest scripts/test_fetch_external_catalog.py — curation survives a catalog refresh."""
import importlib.util
import unittest
from pathlib import Path

_spec = importlib.util.spec_from_file_location("fec", Path(__file__).with_name("fetch-external-catalog.py"))
fec = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fec)

PREVIOUS = {"id": "1", "name": "Hyundai", "modelGroups": [
    {"id": None, "name": None, "popular": True, "sortOrder": 1, "models": [{"id": "99", "name": "Sonata", "popular": True, "sortOrder": 1}]},
    {"id": None, "name": None, "popular": True, "sortOrder": 2, "models": [{"id": "103", "name": "Elantra", "popular": True, "sortOrder": 2}]},
    {"id": None, "name": None, "popular": True, "sortOrder": 3, "models": [{"id": "500", "name": "Gone", "popular": True, "sortOrder": 3}]},
    {"id": None, "name": None, "popular": False, "sortOrder": 0, "models": [{"id": "101", "name": "Accent"}]},
    {"id": "7", "name": "N-series", "popular": True, "sortOrder": 4, "models": [{"id": "70", "name": "i30 N"}]},
]}
# What a plain refresh produces: one flat bucket + the source's named groups, a new model, "Gone" dropped.
FRESH = {"id": "1", "name": "Hyundai",
         "models": [{"id": i, "name": n} for i, n in [("101", "Accent"), ("103", "Elantra"), ("99", "Sonata"), ("777", "NewCar"), ("70", "i30 N")]],
         "modelGroups": [
             {"id": None, "name": None, "models": [{"id": "101", "name": "Accent"}, {"id": "103", "name": "Elantra"}, {"id": "99", "name": "Sonata"}, {"id": "777", "name": "NewCar"}]},
             {"id": "7", "name": "N-series", "models": [{"id": "70", "name": "i30 N"}]},
         ]}


class PreserveCuratedTest(unittest.TestCase):
    def setUp(self):
        self.out = fec.preserve_curated_make(PREVIOUS, FRESH)
        self.label = lambda g: g.get("name") or g["models"][0]["name"]

    def test_popular_first_in_curated_order(self):
        popular = [self.label(g) for g in self.out["modelGroups"] if g.get("popular")]
        self.assertEqual(popular, ["Sonata", "Elantra", "N-series"])

    def test_model_gone_from_source_is_not_resurrected(self):
        ids = {m["id"] for g in self.out["modelGroups"] for m in g["models"]}
        self.assertNotIn("500", ids)

    def test_every_source_model_appears_exactly_once_including_new_ones(self):
        ids = [m["id"] for g in self.out["modelGroups"] for m in g["models"]]
        self.assertEqual(sorted(ids), sorted(m["id"] for m in FRESH["models"]))
        self.assertIn("777", ids)

    def test_ungrouped_bucket_keeps_explicit_non_popular_flags(self):
        bucket = [g for g in self.out["modelGroups"] if not g.get("name") and not g.get("popular")][0]
        self.assertEqual((bucket["popular"], bucket["sortOrder"]), (False, 0))
        self.assertEqual([m["name"] for m in bucket["models"]], ["Accent", "NewCar"])

    def test_make_without_previous_curation_is_untouched(self):
        self.assertEqual(fec.preserve_curated(None, {"makes": [FRESH]})["makes"][0], FRESH)


if __name__ == "__main__":
    unittest.main()
