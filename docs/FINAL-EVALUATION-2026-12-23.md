# PillKnows final evaluation

23 December 2026 · Windows · Node 24.20.0 · Chromium · working tree based on `8466322`

**Ready for a guided demonstration. Keep real-device acceptance open.** Use the sample pair for a predictable comparison. For a photo demonstration, show how to check and correct the extracted fields before saving. The public reader missed important details on the package tested.

## Results

| Check | Result | Coverage |
| --- | --- | --- |
| Backend | 79 passed | Python tests including catalog validation and failure recovery. Ruff passed. |
| Frontend | Passed | TypeScript, Oxlint, care tests, catalog checks for 80 formulations, local build and public build |
| Data | Passed | Read-only SQLite integrity check returned `ok`. All 80 product records across 68 names matched the JSON seed. |
| Local browser | 16 passed, 2 excluded by mode | Includes Windows OCR, simulated camera failure and manual recovery |
| Public build in local preview | 16 passed, 2 excluded by mode | Includes browser OCR, correction of saved and temporary labels, QR page, catalog matching and request checks |
| Reminder practice page | Passed | With an accelerated browser clock, alerts appeared at minutes 2, 4, 6 and 8 and again after restart. Records stayed in session storage. The chime control activated. Audible output was not measured. |
| Hosted smoke test | Mixed | The [homepage](https://pillknows.brainycinch2.chatgpt.site/) and [QR page](https://pillknows.brainycinch2.chatgpt.site/join/) returned HTTP 200. The sample comparison showed the expected overlap at 390 px. The QR image loaded and the link targeted the homepage. Package reading was inconsistent. |

The two browser runs exercise many of the same scenarios. Both cover saved records, migration, profiles, schedules, history corrections, supply, expiration, export and open-app reminders. Comparison and cabinet flows fit 320, 390 and 1280 px. The camera test uses a simulated device. The public preview tests reject unexpected external requests and API calls.

## Package reading

The additional test used a [DailyMed TopCare package image](https://dailymed.nlm.nih.gov/dailymed/image.cfm?setid=1a00c17f-9766-deaa-e063-6394a90a8d60&name=200ct.jpg) referenced by the project. Both readers received the same JPEG.

| Reader | Observed behavior |
| --- | --- |
| Local Windows OCR | Matched the expected name, ingredient, strength and unit. The confirmed cabinet entry survived reload. |
| Hosted English browser OCR | Two of three attempts recognized Ibuprofen. Both left the product name, form, strength and unit blank. The app flagged missing information for review. The other attempt timed out and offered manual entry. |

On the third attempt, I completed the blank fields in a disposable profile and confirmed the record. The saved name and strength survived reload. The record stayed out of the other profile's cabinet. The stored data contained no embedded image, blob URL or full transcript field. I tested correction after a partial scan. The separate manual recovery test ran locally with a simulated scan failure.

**Priority before relying on live scanning** — Measure reader download and processing time separately on mobile devices, then evaluate field completeness across several real packages. The timeout occurred in a fresh Chromium session. Its cause is unconfirmed.

One image cannot establish an accuracy rate. The 80-formulation catalog checks operate on text. They do not measure how often photos are read correctly. This evaluation covers software behavior only and does not establish clinical accuracy.

## Remaining release check

Use a physical phone to scan the QR code and photograph real packaging in typical lighting. Include a multi-ingredient label. Compare every line with the package, including any omitted ingredients. Correct and confirm the record, reload, switch profiles and check a reminder during its scheduled minute with the app open. Record the phone, browser and field-level discrepancies. Background notification delivery, cloud OCR and cross-browser behavior were outside this run.

## Run notes

The baseline includes uncommitted comparison and reminder work. The hosted homepage referenced the same main script and stylesheet filenames as the public build. No deployment was performed.

Six Python fixtures initially failed to create temporary directories. The full suite passed using a fresh writable base directory with the pytest cache provider disabled. The first public Playwright run stalled during preview shutdown after all cases completed. A repeat using the running preview exited successfully. The original run also reported 16 passes and exited successfully when the preview was stopped. All test servers were stopped.
