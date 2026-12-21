import pytest

from app.flags import check, number_in_text
from app.models import Ingredient, Medicine
from app.normalize import resolve

from .conftest import SEED, down_lookup, fake_lookup

GOOD = Ingredient(
    name="acetaminophen", strength_value=500, unit="mg", raw_text="Acetaminophen 500 mg"
)


def med(product="Some Box", form="tablet", **ingredient) -> Medicine:
    return Medicine(
        product_name=product, dosage_form=form, ingredients=[GOOD.model_copy(update=ingredient)]
    )


def flags_for(medicine: Medicine, lookup=fake_lookup):
    found = [resolve(i.name, SEED, lookup) if i.name else None for i in medicine.ingredients]
    return check(medicine, found, SEED)


def codes(medicine: Medicine) -> set[tuple[str, str]]:
    return {(f.code, f.field) for f in flags_for(medicine)}


def test_clean_reading_has_no_flags():
    assert codes(med()) == set()


SEEDED = {"name": "placeholder-ingredient-a", "raw_text": None}


@pytest.mark.parametrize(
    ("medicine", "expected"),
    [
        (med(product=None), ("FIELD_UNREADABLE", "product_name")),
        (med(form=None), ("FIELD_UNREADABLE", "dosage_form")),
        (med(name=None), ("FIELD_UNREADABLE", "ingredients.0.name")),
        (med(name="zzzz qqqq"), ("NAME_UNRESOLVED", "ingredients.0.name")),
        (med(name="placeholder-ingredient-x"), ("NAME_UNRESOLVED", "ingredients.0.name")),
        (med(strength_value=None), ("STRENGTH_MISSING", "ingredients.0.strength")),
        (med(unit=None), ("STRENGTH_MISSING", "ingredients.0.strength")),
        (med(strength_value=0), ("STRENGTH_ODD", "ingredients.0.strength")),
        (med(unit="kg"), ("STRENGTH_ODD", "ingredients.0.strength")),
        (med(strength_value=50), ("STRENGTH_ODD", "ingredients.0.strength")),
        (
            med(**SEEDED, product="Test Product", strength_value=20),
            ("SEED_MISMATCH", "ingredients.0.strength"),
        ),
        (
            med(**SEEDED, product="test product", strength_value=10, form="syrup"),
            ("SEED_MISMATCH", "dosage_form"),
        ),
        (med(product="Test Product"), ("SEED_MISMATCH", "product_name")),
    ],
)
def test_each_flag(medicine, expected):
    assert expected in codes(medicine)


def test_matching_seed_product_only_flags_the_fuzzy_name():
    medicine = med(**SEEDED, strength_value=10, product="TEST PRODUCT")
    assert codes(medicine) == {("NAME_UNRESOLVED", "ingredients.0.name")}


def test_rxnorm_down_offers_close_names():
    [flag] = flags_for(med(name="placeholder-ingredient-a", raw_text=None), down_lookup)
    assert flag.code == "NAME_UNRESOLVED"
    assert "Close names: placeholder-ingredient-a" in flag.reason


@pytest.mark.parametrize(
    ("value", "text", "expected"),
    [
        (500, "500 mg", True),
        (2.5, "2,5 mg", True),
        (25, "2.5 mg", False),
        (0.5, "5 mg", False),
        (0.125, "0,125 mg", True),
        (1000, "1,000 mg", True),
        (0.25, "0.25mg", True),
        (5, "Each 5 ml contains 250 mg", True),
        (50, "500 mg", False),
    ],
)
def test_number_in_text(value, text, expected):
    assert number_in_text(value, text) is expected


def test_no_ingredients():
    medicine = med().model_copy(update={"ingredients": []})
    assert ("FIELD_UNREADABLE", "ingredients") in codes(medicine)
