/* ==========================================================================
   لمّة — دعم لمّة: لينك استرجاع كلمة سر العميل (مرة واحدة) + صفحة اللينك
   الشاشة دي لصاحب المنصة بس. السيرفر هو اللي بيرفض أي حد تاني، والشاشة
   نفسها ما بتعرضش أي بيانات عن العميل غير إن اللينك اتعمل ولا لأ.
   ========================================================================== */
(function () {
  'use strict';
  var esc = U.esc;

  function siteBase() {
    try { return location.origin + location.pathname.replace(/[^\/]*$/, ''); } catch (e) { return ''; }
  }

  /* ---------------- صفحة اللينك: العميل بيحط كلمة سر جديدة ---------------- */
  function resetPage(p) {
    var token = p.params.token || '';
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="brandrow" style="margin:0 0 14px"><img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
          '<div><h1>لمّة</h1><p class="sub">كلمة سر جديدة</p></div></div>' +
        '<div class="card card-pad">' +
          '<h3 style="margin:0 0 6px;font-size:17px">اختار كلمة سر جديدة</h3>' +
          '<p class="small muted" style="margin:0 0 14px">اكتب كلمة السر مرتين. اللينك ده بيشتغل مرة واحدة بس.</p>' +
          '<div class="field"><label>كلمة السر الجديدة</label><input class="input" id="rsPass" type="password" placeholder="٦ حروف على الأقل" autocomplete="new-password"></div>' +
          '<div class="field"><label>تأكيد كلمة السر</label><input class="input" id="rsPass2" type="password" placeholder="••••••" autocomplete="new-password"></div>' +
          '<button class="btn btn-brand btn-block" data-act="rsSave">حفظ كلمة السر</button>' +
          '<a class="btn btn-ghost btn-block" style="margin-top:8px" href="#/">رجوع</a>' +
          '<p class="tiny muted" id="rsMsg" style="margin:10px 0 0"></p>' +
        '</div>' +
      '</div></div>'
    );
    U.delegate(U.$('#app'), 'click', function (el) {
      if (el.getAttribute('data-act') !== 'rsSave') return;
      var a = U.val('#rsPass'), b = U.val('#rsPass2');
      var msg = U.$('#rsMsg');
      function say(t, ok) { if (msg) { msg.textContent = t; msg.style.color = ok ? 'var(--brand-ink)' : 'var(--bad)'; } }
      if (!a || a.length < 6) { say('كلمة السر ٦ حروف على الأقل'); return; }
      if (a !== b) { say('كلمتين السر مش زي بعض'); return; }
      el.disabled = true;
      SB.rpc('customer_reset_with_token', { p_token: token, p_new_password: a })
        .then(function () {
          U.mount('<div class="gate"><div class="box"><div class="card card-pad center">' +
            '<h3 style="margin:0 0 8px;font-size:17px">تم</h3>' +
            '<p class="small muted" style="margin:0 0 14px">كلمة السر اتغيرت. تقدر تدخل بيها دلوقتي.</p>' +
            '<a class="btn btn-brand btn-block" href="#/">دخول</a></div></div></div>');
        })
        .catch(function (e) {
          el.disabled = false;
          var m = String((e && e.message) || '');
          say(/used|اتستخدم/i.test(m) ? 'اللينك ده اتستخدم قبل كده، اطلب لينك جديد من دعم لمّة'
            : /expired|انتهت/i.test(m) ? 'اللينك انتهت مدته، اطلب لينك جديد من دعم لمّة'
            : /مش صح|not/i.test(m) ? 'اللينك مش صح'
            : 'مش قادر أحفظ دلوقتي، جرّب تاني');
        });
    });
  }

  /* ---------------- شاشة دعم لمّة: توليد لينك لعميل ---------------- */
  function adminPage() {
    document.body.setAttribute('data-surface', 'gate');
    if (!(window.SB && SB.user && SB.user())) {
      U.mount('<div class="gate"><div class="box"><div class="card card-pad center">' +
        '<p class="small" style="margin:0 0 14px">الشاشة دي لدعم لمّة. سجّل دخولك الأول.</p>' +
        '<a class="btn btn-brand btn-block" href="#/">رجوع</a></div></div></div>');
      return;
    }
    U.mount('<div class="gate"><div class="box"><div class="card card-pad center"><p class="small muted">ثانية…</p></div></div></div>');
    SB.rpc('is_platform_admin').then(function (ok) {
      if (!ok) {
        U.mount('<div class="gate"><div class="box"><div class="card card-pad center">' +
          '<h3 style="margin:0 0 8px;font-size:17px">الشاشة دي لدعم لمّة بس</h3>' +
          '<p class="small muted" style="margin:0 0 14px">لو محتاج مساعدة في حسابك، كلّم دعم لمّة على واتساب.</p>' +
          '<a class="btn btn-brand btn-block" href="#/">رجوع</a></div></div></div>');
        return;
      }
      renderAdmin();
    }).catch(function () {
      U.mount('<div class="gate"><div class="box"><div class="card card-pad center">' +
        '<p class="small" style="margin:0 0 14px">مش قادر أفتح الشاشة دلوقتي.</p>' +
        '<a class="btn btn-ghost btn-block" href="#/">رجوع</a></div></div></div>');
    });
  }

  function money(n) {
    return U.n(Math.round(Number(n) || 0)) + ' ج.م';
  }

  function loadGovs() {
    var box = U.$('#govList');
    if (!box) return;
    SB.rpc('admin_governorates').then(function (rows) {
      rows = rows || [];
      if (!rows.length) { box.innerHTML = '<p class="small muted">مفيش محافظات لسه.</p>'; return; }
      box.innerHTML = rows.map(function (g) {
        return '<div class="row-between" style="padding:10px 0;border-bottom:1px solid var(--line)">' +
          '<div><b style="font-size:14px">' + esc(g.name) + '</b>' +
            '<div class="tiny muted">' + U.n(g.restaurants || 0) + ' مطعم · ' + U.n(g.customers || 0) + ' عميل · ' +
              U.n(g.orders_today || 0) + ' طلب النهاردة · ' + money(g.sales_total) + '</div></div>' +
          '<button class="btn btn-sm ' + (g.is_on ? 'btn-ghost' : 'btn-brand') + '" data-act="govToggle" data-id="' + esc(g.id) + '" data-on="' + (g.is_on ? '1' : '0') + '">' +
            (g.is_on ? 'مفتوحة' : 'مقفولة') + '</button></div>';
      }).join('');
    }).catch(function () {
      box.innerHTML = '<p class="small" style="color:var(--bad)">مش قادر أجيب المحافظات دلوقتي.</p>';
    });
  }

  function renderAdmin() {
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="brandrow" style="margin:0 0 14px"><img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
          '<div><h1>دعم لمّة</h1><p class="sub">لينك استرجاع كلمة سر</p></div></div>' +
        '<div class="card card-pad">' +
          '<p class="small muted" style="margin:0 0 14px">اكتب رقم موبايل العميل، وطلع له لينك يفتحه ويحط كلمة سر جديدة. اللينك بيشتغل مرة واحدة ومدته ٢٤ ساعة.</p>' +
          '<div class="field"><label>رقم موبايل العميل</label><input class="input" id="adPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
          '<button class="btn btn-brand btn-block" data-act="adMake">اعمل اللينك</button>' +
          '<div id="adOut" style="margin-top:12px"></div>' +
        '</div>' +
        '<div class="note">الشاشة دي بتعرض اللينك بس. مفيش أي بيانات تانية عن العميل ومفيش أي كلمة سر بتظهر هنا.</div>' +
        '<div class="card card-pad" style="margin-top:14px">' +
          '<b style="font-size:14px">المحافظات</b>' +
          '<p class="tiny muted" style="margin:6px 0 10px">اللي مفتوح بيظهر للعملاء والمطاعم في التسجيل. اللي مقفول مش بيظهر لحد جديد.</p>' +
          '<div id="govList"><p class="small muted">بجيب الأرقام…</p></div>' +
          '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">' +
            '<input class="input grow" id="govNew" placeholder="اسم محافظة جديدة" style="min-width:160px">' +
            '<button class="btn btn-brand" data-act="govAdd">ضيف</button>' +
          '</div>' +
        '</div>' +
      '</div></div>'
    );
    loadGovs();
    U.delegate(U.$('#app'), 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'govToggle') {
        var id = el.getAttribute('data-id'), on = el.getAttribute('data-on') === '1';
        el.disabled = true;
        SB.rpc('admin_governorate_toggle', { p_id: id, p_on: !on })
          .then(function () { U.toast(!on ? 'اتفتحت' : 'اتقفلت', 'ok'); loadGovs(); })
          .catch(function () { el.disabled = false; U.toast('مش قادر أغيّرها دلوقتي', 'bad'); });
        return;
      }
      if (a === 'govAdd') {
        var nmG = U.val('#govNew').trim();
        if (nmG.length < 2) { U.toast('اكتب اسم المحافظة', 'bad'); return; }
        el.disabled = true;
        SB.rpc('admin_governorate_add', { p_name: nmG })
          .then(function () { el.disabled = false; U.toast('اتضافت، افتحها عشان تظهر', 'ok'); loadGovs(); })
          .catch(function () { el.disabled = false; U.toast('مش قادر أضيفها دلوقتي', 'bad'); });
        return;
      }
      if (a === 'adCopy') {
        var v = (U.$('#adLink') || {}).value || '';
        try { navigator.clipboard.writeText(v); U.toast('اتنسخ', 'ok'); }
        catch (e) { if (U.$('#adLink')) { U.$('#adLink').select(); } }
        return;
      }
      if (a !== 'adMake') return;
      var ph = U.val('#adPhone').trim();
      if (!/^0\d{9,10}$/.test(ph)) { U.toast('اكتب رقم موبايل صح', 'bad'); return; }
      el.disabled = true;
      var out = U.$('#adOut');
      out.innerHTML = '<p class="small muted">بجهّز اللينك…</p>';
      SB.rpc('admin_create_reset_link', { p_phone: ph }).then(function (res) {
        el.disabled = false;
        var d = res && res.token ? res : (Array.isArray(res) ? res[0] : res);
        if (!d || !d.token) throw new Error('مفيش لينك');
        var link = siteBase() + '#/reset/' + d.token;
        var until = d.expires_at ? new Date(d.expires_at) : null;
        out.innerHTML =
          '<div class="field"><label>لينك الاسترجاع</label>' +
            '<input class="input" id="adLink" value="' + esc(link) + '" readonly></div>' +
          '<button class="btn btn-brand btn-block" data-act="adCopy">انسخ اللينك</button>' +
          (until ? '<p class="tiny muted" style="margin:8px 0 0">صالح لحد ' + esc(until.toLocaleString('ar-EG')) + ' — مرة واحدة بس.</p>' : '') +
          '<p class="tiny muted" style="margin:6px 0 0">ابعته للعميل على واتساب. لو خلص وقته، اعمل واحد جديد.</p>';
      }).catch(function (e) {
        el.disabled = false;
        var m = String((e && e.message) || '');
        out.innerHTML = '<p class="small" style="color:var(--bad)">' +
          esc(/مفيش حساب/.test(m) ? 'مفيش حساب بالرقم ده'
            : /جوجل|فيسبوك/.test(m) ? 'الحساب ده بيدخل بجوجل أو فيسبوك، مفيش كلمة سر تتغير'
            : /صح/.test(m) ? 'اكتب رقم موبايل صح'
            : 'مش قادر أعمل لينك دلوقتي') + '</p>';
      });
    });
  }

  U.route('admin', adminPage);
  U.route('reset/:token', resetPage);
})();
