# PillKnows MVP v2.0

Understand your medicine. Manage your care.

A check marks working features or completed implementation steps. Release checks are separate.

## P0

- [x] Scan, upload, manual entry, label review and uncertainty flags
- [x] Sourced ingredient explanations and shared ingredient recognition
- [x] Compare sample labels, saved medicines and recent scans, then correct individual lines
- [x] Animated cabinet and medicine details
- [x] Implement local profile storage, user-entered recurrence and timeline logic
- [x] Connect Today, Cabinet, Scan, Insights and Profiles in App.tsx
- [x] Confirm schedules and record taken, skipped or missed times
- [x] Test profile separation, older cabinet migration and edits

## P1

- [x] Interactive ingredient visualization and cabinet animations
- [x] Reminders while the app is running and optional browser alerts
- [x] [Windows tray alarms](README.md#windows-alarms) for the local Windows edition with the browser closed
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
- [x] Check Windows and hosted browser OCR against the same public package image
- [x] Test all four practice reminders, restart and tab storage with a simulated clock
- [ ] Real-device testing with real packaging
- [ ] Measure hosted OCR reliability on a wider range of packages and devices
- [x] Publish v2 code to GitHub
- [x] Publish v2 to the hosted site and check the public URL

## Release checkpoint · 23 December 2026

**Ready for a guided demo.** All 79 backend tests passed. The local and public browser
suites each passed 16 applicable tests and skipped two specific to the other mode.
SQLite passed its integrity check and all 80 formulations matched the JSON catalog.
The [public demo](https://pillknows.brainycinch2.chatgpt.site/) and
[QR page](https://pillknows.brainycinch2.chatgpt.site/join/) both loaded.

**Hosted photo reading remains inconsistent.** On the same package image, two of
three hosted attempts read only the ingredient and one timed out. Correcting the
missing fields, saving, reloading and switching profiles worked. See the
[full evaluation](docs/FINAL-EVALUATION-2026-12-23.md) for the Windows comparison.

The [December 24 mobile browser checks](docs/MOBILE-CHECKS-2026-12-24.md) passed
in Chromium and WebKit using generated labels and the local public build.

**Next check** — Use a physical phone to scan the QR code and photograph real packages.
Check every field, including all ingredients on a combination label. Confirm and save,
reload, switch profiles and check a reminder with the app open.
