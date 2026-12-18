"""Deterministic checks on what was read. The model's own confidence is never used."""

import re
from decimal import Decimal

from .models import Flag, FlagCode, Medicine, Resolution
from .normalize import clean
from .seed import Seed, SeedProduct

UNITS = {
    "mg", "mcg", "g", "ml", "iu", "unit", "units", "%", "mmol",
    "mg/ml", "mg/5ml", "mcg/ml", "mg/g", "mcg/dose", "mg/dose", "iu/ml",
}  # fmt: skip


def normalize_unit(unit: str) -> str:
    return unit.lower().replace(" ", "").replace("µg", "mcg").replace("μg", "mcg")


def number_in_text(value: float, text: str) -> bool:
    """Is this number printed in the text? Compares digits only, so 2.5 matches "2,5"."""
    wanted = format(Decimal(str(value)).normalize(), "f").replace(".", "").lstrip("0")
    found = re.findall(r"\d[\d.,]*", text)
    return wanted in {n.replace(".", "").replace(",", "").lstrip("0") for n in found}


def find_product(name: str | None, seed: Seed) -> SeedProduct | None:
    if not name:
        return None
    return next((p for p in seed.products if clean(p.name) == clean(name)), None)


def check(medicine: Medicine, resolutions: list[Resolution | None], seed: Seed) -> list[Flag]:
    flags: list[Flag] = []

    def flag(code: FlagCode, field: str, reason: str) -> None:
        flags.append(Flag(code=code, field=field, reason=reason))

    if not medicine.product_name:
        flag(
            "FIELD_UNREADABLE", "product_name", "The name could not be read. Copy it from the box."
        )
    if not medicine.dosage_form:
        flag("FIELD_UNREADABLE", "dosage_form", "The form could not be read. Copy it from the box.")

    for i, (item, found) in enumerate(zip(medicine.ingredients, resolutions, strict=True)):
        name_field, strength_field = f"ingredients.{i}.name", f"ingredients.{i}.strength"

        if not item.name or found is None:
            flag("FIELD_UNREADABLE", name_field, "The ingredient name could not be read.")
        elif found.status == "candidates":
            close = ", ".join(found.candidates)
            flag(
                "NAME_UNRESOLVED",
                name_field,
                f"We did not recognize this name. Close names: {close}.",
            )
        elif found.status == "unresolved":
            reason = "We did not recognize this name. Check the spelling against the box."
            if not found.rxnorm_available:
                reason += " The medicine name service could not be reached."
            flag("NAME_UNRESOLVED", name_field, reason)
        elif found.method == "fuzzy":
            reason = f"Matched to {found.ingredient} by similar spelling. Check it is the same."
            flag("NAME_UNRESOLVED", name_field, reason)

        if item.strength_value is None or not item.unit:
            flag("STRENGTH_MISSING", strength_field, "The number or the unit is blank.")
        elif item.strength_value <= 0:
            flag("STRENGTH_ODD", strength_field, "The strength should be more than zero.")
        elif normalize_unit(item.unit) not in UNITS:
            flag("STRENGTH_ODD", strength_field, f"“{item.unit}” is not a unit we expect here.")
        elif item.raw_text and not number_in_text(item.strength_value, item.raw_text):
            reason = f"{item.strength_value:g} does not appear in the text read from the box."
            flag("STRENGTH_ODD", strength_field, reason)

    product = find_product(medicine.product_name, seed)
    if product:
        flags += seed_mismatches(medicine, resolutions, product)
    return flags


def seed_mismatches(
    medicine: Medicine, resolutions: list[Resolution | None], product: SeedProduct
) -> list[Flag]:
    note = ""
    if product.status != "VERIFIED":
        note = " Our list is not checked yet, so either could be wrong."
    flags: list[Flag] = []

    if (
        medicine.dosage_form
        and product.dosage_form
        and clean(medicine.dosage_form) != clean(product.dosage_form)
    ):
        reason = f"Our list has this product as {product.dosage_form}.{note}"
        flags.append(Flag(code="SEED_MISMATCH", field="dosage_form", reason=reason))

    expected = {clean(i.name): i for i in product.ingredients}
    read = {
        clean(found.ingredient): (i, item)
        for i, (item, found) in enumerate(zip(medicine.ingredients, resolutions, strict=True))
        if found and found.ingredient
    }
    if set(read) != set(expected):
        names = ", ".join(i.name for i in product.ingredients)
        reason = f"Our list has different ingredients for this product: {names}.{note}"
        flags.append(Flag(code="SEED_MISMATCH", field="product_name", reason=reason))

    for key, (i, item) in read.items():
        listed = expected.get(key)
        if not listed or item.strength_value is None or not item.unit:
            continue
        same_unit = normalize_unit(item.unit) == normalize_unit(listed.unit or "")
        if item.strength_value != listed.strength_value or not same_unit:
            reason = f"Our list has {listed.strength_value:g} {listed.unit}.{note}"
            flags.append(
                Flag(code="SEED_MISMATCH", field=f"ingredients.{i}.strength", reason=reason)
            )
    return flags
