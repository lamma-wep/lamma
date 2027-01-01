/* ==========================================================================
   لمّة — شاشة البداية: اختيار الحساب (عميل / إدارة المطعم / مندوب)
   الدخول هنا تجريبي على الجهاز. الحساب الحقيقي (باسورد وكود موظف وصلاحيات)
   بيفتح مع سوبابيز — راجع README.
   ========================================================================== */
window.Session = (function () {
  var K = 'lamma.sessions.v3';
  function remember() { return window.SB && SB.rememberOn ? SB.rememberOn() : true; }
  function store() { return remember() ? localStorage : sessionStorage; }
  function all() {
    try {
      var raw = store().getItem(K) || localStorage.getItem(K) || sessionStorage.getItem(K);
      return JSON.parse(raw) || {};
    } catch (e) { return {}; }
  }
  function save(a) {
    try {
      store().setItem(K, JSON.stringify(a));
      (store() === localStorage ? sessionStorage : localStorage).removeItem(K);
    } catch (e) {}
  }
  function get(role) { var a = all(); return role ? (a[role] || null) : (a[a.last] || null); }
  function set(role, s) { var a = all(); a[role] = s; a.last = role; save(a); }
  function clear(role) { var a = all(); if (role) delete a[role]; else a = {}; save(a); }
  // خروج كامل: الجلسة المحلية + جلسة سوبابيز
  function signOut(role) {
    clear(role);
    if (window.SB && SB.signOut) SB.signOut();
  }
  return { get: get, set: set, clear: clear, all: all, signOut: signOut, remember: remember };
})();

