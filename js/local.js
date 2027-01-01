/* ==========================================================================
   لمّة — النسخة المحلية (القراءة من الجهاز أولًا)
   --------------------------------------------------------------------------
   كل البيانات بتتحفظ على جهاز المطعم في ملف واحد، والبرنامج بيقرا منه.
   في المتصفح بنستخدم IndexedDB (ومعاه localStorage كاحتياطي).
   في برنامج ويندوز، الجسر window.lammaDesktop بيكتب الملف في فولدر واضح
   ويعمل نسخ احتياطية متجددة.
   ========================================================================== */
window.LOCAL = (function () {
  'use strict';

  var DB_NAME = 'lamma';
  var STORE = 'kv';
  var KEY = 'data';
  var LS_KEY = 'lamma.local.v1';
  var db = null;
  var mem = null;          // النسخة اللي في الذاكرة
  var dirty = false;
  var saveTimer = null;
  var listeners = [];

  function bridge() { return window.lammaDesktop || null; }
  function hasFile() { return !!(bridge() && bridge().saveData); }

  function emit() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  function onSave(fn) { listeners.push(fn); }

  /* ---------------- IndexedDB ---------------- */
  function openIDB() {
    return new Promise(function (resolve) {
      if (!window.indexedDB) return resolve(null);
      var req;
      try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return resolve(null); }
      req.onupgradeneeded = function () {
        var d = req.result;
        if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { resolve(null); };
    });
  }
  function idbGet() {
    return openIDB().then(function (d) {
      if (!d) return null;
      return new Promise(function (resolve) {
        try {
          var tx = d.transaction(STORE, 'readonly');
          var rq = tx.objectStore(STORE).get(KEY);
          rq.onsuccess = function () { resolve(rq.result || null); };
          rq.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }
  function idbSet(value) {
    return openIDB().then(function (d) {
      if (!d) return false;
      return new Promise(function (resolve) {
        try {
          var tx = d.transaction(STORE, 'readwrite');
          tx.objectStore(STORE).put(value, KEY);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  /* ---------------- تحميل وحفظ ---------------- */
  function blank() {
    return {
      v: 1,
      tables: {},
      meta: { lastSync: {}, queue: [], savedAt: null, pulledAt: null }
    };
  }

  function load() {
    var viaFile = hasFile() ? Promise.resolve(bridge().loadData()).catch(function () { return null; }) : Promise.resolve(null);
    return viaFile.then(function (fromFile) {
      if (fromFile && fromFile.tables) return fromFile;
      return idbGet();
    }).then(function (d) {
      if (!d) {
        try { d = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { d = null; }
      }
      mem = d && d.tables ? d : blank();
      if (!mem.meta) mem.meta = blank().meta;
      if (!mem.meta.queue) mem.meta.queue = [];
      if (!mem.meta.lastSync) mem.meta.lastSync = {};
      return mem;
    });
  }

  function save(now) {
    if (!mem) return Promise.resolve(false);
    mem.meta.savedAt = Date.now();
    var snapshot = JSON.parse(JSON.stringify(mem));
    function write() {
      dirty = false;
      if (hasFile()) {
        try { bridge().saveData(snapshot); emit(); return Promise.resolve(true); } catch (e) {}
      }
      return idbSet(snapshot).then(function (ok) {
        if (!ok) { try { localStorage.setItem(LS_KEY, JSON.stringify(snapshot)); } catch (e) {} }
        emit();
        return true;
      });
    }
    if (now) { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } return write(); }
    dirty = true;
    if (saveTimer) return Promise.resolve(true);
    saveTimer = setTimeout(function () { saveTimer = null; write(); }, 400);
    return Promise.resolve(true);
  }

  return {
    load: load,
    save: save,
    get data() { return mem || blank(); },
    get tables() { return (mem || blank()).tables; },
    get meta() { return (mem || blank()).meta; },
    get savedAt() { return (mem && mem.meta && mem.meta.savedAt) || null; },
    get isDirty() { return dirty; },
    blank: blank,
    replace: function (next) { mem = next && next.tables ? next : blank(); return save(true); },
    table: function (name) { var t = (mem || blank()).tables[name]; return Array.isArray(t) ? t : []; },
    setTable: function (name, rows) { (mem || blank()).tables[name] = rows; },
    hasFile: hasFile,
    bridge: bridge,
    onSave: onSave,
    // مسار ملف البيانات والنسخ (في برنامج ويندوز بس)
    info: function () { return hasFile() && bridge().info ? bridge().info() : null; },
    backupNow: function () { return hasFile() && bridge().backupNow ? bridge().backupNow() : null; },
    restore: function (name) { return hasFile() && bridge().restore ? bridge().restore(name) : null; },
    backups: function () { return hasFile() && bridge().backups ? bridge().backups() : []; }
  };
})();
