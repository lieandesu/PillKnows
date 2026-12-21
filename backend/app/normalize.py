"""Turn an ingredient name read from a box into a standard ingredient name.

Order: clean the text and strip salt words, the seed alias table, RxNorm, then fuzzy
matching against seed names.
"""

import re
import unicodedata
from collections.abc import Callable

from rapidfuzz import fuzz, process

from .models import Resolution
from .rxnorm import RxIngredient, RxNormUnavailable
from .seed import Seed

RESOLVE_SCORE = 90
CANDIDATE_SCORE = 75

# Words naming the salt of a drug, not the drug, as in "metformin hydrochloride".
SALT_WORDS = {
    "acetate", "besilate", "besylate", "bitartrate", "bromide", "calcium", "carbonate",
    "chloride", "citrate", "disodium", "fumarate", "hcl", "hydrobromide", "hydrochloride",
    "hyclate", "magnesium", "maleate", "mesilate", "mesylate", "nitrate", "phosphate",
    "potassium", "sodium", "succinate", "sulfate", "sulphate", "tartrate",
}  # fmt: skip
WATER_WORDS = {"monohydrate", "dihydrate", "trihydrate", "hemihydrate", "anhydrous"}


def clean(text: str) -> str:
    """Lowercase, plain letters and digits, single spaces."""
    text = unicodedata.normalize("NFKC", text).lower()
    return " ".join(re.sub(r"[^\w\s-]", " ", text).split())


def strip_salts(name: str) -> str:
    """Drop trailing salt words, but keep names made only of them, like "potassium chloride"."""
    words = name.split()
    while len(words) > 1 and words[-1] in WATER_WORDS:
        words.pop()
    while len(words) > 1 and words[-1] in SALT_WORDS and words[-2] not in SALT_WORDS:
        words.pop()
    return " ".join(words)


Lookup = Callable[[str], RxIngredient | None]


def resolve(text: str, seed: Seed, lookup: Lookup) -> Resolution:
    name = strip_salts(clean(text))
    if not name:
        return Resolution(status="unresolved", method=None, ingredient=None)

    if name in seed.aliases:
        return Resolution(status="resolved", method="alias", ingredient=seed.aliases[name])

    printed = clean(text)
    if any(
        printed == clean(i.name)
        for product in seed.products
        if product.status == "VERIFIED"
        for i in product.ingredients
    ):
        return Resolution(status="resolved", method="catalog", ingredient=printed)

    rxnorm_available = True
    try:
        found = lookup(name)
        if found:
            return Resolution(
                status="resolved", method="rxnorm", ingredient=found.name, rxcui=found.rxcui
            )
    except RxNormUnavailable:
        rxnorm_available = False

    matches = process.extract(
        name, seed.ingredient_names, scorer=fuzz.ratio, score_cutoff=CANDIDATE_SCORE, limit=3
    )
    # Without RxNorm, a close spelling may be a different real medicine, so only suggest it.
    if matches and matches[0][1] >= RESOLVE_SCORE and rxnorm_available:
        return Resolution(status="resolved", method="fuzzy", ingredient=matches[0][0])
    return Resolution(
        status="candidates" if matches else "unresolved",
        method=None,
        ingredient=None,
        candidates=[match[0] for match in matches],
        rxnorm_available=rxnorm_available,
    )
