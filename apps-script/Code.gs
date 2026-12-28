// Sanctuaries of Sound: receives nominations and written memories into this Google Sheet.
// Paste into Extensions > Apps Script from the Sheet, then deploy as a web app
// (Execute as: Me. Who has access: Anyone). Keep the Sheet itself private.

var TABS = {
  nomination: { name: 'Nominations', required: ['dj', 'why', 'basis'],
    fields: ['dj', 'why', 'where', 'link', 'basis', 'from'] },
  memory: { name: 'Memories', required: ['story', 'permission'],
    fields: ['memory_of', 'year', 'story', 'permission', 'credit', 'credit_name', 'contact'] }
};
var MAX_PER_DAY = 200;   // slows down spam floods
var MAX_LENGTH = 20000;  // characters per answer

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (p.website) return reply({ ok: true });  // hidden field only bots fill in
  var tab = TABS.hasOwnProperty(p.type) ? TABS[p.type] : null;
  if (!tab) return reply({ ok: false, error: 'unknown type' });
  if (tab.required.some(function (k) { return !String(p[k] || '').trim(); }))
    return reply({ ok: false, error: 'missing answers' });
  if (tab.fields.some(function (k) { return String(p[k] || '').length > MAX_LENGTH; }))
    return reply({ ok: false, error: 'too long' });

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties();
    var today = new Date().toISOString().slice(0, 10);
    var count = props.getProperty('day') === today ? Number(props.getProperty('count')) : 0;
    if (count >= MAX_PER_DAY) return reply({ ok: false, error: 'daily limit' });

    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(tab.name);
    if (!sheet) {
      sheet = book.insertSheet(tab.name);
      sheet.appendRow(['received', 'review'].concat(tab.fields));
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([new Date(), 'pending'].concat(tab.fields.map(function (k) { return safe(p[k]); })));
    props.setProperties({ day: today, count: String(count + 1) });
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

// Stops an answer from being run as a spreadsheet formula.
function safe(value) {
  var text = String(value || '').trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
