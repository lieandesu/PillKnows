"""Build data/seed.sqlite from data/seed.json.

Run from backend/: uv run python ../data/build_db.py
"""

import json
import math
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

HERE = Path(__file__).parent
SCHEMA = """
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dosage_form TEXT,
                       status TEXT NOT NULL, source TEXT);
CREATE TABLE product_ingredients (product_id INTEGER NOT NULL REFERENCES products(id),
                                  name TEXT NOT NULL, strength_value REAL, unit TEXT);
CREATE TABLE aliases (alias TEXT PRIMARY KEY, ingredient TEXT NOT NULL,
                      status TEXT NOT NULL, source TEXT);
CREATE INDEX ingredients_by_product ON product_ingredients(product_id);
"""


def check_entry(entry: dict, label: str) -> None:
    """Refuse data that claims to be checked without saying where it came from."""
    if entry.get("status") not in ("UNVERIFIED", "VERIFIED"):
        raise SystemExit(f"{label}: status must be UNVERIFIED or VERIFIED")
    if entry["status"] == "VERIFIED":
        url = urlsplit(entry.get("source") or "")
        if url.scheme != "https" or not url.hostname or " " in url.geturl():
            raise SystemExit(f"{label}: VERIFIED entries need an HTTPS source")


def key(value: str) -> str:
    return " ".join(value.casefold().split())


def formulation(product: dict) -> tuple:
    label = product["name"]
    if not key(label) or not key(product.get("dosage_form") or "") or not product["ingredients"]:
        raise SystemExit(f"{label}: missing brand, dosage form or ingredients")
    ingredients = {}
    for item in product["ingredients"]:
        name = key(item.get("name") or "")
        value = item.get("strength_value")
        unit = key(item.get("unit") or "").replace(" ", "")
        if not name or name in ingredients:
            raise SystemExit(f"{label}: missing or duplicate ingredient {name}")
        if type(value) not in (int, float) or not math.isfinite(value) or value <= 0 or not unit:
            raise SystemExit(f"{label}: invalid strength for {name}")
        ingredients[name] = (value, unit)
    return key(label), key(product["dosage_form"]), tuple(sorted(ingredients.items()))


def build(seed_path: Path, db_path: Path) -> None:
    seed = json.loads(seed_path.read_text(encoding="utf-8"))
    seen = set()
    if not seed["products"]:
        raise SystemExit("Empty catalog")
    for product in seed["products"]:
        check_entry(product, product["name"])
        signature = formulation(product)
        if signature in seen:
            raise SystemExit(f"Duplicate formulation: {product['name']}")
        seen.add(signature)
    for alias in seed["aliases"]:
        check_entry(alias, alias["alias"])

    # Replace the previous database only after every insert has succeeded.
    with TemporaryDirectory(dir=db_path.parent) as folder:
        pending = Path(folder) / "seed.sqlite"
        with closing(sqlite3.connect(pending)) as db:
            db.execute("PRAGMA foreign_keys = ON")
            populate(db, seed)
        pending.replace(db_path)
    print(f"Wrote {db_path}: {len(seen)} formulations, {len(seed['aliases'])} aliases")


def populate(db: sqlite3.Connection, seed: dict) -> None:
    with db:
        db.executescript(SCHEMA)
        for product in seed["products"]:
            cursor = db.execute(
                "INSERT INTO products (name, dosage_form, status, source) VALUES (?, ?, ?, ?)",
                (product["name"], product["dosage_form"], product["status"], product["source"]),
            )
            db.executemany(
                "INSERT INTO product_ingredients VALUES (?, ?, ?, ?)",
                [
                    (cursor.lastrowid, i["name"], i["strength_value"], i["unit"])
                    for i in product["ingredients"]
                ],
            )
        db.executemany(
            "INSERT INTO aliases VALUES (?, ?, ?, ?)",
            [(a["alias"], a["ingredient"], a["status"], a["source"]) for a in seed["aliases"]],
        )


if __name__ == "__main__":
    build(HERE / "seed.json", HERE / "seed.sqlite")
