"""Build data/seed.sqlite from data/seed.json.

Run from backend/: uv run python ../data/build_db.py
"""

import json
import sqlite3
from pathlib import Path

HERE = Path(__file__).parent
SCHEMA = """
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dosage_form TEXT,
                       status TEXT NOT NULL, source TEXT);
CREATE TABLE product_ingredients (product_id INTEGER NOT NULL REFERENCES products(id),
                                  name TEXT NOT NULL, strength_value REAL, unit TEXT);
CREATE TABLE aliases (alias TEXT PRIMARY KEY, ingredient TEXT NOT NULL,
                      status TEXT NOT NULL, source TEXT);
"""


def check_entry(entry: dict, label: str) -> None:
    """Refuse data that claims to be checked without saying where it came from."""
    if entry.get("status") not in ("UNVERIFIED", "VERIFIED"):
        raise SystemExit(f"{label}: status must be UNVERIFIED or VERIFIED")
    if entry["status"] == "VERIFIED" and not entry.get("source"):
        raise SystemExit(f"{label}: VERIFIED entries need a source")


def build(seed_path: Path, db_path: Path) -> None:
    seed = json.loads(seed_path.read_text(encoding="utf-8"))
    for product in seed["products"]:
        check_entry(product, product["name"])
    for alias in seed["aliases"]:
        check_entry(alias, alias["alias"])

    db_path.unlink(missing_ok=True)
    db = sqlite3.connect(db_path)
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
    db.close()
    print(f"Wrote {db_path}: {len(seed['products'])} products, {len(seed['aliases'])} aliases")


if __name__ == "__main__":
    build(HERE / "seed.json", HERE / "seed.sqlite")