window.Gate = (function () {
  'use strict';

  var gateTab = 'new';
  var oauthErr = null;   // آخر رسالة من محاولة دخول اجتماعي فاشلة

  // المحافظات بتيجي من إدارة المنصة (المفتوحة بس). لو مفيش نت: سوهاج.
  var _govs = null;
  function govList() {
    if (_govs && _govs.length) return _govs;
    if (_govs === null && window.SB && SB.get) {
      _govs = ['سوهاج'];
      SB.get('governorates', 'select=name&order=sort_order.asc').then(function (rows) {
        if (Array.isArray(rows) && rows.length) {
          _govs = rows.map(function (r) { return r.name; }).filter(Boolean);
          if (gateTab === 'new' && location.hash.replace(/^#\/?/, '') === '') U.render();
        }
      }).catch(function () {});
    }
    return _govs || ['سوهاج'];
  }
  var wantAuth = false;   // المستخدم طلب شاشة الحساب بنفسه
  function openAuth() {
    wantAuth = true;
    if (!location.hash || location.hash === '#/') U.render();
    else location.hash = '#/';
  }
  window.openAuthScreen = openAuth;

  function render() {
    // رجع من جوجل/فيسبوك؟ نقرا الجلسة، ولو الحساب ناقص بيانات نكمّلها مرة واحدة
    var cameFromOAuth = !!window.__lammaJustAuthed;
    if (!cameFromOAuth) {
      try {
        var rr = (window.SB && SB.oauthFinish) ? SB.oauthFinish() : null;
        if (rr && rr.error) { window.__lammaOAuthError = rr.error; gateTab = 'login'; }
        else if (rr) cameFromOAuth = true;
      } catch (e) {}
    }
    if (cameFromOAuth) { window.__lammaJustAuthed = false; afterOAuth(); return; }
    // نسخة الموظفين: مفيش شاشة عملاء خالص
    if (window.U && U.entry && U.entry() === 'rider') {
      if (Session.get('rider')) { U.go('d/home'); return; }
      renderRiderEntrance();
      return;
    }
    if (window.U && U.entry && U.entry() === 'staff') {
      if (Session.get('restaurant')) { U.go('r/board'); return; }
      renderStaffEntrance();
      return;
    }
    var a = Session.all();
    if (a.last && a[a.last]) {
      var role = a.last;
      U.go(role === 'restaurant' ? 'r/board' : role === 'rider' ? 'd/home' : 'c/home');
      return;
    }
    // تطبيق العملاء بيفتح على المطاعم على طول. شاشة الحساب بتظهر لما نحتاجها بس
    if (!wantAuth) {
      Session.set('customer', { role: 'customer', guest: true, at: Date.now() });
      U.go('c/home');
      return;
    }
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="row-between" style="margin-bottom:18px">' +
          '<div class="brandrow" style="margin:0">' +
            '<img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
            '<div><h1>لمّة</h1><p class="sub">برنامج المطاعم والكافيهات — سوهاج</p></div>' +
          '</div>' +
          '<div class="row" style="gap:8px">' + I18N.btn() + U.theme.btn() + '</div>' +
        '</div>' +
        '<div class="card card-pad" style="margin-bottom:14px">' +
          '<div class="row" style="gap:8px;margin-bottom:12px">' +
            '<button class="chip ' + (gateTab === 'new' ? 'on' : '') + '" data-act="gateTab" data-tab="new">إنشاء حساب</button>' +
            '<button class="chip ' + (gateTab === 'login' ? 'on' : '') + '" data-act="gateTab" data-tab="login">تسجيل الدخول</button>' +
          '</div>' +
          (gateTab === 'new'
            ? socialBlock('new') +
              '<div class="field"><label>الاسم</label><input class="input" id="gName" placeholder="اسمك"></div>' +
              '<div class="field"><label>رقم الموبايل</label><input class="input" id="gPhone" inputmode="tel" placeholder="01001234567"></div>' +
              '<div class="field"><label>كلمة السر</label><input class="input" id="gPass" type="password" placeholder="٦ حروف على الأقل" autocomplete="new-password"></div>' +
              '<div class="field"><label>المحافظة</label><select class="select" id="gGov">' +
                govList().map(function (g) {
                  return '<option>' + g + '</option>';
                }).join('') + '</select></div>' +
              '<button class="btn btn-brand btn-block" data-act="gateCreate">إنشاء الحساب والدخول</button>' +
              '<p class="tiny muted" style="margin:8px 0 0">الاسم ورقم الموبايل والمحافظة وكلمة سر. العنوان بنطلبه أول مرة تطلب دليفري.</p>' +
              '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="gateLater">اتفرج على المطاعم من غير حساب</button>'
            : socialBlock() +
              '<div class="field"><label>رقم الموبايل</label><input class="input" id="gPhone" inputmode="tel" placeholder="01001234567"></div>' +
              '<div class="field"><label>كلمة السر</label><input class="input" id="gPass" type="password" placeholder="••••••" autocomplete="current-password"></div>' +
              '<label class="row small" style="gap:8px;margin:2px 0 12px"><input type="checkbox" id="gRemember" checked> افتكرني على الجهاز</label>' +
              '<button class="btn btn-brand btn-block" data-act="gateSignIn">دخول</button>' +
              '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="gateForgot">نسيت كلمة المرور؟</button>' +

              '') +
        '</div>' +
        '<div class="tiny muted" style="margin:0 0 8px">أو ادخل كضيف:</div>' +
        '<div class="roles">' +
          '<button class="role" data-act="pick" data-role="guest">' +
            '<div class="ic">' + U.icon('user', 22) + '</div>' +
            '<b>دخول سريع</b><span>اتفرج واطلب من غير ما تسجل</span>' +
          '</button>' +
        '</div>' +
        '<div class="note" id="gateNote">كل الصفحات في برنامج واحد. بياناتك بتتحفظ على جهازك.</div>' +
      '</div></div>'
    );
    if (window.__lammaOAuthError) {
      oauthErr = window.__lammaOAuthError;
      window.__lammaOAuthError = null;
      gateTab = 'login';   // الرسالة بتخص الدخول، فنعرض تبويب الدخول
    }
    if (oauthErr) {
      var note = U.$('#gateNote');
      if (note) { note.innerHTML = '<b style="color:var(--bad)">' + U.esc(oauthErr) + '</b>'; }
      (function (m) { setTimeout(function () { U.toast(m, 'bad'); }, 300); })(oauthErr);
    }
    U.delegate(U.$('#app'), 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'gateLater') { wantAuth = false; U.go('c/home'); return; }
      if (act === 'gateTab') { gateTab = el.getAttribute('data-tab'); oauthErr = null; render(); return; }
      if (act === 'gateCreate') {
        var nm = U.val('#gName').trim(), ph = U.val('#gPhone').trim();
        var gov = U.val('#gGov'), adr = '';
        var pw = U.val('#gPass') || '';
        if (!nm) { U.toast('اكتب الاسم', 'bad'); return; }
        if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
        if (pw.length < 6) { U.toast('كلمة السر ٦ حروف على الأقل', 'bad'); return; }
        var addrs = [];
        if (window.DB && DB.mode === 'cloud') {
          el.disabled = true;
          SB.signUpPhone(ph, pw)
            .then(function (r) {
              if (!r.session) throw new Error('الحساب اتعمل بس محتاج تأكيد من إدارة البرنامج.');
              return SB.rpc('phone_signup', { p_phone: SB.normPhone(ph), p_recovery: 'x', p_name: nm }).catch(function () { return null; });
            })
            .then(function () {
              var prof = DB.all('profile')[0];
              if (prof) DB.patch('profile', prof.id, { name: nm, phone: ph, governorate: gov, address: adr, addresses: addrs });
              Session.set('customer', { role: 'customer', name: nm, phone: ph, governorate: gov, at: Date.now() });
              var back1 = U.returnHash();
              U.setReturnHash('');
              U.go(back1 || 'c/home');
              if (window.INSTALL) INSTALL.offerOnce();
            })
            .catch(function (e) {
              el.disabled = false;
              var m = String(e.message || '');
              U.toast(/already|مسجل|registered/i.test(m) ? 'الرقم ده عليه حساب بالفعل، سجّل دخول أو استرجع كلمة السر.' : m, 'bad');
            });
          return;
        }
        var prof0 = DB.all('profile')[0];
        if (prof0) DB.patch('profile', prof0.id, { name: nm, phone: ph, governorate: gov, address: adr, addresses: addrs });
        Session.set('customer', { role: 'customer', name: nm, phone: ph, governorate: gov, at: Date.now() });
        U.go('c/home');
        return;
      }
      if (act === 'gateForgot') { forgotSheet(); return; }
      if (act === 'oauth') { SB.oauthStart(el.getAttribute('data-p')); return; }
      if (act === 'gateSignIn') {
        var rem = U.$('#gRemember') ? U.$('#gRemember').checked : true;
        if (window.SB && SB.setRemember) SB.setRemember(rem);
        var ph2 = U.val('#gPhone').trim();
        var pw2 = U.val('#gPass') || '';
        if (!/^0\d{9,10}$/.test(ph2)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
        if (window.DB && DB.mode === 'cloud') {
          el.disabled = true;
          SB.signInPhone(ph2, pw2).then(function () { return DB.loadCustomer(); }).then(function () {
            var p2 = DB.all('profile')[0] || {};
            var nm2 = (p2 && p2.name) || '';
            Session.set('customer', { role: 'customer', name: nm2, phone: ph2, governorate: (p2 && p2.governorate) || '', at: Date.now() });
            var back2 = U.returnHash();
            U.setReturnHash('');
            U.go(back2 || 'c/home');
          }).catch(function (e) {
            el.disabled = false;
            U.toast(/Invalid login|غلط/i.test(String(e.message)) ? 'الرقم أو كلمة السر غلط' : e.message, 'bad');
          });
          return;
        }
        var prof2 = DB.all('profile')[0] || {};
        if (String(prof2.phone || '') !== ph2) { U.toast('مفيش حساب بالرقم ده. اعمل حساب جديد من التبويب اللي فوق.', 'bad'); return; }
        Session.set('customer', { role: 'customer', name: prof2.name || '', phone: ph2, governorate: prof2.governorate || '', at: Date.now() });
        U.go('c/home');
        return;
      }
      var role = el.getAttribute('data-role');
      if (role === 'guest') {
        Session.set('customer', { role: 'customer', name: 'ضيف', phone: '', guest: true, at: Date.now() });
        U.go('c/home');
        return;
      }
      if (role === 'owner') { U.go('owner'); return; }
      if (role === 'restaurant' && window.DB && DB.mode === 'cloud' && !SB.user()) {
        U.toast('سجّل دخول حساب المطعم الأول', 'info');
        U.go('owner');
        return;
      }
      if (role) login(role);
    });
  }






  /* ---------------- دخول الموظفين (نسخة لاما-ستاف) ----------------
     رقم المطعم + كود الموظف + كلمة السر. الكود بيتحقق من صف الموظف في قاعدة
     البيانات، والقراءة محتاجة حساب المطعم داخل الجهاز — لو مش موجود بنطلبه
     في نفس الشاشة قبل ما نكمل. */
  /* ---------------- دخول المناديب (بورتال لوحده) ---------------- */
  function renderRiderEntrance() {
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="brandrow" style="margin:0 0 18px"><img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
          '<div><h1>لمّة</h1><p class="sub">المناديب</p></div></div>' +
        '<div class="card card-pad">' +
          '<h3 style="margin:0 0 6px;font-size:17px">دخول المندوب</h3>' +
          '<p class="small muted" style="margin:0 0 12px">رقم موبايلك والكود اللي المطعم (أو لمّة) دّاه لك.</p>' +
          '<div class="field"><label>رقم الموبايل</label><input class="input" id="rdPhone" inputmode="tel" placeholder="01001234567"></div>' +
          '<div class="field"><label>الكود</label><input class="input" id="rdCode" inputmode="numeric" maxlength="8" placeholder="1234"></div>' +
          '<button class="btn btn-brand btn-block" data-act="riderGo">دخول</button>' +
          '<p class="tiny muted" style="margin:10px 0 0">الكود بيجي من المطعم اللي بتشتغل معاه، ولو سايق حر بيجي من لمّة.</p>' +
        '</div>' +
      '</div></div>'
    );
    U.delegate(U.$('#app'), 'click', function (el) {
      if (el.getAttribute('data-act') !== 'riderGo') return;
      var ph = U.val('#rdPhone').trim(), cd = U.val('#rdCode').trim();
      if (!/^0\d{9,10}$/.test(ph)) { U.toast('اكتب رقم موبايل صح', 'bad'); return; }
      if (!cd) { U.toast('اكتب الكود اللي معاك', 'bad'); return; }
      if (!(window.SB && SB.rpc && SB.configured && SB.configured())) { U.toast('محتاج نت عشان تدخل', 'bad'); return; }
      SB.rpc('rider_login', { p_phone: ph, p_code: cd }).then(function (res) {
        var d = res || {};
        if (!d.ok) { U.toast(d.error || 'الرقم أو الكود مش صح', 'bad'); return; }
        Session.set('rider', { role: 'rider', riderId: d.id, name: d.name, restaurantId: d.restaurant_id, phone: d.phone, at: Date.now() });
        U.go('d/home');
      }).catch(function () { U.toast('مش قادر أدخل دلوقتي — جرّب تاني', 'bad'); });
    });
  }

  function renderStaffEntrance(note) {
    var signed = !!(window.SB && SB.user());
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="row-between" style="margin-bottom:18px">' +
          '<div class="brandrow" style="margin:0">' +
            '<img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
            '<div><h1>لمّة</h1><p class="sub">دخول الموظفين والإدارة</p></div>' +
          '</div>' +
          '<div class="row" style="gap:8px">' + I18N.btn() + U.theme.btn() + '</div>' +
        '</div>' +
        '<div class="card card-pad">' +
          (note ? '<div class="note" style="margin-bottom:12px">' + U.esc(note) + '</div>' : '') +
          '<div class="field"><label>رقم المطعم</label><input class="input" id="stStore" inputmode="numeric" placeholder="مثال: 4517"></div>' +
          '<div class="field"><label>كود الموظف</label><input class="input" id="stCode" inputmode="numeric" placeholder="1001"></div>' +
          '<div class="field"><label>كلمة السر</label><input class="input" id="stPass" type="password" placeholder="••••••"></div>' +
          '<label class="row small" style="gap:8px;margin:2px 0 12px"><input type="checkbox" id="stRemember" checked> افتكرني على الجهاز</label>' +
          '<button class="btn btn-brand btn-block" data-act="staffGo">دخول</button>' +
          '<p class="tiny muted" style="margin:10px 0 0">نسيت كلمة السر؟ كلّم إدارة المطعم، هما بيصفّروها لك من ملف الموظفين.</p>' +
          '<p class="tiny muted" style="margin:10px 0 0">' +
            (signed ? 'أول مرة: كلمة السر هي كود الموظف. المالك يغيّرها من ملف الموظف.'
                    : 'الجهاز ده لسه ما دخلش حساب المطعم — هنطلبه مرة واحدة وبعدها كود الموظف شغال.') +
          '</p>' +
        '</div>' +
        '<button class="btn btn-ghost btn-block" data-act="staffOwner">دخول حساب المطعم (مالك)</button>' +
        '<button class="btn btn-brand btn-block" style="margin-top:8px" data-act="staffNewRest">مطعم جديد؟ اعمل حساب</button>' +
        '<div class="tiny muted" style="text-align:center;margin-top:12px">نسخة الموظفين · <a href="' + (window.LAMMA_CUSTOMER_URL || '../') + '" style="color:var(--brand)">تطبيق العملاء</a></div>' +
      '</div></div>'
    );
    U.delegate(U.$('#app'), 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'staffOwner') { ownerSignIn(); return; }
      if (act === 'staffNewRest') { U.go('owner'); return; }
      if (act === 'staffGo') { staffSignIn(el); return; }
    });
  }

  // دخول حساب المطعم (رقم + كلمة سر) من غير ما نسيب الشاشة
  function ownerSignIn(after) {
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">حساب المطعم</h3>' +
      '<p class="small muted" style="margin:0 0 12px">رقم موبايل صاحب المطعم وكلمة السر. مرة واحدة على الجهاز.</p>' +
      '<div class="field"><label>رقم الموبايل</label><input class="input" id="osPhone" inputmode="tel" placeholder="01001234567"></div>' +
      '<div class="field"><label>كلمة السر</label><input class="input" id="osPass" type="password" placeholder="••••••"></div>' +
      '<div class="row" style="margin-top:12px">' +
        '<button class="btn btn-brand grow" id="osGo">دخول</button>' +
        '<button class="btn btn-ghost" data-close>إلغاء</button>' +
      '</div>' +
      '<button class="btn btn-brand btn-block" id="osNew" style="margin-top:10px">مطعم جديد؟ اعمل حساب</button>',
      { after: function () {
          U.on(U.$('#osNew'), 'click', function () { U.closeModal(); U.go('owner'); });
          U.on(U.$('#osGo'), 'click', function () {
            var ph = U.val('#osPhone').trim(), pw = U.val('#osPass');
            if (!/^0\d{9,10}$/.test(ph)) { U.toast('اكتب رقم موبايل صح', 'bad'); return; }
            SB.signInPhone(ph, pw).then(function () {
              U.closeModal();
              return SYNC.pull(null, true).then(function () { DB.rebuild(); });
            }).then(function () {
              if (after) return after();
              // صاحب المطعم بيدخل على لوحة مطعمه على طول
              if (window.ONBOARD && ONBOARD.enter) return ONBOARD.enter();
              renderStaffEntrance();
            }).catch(function (e) { U.toast(e.message, 'bad'); });
          });
        } }
    );
  }

  function staffSignIn() {
    var rem = U.$('#stRemember') ? U.$('#stRemember').checked : true;
    if (window.SB && SB.setRemember) SB.setRemember(rem);
    var store = U.val('#stStore').trim(), code = U.val('#stCode').trim(), pass = U.val('#stPass');
    if (!store) { U.toast('اكتب رقم المطعم', 'bad'); return; }
    if (!code) { U.toast('اكتب كود الموظف', 'bad'); return; }
    if (!pass) { U.toast('اكتب كلمة السر', 'bad'); return; }
    if (!(window.SB && SB.user())) { ownerSignIn(function () { renderStaffEntrance(); }); return; }

    var settings = (window.LOCAL ? (LOCAL.tables.restaurant_settings || []) : []);
    var srow = settings.filter(function (s) { return String(s.store_code || '').toUpperCase() === store.toUpperCase(); })[0];
    if (!srow) { U.toast('رقم المطعم مش صح', 'bad'); return; }
    var rid = srow.restaurant_id;
    var st = DB.where('staff', function (x) { return x.restaurantId === rid && String(x.code) === String(code); })[0];
    if (!st) { U.toast('كود الموظف مش صح', 'bad'); return; }
    if (st.active === false) { U.toast('الموظف ده موقوف', 'bad'); return; }
    if (String(st.password || st.code) !== String(pass)) { U.toast('كلمة السر مش صح', 'bad'); return; }
    DB.setActive(rid);
    Session.set('restaurant', { role: 'restaurant', staffId: st.id, name: st.name, title: st.role, restaurantId: rid, at: Date.now() });
    U.go('r/board');
  }


  /* ---------------- نسيت كلمة المرور ----------------
     مفيش أي تصفير من داخل البرنامج. العميل بيكلم دعم لمّة على واتساب،
     ودعم لمّة هو اللي بيصفّر الباسورد بعد ما يتأكد منه. */
  var SUPPORT_WA = '201012521282';
  function forgotSheet() {
    var prof = (DB.all('profile') || [])[0] || {};
    var phone = prof.phone || '';
    var msg = 'مرحبا، نسيت كلمة سر حسابي في لمّة' + (phone ? '، رقمي: ' + phone : '');
    var link = 'https://wa.me/' + SUPPORT_WA + '?text=' + encodeURIComponent(msg);
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">نسيت كلمة المرور؟</h3>' +
      '<p class="small muted" style="margin:0 0 14px">كلّم دعم لمّة على واتساب وهما هيساعدوك ترجّع حسابك. مفيش تصفير من هنا لحماية حسابك.</p>' +
      '<a class="btn btn-brand btn-block" href="' + link + '" target="_blank" rel="noopener">كلّم الدعم على واتساب</a>' +
      '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-close>إلغاء</button>'
    );
  }


  /* ---------------- بعد الدخول بجوجل أو فيسبوك ---------------- */
  function enterAsCustomer(prof) {
    Session.set('customer', {
      role: 'customer',
      name: (prof && prof.name) || '',
      phone: (prof && prof.phone) || '',
      governorate: (prof && prof.governorate) || '',
      at: Date.now()
    });
    var back2 = U.returnHash();
    U.setReturnHash('');
    U.go(back2 || 'c/home');
    if (window.INSTALL) INSTALL.offerOnce();
  }

  function afterOAuth() {
    U.mount('<div class="gate"><div class="box"><div class="card card-pad center"><p class="small muted">ثانية واحدة…</p></div></div></div>');
    SB.me().then(function () { return DB.loadCustomer(); }).then(function (prof) {
      var missing = !prof || !prof.phone || !prof.governorate;
      if (missing) completeProfile(prof || {});
      else enterAsCustomer(prof);
    }).catch(function () { completeProfile({}); });
  }

  // خطوة واحدة بس: نكمّل بيانات الحساب الجديد (موبايل ومحافظة وعنوان)
  function completeProfile(prof) {
    var u = (window.SB && SB.user && SB.user()) || {};
    var meta = u.user_metadata || {};
    var nm = prof.name || meta.full_name || meta.name || '';
    var govs = govList();
    var sel = prof.governorate || 'سوهاج';
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="brandrow" style="margin:0 0 14px"><img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة"><div><h1>لمّة</h1><p class="sub">كمّل بياناتك</p></div></div>' +
        '<div class="card card-pad">' +
          '<h3 style="margin:0 0 6px;font-size:17px">فاضل خطوة واحدة</h3>' +
          '<p class="small muted" style="margin:0 0 14px">رقم موبايلك والمحافظة، وبعدها تدخل على طول. العنوان بنطلبه أول مرة تطلب دليفري.</p>' +
          '<div class="field"><label>رقم الموبايل</label><input class="input" id="cpPhone" inputmode="tel" value="' + U.esc(prof.phone || '') + '" placeholder="01001234567"></div>' +
          '<div class="field"><label>المحافظة</label><select class="select" id="cpGov">' +
            govs.map(function (g) { return '<option' + (g === sel ? ' selected' : '') + '>' + g + '</option>'; }).join('') +
          '</select></div>' +
          '<button class="btn btn-brand btn-block" data-act="cpSave">تمام، دخول</button>' +
          '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="cpLater">أكمّلها بعدين</button>' +
        '</div>' +
      '</div></div>'
    );
    U.delegate(U.$('#app'), 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'cpLater') { enterAsCustomer(prof); return; }
      if (a !== 'cpSave') return;
      var ph = U.val('#cpPhone').trim();
      var gov = U.val('#cpGov');
      if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
      var pr = DB.all('profile')[0];
      var data = { phone: ph, governorate: gov };
      if (nm) data.name = nm;
      if (pr) DB.patch('profile', pr.id, data);
      if (DB.saveCustomer) DB.saveCustomer();
      enterAsCustomer(Object.assign({}, prof, data));
    });
  }

  // فوق خالص: أزرار جوجل وفيسبوك، وتحتها فاصل. لو المزوّدين مقفولين مفيش أي حاجة بتظهر
  function socialBlock(mode) {
    var btns = socialButtons(mode);
    if (!btns) return '';
    return btns +
      '<div class="row" style="gap:10px;align-items:center;margin:14px 0 4px">' +
        '<span style="flex:1;height:1px;background:var(--line)"></span>' +
        '<span class="tiny muted">أو بالموبايل</span>' +
        '<span style="flex:1;height:1px;background:var(--line)"></span>' +
      '</div>';
  }

  // أزرار الدخول الاجتماعي: بتظهر بس لو المزوّد مفعّل في المشروع
  var _prov = null;
  function socialButtons(mode) {
    if (!_prov) {
      if (window.SB && SB.providers) SB.providers().then(function (p) { _prov = p; U.render(); });
      return '';
    }
    var isNew = mode === 'new';
    var g = isNew ? 'التسجيل بجوجل' : 'الدخول بجوجل';
    var f = isNew ? 'التسجيل بفيسبوك' : 'الدخول بفيسبوك';
    var out = '';
    if (_prov.google) out += '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="oauth" data-p="google">' + g + '</button>';
    if (_prov.facebook) out += '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="oauth" data-p="facebook">' + f + '</button>';
    return out;
  }

  function login(role) {
    var isR = role === 'restaurant', isD = role === 'rider';
    var staff = DB.all('staff');
    var riders = DB.all('riders');
    var body =
      '<h3 style="margin:0 0 4px;font-size:17px">' + (isR ? 'دخول إدارة المطعم' : isD ? 'دخول مندوب' : 'دخول العميل') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' +
        (isR ? 'كود الموظف بيحدد الصلاحيات.' : isD ? 'اختار اسمك من المناديب.' : 'اكتب اسمك ورقمك عشان طلباتك تتحفظ.') +
      '</p>';

    if (isR) {
      body +=
        '<div class="field"><label>رقم المطعم (ID)</label><input class="input" id="gateStore" value="' + U.esc((DB.settings().storeCode || 'LM-0001')) + '" placeholder="LM-0000"></div>' +
        '<div class="field"><label>الموظف</label><select class="select" id="gateStaff">' +
          staff.map(function (s) { return '<option value="' + U.esc(s.id) + '">' + U.esc(s.name + ' — ' + s.role) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="row" style="gap:10px">' +
          '<div class="field grow"><label>كود الموظف</label><input class="input" id="gateCode" value="1001" inputmode="numeric"></div>' +
          '<div class="field grow"><label>كلمة السر</label><input class="input" id="gatePass" type="password" placeholder="••••••"></div>' +
        '</div>' +
        '<p class="tiny muted" style="margin:-4px 0 0">أول مرة: كلمة السر هي كود الموظف. المالك يقدر يغيّرها من ملف الموظف.</p>';
    } else if (isD) {
      body += '<div class="field"><label>المندوب</label><select class="select" id="gateRider">' +
        riders.map(function (r) { return '<option value="' + U.esc(r.id) + '">' + U.esc(r.name + (r.status === 'suspended' ? ' — موقوف' : '')) + '</option>'; }).join('') +
        '</select></div>';
    } else {
      var p = DB.all('profile')[0] || { name: '', phone: '' };
      body +=
        '<div class="field"><label>الاسم</label><input class="input" id="gateName" value="' + U.esc(p.name || '') + '" placeholder="اسمك"></div>' +
        '<div class="field"><label>الموبايل</label><input class="input" id="gatePhone" value="' + U.esc(p.phone || '') + '" inputmode="tel" placeholder="01001234567"></div>' +
        '<div class="field"><label>المحافظة</label><select class="select" id="gateGov">' +
          govList().map(function (g) {
            return '<option ' + ((p.governorate || 'سوهاج') === g ? 'selected' : '') + '>' + g + '</option>';
          }).join('') + '</select></div>' +
        '<div class="field"><label>العنوان</label><input class="input" id="gateAddr" value="' + U.esc(p.address || '') + '" placeholder="شارع الجمهورية، سوهاج"></div>';
    }

    body +=
      '<div class="row" style="margin-top:16px">' +
        '<button class="btn btn-brand grow" id="gateGo">دخول</button>' +
        '<button class="btn btn-ghost" data-close>رجوع</button>' +
      '</div>' +
      '';

    U.modal(body, {
      wide: true,
      after: function () {
        U.on(U.$('#gateGo'), 'click', function () {
          if (isR) {
            var sid = U.val('#gateStaff');
            if (!sid) { U.toast('مفيش موظفين مسجلين لسه. ضيفهم من إدارة المطعم.', 'bad'); return; }
            var st = DB.get('staff', sid) || { name: 'مدير المطعم', role: 'مدير' };
            var store = U.val('#gateStore').trim().toUpperCase();
            var wantStore = String(DB.settings().storeCode || 'LM-0001').toUpperCase();
            if (store !== wantStore) { U.toast('رقم المطعم مش صح', 'bad'); return; }
            var code = U.val('#gateCode').trim(), pass = U.val('#gatePass').trim();
            var wantPass = st.password || st.code;
            if (String(code) !== String(st.code)) { U.toast('الكود مش بتاع الموظف ده', 'bad'); return; }
            if (String(pass) !== String(wantPass)) { U.toast('كلمة السر مش صح', 'bad'); return; }
            Session.set('restaurant', { role: 'restaurant', staffId: sid, name: st.name, title: st.role, at: Date.now() });
            U.closeModal(); U.go('r/board');
          } else if (isD) {
            var rid = U.val('#gateRider');
            var rd = DB.get('riders', rid);
            Session.set('rider', { role: 'rider', riderId: rid, name: rd ? rd.name : 'مندوب', at: Date.now() });
            U.closeModal(); U.go('d/home');
          } else {
            var nm = U.val('#gateName').trim();
            var ph = U.val('#gatePhone').trim();
            var gov = U.val('#gateGov'), adr = U.val('#gateAddr').trim();
            if (!nm) { U.toast('اكتب الاسم', 'bad'); return; }
            if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
            var prof = DB.all('profile')[0];
            if (prof) {
              var addrs = prof.addresses || [];
              if (adr && !addrs.length) addrs = [{ id: 'ad-home', label: 'البيت', text: adr }];
              DB.patch('profile', prof.id, { name: nm, phone: ph, governorate: gov, address: adr, addresses: addrs });
            }
            Session.set('customer', { role: 'customer', name: nm, phone: ph, at: Date.now() });
            U.closeModal(); U.go('c/home');
          }
        });
      }
    });
  }

  return { render: render, login: login, staffEntrance: renderStaffEntrance };
})();
