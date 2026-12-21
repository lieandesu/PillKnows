"""PillKnows API. Run from backend/: uv run uvicorn app.main:app --reload"""

import asyncio
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response, UploadFile

from . import gemini, local_reader, rxnorm
from .flags import check, label_source
from .models import Medicine, ResolveResult
from .normalize import resolve
from .seed import load_seed

load_dotenv()

READER = os.getenv("PHOTO_READER", "gemini").lower()
MAX_PHOTO_BYTES = 10 * 1024 * 1024
PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.seed = load_seed()
    yield


app = FastAPI(title="PillKnows", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/reader")
def reader() -> dict[str, str]:
    return {"provider": READER}


class ScanResult(Medicine):
    # Transient review material, excluded from the resolution and cabinet models.
    review_lines: list[str] | None = None


# Plain def, not async: FastAPI runs it in a thread, so the slow Gemini call blocks nothing.
@app.post("/scan")
def scan(image: UploadFile, response: Response, request: Request) -> ScanResult:
    response.headers["Cache-Control"] = "no-store"
    if image.content_type not in PHOTO_TYPES:
        raise HTTPException(415, "Use a JPEG, PNG, WebP or HEIC photo.")
    data = image.file.read(MAX_PHOTO_BYTES + 1)
    if not data:
        raise HTTPException(400, "The photo is empty. Choose another photo.")
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(413, "The photo is larger than 10 MB.")
    if READER == "windows":
        try:
            lines = asyncio.run(local_reader.read_lines(data))
        except (ImportError, RuntimeError) as error:
            raise HTTPException(503, "Windows English OCR is unavailable.") from error
        except (OSError, ValueError, OverflowError) as error:
            raise HTTPException(422, "Try a smaller JPEG or PNG label photo.") from error
        return ScanResult(
            **local_reader.parse(lines, request.app.state.seed).model_dump(), review_lines=lines
        )
    if READER != "gemini":
        raise HTTPException(503, "Unknown photo reader.")
    try:
        return ScanResult(**gemini.read_box(data, image.content_type).model_dump())
    except gemini.GeminiNotConfigured as error:
        raise HTTPException(503, f"Photo reading is not set up. {error}") from error
    except gemini.GeminiFailed as error:
        raise HTTPException(502, f"The photo could not be read. {error}") from error


@app.post("/resolve")
def resolve_medicine(medicine: Medicine, request: Request) -> ResolveResult:
    seed = request.app.state.seed
    resolutions = [
        resolve(item.name, seed, rxnorm.find_ingredient) if item.name else None
        for item in medicine.ingredients
    ]
    return ResolveResult(
        label_source=label_source(medicine, seed),
        ingredients=resolutions,
        flags=check(medicine, resolutions, seed),
    )
