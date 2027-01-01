/* ==========================================================================
   لمّة — أدوات الواجهة: رسم، أيقونات، راوتر، ثيم نهاري/ليلي، تنبيهات
   ========================================================================== */
window.U = (function () {
  'use strict';

  /* ---------------- نصوص وأرقام ---------------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // أرقام لاتينية في كل مكان، بفاصلة آلاف
  function n(v) {
    var x = Number(v);
    if (!isFinite(x)) return '0';
    var neg = x < 0; x = Math.abs(x);
    var s = String(Math.round(x * 100) / 100);
    var parts = s.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
  }
  function money(v) { return (window.I18N && I18N.get() === 'en') ? n(v) + ' EGP' : n(v) + ' ج.م'; }
  function moneyShort(v) { return n(v) + ' ج'; }

  function pad(x) { return x < 10 ? '0' + x : String(x); }

  /* ---------------- التاريخ والوقت: شكل واحد في كل الصفحات ---------------- */
  // يوم/شهر/سنة بأرقام لاتينية: 01/02/2027
  function dmy(ts) {
    var d = ts instanceof Date ? ts : new Date(ts);
    if (isNaN(d.getTime())) return '';
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  // الساعة ١٢ بأرقام لاتينية: 7:40 م
  function hm(ts) {
    var d = ts instanceof Date ? ts : new Date(ts);
    if (isNaN(d.getTime())) return '';
    var h = d.getHours();
    return (h % 12 || 12) + ':' + pad(d.getMinutes()) + ' ' + (h >= 12 ? 'م' : 'ص');
  }
  function sameDay(a, b) {
    var x = new Date(a), y = new Date(b);
    return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
  }
  // الوقت، وقبله التاريخ لو اليوم مختلف
  function when(ts) {
    if (ts == null || ts === '') return '';
    var d = ts instanceof Date ? ts : new Date(ts);
    if (isNaN(d.getTime())) return '';
    return sameDay(d, new Date()) ? hm(d) : dmy(d) + ' · ' + hm(d);
  }
  // تاريخ بس (للمخزون والعروض)
  function dateOnly(ts) {
    if (!ts) return '';
    var d = ts instanceof Date ? ts : new Date(ts);
    return isNaN(d.getTime()) ? '' : dmy(d);
  }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* تقويم لمّة: بيفتح جوه الصفحة، بخط الموقع، ومفيهوش أي حاجة من المتصفح */
  function calendar(opts) {
    opts = opts || {};
    var withTime = !!opts.withTime;
    var cur = opts.value ? new Date(opts.value) : new Date();
    if (isNaN(cur.getTime())) cur = new Date();
    var view = new Date(cur.getFullYear(), cur.getMonth(), 1);
    var picked = opts.value ? new Date(opts.value) : null;
    var hh = picked ? picked.getHours() : 20;
    var mm = picked ? picked.getMinutes() : 0;

    var wrap = document.createElement('div');
    wrap.className = 'modal';
    // فوق أي نافذة تانية (زي فورم الصنف) عشان التقويم يبان
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(12,8,4,.45)';
    function draw() {
      var y = view.getFullYear(), m = view.getMonth();
      var first = new Date(y, m, 1).getDay();
      var days = new Date(y, m + 1, 0).getDate();
      var cells = '';
      for (var i = 0; i < first; i++) cells += '<div></div>';
      for (var d = 1; d <= days; d++) {
        var iso = y + '-' + pad(m + 1) + '-' + pad(d);
        var on = picked && picked.getFullYear() === y && picked.getMonth() === m && picked.getDate() === d;
        cells += '<button type="button" data-d="' + d + '" style="border:0;background:' + (on ? 'var(--brand,#fd591d)' : 'transparent') + ';color:' + (on ? '#fff' : 'inherit') + ';border-radius:10px;padding:8px 0;font:inherit;cursor:pointer">' + d + '</button>';
      }
      wrap.innerHTML = '<div class="box" style="background:var(--surface,#fff);color:var(--ink,#111);border-radius:18px;padding:16px;width:min(340px,92vw);box-shadow:0 18px 50px rgba(0,0,0,.25);font-family:inherit">' +
        '<div class="row-between" style="margin-bottom:10px">' +
          '<button type="button" class="iconbtn" data-nav="-1">‹</button>' +
          '<b>' + MONTHS[m] + ' ' + y + '</b>' +
          '<button type="button" class="iconbtn" data-nav="1">›</button>' +
        '</div>' +
        '<div class="cal-grid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:14px">' +
          ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(function (x) { return '<div class="tiny muted">' + x + '</div>'; }).join('') +
          cells +
        '</div>' +
        (withTime ? '<div class="row" style="gap:8px;margin-top:12px">' +
          '<div class="field grow" style="margin:0"><label>الساعة</label><select class="select" id="calH">' +
            Array.from({ length: 24 }).map(function (_, i) { return '<option value="' + i + '"' + (i === hh ? ' selected' : '') + '>' + (i % 12 || 12) + ' ' + (i < 12 ? 'ص' : 'م') + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field grow" style="margin:0"><label>الدقيقة</label><select class="select" id="calM">' +
            [0, 15, 30, 45].map(function (x) { return '<option value="' + x + '"' + (x === mm ? ' selected' : '') + '>' + pad(x) + '</option>'; }).join('') +
          '</select></div></div>' : '') +
        '<div class="row" style="margin-top:12px;justify-content:space-between">' +
          '<button type="button" class="btn btn-ghost" data-today>النهاردة</button>' +
          (opts.clearable ? '<button type="button" class="btn btn-ghost" data-clear>مسح التاريخ</button>' : '') +
          '<button type="button" class="btn btn-brand" data-ok>تم</button>' +
        '</div></div>';
    }
    function commit() {
      if (!picked) picked = new Date();
      if (withTime) { picked.setHours(hh, mm, 0, 0); }
      else { picked.setHours(12, 0, 0, 0); }
      opts.onPick(picked);
      wrap.remove();
    }
    draw();
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-nav]')) {
        view = new Date(view.getFullYear(), view.getMonth() + Number(t.closest('[data-nav]').getAttribute('data-nav')), 1); draw(); return;
      }
      var dd = t.closest('[data-d]');
      if (dd) { picked = new Date(view.getFullYear(), view.getMonth(), Number(dd.getAttribute('data-d'))); draw(); return; }
      if (t.closest('[data-today]')) { picked = new Date(); view = new Date(picked.getFullYear(), picked.getMonth(), 1); draw(); return; }
      if (t.closest('[data-clear]')) { opts.onPick(null); wrap.remove(); return; }
      if (t.closest('[data-ok]')) { commit(); return; }
      if (t === wrap) wrap.remove();
    });
    wrap.addEventListener('change', function (e) {
      if (e.target.id === 'calH') hh = Number(e.target.value);
      if (e.target.id === 'calM') mm = Number(e.target.value);
    });
  }

  /* حقل تاريخ بتاعنا: مربع للقراءة بس + تقويم الموقع */
  function dateField(opts) {
    opts = opts || {};
    var id = opts.id || ('df' + Math.random().toString(36).slice(2, 8));
    var val = opts.value || '';
    return '<div class="dfield" id="' + id + '" data-value="' + esc(val) + '" data-time="' + (opts.withTime ? '1' : '') + '" data-clearable="' + (opts.clearable ? '1' : '') + '">' +
      '<input class="input" readonly data-dtext value="' + esc(val ? (opts.withTime ? when(val) : dateOnly(val)) : '') + '" placeholder="' + (opts.placeholder || 'يوم/شهر/سنة') + '" style="cursor:pointer">' +
      (opts.clearable ? '<button type="button" class="btn btn-sm btn-ghost" data-dclear>مسح</button>' : '') +
    '</div>';
  }
  function bindDates(root) {
    (root || document).addEventListener('click', function (e) {
      var box = e.target.closest ? e.target.closest('.dfield') : null;
      if (!box) return;
      if (e.target.closest('[data-dclear]')) {
        box.setAttribute('data-value', '');
        var inp0 = box.querySelector('[data-dtext]'); if (inp0) inp0.value = '';
        return;
      }
      if (!e.target.closest('[data-dtext]')) return;
      calendar({
        value: box.getAttribute('data-value') || '',
        withTime: box.getAttribute('data-time') === '1',
        clearable: box.getAttribute('data-clearable') === '1',
        onPick: function (d) {
          box.setAttribute('data-value', d ? d.toISOString() : '');
          var inp = box.querySelector('[data-dtext]');
          if (inp) inp.value = d ? (box.getAttribute('data-time') === '1' ? when(d) : dateOnly(d)) : '';
        }
      });
    });
  }
  function dateValue(sel) {
    var box = typeof sel === 'string' ? document.querySelector(sel) : sel;
    if (!box) return '';
    var v = box.getAttribute('data-value') || '';
    return v;
  }


  function time(ts) {
    var d = new Date(ts);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function time12(ts) {
    var d = new Date(ts), h = d.getHours();
    var en = window.I18N && I18N.get() === 'en';
    var ap = en ? (h >= 12 ? 'PM' : 'AM') : (h >= 12 ? 'م' : 'ص');
    return (h % 12 || 12) + ':' + pad(d.getMinutes()) + ' ' + ap;
  }
  function since(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    var en = window.I18N && I18N.get() === 'en';
    if (m < 1) return en ? 'now' : 'دلوقتي';
    if (m < 60) return en ? n(m) + ' min ago' : 'من ' + n(m) + ' د';
    var h = Math.round(m / 60);
    if (h < 24) return en ? n(h) + ' h ago' : 'من ' + n(h) + ' س';
    return en ? n(Math.round(h / 24)) + ' d ago' : 'من ' + n(Math.round(h / 24)) + ' يوم';
  }
  function dateStr(ts) {
    var d = new Date(ts);
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function dayName(iso) {
    var ar = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var en = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var d = new Date(iso + 'T00:00:00');
    var useEn = window.I18N && I18N.get() === 'en';
    return (useEn ? en : ar)[d.getDay()];
  }
  function plural(count, one, few, many) {
    var c = Number(count) || 0;
    if (c === 1) return one;
    if (c === 2) return few;
    if (c >= 3 && c <= 10) return many;
    return one;
  }

  /* ---------------- DOM ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function val(sel) { var e = $(sel); return e ? e.value : ''; }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); return el; }

  // تفويض أحداث: مستمع واحد لكل جذر، وبيتنضف قبل كل رسم عشان مايتكررش
  var delegateReg = new WeakMap();
  function clearDelegates(root) {
    if (!root) return;
    var list = delegateReg.get(root) || [];
    list.forEach(function (x) { root.removeEventListener(x.ev, x.fn); });
    delegateReg.set(root, []);
  }
  function delegate(root, ev, handler) {
    if (!root) return;
    var wrapped = function (e) {
      var el = e.target.closest('[data-act]');
      if (el && root.contains(el)) handler(el, e);
    };
    root.addEventListener(ev, wrapped);
    var list = delegateReg.get(root) || [];
    list.push({ ev: ev, fn: wrapped });
    delegateReg.set(root, list);
  }
  function mount(html) {
    var app = $('#app');
    clearDelegates(app);
    app.innerHTML = html;
    if (window.I18N) I18N.apply(app);
    window.scrollTo(0, 0);
    return app;
  }

  /* ---------------- أيقونات ---------------- */
  var P = {
    home: '<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9.5 20v-6h5v6"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.2l2.6 12h11l2.2-8.5H6"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    bell: '<path d="M6.5 10a5.5 5.5 0 1 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v5H7z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1"/>',
    box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    staff: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c1-3.2 3.4-4.8 6.5-4.8S14.5 16.8 15.5 20"/><path d="M17 8.2a3 3 0 1 1 0 5.6M18 15.5c2 .5 3.3 2 3.8 4.5"/>',
    tag: '<path d="M20.5 12.5 12 21l-9-9 8.5-8.5H20a.5.5 0 0 1 .5.5z"/><circle cx="16.5" cy="7.5" r="1.4"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    check: '<path d="m5 13 4 4 10-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    phone: '<path d="M6.5 3h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5L16 12l4 1.5v3A2.5 2.5 0 0 1 17.5 19C10 18.4 5.6 14 5 6.5A2.5 2.5 0 0 1 6.5 3z"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
    bike: '<circle cx="6" cy="17" r="3.2"/><circle cx="18" cy="17" r="3.2"/><path d="M9 17h4l3-6h-3l-2-3H8"/><path d="M14 8h3"/>',
    store: '<path d="M4 9h16v11H4z"/><path d="M3 9l2-5h14l2 5"/><path d="M9 20v-6h6v6"/>',
    star: '<path d="m12 3.6 2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
    wallet: '<path d="M3 7h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7V5.5A1.5 1.5 0 0 1 4.5 4H16"/><circle cx="16.5" cy="13" r="1.3"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M12.5 16V7M17 16v-8"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.2 7l1.9 1.1M17.9 15.9l1.9 1.1M4.2 17l1.9-1.1M17.9 8.1l1.9-1.1"/>',
    logout: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M9 8l-4 4 4 4M5 12h9"/>',
    upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 16v3.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V16"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M19 18v3H6.5"/>',
    fire: '<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 2.5 0-2 1-5 1-7z"/>',
    users: '<circle cx="8" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 20c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6"/><path d="M15 15.6c2 .2 3.4 1.7 4 4.4"/>'
  };
  function icon(name, size, sw) {
    var p = P[name] || '';
    return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  function iconFill(name, size) {
    var p = P[name] || '';
    return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="currentColor" stroke="none">' + p + '</svg>';
  }

  /* ---------------- الثيم ---------------- */
  var THEME_KEY = 'lamma.theme';
  var theme = {
    current: function () {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },
    apply: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', mode === 'dark' ? '#101010' : '#fd591d');
    },
    set: function (mode) {
      try {
        if (mode === 'auto') localStorage.removeItem(THEME_KEY);
        else localStorage.setItem(THEME_KEY, mode);
      } catch (e) {}
      theme.apply(mode);
      document.dispatchEvent(new CustomEvent('themechange', { detail: mode }));
    },
    toggle: function () { theme.set(theme.current() === 'dark' ? 'light' : 'dark'); },
    mode: function () {
      var saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
      return (saved === 'dark' || saved === 'light') ? saved : 'auto';
    },
    init: function () {
      theme.apply(theme.current());
      if (window.matchMedia) {
        var mq = window.matchMedia('(prefers-color-scheme: dark)');
        var onChange = function () {
          var saved = null;
          try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
          if (!saved) theme.apply(mq.matches ? 'dark' : 'light');
        };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
    },
    btn: function (extraClass) {
      var dark = theme.current() === 'dark';
      return '<button class="iconbtn ' + (extraClass || '') + '" data-act="theme" aria-label="الوضع الليلي">' +
        icon(dark ? 'sun' : 'moon', 19) + '</button>';
    }
  };

  /* ---------------- تنبيهات ---------------- */
  var audioCtx = null;
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) {}
  }
  function beep(times) {
    if (!audioCtx) return;
    try {
      var t0 = audioCtx.currentTime;
      for (var i = 0; i < (times || 2); i++) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = i ? 988 : 784;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.19);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + i * 0.19 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.19 + 0.16);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0 + i * 0.19); o.stop(t0 + i * 0.19 + 0.18);
      }
      window.__lammaBeeps = (window.__lammaBeeps || 0) + 1;
    } catch (e) {}
  }
  var lastToast = { msg: '', at: 0 };
  function toast(msg, kind) {
    // نفس التنبيه مرتين في لحظة واحدة = مستمع اتكرر، منعرضهوش مرتين
    var now = Date.now();
    if (msg === lastToast.msg && now - lastToast.at < 600) return;
    lastToast = { msg: msg, at: now };
    var box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    box.appendChild(el);
    if (window.I18N) I18N.apply(el);   // التنبيهات بتتكتب بعد الرسم، فبتترجم لوحدها
    setTimeout(function () { el.classList.add('out'); }, 3200);
    setTimeout(function () { el.remove(); }, 3500);
  }
  function nativeNotify(title, body) {
    try {
      if (!('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        new Notification(title, { body: body, icon: 'assets/img/logo.png', tag: 'lamma-order' });
      }
    } catch (e) {}
  }

  /* ---------------- مودال ---------------- */
  var modalEl = null;
  var modalSeq = 0;
  function modal(html, opts) {
    opts = opts || {};
    var mySeq = ++modalSeq;
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.id = 'modal';
      document.body.appendChild(modalEl);
      on(modalEl, 'click', function (e) {
        if (e.target.closest('[data-close]') || e.target.classList.contains('scrim')) closeModal();
      });
    }
    clearDelegates(modalEl);
    modalEl.innerHTML = '<div class="scrim"></div><div class="sheetbox' + (opts.wide ? ' wide' : '') + '">' +
      (opts.wide ? '' : '<div class="grab"></div>') + html + '</div>';
    modalEl.classList.add('open');
    if (window.I18N) I18N.apply(modalEl);
    document.body.style.overflow = 'hidden';
    if (opts.after) setTimeout(function () { if (mySeq === modalSeq) opts.after(); }, 30);
    return modalEl;
  }
  function closeModal() {
    if (!modalEl) return;
    modalSeq++;   // أي after لسه مستني مايشتغلش على مودال اتقفل
    modalEl.classList.remove('open');
    modalEl.innerHTML = '';
    document.body.style.overflow = '';
  }
  function confirmBox(text, okLabel, onOk, danger) {
    modal('<h3 style="margin:0 0 6px;font-size:16px">' + esc(text) + '</h3>' +
      '<div class="row" style="margin-top:16px">' +
      '<button class="btn ' + (danger ? 'btn-danger' : 'btn-brand') + ' grow" id="cfmOk">' + esc(okLabel || 'تمام') + '</button>' +
      '<button class="btn btn-ghost grow" data-close>إلغاء</button></div>', {
      after: function () {
        var done = false;
        on($('#cfmOk'), 'click', function () {
          if (done) return;
          done = true;
          closeModal();
          onOk && onOk();
        });
      }
    });
  }


  /* ---------------- حساب مطلوب ----------------
     الضيف مسموح له بحاجة واحدة: يمسح QR الترابيزة ويطلب على الترابيزة.
     الدليفري والحجز محتاجين حساب، والمنع هنا على مستوى المسار مش الزر بس. */
  function isGuest() {
    var c = window.Session ? Session.get('customer') : null;
    return !!(c && c.guest);
  }
  function returnHash() { try { return localStorage.getItem('lamma.returnTo') || ''; } catch (e) { return ''; } }
  function setReturnHash(h) { try { if (h) localStorage.setItem('lamma.returnTo', h); else localStorage.removeItem('lamma.returnTo'); } catch (e) {} }

  function requireAccount(what) {
    var back = (location.hash || '').replace(/^#\/?/, '');
    setReturnHash(back);
    modal(
      '<h3 style="margin:0 0 6px;font-size:17px">محتاج حساب صغير</h3>' +
      '<p class="small muted" style="margin:0 0 12px">' + esc(what || 'الحاجة دي') +
        ' محتاجة حساب. الاسم ورقم الموبايل وكلمة سر، دقيقة واحدة، وترجع لنفس المكان اللي كنت فيه.</p>' +
      '<div class="row">' +
        '<button class="btn btn-brand grow" id="needAcc">إنشاء حساب</button>' +
        '<button class="btn btn-ghost" data-close>بعدين</button>' +
      '</div>',
      { after: function () {
          var b = $('#needAcc');
          if (b) b.addEventListener('click', function () {
            closeModal();
            if (window.openAuthScreen) window.openAuthScreen(); else location.hash = '#/';
          });
        } }
    );
  }


  /* ---------------- نسخة الموظفين مقابل نسخة العملاء ----------------
     نفس الملفات بالظبط في المكانين. العلم في config.js بيحدد الشاشة اللي
     تفتح الأول، ولو فاضي بنحدده من المسار: /lamma-stuff/ = موظفين. */
  function entry() {
    var c = window.LAMMA_CONFIG || {};
    if (c.entry === 'staff' || c.entry === 'customer' || c.entry === 'rider') return c.entry;
    var p = (location.pathname || '');
    if (/\/lamma-staff(\/|$)/.test(p)) return 'staff';
    if (/\/lamma-riders(\/|$)/.test(p)) return 'rider';
    return 'customer';
  }


  /* ---------------- زرار الرجوع ----------------
     مكان واحد ثابت في كل الشاشات اللي مش رئيسية، في التطبيقين، وبالعربي
     والإنجليزي. بيرجع للشاشة اللي قبلها. */
  var ROOTS = ['', 'gate', 'c/home', 'c/orders', 'c/account', 'r/board', 'r/overview', 'd/home'];
  function backTarget(nm) {
    if (nm.indexOf('r/') === 0) return 'r/board';
    if (nm.indexOf('d/') === 0) return 'd/home';
    return 'c/home';
  }
  function removeBack() {
    var old = document.querySelector('.backfab');
    if (old) old.remove();
  }
  function injectBack(nm) {
    removeBack();
    if (ROOTS.indexOf(nm) >= 0) return;
    if (backTarget(nm) === nm) return;
    var b = document.createElement('button');
    b.className = 'backfab';
    b.type = 'button';
    b.setAttribute('aria-label', window.I18N && I18N.get() === 'en' ? 'Back' : 'رجوع');
    b.innerHTML = icon('back', 18) + '<span>' + (window.I18N && I18N.get() === 'en' ? 'Back' : 'رجوع') + '</span>';
    b.addEventListener('click', function () { back(backTarget(nm)); });
    document.body.appendChild(b);
  }


  /* ---------------- زرار المساعد العائم ----------------
     أيقونة في الركن، بتظهر في شاشات العملاء بس، وفوق شريط السلة والتنقل. */
  function injectAi(nm) {
    var old = document.querySelector('.aifab');
    if (old) old.remove();
    if (nm.indexOf('c/') !== 0) return;
    var b = document.createElement('button');
    b.className = 'aifab';
    b.type = 'button';
    b.setAttribute('aria-label', window.I18N && I18N.get() === 'en' ? 'Ask Lamma' : 'اسأل لمّة');
    b.innerHTML = icon('star', 20);
    b.addEventListener('click', function () {
      if (window.openAiSheet) window.openAiSheet();
      else { var t = document.querySelector('[data-act="aiOpen"]'); if (t) t.click(); }
    });
    document.body.appendChild(b);
  }

  /* ---------------- راوتر ---------------- */
  var routes = [];
  // مسار ملفات الواجهة (شعار/صور) بيتظبط حسب مكان الصفحة
  function asset(p) { return (window.LAMMA_ASSET_BASE || '') + p; }

  function route(path, fn) {
    var keys = [];
    var re = new RegExp('^' + path.replace(/:[a-zA-Z]+/g, function (m) {
      keys.push(m.slice(1)); return '([^/]+)';
    }) + '$');
    routes.push({ re: re, keys: keys, fn: fn, path: path });
  }
  function parse() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    if (!raw) return { name: 'gate', params: {} };
    var parts = raw.split('?');
    var segs = parts[0].split('/');
    var query = {};
    (parts[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    for (var i = 0; i < routes.length; i++) {
      var m = parts[0].match(routes[i].re);
      if (m) {
        var params = { query: query };
        routes[i].keys.forEach(function (k, idx) { params[k] = decodeURIComponent(m[idx + 1]); });
        return { name: routes[i].path, fn: routes[i].fn, params: params };
      }
    }
    return { name: '404', params: {} };
  }
  var stack = [];
  function go(path) {
    var target = '#/' + path;
    if (target === location.hash) { render(); return; }
    // نفس الشاشة بمعطيات مختلفة (تاريخ/عدد أفراد/مبلغ) مش خطوة جديدة في الرجوع
    var curPath = (location.hash || '').split('?')[0];
    var nextPath = target.split('?')[0];
    if (curPath && curPath === nextPath) { location.replace(target); return; }
    if (location.hash) stack.push(location.hash);
    if (stack.length > 30) stack = stack.slice(-30);
    location.hash = target;
  }
  function back(fallback) {
    var prev = stack.pop();
    if (prev && prev !== location.hash) { location.hash = prev; return; }
    var target = '#/' + (fallback || 'c/home');
    if (target === location.hash) {
      // مفيش حاجة ورا: نرجّع لصفحة قبلنا في المتصفح بدل ما الزرار يبان ميت
      try { history.back(); } catch (e) {}
      return;
    }
    location.hash = target;
  }
  function render() {
    var r = parse();
    if (r.fn) {
      // كل سطح لازم يكون معاه جلسة، وإلا يرجع لشاشة الدخول
      var nm = r.name || '';
      // نسخة الموظفين: أي مسار عملاء بيرجع لدخول الموظفين
      if (entry() === 'staff' && nm.indexOf('c/') === 0) { location.hash = '#/'; return; }
      var guestBlocked = { 'c/book': 'حجز الطاولة', 'c/budget': 'الطلب بميزانية (دليفري)' };
      if (guestBlocked[nm] && isGuest()) {
        mount('<div style="padding:40px;text-align:center" class="small muted">الحاجة دي محتاجة حساب…</div>');
        setTimeout(function () { location.hash = '#/'; requireAccount(guestBlocked[nm]); }, 10);
        return;
      }
      var need = nm.indexOf('r/') === 0 ? 'restaurant' : nm.indexOf('d/') === 0 ? 'rider' : nm.indexOf('c/') === 0 ? 'customer' : null;
      var has = need && window.Session ? Session.get(need) : true;
      // تطبيق العملاء بيفتح على المطاعم من غير حساب — الحساب بنطلبه وقت الطلب بس
      if (need === 'customer' && !has) {
        var openForGuest = { 'c/home': 1, 'c/r/:id': 1, 'c/cart': 1, 'c/assist': 1, 'c/account': 1 };
        if (openForGuest[nm]) {
          Session.set('customer', { role: 'customer', guest: true, at: Date.now() });
          has = true;
        }
      }
      if (need && !has) {
        mount('<div style="padding:40px;text-align:center">لازم تدخل الأول. <a href="#/" style="color:var(--brand)">شاشة الدخول</a></div>');
        setTimeout(function () { location.hash = '#/'; }, 10);
        return;
      }
      // شاشات المطعم من غير مطعم: حالة فاضية واضحة بدل شاشة مكسورة
      if (nm.indexOf('r/') === 0 && window.DB && DB.mode === 'cloud' && !DB.all('restaurants').length) {
        mount(
          '<div class="gate"><div class="box"><div class="card card-pad" style="text-align:center">' +
            '<div style="font-size:34px;margin-bottom:8px">' + icon('store', 34) + '</div>' +
            '<h2 style="margin:0 0 6px;font-size:18px">مفيش مطعم على الحساب ده لسه</h2>' +
            '<p class="small muted" style="margin:0 0 16px">اعمل مطعمك الأول (اسم، عنوان، رقم سري للموظفين) وتقدر تبدأ تستقبل طلبات.</p>' +
            '<a class="btn btn-brand btn-block" href="#/owner">إنشاء مطعم</a>' +
            '<a class="btn btn-ghost btn-block" style="margin-top:8px" href="#/">رجوع</a>' +
          '</div></div></div>'
        );
        return;
      }
      r.fn(r.params);
      injectBack(nm);
      injectAi(nm);
      return;
    }
    if (r.name === 'gate') {
      removeBack();
      var oldAi = document.querySelector('.aifab'); if (oldAi) oldAi.remove();
      window.Gate && window.Gate.render();
      return;
    }
    mount('<div style="padding:40px;text-align:center">الصفحة مش موجودة. <a href="#/" style="color:var(--brand)">ارجع للبداية</a></div>');
  }
  function start() {
    // رجوع من جوجل/فيسبوك: الجلسة بتيجي في اللينك، بنقراها قبل أي حاجة
    try {
      if (window.SB && SB.oauthFinish && /access_token=|error=/.test(location.hash + location.search)) {
        var r0 = SB.oauthFinish();
        if (r0 && r0.error) window.__lammaOAuthError = r0.error;
        else if (r0) window.__lammaJustAuthed = true;
      }
    } catch (e) {}
    window.addEventListener('hashchange', render);
    try { bindDates(document.body); } catch (e) {}
    render();
  }

  /* ---------------- كروت مشتركة ---------------- */
  function emptyBox(text, iconName) {
    return '<div class="empty">' + (iconName ? '<div style="margin-bottom:8px;opacity:.5">' + icon(iconName, 26) + '</div>' : '') + esc(text) + '</div>';
  }
  // صورة الصنف/المطعم: لو مفيش أو الرابط غلط، نرجع لصورة المكتبة بنفس الاسم
  function photo(src, name, kind) {
    var fallback = (window.IMG_LIB ? IMG_LIB.path(IMG_LIB.guess(name || kind || '', 'koshary')) : 'assets/img/koshary.jpg');
    var v = String(src == null ? '' : src).trim();
    if (!v || !/^(assets\/|\.\/|https?:\/\/)/i.test(v)) return fallback;
    return v;
  }

  function avatar(name, size) {
    var ch = (name || '؟').trim().charAt(0);
    return '<div class="av" style="width:' + (size || 36) + 'px;height:' + (size || 36) + 'px;border-radius:50%;background:var(--brand-soft);color:var(--brand-ink);display:grid;place-items:center;font-weight:800;font-size:' + Math.round((size || 36) / 2.4) + 'px">' + esc(ch) + '</div>';
  }

  return {
    dmy: dmy, hm: hm, when: when, dateOnly: dateOnly, calendar: calendar, dateField: dateField, bindDates: bindDates, dateValue: dateValue,
    esc: esc, n: n, money: money, moneyShort: moneyShort, time: time, time12: time12,
    since: since, dateStr: dateStr, dayName: dayName, plural: plural, pad: pad,
    $: $, $$: $$, val: val, on: on, delegate: delegate, clearDelegates: clearDelegates, mount: mount,
    icon: icon, iconFill: iconFill,
    theme: theme, toast: toast, modal: modal, closeModal: closeModal, confirm: confirmBox,
    unlockAudio: unlockAudio, beep: beep, nativeNotify: nativeNotify,
    route: route, go: go, back: back, render: render, start: start, current: parse, asset: asset,
    empty: emptyBox, avatar: avatar, photo: photo,
    entry: entry, isGuest: isGuest, requireAccount: requireAccount, setReturnHash: setReturnHash, returnHash: returnHash
  };
})();
