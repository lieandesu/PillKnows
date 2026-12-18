"""PillTwin API. Run from backend/: uv run uvicorn app.main:app --reload"""

from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, UploadFile

from . import gemini, rxnorm
from .flags import check
from .models import Medicine, ResolveResult
from .normalize import resolve
from .seed import load_seed

load_dotenv()

MAX_PHOTO_BYTES = 10 * 1024 * 1024
PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.seed = load_seed()
    yield


app = FastAPI(title="PillTwin", lifespan=lifespan)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


# Plain def, not async: FastAPI runs it in a thread, so the slow Gemini call blocks nothing.
@app.post("/scan")
def scan(image: UploadFile) -> Medicine:
    if image.content_type not in PHOTO_TYPES:
        raise HTTPException(415, "Use a JPEG, PNG, WebP or HEIC photo.")
    data = image.file.read(MAX_PHOTO_BYTES + 1)
    if len(data) > MAX_PHOTO_BYTES:
        raise HTTPException(413, "The photo is larger than 10 MB.")
    try:
        return gemini.read_box(data, image.content_type)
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
    return ResolveResult(ingredients=resolutions, flags=check(medicine, resolutions, seed))
