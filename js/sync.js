/* ==========================================================================
   لمّة — المزامنة مع سوبابيز (الفرق بس، مش الجداول كلها)
   --------------------------------------------------------------------------
   - القراءة من النسخة المحلية (LOCAL) على طول، والشاشات مش بتستنى شبكة.
   - السحب: بنجيب اللي اتغيّر بعد آخر مزامنة (updated_at > آخر وقت) لكل جدول.
   - الدفع: بنبعت اللي اتغيّر على الجهاز ده بس، من طابور محفوظ.
   - الحذف بيتم "ناعم" (deleted_at) عشان يوصل لباقي الأجهزة.
   - الطلبات الجديدة بس هي اللي ليها تحديث سريع، وبيتوقف لما البرنامج يكون مش
     قدام العين (تاب مخفي أو الشاشة مش شاشة الطلبات).
   ========================================================================== */
window.SYNC = (function () {
  'use strict';

  var TABLES = [
    'restaurants', 'restaurant_settings', 'menu_categories', 'menu_items',
    'hall_tables', 'orders', 'order_items', 'bookings', 'waitlist',
    'inventory_items', 'waste_entries', 'staff', 'offers', 'reviews',
    'riders', 'attendance'
  ];
  // الجداول اللي بتتحدث بسرعة (لوحة الطلبات)
  var LIVE_TABLES = ['orders', 'order_items'];

  var status = {
    online: true,
    syncing: false,
    lastSync: null,     // آخر مرة السحب نجح
    lastPush: null,
    pending: 0,
    error: null,        // آخر رسالة خطأ
    pulled: 0,
    pushed: 0
  };
  var listeners = [];
  var liveTimer = null;
  var liveBusy = false;
  var idleSince = Date.now();
  var started = false;

  function emit() {
    status.pending = (LOCAL.meta.queue || []).length;
    listeners.forEach(function (f) { try { f(status); } catch (e) {} });
  }
  function onStatus(fn) { listeners.push(fn); fn(status); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; }

  function rowsOf(table) {
    var t = LOCAL.tables[table];
    return Array.isArray(t) ? t : [];
  }
  function putRows(table, rows, keepDeleted) {
    var cur = rowsOf(table).slice();
    var byId = {};
    function keyOf(r) { return r.id != null ? r.id : r.restaurant_id; }
    cur.forEach(function (r) { var k = keyOf(r); if (k != null) byId[k] = r; });
    rows.forEach(function (r) {
      if (!r) return;
      var k = keyOf(r);
      if (k == null) return;
      if (r.deleted_at && !keepDeleted) {
        // محذوف على السيرفر: نشيله من المحلي
        delete byId[k];
        return;
      }
      var old = byId[k];
      // الأحدث بس هو اللي بيفوز
      if (old && old.updated_at && r.updated_at && Date.parse(old.updated_at) > Date.parse(r.updated_at)) return;
      byId[k] = r;
    });
    var next = Object.keys(byId).map(function (k) { return byId[k]; });
    LOCAL.setTable(table, next);
    return next;
  }
  function setLastSync(table, iso) {
    var m = LOCAL.meta.lastSync;
    if (!iso) return;
    if (!m[table] || Date.parse(iso) > Date.parse(m[table])) m[table] = iso;
  }
  function maxUpdated(rows) {
    var mx = null;
    rows.forEach(function (r) {
      if (!r || !r.updated_at) return;
      if (!mx || Date.parse(r.updated_at) > Date.parse(mx)) mx = r.updated_at;
    });
    return mx;
  }

  /* ---------------- السحب ---------------- */
  var rpcBroken = false;

  // طلب واحد بيرجّع اللي اتغيّر في كل الجداول (أو جداول محددة)
  function pullAll(tables, force) {
    var since = force ? {} : (LOCAL.meta.lastSync || {});
    return SB.rpc('sync_pull', { p_since: since, p_tables: tables || null }).then(function (d) {
      if (!d || typeof d !== 'object') return 0;
      var serverTime = d.server_time || new Date().toISOString();
      var list = tables || TABLES;
      var n = 0;
      list.forEach(function (t) {
        var rows = d[t];
        if (!Array.isArray(rows)) return;
        if (rows.length) {
          putRows(t, rows, false);
          setLastSync(t, maxUpdated(rows) || serverTime);
          n += rows.length;
        } else if (!since[t]) {
          setLastSync(t, new Date(Date.parse(serverTime) - 5000).toISOString());
        }
      });
      return n;
    });
  }

  // احتياطي: لو الدالة مش موجودة على السيرفر، نسحب جدول جدول
  function pullTableByTable(tables, force) {
    var list = tables || TABLES;
    var total = 0;
    return list.reduce(function (p, t) {
      return p.then(function () {
        var since = force ? null : (LOCAL.meta.lastSync || {})[t];
        var q = 'select=*' + (since ? '&updated_at=gt.' + encodeURIComponent(since) : '') + '&order=updated_at.asc&limit=1000';
        return SB.get(t, q).then(function (rows) {
          if (Array.isArray(rows) && rows.length) {
            putRows(t, rows, false);
            setLastSync(t, maxUpdated(rows) || new Date().toISOString());
            total += rows.length;
          } else if (!since) {
            setLastSync(t, new Date().toISOString());
          }
        }).catch(function () { /* جدول مش موجود أو مش مسموح: نتخطاه */ });
      });
    }, Promise.resolve()).then(function () { return total; });
  }

  function pull(tables, force) {
    var first = !LOCAL.meta.pulledAt;
    var run = rpcBroken ? pullTableByTable(tables, force || first)
                        : pullAll(tables, force || first).catch(function (e) {
                            // الدالة لسه مش متعملة على السيرفر؟ نكمل بالطريقة القديمة
                            rpcBroken = true;
                            return pullTableByTable(tables, force || first);
                          });
    return run.then(function (total) {
      LOCAL.meta.pulledAt = Date.now();
      status.lastSync = Date.now();
      status.pulled = total;
      LOCAL.save();
      return total;
    });
  }

  /* ---------------- الدفع ---------------- */
  var pushTimer = null;
  function schedulePush() {
    if (pushTimer) return;
    pushTimer = setTimeout(function () {
      pushTimer = null;
      if (!navigator.onLine) { emit(); return; }
      push().then(function () { status.online = true; emit(); })
        .catch(function (e) { status.online = false; status.error = e && e.message ? e.message : 'مش قادر أزامن'; emit(); });
    }, 2500);
  }

  function enqueue(table, id, op, row) {
    var q = LOCAL.meta.queue;
    // لو فيه تغيير قديم على نفس الصف، نستبدله
    q = q.filter(function (x) { return !(x.table === table && x.id === id); });
    q.push({ table: table, id: id, op: op, row: row || null, at: Date.now() });
    LOCAL.meta.queue = q;
    LOCAL.save();
    emit();
    schedulePush();
  }

  /* إرسال صفوف جدول: إدخال/تحديث مجمّع، ولو السيرفر رفض الإدخال
     (زي صف مطعم موجود أصلًا والإدخال مش مسموح) بنحدّثه صف صف. */
  function sendRows(table, rows) {
    // إدخال عادي الأول (مش upsert): الـupsert محتاج صلاحية تعديل، والعميل الجديد
    // مسموح له بالإضافة بس — فالـupsert كان بيرجع 403 ويضيّع الطلب.
    return SB.insert(table, rows).catch(function (e) {
      var st = e && e.status;
      if (st !== 401 && st !== 403 && st !== 409) throw e;
      var chain = Promise.resolve();
      rows.forEach(function (r) {
        chain = chain.then(function () {
          var body = {};
          Object.keys(r).forEach(function (k) { if (k !== 'id') body[k] = r[k]; });
          return SB.patch(table, 'id=' + SB.eq(r.id), body);
        });
      });
      return chain;
    });
  }

  function push() {
    if (!SB.configured()) return Promise.resolve(0);
    var q = (LOCAL.meta.queue || []).slice();
    if (!q.length) return Promise.resolve(0);
    // مجمّعة: upsert لكل جدول مرة واحدة، وحذف صف صف
    var groups = {};
    q.forEach(function (item) {
      if (item.op === 'delete') return;
      (groups[item.table] = groups[item.table] || []).push(item);
    });
    var done = [];
    var chain = Promise.resolve();
    Object.keys(groups).forEach(function (table) {
      chain = chain.then(function () {
        var rows = groups[table].map(function (x) { return x.row; }).filter(Boolean);
        if (!rows.length) return null;
        return sendRows(table, rows).then(function () {
          groups[table].forEach(function (x) { done.push(x); });
        });
      });
    });
    q.filter(function (x) { return x.op === 'delete'; }).forEach(function (item) {
      chain = chain.then(function () {
        return SB.patch(item.table, 'id=' + SB.eq(item.id), { deleted_at: new Date().toISOString() })
          .then(function () { done.push(item); });
      });
    });
    return chain.then(function () {
      var rest = (LOCAL.meta.queue || []).filter(function (x) {
        return !done.some(function (d) { return d.table === x.table && d.id === x.id && d.at === x.at; });
      });
      LOCAL.meta.queue = rest;
      status.lastPush = Date.now();
      status.pushed = done.length;
      LOCAL.save();
      emit();
      return done.length;
    });
  }

  /* ---------------- دورة كاملة ---------------- */
  function tick(tables, force) {
    if (status.syncing) return Promise.resolve(status);
    status.syncing = true;
    emit();
    return push()
      .then(function () { return pull(tables, force); })
      .then(function () {
        status.online = true;
        status.error = null;
        status.syncing = false;
        emit();
        return status;
      })
      .catch(function (e) {
        status.syncing = false;
        status.online = false;
        status.error = e && e.message ? e.message : 'مش قادر أوصل للسيرفر';
        emit();
        throw e;
      });
  }

  /* ---------------- التحديث السريع للطلبات ---------------- */
  function startLive(onChange) {
    stopLive();
    liveTimer = setInterval(function () {
      if (document.hidden) return;                 // البرنامج مش قدام العين
      if (Date.now() - idleSince > 10 * 60000) return;  // مفيش نشاط من 10 دقايق
      if (liveBusy) return;
      liveBusy = true;
      pull(LIVE_TABLES).then(function (n) {
        liveBusy = false;
        if (n > 0 && onChange) onChange(n);
      }).catch(function () { liveBusy = false; });
    }, 25000);
  }
  function stopLive() { if (liveTimer) { clearInterval(liveTimer); liveTimer = null; } }
  function touch() { idleSince = Date.now(); }

  return {
    TABLES: TABLES,
    status: status,
    onStatus: onStatus,
    enqueue: enqueue,
    schedulePush: schedulePush,
    push: push,
    pull: pull,
    tick: tick,
    startLive: startLive,
    stopLive: stopLive,
    touch: touch,
    rowsOf: rowsOf,
    putRows: putRows,
    start: function () {
      if (started) return Promise.resolve(status);
      started = true;
      window.addEventListener('online', function () { tick(LIVE_TABLES); });
      window.addEventListener('offline', function () { status.online = false; emit(); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) touch(); });
      return tick();
    },
    stop: function () { started = false; stopLive(); }
  };
})();
