import pytest

from app.local_reader import parse


def test_wrapped_package_text():
    result = parse(["+TopCare,", "health", "Ibuprofen", "Tablets usp, 200 mg", "200"])
    assert result.product_name == "TopCare health"
    assert result.dosage_form == "Tablets"
    (item,) = result.ingredients
    assert item.raw_text == "Ibuprofen\nTablets usp, 200 mg"
    assert (item.name, item.strength_value, item.unit) == ("Ibuprofen", 200, "mg")


@pytest.mark.parametrize(
    "lines",
    [
        ["Paracetamol", "200 tablets"],
        ["Paracetamol", "Take 500 mg"],
        ["Paracetamol", "???", "500 mg"],
        ["Paracetamol 5OO mg", "500 mg"],
        ["Paracetamol", "500 mg", "250 mg"],
        ["Paracetamol", "Ibuprofen", "200 mg"],
        ["Paracetamol", "500 mg /"],
    ],
)
def test_unclear_strength(lines):
    for item in parse(lines).ingredients:
        assert item.strength_value is None and item.unit is None


def test_separate_ingredient_pairs():
    result = parse(["Paracetamol", "500 mg", "Ibuprofen", "200 mg"])
    assert [i.strength_value for i in result.ingredients] == [500, 200]


def test_same_line_form():
    result = parse(["Ibuprofen Tablets USP, 200 mg"])
    assert result.dosage_form == "Tablets"
    assert result.ingredients[0].strength_value == 200
