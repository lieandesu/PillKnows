# PillKnows MVP v2.0

Understand your medicine. Manage your care.

A check marks working features or completed implementation steps. Release checks are separate.

## P0

- [x] Scan, upload, manual entry, label review and uncertainty flags
- [x] Sourced ingredient explanations and shared ingredient recognition
- [x] Animated cabinet and medicine details
- [x] Implement local profile storage, user-entered recurrence and timeline logic
- [x] Connect Today, Cabinet, Scan, Insights and Profiles in App.tsx
- [x] Confirm schedules and record taken, skipped or missed times
- [x] Test profile separation, older cabinet migration and edits

## P1

- [x] Interactive ingredient visualization and cabinet animations
- [x] Reminders while the app is running and optional browser alerts
- [x] Inventory estimates, low supply and expiration alerts
- [x] History, corrections and seven-day summary

## P2 and follow-up

- [x] Exportable profile summary
- [ ] Prescription interpretation
- [ ] Remote caregiver synchronization
- [ ] Multilingual explanations
- [ ] Refill forecasting
- [ ] Expand evidence-grounded AI beyond the curated ingredient guides

## Release checks

- [ ] Mobile and desktop layout checks
- [ ] Tests, lint, local build and public build
- [ ] Real-device testing with real packaging
- [ ] Publish v2 to GitHub and the hosted site

**Resume here** — Typecheck, lint, care and catalog tests, local build, public build and
public-mode browser tests pass (13 passed, 2 skipped by design). Local-mode browser tests
need the backend, which can't open `data/seed.sqlite` because Windows denies access to that
file. Fix its permissions or rebuild it, then run `npx playwright test` with the backend and
`npm run dev` running. Work is local and uncommitted. The previous public Git revision is 52fd136.
