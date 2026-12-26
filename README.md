# PillKnows

**Understand your medicine. Manage your care.**

Photograph a package or enter its label, check each field, explore the ingredients and optionally
save the medicine. PillKnows does not give medical advice.

## MVP v2 in this workspace

See the [progress checklist](MVP-V2.md), [final evaluation](docs/FINAL-EVALUATION-2026-12-23.md)
and [three-minute demo script](docs/PillKnows-3-minute-demo.md).

**Try the demo without typing.** Choose **Try demo profile** on an empty Today screen
or under **Profiles**. Open the cabinet to see five catalog labels, or choose
**Compare my labels → Compare** to find the shared ingredient in Biogesic and Bioflu.
The demo includes two practice schedules, seven days of fictional records, supply
alerts and a reminder preview. Demo schedules never set browser or Windows alarms.
Changes stay in this tab across reloads. **Profiles → Reset demo** restores the
examples. **Exit demo** discards demo changes and returns to your personal profile.

The December 23 evaluation found inconsistent photo recognition on the hosted site.
Use the sample labels for a guided demo. When scanning, check every line against the
package and use manual entry if the reader times out. Physical-phone testing is still open.

1. Open **Profiles** and choose or create a profile. All profiles share this browser.
   They are separate records, accessible to anyone with access to the browser.
2. Use **Scan** to upload a package, try an example or enter a label. Confirm the fields,
   then choose **Add to My Cabinet**.
3. In **Cabinet**, open a medicine and choose **Add schedule**. Copy existing instructions,
   choose the times, dates and recurrence, then review and confirm. One schedule per medicine
   supports multiple daily times. Changing it replaces the plan and keeps recorded history.
