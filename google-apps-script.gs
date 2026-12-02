/**
 * Weighing Station → Google Sheet
 *
 * Paste this whole file into your Google Sheet: Extensions → Apps Script.
 * Then: Deploy → New deployment → Web app
 *       Execute as: Me    ·    Who has access: Anyone
 * Copy the Web app URL (ends in /exec) into the app: Settings → Google Sheet sync.
 *
 * SYNC_KEY must be exactly the same as the "Sync key" in the app.
 */
const SYNC_KEY = '__SYNC_KEY__';
const SHEET_NAME = 'Weighings';

// The app calls this to test the connection.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.key !== SYNC_KEY) return reply_({ ok: false, error: 'Wrong sync key' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME);
  return reply_({
    ok: true,
    spreadsheet: ss.getName(),
    url: ss.getUrl(),
    sheet: SHEET_NAME,
    rows: sh ? Math.max(0, sh.getLastRow() - 1) : 0
  });
}

// The app sends records here when you press Sync.
function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply_({ ok: false, error: 'Bad request' });
  }
  if (body.key !== SYNC_KEY) return reply_({ ok: false, error: 'Wrong sync key' });

  const lock = LockService.getScriptLock();   // two devices syncing at once take turns
  lock.waitLock(30000);
  try {
    return reply_(Object.assign({ ok: true }, append_(body)));
  } catch (err) {
    return reply_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    lock.releaseLock();
  }
}

function append_(body) {
  const columns = body.columns || [];
  const rows = body.rows || [];
  const textCols = body.textColumns || [];
  const dateCols = body.dateColumns || [];
  if (columns.indexOf('Record ID') < 0) throw new Error('Missing Record ID column');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  // Header row: keep existing columns, add any new ones at the end.
  const lastCol = sh.getLastColumn();
  let header = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  while (header.length && header[header.length - 1] === '') header.pop();
  const missing = columns.filter(c => header.indexOf(c) < 0);
  if (missing.length) {
    sh.getRange(1, header.length + 1, 1, missing.length).setValues([missing]);
    header = header.concat(missing);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }

  // Records already in the sheet are skipped, so pressing Sync twice is safe.
  const idCol = header.indexOf('Record ID');
  const lastRow = sh.getLastRow();
  const existing = new Set();
  if (lastRow > 1) {
    sh.getRange(2, idCol + 1, lastRow - 1, 1).getValues().forEach(r => existing.add(String(r[0])));
  }

  const idIdx = columns.indexOf('Record ID');
  const pos = columns.map(c => header.indexOf(c));
  const syncedCol = header.indexOf('Synced at');
  const now = new Date();
  const out = [], added = [], skipped = [];
  rows.forEach(r => {
    const id = String(r[idIdx]);
    if (!id || existing.has(id)) { skipped.push(id); return; }
    existing.add(id);
    const row = new Array(header.length).fill('');
    r.forEach((v, i) => {
      if (pos[i] < 0) return;
      if (dateCols.indexOf(columns[i]) >= 0 && v) v = new Date(v);
      row[pos[i]] = v;
    });
    if (syncedCol >= 0) row[syncedCol] = now;
    out.push(row);
    added.push(id);
  });

  if (out.length) {
    const start = sh.getLastRow() + 1;
    // Codes stay exactly as scanned (keeps leading zeros); dates show date + time.
    textCols.forEach(c => {
      const k = header.indexOf(c);
      if (k >= 0) sh.getRange(start, k + 1, out.length, 1).setNumberFormat('@');
    });
    dateCols.concat(['Synced at']).forEach(c => {
      const k = header.indexOf(c);
      if (k >= 0) sh.getRange(start, k + 1, out.length, 1).setNumberFormat('dd-mmm-yyyy hh:mm:ss');
    });
    sh.getRange(start, 1, out.length, header.length).setValues(out);
  }

  return {
    added: added.length,
    skipped: skipped.length,
    ids: added.concat(skipped),
    spreadsheet: ss.getName(),
    url: ss.getUrl(),
    sheet: SHEET_NAME
  };
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
