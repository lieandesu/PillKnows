# PillKnows mobile browser checks

24 December 2026 · Windows · Playwright · Local preview of `frontend/dist-public`

**Real-device acceptance remains open.** Both browser engines read two clean
test images and saved the confirmed records. The [December 23 hosted photo
results](FINAL-EVALUATION-2026-12-23.md#package-reading) still apply. This run
did not exercise a physical camera, a mobile network or the hosted reader.

## Results

Both Playwright device presets passed these checks using touch input.

- The QR image loaded on the join page. The sample comparison showed two
  matching lines for Paracetamol and fit the viewport without horizontal scrolling.
- The Biogesic test image produced the expected name, form, ingredient, strength
  and unit. The Bioflu image matched the name, form and all three ingredient
  names, strengths and units in the [catalog](../data/seed.json).
- Both confirmed entries appeared in their respective cabinets after reload.
  The Bioflu entry was saved in a new test profile. Switching to Me showed an
  empty profile.
- With the app open, the reminder appeared when the simulated clock advanced
  from 09:30 to the scheduled minute of 09:31. Background delivery and audio
  were outside this check.

## Reader timing

Each row represents one run. Times start when the test supplied the PNG file.
The first column of times ends when the browser finished fetching the English
reader data. The second ends when the ingredient field appeared.

| Playwright preset | Generated label | Reader data loaded | Review visible |
| --- | --- | ---: | ---: |
| Chromium, Pixel 7 | Biogesic | 11.57 s | 18.98 s |
| WebKit, iPhone 13 | Biogesic | 1.83 s | 2.75 s |
| Chromium, Pixel 7 | Bioflu | 1.67 s | 2.93 s |
| WebKit, iPhone 13 | Bioflu | 1.56 s | 2.95 s |

Both images used black text on white. The Bioflu image used one line per
ingredient from the catalog, with the name and form on separate lines above.
These timings include browser startup work for the reader and local file
transfer. They cannot predict phone performance or accuracy on real packaging.

## Physical phone follow-up

Scan the [hosted QR code](https://pillknows.brainycinch2.chatgpt.site/join/)
with a phone. Use public packaging without personal details and include one
combination label. Record the device, browser, connection, time to review and
each missing or incorrect field before correcting the record. Check every
ingredient against the package, confirm, reload, switch profiles and observe
an open-app reminder during its scheduled minute.
