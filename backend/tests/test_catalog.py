import json
import runpy
import sqlite3
from pathlib import Path

import pytest

from app.flags import check, label_source
from app.local_reader import parse
from app.normalize import resolve
from app.seed import load_seed

DATA = Path(__file__).resolve().parents[2] / "data"
build = runpy.run_path(str(DATA / "build_db.py"))["build"]


def offline(name):
    raise AssertionError(f"Unexpected network lookup for {name}")


def test_catalog(tmp_path):
    db = tmp_path / "seed.sqlite"
    build(DATA / "seed.json", db)
    seed = load_seed(db)
    assert len(seed.products) >= 80
    assert len({p.name for p in seed.products}) >= 68
    for product in seed.products:
        assert product.status == "VERIFIED"
        assert product.source.startswith("https://")
        lines = [product.name.upper(), product.dosage_form]
        entries = [f"{i.name} {i.strength_value:g} {i.unit}" for i in product.ingredients]
        for text in [entries, [" + ".join(reversed(entries))]]:
            med = parse(lines + text, seed)
            assert label_source(med, seed) == product.source, med
            matches = [resolve(i.name, seed, offline) for i in med.ingredients]
            assert not check(med, matches, seed), med
        assert not parse([product.name], seed).ingredients

    for text in ["Carbocisteine 150 mg/5 mL", "Carbocisteine ??? mg"]:
        med = parse(["Solmux", "Syrup", text], seed)
        assert label_source(med, seed) is None
        flags = check(med, [resolve("carbocisteine", seed, offline)], seed)
        assert flags


def test_build_preserves_previous_database_on_failure(tmp_path):
    source = tmp_path / "seed.json"
    db = tmp_path / "seed.sqlite"
    build(DATA / "seed.json", db)
    original = db.read_bytes()
    data = json.loads((DATA / "seed.json").read_text(encoding="utf-8"))
    data["aliases"].append(data["aliases"][0])
    source.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(sqlite3.IntegrityError):
        build(source, db)
    assert db.read_bytes() == original


@pytest.mark.parametrize("error", ["source", "strength", "unit", "duplicate"])
def test_catalog_rejects_bad_records(tmp_path, error):
    data = json.loads((DATA / "seed.json").read_text(encoding="utf-8"))
    product = data["products"][0]
    if error == "source":
        product["source"] = "missing"
    elif error == "strength":
        product["ingredients"][0]["strength_value"] = 0
    elif error == "unit":
        product["ingredients"][0]["unit"] = ""
    else:
        data["products"].append({**product, "ingredients": product["ingredients"][::-1]})
    source = tmp_path / "seed.json"
    source.write_text(json.dumps(data), encoding="utf-8")
    with pytest.raises(SystemExit):
        build(source, tmp_path / "seed.sqlite")
