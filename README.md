# PillTwin

Keep a list of your medicines by photographing the box, checking what was read, and saving it.
PillTwin does not give medical advice.

The cabinet is stored only in your browser. Photos go to Google Gemini to be read; ingredient
names go to the US National Library of Medicine's RxNorm service to be matched.

## Run it

Needs Node 24 and [uv](https://docs.astral.sh/uv/). Use two terminals.

**Backend** (http://localhost:8000):

```
cd backend
copy .env.example .env        # then put your Gemini API key in .env
uv sync
uv run python ../data/build_db.py
uv run uvicorn app.main:app --reload
```

**Frontend** (http://localhost:5173):

```
cd frontend
npm install
npm run dev
```

To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the Network address
it prints. Without a Gemini key, typing a medicine in still works; photo scans show a setup error.

## Checks

- Backend, in `backend/`: `uv run pytest`, `uv run ruff check . ../data`
- Frontend, in `frontend/`: `npm run typecheck`, `npm run lint`, `npm run build`

## Seed data

`data/seed.json` holds 5 PLACEHOLDER products marked UNVERIFIED, so the pipeline can run.
Replace them with products checked against real boxes and give each a `source`. After editing,
rebuild with `uv run python ../data/build_db.py` (from `backend/`) and restart the backend.
The build refuses VERIFIED entries without a source.

## Attribution

This product uses publicly available data from the U.S. National Library of Medicine (NLM),
National Institutes of Health, Department of Health and Human Services; NLM is not responsible
for the product and does not endorse or recommend this or any other product.
