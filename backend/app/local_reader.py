"""Local English OCR. Only copy explicit label text into the review form."""

import re

from .models import Ingredient, Medicine
from .seed import Seed


async def read_lines(data: bytes) -> list[str]:
    from winrt.windows.globalization import Language
    from winrt.windows.graphics.imaging import (
        BitmapAlphaMode,
        BitmapDecoder,
        BitmapPixelFormat,
        BitmapTransform,
        ColorManagementMode,
        ExifOrientationMode,
    )
    from winrt.windows.media.ocr import OcrEngine
    from winrt.windows.storage.streams import DataWriter, InMemoryRandomAccessStream

    engine = OcrEngine.try_create_from_language(Language("en-US"))
    if not engine:
        raise RuntimeError("English OCR unavailable")
    with InMemoryRandomAccessStream() as stream:
        writer = DataWriter(stream)
        writer.write_bytes(data)
        await writer.store_async()
        stream.seek(0)
        decoder = await BitmapDecoder.create_async(stream)
        w, h = decoder.pixel_width, decoder.pixel_height
        if w * h > 64_000_000:
            raise ValueError("Image too large")
        scale = min(1, OcrEngine.max_image_dimension / max(w, h))
        transform = BitmapTransform()
        transform.scaled_width = max(1, int(w * scale))
        transform.scaled_height = max(1, int(h * scale))
        with await decoder.get_software_bitmap_async(
            BitmapPixelFormat.BGRA8,
            BitmapAlphaMode.IGNORE,
            transform,
            ExifOrientationMode.RESPECT_EXIF_ORIENTATION,
            ColorManagementMode.DO_NOT_COLOR_MANAGE,
        ) as bitmap:
            result = await engine.recognize_async(bitmap)
            return [line.text.strip() for line in result.lines]


# Match printed names covered by the guides or explicitly marked as active.
NAME = re.compile(r"^(?:paracetamol|acetaminophen|ibuprofen|cetirizine(?: hydrochloride)?)\b", re.I)
FORM = (
    r"(?:(?:film[- ]coated |enteric coated |chewable |effervescent |coated )?"
    r"(?:tablets?|caplets?)|(?:softgel )?capsules?|lozenges?|granules for solution|"
    r"(?:syrup|suspension)(?: \(oral drops\))?|oral (?:solution|suspension))"
)
AMOUNT = re.compile(
    rf"(?:(?P<before>{FORM})(?:,?\s+(?:USP|BP))?[, ]+\s*)?"
    r"(?P<value>\d{1,6}(?:\.\d{1,6})?)\s*"
    r"(?P<unit>(?:mcg|mg|g|µg|IU|%)(?:\s*/\s*(?:\d+(?:\.\d+)?\s*)?mL)?)"
    rf"(?:\s+(?P<after>{FORM}))?",
    re.I,
)
BRAND = re.compile(r"(?:brand(?: name)?\s*:\s*(.+?)|(Biogesic|Tempra Forte))[®™]?", re.I)


def ingredient_name(line: str, pattern: re.Pattern) -> re.Match | None:
    text = re.sub(r"^active ingredients?\s*:\s*", "", line, flags=re.I)
    match = pattern.match(text) or NAME.match(text)
    if text != line and not match:
        match = re.match(r"[A-Za-z]+(?:[ -][A-Za-z]+){0,3}(?=\s+\d|$)", text)
    return match


def parse(lines: list[str], seed: Seed | None = None) -> Medicine:
    products = [p for p in (seed or Seed()).products if p.status == "VERIFIED"]
    brands = {p.name.casefold() for p in products}
    vocabulary = {item.name for p in products for item in p.ingredients}
    terms = "|".join(
        re.escape(t).replace(r"\ ", r"\s+") for t in sorted(vocabulary, key=len, reverse=True)
    )
    pattern = re.compile(rf"^(?:{terms})\b" if terms else r"(?!)", re.I)
    expanded = []
    for line in lines:
        parts = re.split(r"\s*(?:\+|;)\s*", line)
        if len(parts) > 1 and all(ingredient_name(part, pattern) for part in parts):
            expanded.extend(parts)
        else:
            expanded.append(line)
    lines = expanded
    ingredients = []
    brand = form = None
    lines = [line.strip() for line in lines]
    names = [ingredient_name(line, pattern) for line in lines]
    for index, (line, match) in enumerate(zip(lines, names, strict=True)):
        following = lines[index + 1] if index + 1 < len(lines) else ""
        title = re.sub(r"[\u00ae\u2122]", "", line).strip()
        if title.casefold() in brands:
            brand = title
        elif product := BRAND.fullmatch(line):
            brand = product[1] or product[2]
        # A two-line logo can include a cross and punctuation from the artwork.
        elif (
            index == 0
            and line.strip("+,®™ ").casefold() == "topcare"
            and following.casefold() == "health"
            and any(names)
        ):
            brand = f"{line.strip('+,®™ ')} {following}"
        if not form and re.fullmatch(FORM, line, re.I):
            form = line
        if not match:
            continue

        raw = line
        suffix = match.string[match.end() :].strip()
        suffix = re.sub(r"^(?:[:]|\.{3,}|\u2026+)\s*", "", suffix)
        amount = AMOUNT.fullmatch(suffix)
        # Never search through intervening text or replace an unclear printed strength.
        previous = names[index - 1] if index else None
        if not suffix and not (previous and not previous.string[previous.end() :].strip()):
            candidate = AMOUNT.fullmatch(following)
            next_line = lines[index + 2] if index + 2 < len(lines) else ""
            if candidate and not AMOUNT.fullmatch(next_line):
                amount = candidate
                raw += "\n" + following
        if amount:
            form = form or amount["before"] or amount["after"]
        ingredients.append(
            Ingredient(
                name=match[0],
                raw_text=raw,
                strength_value=float(amount["value"]) if amount else None,
                unit=amount["unit"] if amount else None,
            )
        )
    return Medicine(product_name=brand, dosage_form=form, ingredients=ingredients)
