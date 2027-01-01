/* ==========================================================================
   لمّة — حساب المطعم وأول مطعم
   --------------------------------------------------------------------------
   المالك بيعمل حساب (بريد وكلمة سر) على سوبابيز، وبعدين ينشئ مطعمه من هنا:
   الاسم، النوع، العنوان، والفرع. أول مطعم بيتعمل مع
   حساب المالك في خطوة واحدة على السيرفر (دالة create_restaurant).
   ========================================================================== */
window.ONBOARD = (function () {
  'use strict';

  var tab = 'in';

  function box(inner) {
    return '<div class="gate"><div class="box">' +
      '<div class="row-between" style="margin-bottom:18px">' +
        '<div class="brandrow" style="margin:0">' +
          '<img src="' + U.asset('assets/img/logo.png') + '" alt="لمّة">' +
          '<div><h1>لمّة</h1><p class="sub">حساب المطعم</p></div>' +
        '</div>' +
        '<div class="row" style="gap:8px">' + I18N.btn() + U.theme.btn() + '</div>' +
      '</div>' + inner + '</div></div>';
  }

  function signInScreen(note) {
    U.mount(box(
      '<div class="card card-pad" style="margin-bottom:14px">' +
        '<div class="row" style="gap:8px;margin-bottom:12px">' +
          '<button class="chip ' + (tab === 'in' ? 'on' : '') + '" data-act="obTab" data-tab="in">دخول</button>' +
          '<button class="chip ' + (tab === 'up' ? 'on' : '') + '" data-act="obTab" data-tab="up">حساب جديد</button>' +
        '</div>' +
        (note ? '<div class="note" style="margin-bottom:12px">' + U.esc(note) + '</div>' : '') +
        '<div class="field"><label>رقم الموبايل</label><input class="input" id="obEmail" inputmode="tel" placeholder="01001234567" autocomplete="username"></div>' +
        '<div class="field"><label>كلمة السر</label><input class="input" id="obPass" type="password" placeholder="٦ حروف على الأقل" autocomplete="current-password"></div>' +
        (tab === 'up' ? '<div class="field"><label>تأكيد كلمة السر</label><input class="input" id="obPass2" type="password" placeholder="كرّرها" autocomplete="new-password"></div>' : '') +
        '<button class="btn btn-brand btn-block" data-act="' + (tab === 'in' ? 'obSignIn' : 'obSignUp') + '">' +
          (tab === 'in' ? 'دخول' : 'إنشاء الحساب') + '</button>' +
        '<p class="tiny muted" style="margin:8px 0 0">' +
          (tab === 'in'
            ? 'رقم الموبايل وكلمة السر بس. لو نسيتها، صاحب المطعم يقدر يصفّرها لك.'
            : 'رقم الموبايل وكلمة السر بس — مفيش رسائل ولا أكواد.') +
        '</p>' +
      '</div>' +
      '<div class="row" style="gap:8px">' +
        '<button class="btn btn-ghost grow" data-act="obBack">رجوع</button>' +
      '</div>'
    ));
    bind();
  }

  function createScreen() {
    U.mount(box(
      '<div class="card card-pad">' +
        '<h3 style="margin:0 0 4px;font-size:17px">أنشئ مطعمك الأول</h3>' +
        '<p class="small muted" style="margin:0 0 14px">البيانات دي بتظهر للعملاء، وتقدر تعدّلها بعد كده من إدارة المطعم.</p>' +
        '<div class="field"><label>اسم المطعم</label><input class="input" id="crName" placeholder="مثال: كشري التحرير"></div>' +
        '<div class="field"><label>نوع الأكل</label><input class="input" id="crKind" placeholder="كشري · أكل مصري"></div>' +
        '<div class="field"><label>المنطقة / العنوان</label><input class="input" id="crArea" placeholder="شارع الجمهورية · سوهاج"></div>' +
        '<div class="field"><label>اسم الفرع</label><input class="input" id="crBranch" placeholder="فرع شارع الجمهورية"></div>' +
        '<div class="field"><label>رقم الموبايل</label><input class="input" id="crPhone" inputmode="tel" placeholder="01001234567"></div>' +
        '<div class="field"><label>اسمك (صاحب المطعم)</label><input class="input" id="crOwner" placeholder="اسمك"></div>' +
        '<button class="btn btn-brand btn-block" data-act="crGo">إنشاء المطعم والدخول</button>' +
        '<p class="tiny muted" style="margin:8px 0 0">بعد الإنشاء تقدر تضيف المنيو والطاولات والموظفين من إدارة المطعم. رقم دخول الموظفين بيوصلك من إدارة لمّة بعد الموافقة.</p>' +
      '</div>'
    ));
    bind();
  }





  function errNote(msg) { U.toast(msg, 'bad'); }

  function bind() {
    var app = U.$('#app');
    U.delegate(app, 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'obTab') { tab = el.getAttribute('data-tab'); signInScreen(); return; }
      if (act === 'obBack') { location.hash = '#/'; return; }
      if (act === 'obSignIn') {
        var em = U.val('#obEmail').trim(), pw = U.val('#obPass');
        if (!em || !pw) return errNote('اكتب البريد وكلمة السر');
        if (!/^0\d{9,10}$/.test(em)) return errNote('اكتب رقم موبايل صح');
        el.disabled = true;
        SB.signInPhone(em, pw).then(function () { return enter(); })
          .catch(function (e) { errNote(e.message); el.disabled = false; });
        return;
      }
      if (act === 'obSignUp') {
        var em2 = U.val('#obEmail').trim(), pw2 = U.val('#obPass'), pw3 = U.val('#obPass2');
        if (!em2 || !pw2) return errNote('اكتب البريد وكلمة السر');
        if (pw2.length < 6) return errNote('كلمة السر ٦ حروف على الأقل');
        if (pw2 !== pw3) return errNote('كلمتين السر مش زي بعض');
        if (!/^0\d{9,10}$/.test(em2)) return errNote('اكتب رقم موبايل صح');
        el.disabled = true;
        SB.signUpPhone(em2, pw2).then(function (r) {
          if (!r.session) throw new Error('الحساب اتعمل بس محتاج تأكيد من إدارة البرنامج.');
          return SB.rpc('phone_signup', { p_phone: SB.normPhone(em2), p_recovery: 'x', p_name: '' })
            .catch(function () { return null; })
            .then(function () { return enter(true); });
        }).catch(function (e) { errNote(e.message); el.disabled = false; });
        return;
      }
      if (act === 'crGo') {
        var p = {
          name: U.val('#crName').trim(),
          kind: U.val('#crKind').trim(),
          area: U.val('#crArea').trim(),
          branch: U.val('#crBranch').trim() || 'الفرع الرئيسي',
          phone: U.val('#crPhone').trim(),
          owner_name: U.val('#crOwner').trim(),
          city: 'سوهاج'
        };
        if (!p.name) return errNote('اكتب اسم المطعم');
        if (!/^\d{6,12}$/.test(p.phone)) return errNote('رقم الموبايل أرقام بس');
        el.disabled = true;
        DB.createRestaurant(p).then(function (r) {
          if (!r) throw new Error('المطعم ماتعملش، جرّب تاني');
          Session.set('restaurant', { role: 'restaurant', staffId: null, name: p.owner_name || 'صاحب المطعم', roleName: 'مالك مطعم', restaurantId: r.id, owner: true, at: Date.now() });
          U.toast('تم إنشاء المطعم', 'good');
          U.go('r/board');
        }).catch(function (e) { errNote(e.message); el.disabled = false; });
        return;
      }
    });
  }

  // فتح مطعم معيّن بحساب المالك
  function openRestaurant(row) {
    DB.setActive(row.restaurant_id);
    Session.set('restaurant', {
      role: 'restaurant', staffId: null, name: row.name || '',
      roleName: row.role || 'مالك مطعم', restaurantId: row.restaurant_id, owner: true, at: Date.now()
    });
    return SYNC.pull(null, false).then(function () {
      DB.rebuild();
      DB.setActive(row.restaurant_id);   // بعد المزامنة: المطعم الصح هو اللي مفتوح
      U.go('r/board');
    });
  }

  // صاحب أكتر من مطعم: يختار واحد بضغطة
  function pickScreen(rows) {
    var names = {};
    DB.all('restaurants').forEach(function (r) { names[r.id] = r.name; });
    U.mount(box(
      '<div class="card card-pad">' +
        '<h3 style="margin:0 0 4px;font-size:17px">اختار المطعم</h3>' +
        '<p class="small muted" style="margin:0 0 12px">حسابك عليه أكتر من مطعم. اختار اللي هتديره دلوقتي.</p>' +
        rows.map(function (r) {
          return '<button class="btn btn-ghost btn-block" data-pick="' + U.esc(r.restaurant_id) + '" style="margin-bottom:8px;text-align:start">' +
            U.esc(names[r.restaurant_id] || r.name || 'مطعم') + '</button>';
        }).join('') +
        '<button class="btn btn-ghost btn-block" data-act="obOut" style="margin-top:6px">خروج</button>' +
      '</div>'
    ));
    var app = U.$('#app');
    U.delegate(app, 'click', function (el) {
      if (el.getAttribute('data-act') === 'obOut') { Session.clear(); SB.signOut(); U.go(''); return; }
      var rid = el.getAttribute('data-pick');
      if (!rid) return;
      el.disabled = true;
      var row = rows.filter(function (x) { return x.restaurant_id === rid; })[0] || { restaurant_id: rid };
      openRestaurant(row).catch(function (e) { el.disabled = false; errNote(e.message); });
    });
  }

  // بعد الدخول: بيفتح مطعمه على طول، ولو عنده أكتر من مطعم بيختار
  function enter() {
    var u = SB.user();
    if (!u) { signInScreen(); return Promise.resolve(); }
    return SB.get('staff', 'select=restaurant_id,name,role&auth_uid=' + SB.eq(u.id))
      .then(function (rows) {
        rows = Array.isArray(rows) ? rows : [];
        var owner = rows.filter(function (r) { return r.role === 'مالك مطعم'; });
        var mine = owner.length ? owner : rows;
        if (!mine.length) { createScreen(); return; }
        if (mine.length === 1) return openRestaurant(mine[0]);
        return SYNC.pull(null, true).then(function () { DB.rebuild(); pickScreen(mine); });
      })
      .catch(function () {
        // مفيش صلاحية قراءة أو مشكلة شبكة: نفتح المطعم المحلي لو موجود
        if (DB.all('restaurants').length) {
          Session.set('restaurant', { role: 'restaurant', staffId: null, name: '', roleName: 'مالك مطعم', restaurantId: DB.activeId, owner: true, at: Date.now() });
          U.go('r/board');
        } else {
          createScreen();
        }
      });
  }

  function render() {
    if (!SB.configured()) {
      U.mount(box('<div class="card card-pad">حساب المطعم مش متاح على الجهاز ده دلوقتي.</div>'));
      return;
    }
    if (SB.user()) { enter(); return; }
    signInScreen();   // بتركّب الشاشة وبعدها بتربط الأزرار
  }

  // الشاشة دي هي باب المطاعم الجديدة: #/owner
  if (window.U && U.route) U.route('owner', function () { render(); });

  return { render: render, enter: enter };
})();
