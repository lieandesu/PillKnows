"""Read-only access to data/seed.sqlite, loaded once into memory (it is small)."""

import sqlite3
from dataclasses import dataclass, field
from pathlib import Path

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "data" / "seed.sqlite"


@dataclass(frozen=True)
class SeedIngredient:
    name: str
    strength_value: float | None
    unit: str | None


@dataclass(frozen=True)
class SeedProduct:
    name: str
    dosage_form: str | None
    status: str
    ingredients: list[SeedIngredient]
    source: str | None = None


@dataclass(frozen=True)
class Seed:
    products: list[SeedProduct] = field(default_factory=list)
    aliases: dict[str, str] = field(default_factory=dict)  # cleaned alias -> ingredient

    @property
    def ingredient_names(self) -> list[str]:
        """Every name fuzzy matching may land on."""
        names = {i.name for p in self.products for i in p.ingredients}
        return sorted(names | set(self.aliases.values()))


def load_seed(path: Path = DEFAULT_PATH) -> Seed:
    if not path.exists():
        raise RuntimeError(f"{path} is missing. Build it with: uv run python ../data/build_db.py")
    db = sqlite3.connect(f"{path.as_uri()}?mode=ro", uri=True)
    try:
        products = [
            SeedProduct(
                name=name,
                dosage_form=form,
                status=status,
                source=source,
                ingredients=[
                    SeedIngredient(*row)
                    for row in db.execute(
                        "SELECT name, strength_value, unit FROM product_ingredients"
                        " WHERE product_id = ?",
                        (product_id,),
                    )
                ],
            )
            for product_id, name, form, status, source in db.execute(
                "SELECT id, name, dosage_form, status, source FROM products"
            )
        ]
        aliases = dict(db.execute("SELECT alias, ingredient FROM aliases").fetchall())
    finally:
        db.close()
    return Seed(products, aliases)
