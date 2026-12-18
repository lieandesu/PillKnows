import pytest

from app.normalize import clean, resolve, strip_salts
from app.seed import Seed

from .conftest import SEED, down_lookup, fake_lookup


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("  Metformin  HCl ", "metformin hcl"),
        ("Amoxicillin (as trihydrate)", "amoxicillin as trihydrate"),
        ("ＡＣＥＴＡＭＩＮＯＰＨＥＮ", "acetaminophen"),
    ],
)
def test_clean(text, expected):
    assert clean(text) == expected


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("metformin hydrochloride", "metformin"),
        ("metformin hcl", "metformin"),
        ("losartan potassium", "losartan"),
        ("amlodipine besylate", "amlodipine"),
        ("amoxicillin trihydrate", "amoxicillin"),
        ("potassium chloride", "potassium chloride"),  # only salt words: keep it all
        ("sodium valproate", "sodium valproate"),  # a leading salt word stays
        ("magnesium hydroxide", "magnesium hydroxide"),
        ("sodium", "sodium"),
    ],
)
def test_strip_salts(name, expected):
    assert strip_salts(name) == expected


@pytest.mark.parametrize(
    ("text", "status", "method", "ingredient"),
    [
        ("Paracetamol", "resolved", "alias", "acetaminophen"),
        ("Acetaminophen", "resolved", "rxnorm", "acetaminophen"),
        ("placeholder-ingredient-a", "resolved", "fuzzy", "placeholder-ingredient-a"),
        ("placeholder ingredient a", "resolved", "fuzzy", "placeholder-ingredient-a"),
        ("zzzz", "unresolved", None, None),
        ("  ", "unresolved", None, None),
    ],
)
def test_resolve_order(text, status, method, ingredient):
    found = resolve(text, SEED, fake_lookup)
    assert (found.status, found.method, found.ingredient) == (status, method, ingredient)


# fuzz.ratio against a 20-letter name: 18 letters the same scores 90, 17 scores 85,
# 15 scores 75 and 14 scores 70.
@pytest.mark.parametrize(
    ("text", "status"),
    [
        ("abcdefghijklmnopqrxx", "resolved"),  # 90
        ("abcdefghijklmnopqxxx", "candidates"),  # 85
        ("abcdefghijklmnoxxxxx", "candidates"),  # 75
        ("abcdefghijklmnxxxxxx", "unresolved"),  # 70
    ],
)
def test_fuzzy_thresholds(text, status):
    seed = Seed(aliases={"other": "abcdefghijklmnopqrst"})
    assert resolve(text, seed, fake_lookup).status == status


def test_rxnorm_down_turns_close_match_into_candidate():
    found = resolve("placeholder-ingredient-a", SEED, down_lookup)
    assert found.status == "candidates"
    assert found.candidates == ["placeholder-ingredient-a"]
    assert not found.rxnorm_available
