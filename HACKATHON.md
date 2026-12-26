# PillKnows public and judge access

## Public link for slides, submissions and visitors

Share **https://pillknows.brainycinch2.chatgpt.site/** before, during and after the event.
Project the [QR screen](https://pillknows.brainycinch2.chatgpt.site/join/) or print
[the QR code](docs/pillknows-qr.svg). This hosted version needs no sign-in, shared Wi-Fi,
tunnel or running laptop. On **Today**, choose **Try two sample labels**, then **Compare**
to show the shared ingredient in Biogesic and Bioflu. The sample comparison leaves the
cabinet unchanged.

Follow the [three-minute demo script](docs/PillKnows-3-minute-demo.md) for the recording.
The [December 23 evaluation](docs/FINAL-EVALUATION-2026-12-23.md) found incomplete
reads and a timeout on public packaging. Keep the original package visible, correct
missing fields and use **Enter manually** if the reader times out.

Public visitors can scan English packaging on their device, enter a label manually or try the
examples. The reader downloads on first use. Public checks use the built-in catalog only.
In **Explore**, search for **Biogesic** to show the four formulations and their source
links. Search for **Bonamine** to demonstrate two strengths of the same chewable tablet.
The catalog contains 80 formulations under 68 product names. It does not cover every
Philippine OTC product.
Keep the laptop setup below as a fallback for Windows OCR or limited connectivity.

## Preloaded demo profile

On a build with **Try demo profile**, select it on Today or under Profiles.
Choose **Open demo cabinet** to browse five saved labels, or **Compare my labels → Compare**
to see the overlap in the first two. Under **Insights**, correct a practice record
to show the summary changing. Use **Profiles → Reset demo** between judges or
**Exit demo** to discard demo changes. The reminder preview sets no alarms.

## Temporary remote fallback with Windows OCR

On this Windows laptop double-click **Start-Remote.cmd** before judging.
It uses the built frontend, local catalog and Windows English reader. It needs internet
and the Cloudflare client installed in backend/.venv/cloudflared.exe.
Wait for “Registered tunnel connection”. Open the printed Judge link on a phone with
Wi-Fi turned off. Try the Biogesic example before sharing the link in the judging chat.
Use the QR screen link on slides or the projector. No shared Wi-Fi is needed.

Keep the terminal open and laptop awake. This is a public temporary link.
Anyone with it can submit photos through Cloudflare to this computer. Use only example
labels or public packaging. Ctrl+C stops sharing. A restart creates a different link,
so never print this URL in advance. If the venue blocks tunnels, use the local setup below.

## Before the event

On the presentation laptop, run the README setup once and run `npm run build` in frontend.
Use Windows OCR and a trusted private hotspot. Test with a second phone on the same network.
Keep the laptop plugged in and awake.

## At the table

1. Connect the laptop to the hotspot first. Double-click **Start-PillKnows.cmd**.
2. Open the printed address ending in **/join** on the laptop and press F11.
3. Have judges join the same network and scan the QR code. Keep the terminal open.
4. Try Biogesic, confirm the example, and add it to My Cabinet. Repeat with Tempra Forte.
   Open their shared ingredient. Explain that the connection shows matching names only.
5. For OCR, use public packaging with no personal details. The local connection is unencrypted.
   On phones, Scan medicine opens the device picker. Upload photo also works.
6. Press Ctrl+C in the server window after the demo. Restart after any network change.

## Fallbacks

If a phone cannot connect, check that both devices use the same network and that Windows allows
the app on trusted private networks. Guest Wi-Fi may isolate devices. Switch to a trusted hotspot
and restart. If the QR page says laptop preview only, demonstrate on the laptop.
For an explicit laptop-only launch, run `backend\.venv\Scripts\python.exe backend\present.py 127.0.0.1`
from the project folder. Open http://127.0.0.1:8787/.

The example labels and built-in guides work without internet after setup. External references
and some ingredient lookups require internet. Cabinets are per browser and address. Use a fresh
private window for a clean demo instead of deleting an existing cabinet.
