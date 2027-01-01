/* ==========================================================================
   لمّة — صفحة دعم المنصة (لوحدها، مش متوصّلة بأي مكان)
   الدخول: حساب صاحب المنصة + كلمة سر خاصة بالصفحة دي.
   ========================================================================== */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var unlocked = false;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function num(n) { return Number(n || 0).toLocaleString('ar-EG'); }
  function money(n) { return num(Math.round(Number(n) || 0)) + ' ج.م'; }
  function when(iso) {
    try { return new Date(iso).toLocaleString('ar-EG'); } catch (e) { return ''; }
  }
  function h(html) { app.innerHTML = html; }
  function q(sel) { return app.querySelector(sel); }

  /* ---------------- شاشات الدخول ---------------- */
  function loginScreen(msg) {
    h(
      '<div class="card">' +
        '<h1>دعم لمّة</h1>' +
        '<p class="small muted" style="margin:0 0 6px">الصفحة دي لصاحب المنصة بس.</p>' +
        '<label>رقم الموبايل</label><input id="ph" inputmode="tel" placeholder="01xxxxxxxxx">' +
        '<label>كلمة السر</label><input id="pw" type="password" placeholder="••••••">' +
        '<div class="row" style="margin-top:14px"><button id="go">دخول</button></div>' +
        (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '</div>'
    );
    q('#go').addEventListener('click', function () {
      var ph = q('#ph').value.trim(), pw = q('#pw').value;
      if (!/^0\d{9,10}$/.test(ph)) return loginScreen('اكتب رقم موبايل صح');
      if (!pw) return loginScreen('اكتب كلمة السر');
      this.disabled = true;
      SB.signInPhone(ph, pw).then(function () { route(); })
        .catch(function () { loginScreen('الرقم أو كلمة السر مش صح'); });
    });
  }

  function passScreen(hasPass, msg) {
    h(
      '<div class="card">' +
        '<h1>' + (hasPass ? 'كلمة سر الصفحة' : 'ظبّط كلمة سر الصفحة') + '</h1>' +
        '<p class="small muted" style="margin:0 0 6px">' +
          (hasPass ? 'كلمة السر الخاصة بالصفحة دي، غير كلمة سر حسابك.'
                   : 'أول مرة: اختار كلمة سر خاصة بالصفحة دي. مش هتظهر تاني، ومحدش غيرك يقدر يغيّرها.') +
        '</p>' +
        '<label>' + (hasPass ? 'كلمة السر' : 'كلمة السر الجديدة') + '</label>' +
        '<input id="p1" type="password" placeholder="٨ حروف على الأقل">' +
        (hasPass ? '' : '<label>تأكيد كلمة السر</label><input id="p2" type="password" placeholder="••••••">') +
        '<div class="row" style="margin-top:14px"><button id="go">' + (hasPass ? 'دخول' : 'حفظ') + '</button>' +
        '<button class="ghost" id="out">خروج</button></div>' +
        (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '</div>'
    );
    q('#out').addEventListener('click', function () { SB.signOut(); loginScreen(); });
    q('#go').addEventListener('click', function () {
      var a = q('#p1').value, b = hasPass ? null : q('#p2').value;
      if (a.length < 8) return passScreen(hasPass, 'كلمة السر ٨ حروف على الأقل');
      if (!hasPass && a !== b) return passScreen(hasPass, 'كلمتين السر مش زي بعض');
      this.disabled = true;
      var btn = this;
      var p = hasPass ? SB.rpc('admin_pass_check', { p_pass: a }) : SB.rpc('admin_pass_set', { p_pass: a });
      p.then(function (res) {
        if (hasPass && !res) { btn.disabled = false; return passScreen(true, 'كلمة السر مش صح'); }
        unlocked = true;
        dashboard();
      }).catch(function (e) {
        btn.disabled = false;
        var m = String((e && e.message) || '');
        var st = e && e.status;
        var body = (e && e.body) || {};
        var code = body.code || body.error_code || st || '';
        try { console.warn('[lamma] admin pass error:', code, '|', m); } catch (x) {}

        // الكلمة اتظبطت قبل كده؟ نحول على شاشة إدخال الكلمة
        if (/قبل كده|already/i.test(m + ' ' + (body.message || ''))) {
          return passScreen(true, 'الكلمة متظبطة قبل كده — اكتبها في خانة كلمة السر');
        }
        if (/٨|8/.test(m)) return passScreen(hasPass, 'كلمة السر ٨ حروف على الأقل');
        if (/مسموح|دعم لمّة|42501/.test(m) || st === 403) return passScreen(hasPass, 'مش مسموح');
        if (/لازم تسجل|28000/.test(m) || st === 401) return passScreen(hasPass, 'انتهت الجلسة، سجّل دخول تاني');

        // أي رسالة عربية من السيرفر بنعرضها زي ما هي بدل ما نخبيها
        var arabic = /[\u0600-\u06FF]/.test(m);
        var shown = arabic ? m : 'مش قادر دلوقتي (' + (code || 'خطأ') + ')';

        // نتأكد من حالة الكلمة على السيرفر: لو اتظبطت خلاص، نحول على شاشة الإدخال
        SB.rpc('admin_pass_status').then(function (st2) {
          st2 = st2 || {};
          if (st2.has_pass) passScreen(true, 'الكلمة متظبطة قبل كده — اكتبها في خانة كلمة السر');
          else passScreen(hasPass, shown);
        }).catch(function () { passScreen(hasPass, shown); });
      });
    });
  }

  /* ---------------- التوجيه ---------------- */
  function route() {
    if (!(SB.user && SB.user())) return loginScreen();
    SB.rpc('admin_pass_status').then(function (st) {
      st = st || {};
      if (!st.is_admin) {
        SB.signOut();
        h('<div class="card center"><h1>الشاشة دي لدعم لمّة بس</h1><p class="small muted">مفيش حاجة تانية هنا.</p></div>');
        return;
      }
      passScreen(!!st.has_pass);
    }).catch(function () {
      h('<div class="card center"><h1>الشاشة دي لدعم لمّة بس</h1><p class="small muted">مفيش حاجة تانية هنا.</p></div>');
    });
  }

  /* ---------------- اللوحة ---------------- */
  function dashboard() {
    h(
      '<div class="top"><div><h1 style="margin:0">دعم لمّة</h1><div class="tiny muted">صاحب المنصة</div></div>' +
        '<button class="ghost" id="out">خروج</button></div>' +
      '<div class="card"><h2>طلبات المطاعم</h2><div id="reqs" class="small muted">بجيب الطلبات…</div></div>' +
      '<div class="card"><h2>لينك استرجاع كلمة سر عميل</h2>' +
        '<label>رقم موبايل العميل</label><input id="rphone" inputmode="tel" placeholder="01xxxxxxxxx">' +
        '<div class="row" style="margin-top:10px"><button id="rmake">اعمل اللينك</button></div>' +
        '<div id="rout" class="small" style="margin-top:10px"></div></div>' +
      '<div class="card"><h2>المحافظات</h2><div id="govs" class="small muted">بجيب المحافظات…</div>' +
        '<div class="row" style="margin-top:10px"><input id="gnew" placeholder="اسم محافظة جديدة" style="flex:1;min-width:150px">' +
        '<button id="gadd">ضيف</button></div></div>'
    );
    q('#out').addEventListener('click', function () { unlocked = false; SB.signOut(); loginScreen(); });
    q('#rmake').addEventListener('click', makeLink);
    q('#gadd').addEventListener('click', addGov);
    loadReqs();
    loadGovs();
  }

  function loadReqs() {
    SB.rpc('admin_restaurant_requests').then(function (rows) {
      rows = rows || [];
      var box = q('#reqs');
      if (!box) return;
      if (!rows.length) { box.innerHTML = '<p class="muted">مفيش طلبات جديدة.</p>'; return; }
      box.innerHTML = rows.map(function (r) {
        return '<div class="item"><div class="row-between">' +
          '<div><b>' + esc(r.name) + '</b>' +
            '<div class="tiny muted">' + esc(r.owner || '') + ' · ' + esc(r.owner_phone || r.phone || '') + ' · ' + esc(r.city || '') + '</div>' +
            '<div class="tiny muted">' + esc(when(r.created_at)) + '</div></div>' +
          '<div class="row"><button data-ok="' + esc(r.id) + '">موافقة</button>' +
            '<button class="danger" data-no="' + esc(r.id) + '">رفض</button></div></div></div>';
      }).join('');
      box.querySelectorAll('[data-ok]').forEach(function (b) {
        b.addEventListener('click', function () { decide(b.getAttribute('data-ok'), true, b); });
      });
      box.querySelectorAll('[data-no]').forEach(function (b) {
        b.addEventListener('click', function () { decide(b.getAttribute('data-no'), false, b); });
      });
    }).catch(function () { if (q('#reqs')) q('#reqs').innerHTML = '<p class="err">مش قادر أجيب الطلبات دلوقتي.</p>'; });
  }

  function decide(id, ok, btn) {
    btn.disabled = true;
    SB.rpc('admin_restaurant_decide', { p_id: id, p_ok: ok }).then(function () { loadReqs(); })
      .catch(function () { btn.disabled = false; });
  }

  function makeLink() {
    var ph = q('#rphone').value.trim();
    var out = q('#rout');
    if (!/^0\d{9,10}$/.test(ph)) { out.innerHTML = '<span class="err">اكتب رقم موبايل صح</span>'; return; }
    q('#rmake').disabled = true;
    out.innerHTML = '<span class="muted">بجهّز اللينك…</span>';
    SB.rpc('admin_create_reset_link', { p_phone: ph }).then(function (res) {
      q('#rmake').disabled = false;
      var d = res && res.token ? res : (Array.isArray(res) ? res[0] : res);
      if (!d || !d.token) throw new Error('none');
      var link = location.origin + location.pathname.replace(/[^\/]*$/, '').replace(/lamma-support-7k3q9\/$/, '') + '#/reset/' + d.token;
      out.innerHTML = '<label>اللينك</label><input id="rlink" value="' + esc(link) + '" readonly>' +
        '<div class="row" style="margin-top:8px"><button id="rcopy">انسخ</button></div>' +
        (d.expires_at ? '<div class="tiny muted" style="margin-top:6px">صالح لحد ' + esc(when(d.expires_at)) + ' — مرة واحدة بس.</div>' : '');
      q('#rcopy').addEventListener('click', function () {
        var inp = q('#rlink'); inp.select();
        try { navigator.clipboard.writeText(inp.value); } catch (e) {}
        q('#rcopy').textContent = 'اتنسخ';
      });
    }).catch(function (e) {
      q('#rmake').disabled = false;
      var m = String((e && e.message) || '');
      out.innerHTML = '<span class="err">' + esc(/مفيش حساب/.test(m) ? 'مفيش حساب بالرقم ده'
        : /جوجل|فيسبوك/.test(m) ? 'الحساب ده بيدخل بجوجل أو فيسبوك، مفيش كلمة سر تتغير'
        : 'مش قادر أعمل لينك دلوقتي') + '</span>';
    });
  }

  function loadGovs() {
    SB.rpc('admin_governorates').then(function (rows) {
      rows = rows || [];
      var box = q('#govs');
      if (!box) return;
      if (!rows.length) { box.innerHTML = '<p class="muted">مفيش محافظات.</p>'; return; }
      box.innerHTML = rows.map(function (g) {
        return '<div class="item"><div class="row-between"><div><b>' + esc(g.name) + '</b>' +
          '<div class="tiny muted">' + num(g.restaurants) + ' مطعم · ' + num(g.customers) + ' عميل · ' +
            num(g.orders_today) + ' طلب النهاردة · ' + money(g.sales_total) + '</div></div>' +
          '<button class="' + (g.is_on ? 'ghost' : '') + '" data-g="' + esc(g.id) + '" data-on="' + (g.is_on ? '1' : '0') + '">' +
            (g.is_on ? 'مفتوحة' : 'مقفولة') + '</button></div></div>';
      }).join('');
      box.querySelectorAll('[data-g]').forEach(function (b) {
        b.addEventListener('click', function () {
          b.disabled = true;
          SB.rpc('admin_governorate_toggle', { p_id: b.getAttribute('data-g'), p_on: b.getAttribute('data-on') !== '1' })
            .then(loadGovs).catch(function () { b.disabled = false; });
        });
      });
    }).catch(function () { if (q('#govs')) q('#govs').innerHTML = '<p class="err">مش قادر أجيب المحافظات دلوقتي.</p>'; });
  }

  function addGov() {
    var nm = q('#gnew').value.trim();
    if (nm.length < 2) return;
    q('#gadd').disabled = true;
    SB.rpc('admin_governorate_add', { p_name: nm })
      .then(function () { q('#gadd').disabled = false; q('#gnew').value = ''; loadGovs(); })
      .catch(function () { q('#gadd').disabled = false; });
  }

  /* ---------------- بدء ---------------- */
  if (SB.oauthFinish) { try { SB.oauthFinish(); } catch (e) {} }
  route();
})();
