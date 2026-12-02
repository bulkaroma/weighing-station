# Weighing Station

Scan the QR code on a can, weigh it on a Bluetooth or RS-232 scale, and keep a record that syncs to Google Sheets. Works offline.

- Scan QR codes with the phone camera, a PC webcam, or a handheld USB/Bluetooth QR scanner
- Live weight display with stable indicator, tare and target check
- Every record is saved on the device first (no internet needed), then **Sync now** sends new records to a Google Sheet; records are never added twice
- The QR code is split into columns (default: Product code, Batch no, Pack size, Part 4, Part 5), editable in Settings
- Warns when a can's code has already been recorded
- Detects the scale's TARE / ZERO button: the empty can's weight is captured as the tare and saved with the record (sheet column **Tare weight**)
- Formula mode, CSV/Excel export, installable as an app on Android and Windows

No build step and no server code. It's a static site.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app |
| `google-apps-script.gs` | The script that goes inside your Google Sheet (the app's **Copy setup script** button gives you this with your key filled in) |
| `sw.js` | Lets the app open and record without internet |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`, `favicon.svg` | App name and icons for "Install app" / "Add to Home screen" |
| `vercel.json` | Hosting settings for Vercel |

## Deploy on Vercel

1. Upload these files to a GitHub repository (all files at the top level).
2. On vercel.com: **Add New → Project → Import** the repository. Framework preset: **Other**. Click **Deploy**.

Every change pushed to GitHub redeploys automatically.

## Connect a Google Sheet (one time)

1. Create a blank Google Sheet (sheets.new).
2. **Extensions → Apps Script**, delete what's there.
3. In the app: **Settings → Google Sheet sync → Copy setup script**, paste it into Apps Script and click **Save**.
4. **Deploy → New deployment → Web app**, Execute as **Me**, Who has access **Anyone**, then **Deploy** and **Authorize access**.
5. Copy the Web app URL (ends in `/exec`) into the app and press **Test connection**.
6. Other devices: same URL and same sync key, and a different device name.

Records go into the **Weighings** tab. Columns: Weighed at, QR code, the code's parts, Net weight, Unit, Gross, App tare, Stable, Note, Device, Record ID, Synced at.

## Use it

- **Android:** pair the scale in Bluetooth settings, open the site in Chrome, tap **Connect scale**.
- **Windows:** pair the scale, open the site in Chrome or Edge, click **Connect scale** and choose the *Outgoing* COM port.
- iPhone can't connect to the scale (iPhone browsers have no Bluetooth serial).
