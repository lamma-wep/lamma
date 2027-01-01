/* ==========================================================================
   لمّة — إشعارات العميل
   --------------------------------------------------------------------------
   - حالة الطلب: لما المطعم يقبل، يبدأ التحضير، يبقى جاهز/في الطريق، ويوصل.
   - تنبيه الحجز: نص ساعة قبل ميعاد الترابيزة.
   في المتصفح: إشعار من المتصفح لو المستخدم وافق، وغير كده تنبيه جوه البرنامج.
   في نسخة ويندوز: نفس الكود بيطلع إشعار ويندوز حقيقي.
   الإشعارات بتخص طلبات الجهاز ده بس، ومفيش أي بيانات عميل تاني بتظهر.
   ========================================================================== */
window.NOTIFY = (function () {
  'use strict';

  var SEEN_KEY = 'lamma.notif.seen';
  var MINE_KEY = 'lamma.notif.mine';
  var BOOK_KEY = 'lamma.notif.books';
  var timer = null;

  function read(k, dflt) {
    try { return JSON.parse(localStorage.getItem(k) || 'null') || dflt; } catch (e) { return dflt; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function supported() { return typeof window.Notification !== 'undefined'; }
  function granted() { return supported() && Notification.permission === 'granted'; }

  // بنسأل على السماح بعد أول طلب، مش أول ما البرنامج يفتح
  function ask() {
    if (!supported() || Notification.permission !== 'default') return Promise.resolve(granted());
    return Notification.requestPermission().then(function (p) { return p === 'granted'; }).catch(function () { return false; });
  }

  function fire(title, body) {
    if (granted()) {
      try { new Notification(title, { body: body, dir: 'rtl', lang: 'ar' }); return; } catch (e) {}
    }
    // مفيش إشعار من المتصفح: تنبيه جوه البرنامج
    if (window.U) U.toast(title + ' — ' + body, 'info');
  }

  function myOrderIds() { return read(MINE_KEY, []); }
  function rememberOrder(id) {
    var list = myOrderIds();
    if (list.indexOf(id) < 0) { list.unshift(id); write(MINE_KEY, list.slice(0, 50)); }
  }

  var LABEL = {
    preparing: ['طلبك بدأ التحضير', 'المطعم بيحضّر طلبك دلوقتي'],
    ready: ['طلبك جاهز', 'طلبك جاهز ومستني المندوب'],
    done: ['طلبك وصل', 'بالهنا والشفا — لو حابب تقيّم الطلب من «طلباتي»'],
    canceled: ['الطلب اتلغى', 'المطعم لغى الطلب. كلّم المطعم لو محتاج توضيح']
  };

  function checkOrders() {
    if (!window.DB) return;
    var ids = myOrderIds();
    if (!ids.length) return;
    var seen = read(SEEN_KEY, {});
    DB.all('orders').forEach(function (o) {
      if (ids.indexOf(o.id) < 0) return;
      var last = seen[o.id];
      if (last === o.status) return;
      seen[o.id] = o.status;
      if (!last) return;                      // أول مرة نشوف الطلب: نسجّل ومش ننبّه
      var lbl = LABEL[o.status];
      if (lbl) fire(lbl[0], lbl[1] + ' · ' + o.code);
    });
    write(SEEN_KEY, seen);
  }

  function checkBookings() {
    if (!window.DB) return;
    var fired = read(BOOK_KEY, []);
    var now = Date.now();
    DB.all('bookings').forEach(function (b) {
      if (b.status === 'canceled' || b.status === 'done') return;
      if (fired.indexOf(b.id) >= 0) return;
      var when = Date.parse((b.date || '') + 'T' + (b.time || '20:00') + ':00');
      if (!when) return;
      var diff = when - now;
      if (diff > 0 && diff <= 30 * 60000) {
        fired.push(b.id);
        fire('فاضل نص ساعة على حجزك', 'ترابيزة ' + (b.tableNo || '—') + ' الساعة ' + b.time);
      }
    });
    write(BOOK_KEY, fired);
  }

  function check() { checkOrders(); checkBookings(); }

  function start() {
    if (timer) return;
    timer = setInterval(check, 60000);
    if (window.SYNC && SYNC.onStatus) {
      SYNC.onStatus(function (s) { if (!s.syncing && s.lastSync) check(); });
    }
  }

  return { ask: ask, fire: fire, check: check, start: start, rememberOrder: rememberOrder, granted: granted };
})();
