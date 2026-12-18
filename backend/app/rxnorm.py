"""RxNorm lookups (US National Library of Medicine). No key needed; max 20 requests/second."""

from dataclasses import dataclass

import httpx

BASE = "https://rxnav.nlm.nih.gov/REST"


class RxNormUnavailable(Exception):
    """RxNorm could not be reached or answered strangely. Not the same as "not found"."""


@dataclass(frozen=True)
class RxIngredient:
    rxcui: str
    name: str


# Only definite answers are cached. NLM asks clients to cache for 12-24 hours.
# shortcut: cache lives until restart and is unbounded, fine for a demo server.
_cache: dict[str, RxIngredient | None] = {}


def find_ingredient(name: str) -> RxIngredient | None:
    """The RxNorm ingredient (TTY=IN) for this name, or None. Brand names do not count."""
    if name in _cache:
        return _cache[name]
    try:
        with httpx.Client(base_url=BASE, timeout=5) as client:
            found = client.get("/rxcui.json", params={"name": name, "search": 2})
            found.raise_for_status()
            ids = found.json()["idGroup"].get("rxnormId", [])
            result = None
            if ids:
                props = client.get(f"/rxcui/{ids[0]}/properties.json")
                props.raise_for_status()
                properties = props.json()["properties"]
                if properties["tty"] == "IN":
                    result = RxIngredient(properties["rxcui"], properties["name"])
    except (httpx.HTTPError, KeyError, TypeError, ValueError) as error:
        raise RxNormUnavailable(str(error)) from error
    _cache[name] = result
    return result
