from app.rxnorm import RxIngredient, RxNormUnavailable
from app.seed import Seed, SeedIngredient, SeedProduct

# Test-only stand-ins, not medicine data.
SEED = Seed(
    products=[
        SeedProduct(
            "TEST PRODUCT",
            "tablet",
            "UNVERIFIED",
            [SeedIngredient("placeholder-ingredient-a", 10, "mg")],
        ),
    ],
    aliases={"paracetamol": "acetaminophen"},
)
RXNORM = {"acetaminophen": RxIngredient("161", "acetaminophen")}


def fake_lookup(name: str) -> RxIngredient | None:
    return RXNORM.get(name)


def down_lookup(name: str) -> RxIngredient | None:
    raise RxNormUnavailable("offline")
