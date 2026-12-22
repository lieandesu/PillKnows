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

- [x] Mobile and desktop layout checks at 320, 390 and 1280 pixels
- [x] Tests, lint, local build and public build
- [ ] Real-device testing with real packaging
- [x] Publish v2 code to GitHub
- [x] Publish v2 to the hosted site and check the public URL

**Release checkpoint (Dec 21)** — GitHub main includes v2 at `33a1834`. SQLite opened
read-only and passed its integrity check without a rebuild or permission change. All 79
backend tests passed. The local and public browser suites each cover 13 applicable tests,
with two skipped by mode. Today, Plan, Insights and Profiles fit the three widths above.

**Published** — [PillKnows v2](https://pillknows.brainycinch2.chatgpt.site/) is live.
The public homepage, v2 script and [QR page](https://pillknows.brainycinch2.chatgpt.site/join/)
all returned HTTP 200 without sign-in.

**Resume here** — Test the public link on a phone with real packaging. Compare the
extracted fields with the box, confirm, save, reload and check profile separation
and reminders while the app is open.
