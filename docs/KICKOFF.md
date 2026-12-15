You are helping me build PillTwin, my solo entry for the GenHacks 2026 hackathon (submission deadline Dec 26, 2026). Read docs/TRD.md fully before doing anything. It is the source of truth. If anything I say below conflicts with it, tell me instead of guessing.

HOW WE WORK
- Start in plan mode. Propose a plan for Milestone 1 only and wait for my approval before editing files.
- Build only what the TRD lists as P0. No auth, no Postgres, no pgvector/RAG, no NetworkX, no mobile app.
- Keep the code simple, typed, and readable. I want to understand it. After each step, explain in 3-4 sentences what you did and why.
- Never invent medicine data. Seed products, strengths, and label text must come from me or from fetched, cited sources. Any placeholder entry must be clearly marked UNVERIFIED.
- Never fake AI output. If the Gemini call fails, surface the error.
- The safety rules in the TRD ("Safety and positioning") are hard requirements for every screen and string you write.
- Secrets go in .env files only. Add .gitignore and .env.example. Never commit keys.
- Initialize a fresh git repo and make small commits with clear messages.
- Do not hardcode a Gemini model name. Read it from the GEMINI_MODEL env var, and check the current Gemini API docs for a fast, low-cost vision model that supports structured JSON output.

MILESTONE 1 (Dec 16-18): scan -> confirm -> save
1. Scaffold: /backend (Python 3.11+, FastAPI, pytest, ruff), /frontend (Vite + React + TypeScript + Tailwind), /data (seed JSON + a build script that produces a read-only SQLite file), README with run commands, and a CLAUDE.md that summarizes these rules and the commands.
2. Backend endpoints:
   - GET /health
   - POST /scan: accepts an image, calls Gemini vision with structured JSON output, returns product name, dosage form, and per ingredient: name, strength value, unit, and the exact text read. Unreadable fields are null, never guessed.
   - POST /resolve: ingredient normalization in the TRD's order: clean the text and strip salt words, then the seed alias table, then the RxNorm API, then RapidFuzz (90 or higher resolves, 75 to 89 returns candidates, below 75 is unresolved).
3. Uncertainty flags: implement the four checks from the TRD table (unresolved name, missing or odd strength, unreadable field, seed mismatch) as deterministic code with reason codes. Do not use the model's own confidence score.
4. Seed data: a script that builds the SQLite file from data/seed.json. Create about 5 placeholder entries marked UNVERIFIED so the pipeline can run. I will replace them with products I verify against real boxes.
5. Frontend: a Scan screen (file input that can open the phone camera, plus a manual-entry link), a Confirm screen (editable fields, amber flags that show an icon, words, and the reason, one clear confirm button), and a Cabinet list that reads from localStorage. Body text at least 18px, tap targets at least 44px.
6. Tests: table-driven pytest cases for normalization and for each flag; the frontend must pass type-checking.

DEFINITION OF DONE
I can run backend and frontend locally with the documented commands, upload a photo of a real medicine box, see the extracted fields with flags, confirm, and still see the medicine in the cabinet after a page reload.

When Milestone 1 is done, stop and give me a short summary plus anything you were unsure about. Do not start Milestone 2.