"""Make/model ids from the catalogue JSON (read-only) until the catalogue views exist (CAT-01)."""

import json
from pathlib import Path


def catalogue_models(path: Path, *, top_makes: int | None = None) -> list[tuple[str, str]]:
    """(make_id, model_id) pairs; makes ordered by their listing count at the source, most first.

    ``top_makes`` limits the scan to the most listed makes (phase A needs only those).
    """
    raw = json.loads(path.read_text(encoding="utf-8"))
    makes = sorted(
        (m for m in raw.get("makes", []) if int(m.get("adCount") or 0) > 0),
        key=lambda m: (-int(m.get("adCount") or 0), str(m.get("id"))),
    )
    if top_makes is not None:
        makes = makes[:top_makes]
    pairs: list[tuple[str, str]] = []
    for make in makes:
        models = list(make.get("models") or [])
        for group in make.get("modelGroups") or []:
            models.extend(group.get("models") or [])
        seen: set[str] = set()
        for model in models:
            model_id = str(model.get("id", ""))
            if model_id.isdigit() and model_id not in seen:
                seen.add(model_id)
                pairs.append((str(make["id"]), model_id))
    return pairs
