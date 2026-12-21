"""The shapes the API sends and receives. They match frontend/src/types.ts."""

from typing import Literal

from pydantic import BaseModel, FiniteFloat


class Ingredient(BaseModel):
    """None means the field could not be read."""

    name: str | None
    strength_value: FiniteFloat | None
    unit: str | None
    raw_text: str | None


class Medicine(BaseModel):
    product_name: str | None
    dosage_form: str | None
    ingredients: list[Ingredient]


FlagCode = Literal[
    "NAME_UNRESOLVED", "STRENGTH_MISSING", "STRENGTH_ODD", "FIELD_UNREADABLE", "SEED_MISMATCH"
]


class Flag(BaseModel):
    code: FlagCode
    field: str  # "product_name", "dosage_form", "ingredients.0.name", "ingredients.0.strength"
    reason: str


class Resolution(BaseModel):
    """How one ingredient name was matched."""

    status: Literal["resolved", "candidates", "unresolved"]
    method: Literal["alias", "catalog", "rxnorm", "fuzzy"] | None
    ingredient: str | None  # the standard name, when resolved
    rxcui: str | None = None
    candidates: list[str] = []
    rxnorm_available: bool = True


class ResolveResult(BaseModel):
    label_source: str | None = None
    ingredients: list[Resolution | None]  # None where the name was blank
    flags: list[Flag]