4. Use **Today** to record taken, skipped or missed times. Past unrecorded times remain open.
   Times follow the device clock. On the website, keep the app running during the scheduled
   minute. Optional browser alerts are under **Profiles → Settings**. For alarms after closing
   the browser on a Windows PC, use the [Windows edition](#windows-alarms).
5. Under **Inventory & expiration**, enter your own counts and low threshold.
   Estimated supply assumes the same quantity per Taken record. A recount starts a new balance.
   Expiration alerts appear within 30 days of the entered date.
6. **Insights** shows ingredient connections, corrections, a seven-day summary of recorded
   statuses and a private text export. Personal summaries exclude examples and unrecorded times.
   Explore and Evidence are also available here.

The first successful save migrates the previous local cabinet to **Me** at the same site address.
Profile names, schedules, usage history and supply records stay in local browser storage.
Clearing site data removes them. A downloaded summary contains personal details.

## Windows alarms

Launch **PillKnows** from the Windows Start menu after installation. It opens
[the Windows edition](http://127.0.0.1:18787/) in your default browser. This address has its
own cabinet. Schedules saved on the hosted site or at another address do not transfer.
Use the same browser profile each time.

1. Save a label, open it in **Cabinet**, choose **Add schedule** and check **Remind me**.
2. Review and confirm. Wait for the Windows alarm update to finish. If an error appears,
   retry before closing the browser. The previous schedule might still be active.
3. Close the browser. Leave the tray helper running, stay signed in and keep the PC awake.
   Right-click the PillKnows tray icon and choose **Test alarm** to check your volume.
4. **Dismiss** silences the alert without recording a status. **Open PillKnows** opens the
   cabinet. Use **Manage schedule** to change or stop recurring alarms.

The Windows helper checks local time every second. Simultaneous reminders share a popup.
Sound repeats for up to a minute. A muted PC, sleep, shutdown or sign-out can prevent
delivery. Missed alarms are not replayed. The tray menu can pause alarms by exiting.

The helper listens only on this PC. It stores schedule dates, weekdays, times, a random
browser identifier and revision number in `%LOCALAPPDATA%\PillKnows\alarms.json`.
No medicine names, instructions, photos or profile names go to the alarm file.
Clearing site data does not clear Windows alarms. Close the local tabs and choose
**Reset alarms** from the tray to clear the file and change the paired browser.
Reopening a cabinet with reminders enabled restores those alarms.

### Install or update on Windows

Use the .NET 10 SDK and Node 24. Exit the tray helper first. From the project root
in PowerShell, run the following commands.

```powershell
npm.cmd ci --prefix frontend
npm.cmd run build:public --prefix frontend
dotnet build windows/PillKnows.csproj -c Release
.\windows\Test.ps1
.\windows\Install.ps1 -StartAtSignIn
```

The installer publishes to `%LOCALAPPDATA%\PillKnows\App`, creates a Start menu shortcut
and starts the helper. Omit `-StartAtSignIn` to skip creating a Startup shortcut.
To disable automatic startup, remove **PillKnows alarms** from `shell:startup`.
The test uses a separate local port, temporary browser and silent popup.

## Public demo

Open [PillKnows](https://pillknows.brainycinch2.chatgpt.site/) or share the
[QR screen](https://pillknows.brainycinch2.chatgpt.site/join/). Anyone with the link
can visit before, during or after the hackathon. No laptop server or login is needed.

The public version reads English photos in the browser using Tesseract.js and checks exact
names against the built-in catalog and guides. It downloads the reader on the first scan.
It never sends photos or typed label details to the Python backend, Gemini or RxNorm.
Compare every field with the original label. Cabinets are separate for each browser and site address.

Run `npm ci` and `npm run build:public` in `frontend/` to produce `dist-public/`.
For the public browser tests, set `TEST_PUBLIC=1` and run `npm run test:e2e` after building.
The tests start their own preview. Rebuild and redeploy the static output to update the public site.
If the public address changes, update `frontend/public-assets.mjs`, the QR test and
`docs/pillknows-qr.svg` together.

## Local version

The cabinet is stored only in your browser. The Windows reader processes photos on the backend computer. The optional Gemini reader sends photos to Google. Ingredient
names go to the US National Library of Medicine's RxNorm service to be matched.

## Run it

Needs Node 24 and [uv](https://docs.astral.sh/uv/). Use two terminals.

**Backend** (http://localhost:8000):

```
cd backend
copy .env.example .env        # Windows English OCR by default. For cloud OCR set PHOTO_READER=gemini and fill in the key.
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

For a phone preview on trusted Wi-Fi, run `npm run dev -- --host` and open the Network address
it prints. Live camera preview needs HTTPS or localhost. On plain HTTP use the device camera
picker or upload. Do not send personal information over an insecure connection.

## Try the demo

On **Today** or **Scan**, choose **Try two sample labels**, then **Compare**.
Biogesic and Bioflu show the shared ingredient and their published formulations.
This comparison leaves the cabinet unchanged.

With two saved labels or recent confirmed scans, choose **Compare my labels**.
Tap a line under **Show me on the label** to correct it. Confirming updates the
comparison and the saved entry, if any. Unsaved scans remain temporary.
Check every active ingredient against the original packages. The reader can
miss whole lines. Matching uses recognized names, including paracetamol and
acetaminophen, and keeps the original scan text visible.

The public demo and local Windows reader work without a Gemini key.
Open Scan, choose Biogesic, confirm its details, and add it to My Cabinet. Repeat with Tempra Forte.
Tap their shared ingredient. Both entries are marked as examples, separate from scans.

In the current workspace build, open **Evidence** to see catalog coverage and compare
four complete examples with copies missing a strength. Each comparison runs the browser
catalog rules on existing text. It does not measure photo recognition accuracy.
Choose **Review an unclear label** on Scan to try correcting one yourself.
The example map is separate from your cabinet.

Ingredient guides live in `frontend/src/knowledge.ts`
with publisher URLs. Product label references require a matching formulation. Connections are
computed locally over confirmed label entries. Unknown or uncertain names may leave gaps.
They are not a drug interaction check.
Photos are temporary. Unsaved recent scans are held in memory until refresh.

## Checks

- Backend, in `backend/`: `uv run pytest`, `uv run ruff check . ../data`
- Frontend, in `frontend/`: `npm run typecheck`, `npm run lint`, `npm run test:care`, `npm run test:catalog`, `npm run build`
- Browser tests, with both servers running on their default ports, in `frontend/`:
  install the test browser once with `npx playwright install chromium` or set `TEST_BROWSER`
  to an installed Chromium browser executable. Run `npm run test:e2e`. The camera test uses
  a simulated device and an error response, and sends no photos to Google.

### Standalone reminder practice

From `frontend/`, run `node build-reminder-demo.mjs` and open
`work/PillKnows-Reminder-Test.html` from the project root. Keep the tab open.
Practice reminders appear about 2, 4, 6 and 8 minutes after setup. The optional test
chime is specific to this page. **Restart test** replaces only this tab's practice
records. This generated page uses session storage and is excluded from Git.

## Philippine OTC catalog

`data/seed.json` contains 80 formulations under 68 product names for the public demo.
Open **Explore** to search by brand or ingredient, browse all labels and open each source.
The catalog includes 41 formulations from Philippine FDA records, 31 from Unilab
and 8 from Strepsils Philippines. It is a selection of published labels, not a live
registration or availability check. Ingredient guides are separate from label records.

Keep one record per brand, dosage form and complete set of ingredient names, strengths
and units. Keep liquid denominators and salt names as printed. A brand alone never fills
in missing text. Different spellings and salt forms may leave gaps in shared ingredients.
The reference link requires a matching form and complete formulation.

When adding a product, check the Philippine label or registration, include its HTTPS
source, and keep prescription variants out of the demo. Run `uv run python ../data/build_db.py`
and `uv run pytest` in `backend/`. The builder validates records and replaces SQLite only
after a successful build. Restart the backend. Run `npm run test:catalog` in `frontend/`
to exercise every formulation in the browser reader. The public site reads the JSON
directly at build time, so rebuild and publish the public version separately.

## Attribution

This product uses publicly available data from the U.S. National Library of Medicine (NLM),
National Institutes of Health, Department of Health and Human Services; NLM is not responsible
for the product and does not endorse or recommend this or any other product.

## Windows photo review

With PHOTO_READER=windows, install English OCR on the Windows backend computer.
The reader can miss brands and ingredients. Expand “Compare with text read from photo”
to check the text against the package. If no name was recognized, “Review photo and
enter details” keeps the photo available for manual entry. The full transcript is temporary.
Saved entries include the confirmed fields and any ingredient source lines.

The Windows browser test generates a split-line example by default. For the real package
test, set TEST_LABEL to a local copy of the
[DailyMed TopCare label](https://dailymed.nlm.nih.gov/dailymed/image.cfm?setid=1a00c17f-9766-deaa-e063-6394a90a8d60&name=200ct.jpg)
and run npm run test:e2e -- --grep "Windows OCR" from frontend.
