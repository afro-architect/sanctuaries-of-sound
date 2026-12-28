// Sanctuaries of Sound: receives nominations and written memories into this Google Sheet.
// Paste into Extensions > Apps Script from the Sheet, then deploy as a web app
// (Execute as: Me. Who has access: Anyone). Keep the Sheet itself private.
// Uploaded files go to a private Drive folder. To publish a memory in the
// Community quilt, change its "review" cell from pending to approved.

var TABS = {
  nomination: { name: 'Nominations', required: ['dj', 'why', 'basis'],
    fields: ['dj', 'why', 'where', 'link', 'basis', 'from'] },
  memory: { name: 'Memories', required: ['permission'],
    fields: ['memory_of', 'year', 'story', 'permission', 'credit', 'credit_name', 'contact', 'id'] }
};
var FOLDER = 'Sanctuaries of Sound submissions';
var FILE_HEADER = ['received', 'memory_id', 'permission', 'type', 'name', 'link', 'file_id'];
var MAX_FILES_PER_DAY = 20;
var MAX_FILE_BYTES = 31 * 1024 * 1024;
var MAX_PER_DAY = 200;   // slows down spam floods
var MAX_LENGTH = 20000;  // characters per answer

function doPost(e) {
  var p = (e && e.parameter) || {};
  if (!p.type && e && e.postData) {
    var body;
    try { body = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'unreadable' }); }
    return body.type === 'file' ? saveFile(body) : reply({ ok: false, error: 'unknown type' });
  }
  if (p.website) return reply({ ok: true });  // hidden field only bots fill in
  var tab = TABS.hasOwnProperty(p.type) ? TABS[p.type] : null;
  if (!tab) return reply({ ok: false, error: 'unknown type' });
  if (tab === TABS.memory) {
    if (!String(p.story || '').trim() && !(Number(p.files) > 0)) return reply({ ok: false, error: 'missing answers' });
    p.id = Utilities.getUuid();
  }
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
      sheet.setFrozenRows(1);
    }
    var header = ['received', 'review'].concat(tab.fields);
    sheet.getRange(1, 1, 1, header.length).setValues([header]);
    sheet.appendRow([new Date(), 'pending'].concat(tab.fields.map(function (k) { return safe(p[k]); })));
    props.setProperties({ day: today, count: String(count + 1) });
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true, id: p.id });
}

function saveFile(b) {
  var mime = String(b.mime || '');
  if (!/^(video|audio)\/|^image\/(png|jpeg)$/.test(mime)) return reply({ ok: false, error: 'file type' });
  if (['public', 'anon', 'archive'].indexOf(b.permission) < 0) return reply({ ok: false, error: 'permission' });
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var memories = rows(book.getSheetByName('Memories'));
  if (!b.id || !memories.some(function (m) { return m.id === b.id; })) return reply({ ok: false, error: 'unknown memory' });
  var bytes = Utilities.base64Decode(String(b.data || ''));
  if (!bytes.length || bytes.length > MAX_FILE_BYTES) return reply({ ok: false, error: 'file size' });

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var props = PropertiesService.getScriptProperties();
    var today = new Date().toISOString().slice(0, 10);
    var count = props.getProperty('fileDay') === today ? Number(props.getProperty('fileCount')) : 0;
    if (count >= MAX_FILES_PER_DAY) return reply({ ok: false, error: 'daily limit' });
    props.setProperties({ fileDay: today, fileCount: String(count + 1) });
  } finally {
    lock.releaseLock();
  }

  var name = String(b.name || 'file').slice(0, 100);
  var found = DriveApp.getFoldersByName(FOLDER);
  var folder = found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER);
  var file = folder.createFile(Utilities.newBlob(bytes, mime, b.id.slice(0, 8) + ' ' + name));
  var sheet = book.getSheetByName('Files');
  if (!sheet) {
    sheet = book.insertSheet('Files');
    sheet.appendRow(FILE_HEADER);
    sheet.setFrozenRows(1);
  }
  sheet.appendRow([new Date(), b.id, b.permission, mime, safe(name), file.getUrl(), file.getId()]);
  return reply({ ok: true });
}

function rows(sheet) {
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues(), header = values.shift();
  return values.map(function (row) {
    var out = {};
    header.forEach(function (key, i) { out[key] = row[i]; });
    return out;
  });
}

// The website reads this. Only approved memories, and only the parts marked public.
// A file is link-viewable only while its memory is approved and it is public.
function doGet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var files = rows(book.getSheetByName('Files'));
  var open = function (perm) { return perm === 'public' || perm === 'anon'; };
  var approved = {};
  var memories = rows(book.getSheetByName('Memories')).filter(function (m) {
    var ok = String(m.review).trim().toLowerCase() === 'approved';
    if (ok && m.id) approved[m.id] = true;
    return ok;
  });

  files.forEach(function (f) {
    try {
      var file = DriveApp.getFileById(f.file_id);
      var want = approved[f.memory_id] && open(f.permission) ? DriveApp.Access.ANYONE_WITH_LINK : DriveApp.Access.PRIVATE;
      if (file.getSharingAccess() !== want)
        file.setSharing(want, want === DriveApp.Access.PRIVATE ? DriveApp.Permission.NONE : DriveApp.Permission.VIEW);
    } catch (err) {}  // the file was deleted
  });

  var items = memories.map(function (m) {
    var mine = files.filter(function (f) { return m.id && f.memory_id === m.id && open(f.permission); });
    var story = open(m.permission) ? String(m.story || '') : '';
    if (!story && !mine.length) return null;
    var hide = m.credit === 'anon' || (story && m.permission === 'anon') || mine.some(function (f) { return f.permission === 'anon'; });
    return {
      memory_of: String(m.memory_of || ''), year: String(m.year || ''), story: story,
      credit: hide ? 'Anonymous' : String(m.credit_name || 'Community member'),
      files: mine.map(function (f) { return { id: f.file_id, kind: String(f.type).split('/')[0] }; })
    };
  }).filter(Boolean);
  return reply({ ok: true, items: items });
}

// Stops an answer from being run as a spreadsheet formula.
function safe(value) {
  var text = String(value || '').trim();
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
