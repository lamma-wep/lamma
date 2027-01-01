/* ==========================================================================
   لمّة — عميل سوبابيز (REST + Auth) من غير أي مكتبات خارجية.
   --------------------------------------------------------------------------
   كل الشبكة بتعدي من هنا: قراءة، كتابة، وتسجيل دخول حساب المطعم.
   الأخطاء بترجع بالعربي عشان الشاشات تعرضها للمستخدم زي ما هي.
   ========================================================================== */
window.SB = (function () {
  'use strict';

  var CFG = window.LAMMA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var KEY = String(CFG.supabaseKey || '');
  var SK = 'lamma.auth.v1';
  var TIMEOUT = 15000;

  var REMEMBER_KEY = 'lamma.remember';
  function rememberOn() { try { return localStorage.getItem(REMEMBER_KEY) !== '0'; } catch (e) { return true; } }
  function setRemember(on) { try { localStorage.setItem(REMEMBER_KEY, on ? '1' : '0'); } catch (e) {} }
  function store() { return rememberOn() ? localStorage : sessionStorage; }

  var session = null;
  try {
    session = JSON.parse(store().getItem(SK) || localStorage.getItem(SK) || sessionStorage.getItem(SK) || 'null');
  } catch (e) { session = null; }
  var listeners = [];

  function configured() { return !!(BASE && KEY); }
  function notify() {
    listeners.forEach(function (f) { try { f(session); } catch (e) {} });
  }
  function saveSession(s) {
    session = s || null;
    try {
      if (s) {
        store().setItem(SK, JSON.stringify(s));
        // نمسح النسخة التانية عشان مايفضلش دخول قديم
        (store() === localStorage ? sessionStorage : localStorage).removeItem(SK);
      } else {
        localStorage.removeItem(SK);
        sessionStorage.removeItem(SK);
      }
    } catch (e) {}
    notify();
  }
  function user() { return session && session.user ? session.user : null; }
  function token() { return session && session.access_token ? session.access_token : ''; }

  function mkErr(message, status, body) {
    var e = new Error(message);
    e.status = status || 0;
    e.body = body || null;
    return e;
  }
  // رسالة عربية مفهومة من رد السيرفر
  function humanize(status, data) {
    var m = data && (data.message || data.msg || data.error_description || data.error);
    if (typeof m !== 'string') m = '';
    if (status === 401 && /jwt|token|expired/i.test(m)) return 'انتهت الجلسة، سجّل دخول تاني.';
    if (status === 401) return 'مش مسموح بالعملية دي. سجّل دخول بحساب المطعم.';
    if (status === 403) return 'الحساب مش مصرح له بالعملية دي.';
    if (status === 409) return 'البيانات متكررة أو مربوطة بحاجة مش موجودة.';
    if (status === 404) return 'مش موجود على السيرفر.';
    if (status === 400 && /email_not_confirmed/i.test(data && data.error_code || '')) return 'لازم تأكد بريدك الأول من الرسالة اللي وصلتك.';
    if (status === 400 && /invalid.*(credentials|password)|Invalid login/i.test(m)) return 'البريد أو كلمة السر غلط.';
    if (status === 422) return 'فيه بيانات ناقصة أو مش مقبولة.';
    if (status >= 500) return 'السيرفر عنده مشكلة دلوقتي، جرّب بعد شوية.';
    if (m && /row-level security/i.test(m)) return 'الحساب الحالي مش مسموح له يكتب البيانات دي.';
    return m || ('مشكلة في الاتصال بالسيرفر (' + status + ').');
  }

  function raw(path, opts) {
    opts = opts || {};
    if (!configured()) return Promise.reject(mkErr('مفيش إعدادات سوبابيز في config.js.', 0, null));
    var url = /^https?:/i.test(path) ? path : BASE + path;
    var headers = { apikey: KEY, 'Content-Type': 'application/json' };
    Object.keys(opts.headers || {}).forEach(function (k) { headers[k] = opts.headers[k]; });
    var tk = token();
    headers.Authorization = 'Bearer ' + (opts.asAnon || !tk ? KEY : tk);
    if (opts.prefer) headers.Prefer = opts.prefer;
    var ctrl = null, timer = null;
    if (window.AbortController) { ctrl = new AbortController(); timer = setTimeout(function () { ctrl.abort(); }, opts.timeout || TIMEOUT); }
    return fetch(url, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r.text().then(function (txt) {
        var data = null;
        if (txt) { try { data = JSON.parse(txt); } catch (e) { data = txt; } }
        if (!r.ok) throw mkErr(humanize(r.status, data), r.status, data);
        return data;
      });
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.name === 'AbortError') throw mkErr('السيرفر مش بيرد، اتأكد من النت وجرّب تاني.', 0, null);
      if (e && e.status) throw e;
      throw mkErr('مش قادر أوصل للسيرفر، اتأكد من النت.', 0, null);
    });
  }


  /* ---------------- الهوية من رقم الموبايل ----------------
     سوبابيز بيتعامل بالإيميل، فبنحوّل الرقم لإيميل ثابت مش ظاهر للمستخدم:
     01012345678  ->  201012345678@phone.lamma.app
     مفيش رسائل SMS ولا تكلفة، والمستخدم بيشوف "رقم الموبايل" و"كلمة السر" بس. */
  function normPhone(v) {
    var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);       // 01xxxxxxxxx → 201xxxxxxxxx
    else if (d.length === 10 && d.charAt(0) === '1') d = '20' + d;
    return d;
  }
  function phoneEmail(v) {
    var n = normPhone(v);
    return n ? n + '@phone.lamma.app' : '';
  }

  /* ---------------- REST ---------------- */
  function q(v) { return encodeURIComponent(v); }

  var api = {
    configured: configured,
    base: BASE,

    get: function (table, query) {
      return raw('/rest/v1/' + table + (query ? '?' + query : ''), { method: 'GET' });
    },
    insert: function (table, rows, opts) {
      opts = opts || {};
      return raw('/rest/v1/' + table, {
        method: 'POST',
        body: rows,
        prefer: (opts.return ? 'return=representation' : 'return=minimal') + (opts.resolution ? ',' + opts.resolution : '')
      });
    },
    patch: function (table, filter, changes) {
      return raw('/rest/v1/' + table + '?' + filter, {
        method: 'PATCH',
        body: changes,
        prefer: 'return=minimal'
      });
    },
    del: function (table, filter) {
      return raw('/rest/v1/' + table + '?' + filter, { method: 'DELETE', prefer: 'return=minimal' });
    },
    rpc: function (fn, args) {
      return raw('/rest/v1/rpc/' + fn, { method: 'POST', body: args || {} });
    },
    eq: function (v) { return 'eq.' + q(v); },

    /* ---------------- Auth ---------------- */
    session: function () { return session; },
    // بيانات صاحب الجلسة الحالية (بعد الرجوع من جوجل/فيسبوك)
    me: function () {
      if (!session) return Promise.resolve(null);
      return raw('/auth/v1/user', { method: 'GET' }).then(function (u) {
        if (u && u.id) { session.user = u; saveSession(session); }
        return u || null;
      }).catch(function () { return session.user || null; });
    },
    rememberOn: rememberOn,
    setRemember: setRemember,
    user: user,
    token: token,
    onAuth: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; },

    signIn: function (email, password) {
      return raw('/auth/v1/token?grant_type=password', {
        method: 'POST', body: { email: email, password: password }, asAnon: true
      }).then(function (d) {
        if (!d || !d.access_token) throw mkErr('الدخول مافيش رد صح، جرّب تاني.', 0, d);
        saveSession({
          access_token: d.access_token,
          refresh_token: d.refresh_token,
          expires_at: Date.now() + ((d.expires_in || 3600) * 1000),
          user: d.user || null
        });
        return session;
      });
    },

    signUp: function (email, password) {
      return raw('/auth/v1/signup', {
        method: 'POST', body: { email: email, password: password }, asAnon: true
      }).then(function (d) {
        // لو المشروع بيطلب تأكيد البريد، مفيش access_token
        if (d && d.access_token) {
          saveSession({
            access_token: d.access_token,
            refresh_token: d.refresh_token,
            expires_at: Date.now() + ((d.expires_in || 3600) * 1000),
            user: d.user || d
          });
          return { needsConfirm: false, session: session };
        }
        return { needsConfirm: true, session: null, user: d && d.id ? d : null };
      });
    },

    normPhone: normPhone,
    phoneEmail: phoneEmail,

    signUpPhone: function (phone, password) {
      var em = phoneEmail(phone);
      if (!em) return Promise.reject(mkErr('اكتب رقم موبايل صح.', 0, null));
      return raw('/auth/v1/signup', {
        method: 'POST', asAnon: true,
        body: {
          email: em, password: password,
          data: {
            phone: normPhone(phone),
            display_name: normPhone(phone),
            full_name: normPhone(phone),
            name: normPhone(phone)
          }
        }
      }).then(function (d) {
        if (d && d.access_token) {
          saveSession({
            access_token: d.access_token, refresh_token: d.refresh_token,
            expires_at: Date.now() + ((d.expires_in || 3600) * 1000), user: d.user || d
          });
          return { ok: true, session: session };
        }
        return { ok: true, session: null, needsConfirm: true };
      });
    },

    signInPhone: function (phone, password) {
      var em = phoneEmail(phone);
      if (!em) return Promise.reject(mkErr('اكتب رقم موبايل صح.', 0, null));
      return raw('/auth/v1/token?grant_type=password', {
        method: 'POST', asAnon: true, body: { email: em, password: password }
      }).then(function (d) {
        if (!d || !d.access_token) throw mkErr('الرقم أو كلمة السر غلط.', 0, d);
        saveSession({
          access_token: d.access_token, refresh_token: d.refresh_token,
          expires_at: Date.now() + ((d.expires_in || 3600) * 1000), user: d.user || null
        });
        return session;
      });
    },


    /* ---------------- الدخول بجوجل / فيسبوك ----------------
       بنسأل المشروع الأول مين مفعّل. لو مفيش، الزرار مش بيظهر خالص. */
    providers: function () {
      if (api._providers) return Promise.resolve(api._providers);
      return raw('/auth/v1/settings', { method: 'GET', asAnon: true }).then(function (d) {
        var ext = (d && d.external) || {};
        api._providers = { google: !!ext.google, facebook: !!ext.facebook };
        return api._providers;
      }).catch(function () { return { google: false, facebook: false }; });
    },

    oauthStart: function (provider) {
      // ممكن الضغط يوصل أكتر من مرة (أكتر من مستمع على نفس الزرار) — التدفق بيبدأ مرة واحدة بس
      if (window.__lammaOauthBusy) return;
      window.__lammaOauthBusy = true;
      setTimeout(function () { window.__lammaOauthBusy = false; }, 8000);

      var back = location.origin + location.pathname + location.search;
      // implicit: التوكنز بترجع في العنوان على طول، من غير تبادل كود ولا verifier
      var url = BASE + '/auth/v1/authorize?provider=' + encodeURIComponent(provider) +
        '&flow_type=implicit' +
        '&redirect_to=' + encodeURIComponent(back);
      location.href = url;
    },

    // بعد رجوع جوجل/فيسبوك: ممكن يرجع توكن، وممكن يرجع خطأ.
    // لو رجع خطأ بنرجّعه برسالة عربية واضحة بدل ما الشاشة تفضل ساكتة.
    oauthFinish: function () {
      var h = location.hash || '';
      var q = location.search || '';
      var src = (h.length > 1 ? h : (q.length > 1 ? q : '')).replace(/^[#?]/, '');
      if (!src) return null;
      if (src.indexOf('access_token') < 0 && src.indexOf('error') < 0) return null;

      var out = {};
      src.split('&').forEach(function (kv) {
        var p2 = kv.split('=');
        if (!p2[0]) return;
        out[decodeURIComponent(p2[0])] = decodeURIComponent(p2[1] || '');
      });

      function clean() {
        var drop = ['access_token','refresh_token','expires_in','token_type','state','error','error_code','error_description','provider_token'];
        var keep = [];
        try {
          var sp = new URLSearchParams(location.search || '');
          sp.forEach(function (v, k) { if (drop.indexOf(k) < 0) keep.push(encodeURIComponent(k) + '=' + encodeURIComponent(v)); });
        } catch (e) {}
        var url = location.pathname + (keep.length ? '?' + keep.join('&') : '');
        try { history.replaceState(null, '', url); } catch (e) { location.hash = ''; }
      }

      if (out.error) {
        var code = out.error;
        var desc = out.error_description || '';
        try { console.warn('[lamma] oauth error:', code, '|', desc); } catch (e) {}
        var msg =
          /access_denied/.test(code) ? 'انت قفلت تسجيل الدخول، جرّب تاني.'
          : /state/.test(code) || /state/.test(desc) ? 'خلص وقت تسجيل الدخول، جرّب تاني من الأول.'
          : /exchange|server_error|unexpected_failure/.test(code + ' ' + desc) ? 'جوجل مردّش صح دلوقتي، جرّب تاني بعد شوية.'
          : /provider|not enabled|unsupported/.test(code + ' ' + desc) ? 'تسجيل الدخول ده مش متفعّل دلوقتي.'
          : 'تسجيل الدخول مكمّلش، جرّب تاني.';
        clean();
        return { error: msg, code: code, description: desc };
      }

      if (!out.access_token) return null;
      saveSession({
        access_token: out.access_token,
        refresh_token: out.refresh_token || null,
        expires_at: Date.now() + (Number(out.expires_in || 3600) * 1000),
        user: null
      });
      clean();
      return session;
    },

    signOut: function () {
      var t = token();
      saveSession(null);
      if (!t) return Promise.resolve();
      return raw('/auth/v1/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }).catch(function () {});
    },

    // تجديد الجلسة لو قربت تخلص
    refresh: function () {
      if (!session || !session.refresh_token) return Promise.resolve(null);
      if (session.expires_at && session.expires_at - Date.now() > 60000) return Promise.resolve(session);
      return raw('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', body: { refresh_token: session.refresh_token }, asAnon: true
      }).then(function (d) {
        if (!d || !d.access_token) { saveSession(null); return null; }
        saveSession({
          access_token: d.access_token,
          refresh_token: d.refresh_token || session.refresh_token,
          expires_at: Date.now() + ((d.expires_in || 3600) * 1000),
          user: d.user || session.user
        });
        return session;
      }).catch(function () { saveSession(null); return null; });
    }
  };

  return api;
})();
