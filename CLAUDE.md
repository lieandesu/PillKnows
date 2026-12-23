# PillKnows

GenHacks 2026 solo entry, due Dec 26, 2026. The original PillTwin brief is `docs/KICKOFF.md`.
See `MVP-V2.md` for current implementation status and release checks.
`docs/TRD.md` is the source of truth but has not been supplied. If it appears, compare it
with this file and report conflicts before coding.

## Rules
- Build P0 only. No auth, Postgres, RAG, NetworkX or mobile app.
- Simple, typed, readable code. After each step, explain what and why in 3-4 sentences.
- Never invent medicine data. Mark placeholders UNVERIFIED. Real data needs a cited source.
- Never fake AI output. Show the error when a call fails.
- Secrets go in `.env` only. Read the model name from `GEMINI_MODEL`.
- Small commits. Stop at the end of each milestone.

## Safety (stand-in until the TRD is supplied)
- Record what a label says. Never diagnose, recommend, or advise on doses.
- Never say "safe", "no problems" or "verified".
- Nothing is saved until the user confirms. Unreadable fields stay blank.
- Every screen shows the "does not give medical advice" footer.
- Flags use an icon, words and a reason, never color alone.
- Text at least 18px, tap targets at least 44px.

## Layout
- `frontend/src/App.tsx` holds screen state. One file per screen. `ui.tsx` has shared parts.
- `frontend/src/types.ts` and `api.ts` define what the backend must return.
- Local checks use the backend. The public demo uses browser rules in `frontend/src/catalog.ts`.
- `backend/app/`: `main.py` (routes), `normalize.py` (clean, salts, alias, RxNorm, fuzzy),
  `flags.py` (the five reason codes), `gemini.py`, `rxnorm.py`, `seed.py` (read-only SQLite).
- `data/seed.json` builds `data/seed.sqlite` via `data/build_db.py`. It contains 80 sourced formulations.

## Commands
- `backend/`: `uv run uvicorn app.main:app --reload`, `uv run pytest`, `uv run ruff check . ../data`,
  `uv run python ../data/build_db.py`
- `frontend/`: `npm run dev`, `npm run typecheck`, `npm run lint`, `npm run test:care`,
  `npm run test:catalog`, `npm run build`, `npm run build:public`, `npm run test:e2e`
