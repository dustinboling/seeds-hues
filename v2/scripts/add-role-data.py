#!/usr/bin/env python3
"""Write crop floral-design roles into seed-data/catalog.json (crop-filter lane, run 1).

Input: ~/workspace/seeds-hues/role-classification.json, prepared from Willa's
FLORAL-ROLE-RESEARCH.md §4 mapping table (2026-12-03): { crops: { <plant-slug>:
{ name, rolePrimary, roleSecondary, basis } } }. One primary role per crop plus an
optional "also serves" secondary, both from the six-slug vocabulary (focal, spike,
supporting, filler, foliage, airy-trailing).

For every plant in the catalog:
  - a classified crop → rolePrimary, roleSecondary (null when the crop has no
    also-serves tag) and roleSource: "src-willa-floral-role-research", placed right
    after the sowing-method keys;
  - a crop the load file does not name → all three keys removed (absent = not
    classified; never defaulted).

Idempotent: re-running with the same input produces the same file. Fails loudly on a plant
slug the catalog doesn't have, an unknown role value, a secondary equal to its primary,
or a missing source row.
Usage: add-role-data.py [--write]   (dry-run by default)
"""
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "seed-data" / "catalog.json"
INPUT = ROOT.parent / "role-classification.json"
SOURCE_ID = "src-willa-floral-role-research"
ROLE_ORDER = ["focal", "spike", "supporting", "filler", "foliage", "airy-trailing"]
ROLE_KEYS = ("rolePrimary", "roleSecondary", "roleSource")


def with_key_after(d: dict, after: str, key: str, value) -> dict:
    """Copy of d with key=value placed right after `after` (or kept in place / appended)."""
    if key in d or after not in d:
        out = dict(d)
        out[key] = value
        return out
    out = {}
    for k, v in d.items():
        out[k] = v
        if k == after:
            out[key] = value
    return out


def main() -> int:
    write = "--write" in sys.argv
    data = json.loads(CATALOG.read_text())
    crops = json.loads(INPUT.read_text())["crops"]

    if SOURCE_ID not in {s["id"] for s in data["sources"]}:
        raise SystemExit(f"catalog has no source row {SOURCE_ID}")
    plant_slugs = {p["slug"] for p in data["plants"]}
    unknown = sorted(set(crops) - plant_slugs)
    if unknown:
        raise SystemExit(f"role data names plants the catalog doesn't have: {', '.join(unknown)}")

    changed = 0
    tally: Counter = Counter()
    secondaries = 0
    plants = []
    for p in data["plants"]:
        entry = crops.get(p["slug"], {})
        primary = entry.get("rolePrimary")
        secondary = entry.get("roleSecondary")
        for value, where in ((primary, "rolePrimary"), (secondary, "roleSecondary")):
            if value is not None and value not in ROLE_ORDER:
                raise SystemExit(f"plant {p['slug']}: unknown floral-design role {value!r} in {where}")
        if secondary is not None and secondary == primary:
            raise SystemExit(f"plant {p['slug']}: roleSecondary equals its rolePrimary ({primary!r})")
        before = json.dumps(p, sort_keys=True)
        q = {k: v for k, v in p.items() if k not in ROLE_KEYS}
        if primary is not None:
            anchor = next(k for k in ("sowingMethodSource", "seasonSource", "sowingNotes") if k in q)
            q = with_key_after(q, anchor, "rolePrimary", primary)
            q = with_key_after(q, "rolePrimary", "roleSecondary", secondary)
            q = with_key_after(q, "roleSecondary", "roleSource", SOURCE_ID)
            tally[primary] += 1
            secondaries += secondary is not None
        else:
            tally["(none)"] += 1
        if json.dumps(q, sort_keys=True) != before or list(q) != list(p):
            changed += 1
        plants.append(q)
    data["plants"] = plants

    print(f"plants: {len(plants)}  changed: {changed}  with secondary: {secondaries}")
    for k in list(ROLE_ORDER) + ["(none)"]:
        if tally[k]:
            print(f"  {k}: {tally[k]}")
    if write:
        # Match the file's existing format (indent=2, unescaped Unicode).
        CATALOG.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n")
        print("WROTE", CATALOG)
    else:
        print("dry-run — pass --write to save")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
