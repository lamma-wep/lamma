/* ==========================================================================
   لمّة — حساب المطعم وأول مطعم
   --------------------------------------------------------------------------
   المالك بيعمل حساب (بريد وكلمة سر) على سوبابيز، وبعدين ينشئ مطعمه من هنا:
   الاسم، النوع، العنوان، رقم المطعم السري، ورقم الفرع. أول مطعم بيتعمل مع
   حساب المالك في خطوة واحدة على السيرفر (دالة create_restaurant).
   ========================================================================== */
window.ONBOARD = (function () {
  'use strict';

  var tab = 'in';

  function box(inner) {
    return '<div class="gate"><div class="box">' +
      '<div class="row-between" style="margin-bottom:18px">' +
        '<div class="brandrow" style="margin:0">' +
          '<img src="assets/img/logo.png" alt="لمّة">' +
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
        '<div class="field"><label>رقم الموبايل</label><input class="input" id="obEmail" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username"></div>' +
        '<div class="field"><label>كلمة السر</label><input class="input" id="obPass" type="password" placeholder="٦ حروف على الأقل" autocomplete="current-password"></div>' +
        '<button class="btn btn-ghost btn-block" style="margin-bottom:10px" data-act="obForgot">نسيت كلمة السر</button>' +
        (tab === 'up' ? '<div class="field"><label>تأكيد كلمة السر</label><input class="input" id="obPass2" type="password" placeholder="كرّرها" autocomplete="new-password"></div>' : '') +
        '<button class="btn btn-brand btn-block" data-act="' + (tab === 'in' ? 'obSignIn' : 'obSignUp') + '">' +
          (tab === 'in' ? 'دخول' : 'إنشاء الحساب') + '</button>' +
        '<p class="tiny muted" style="margin:8px 0 0">' +
          (tab === 'in'
            ? 'الحساب ده بتاع إدارة المطعم على سوبابيز. الموظفين بيدخلوا بعد كده بكودهم.'
            : 'لو المشروع بيطلب تأكيد البريد، هيوصلك لينك تأكيد على الإيميل وبعدها تدخل.') +
        '</p>' +
      '</div>' +
      '<div class="row" style="gap:8px">' +
        '<button class="btn btn-ghost grow" data-act="obBack">رجوع</button>' +
      '</div>'
    ));
  }

  function createScreen() {
    U.mount(box(
      '<div class="card card-pad">' +
        '<h3 style="margin:0 0 4px;font-size:17px">أنشئ مطعمك الأول</h3>' +
        '<p class="small muted" style="margin:0 0 14px">البيانات دي بتظهر للعملاء، وتقدر تعدّلها بعد كده من إدارة المطعم.</p>' +
        '<div class="field"><label>اسم المطعم</label><input class="input" id="crName" placeholder="مثال: كشري التحير"></div>' +
        '<div class="field"><label>نوع الأكل</label><input class="input" id="crKind" placeholder="كشري · أكل مصري"></div>' +
        '<div class="field"><label>المنطقة / العنوان</label><input class="input" id="crArea" placeholder="الحواشية · سوهاج"></div>' +
        '<div class="field"><label>اسم الفرع</label><input class="input" id="crBranch" placeholder="فرع الحواشية"></div>' +
        '<div class="field"><label>رقم الموبايل</label><input class="input" id="crPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
        '<div class="field"><label>رقم المطعم السري (الموظفين بيدخلوا بيه)</label><input class="input" id="crCode" inputmode="numeric" placeholder="مثال: 4517"></div>' +
        '<div class="field"><label>اسمك (صاحب المطعم)</label><input class="input" id="crOwner" placeholder="اسمك"></div>' +
        '<button class="btn btn-brand btn-block" data-act="crGo">إنشاء المطعم والدخول</button>' +
        '<p class="tiny muted" style="margin:8px 0 0">بعد الإنشاء تقدر تضيف المنيو والطاولات والموظفين من إدارة المطعم.</p>' +
      '</div>'
    ));
  }



  // مشاركة كود الاسترجاع على واتساب: واتساب بيفتح برسالة جاهزة، والمستخدم بيختار
  // يبعتها لنفسه أو للمطعم. مفيش API ولا تكلفة، ومفيش SMS.
  function waRecoveryLink(code, who) {
    var msg = 'كود استرجاع حساب' + (who ? ' ' + who : '') + ' في لمّة: ' + code +
      '\nاحتفظ بيه في مكان آمن — لو نسيت كلمة السر هتحتاجه.';
    return 'https://wa.me/?text=' + encodeURIComponent(msg);
  }

  function showRecovery(code) {
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">احفظ كود الاسترجاع</h3>' +
      '<p class="small muted" style="margin:0 0 12px">لو نسيت كلمة السر، الكود ده هو الطريقة الوحيدة لاسترجاع حساب المطعم. مفيش SMS ولا رسائل.</p>' +
      '<div class="card card-pad" style="text-align:center;font-size:26px;font-weight:800;letter-spacing:6px">' + U.esc(code) + '</div>' +
      '<p class="tiny muted" style="margin:10px 0 0">اكتبه في مكان آمن، أو ابعته لنفسك على واتساب. مش هيظهر تاني.</p>' +
      '<div class="row" style="margin-top:14px">' +
        '<a class="btn btn-brand grow" href="' + waRecoveryLink(code, 'المطعم') + '" target="_blank" rel="noopener">ابعته على واتساب</a>' +
        '<button class="btn btn-ghost grow" data-close>حفظته</button>' +
      '</div>'
    );
  }

  function forgotOwner() {
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">نسيت كلمة السر</h3>' +
      '<p class="small muted" style="margin:0 0 12px">رقم الموبايل + كود الاسترجاع + كلمة سر جديدة. مفيش رسائل.</p>' +
      '<div class="field"><label>رقم الموبايل</label><input class="input" id="foPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      '<div class="field"><label>كود الاسترجاع</label><input class="input" id="foCode" inputmode="numeric" placeholder="٦ أرقام"></div>' +
      '<div class="field"><label>كلمة السر الجديدة</label><input class="input" id="foPass" type="password" placeholder="٦ حروف على الأقل"></div>' +
      '<div class="row" style="margin-top:14px">' +
        '<button class="btn btn-brand grow" id="foGo">تغيير كلمة السر</button>' +
        '<button class="btn btn-ghost" data-close>إلغاء</button>' +
      '</div>',
      { after: function () {
          U.on(U.$('#foGo'), 'click', function () {
            var ph = U.val('#foPhone').trim(), cd = U.val('#foCode').trim(), np = U.val('#foPass');
            if (!/^0\d{9,10}$/.test(ph)) { U.toast('اكتب رقم موبايل صح', 'bad'); return; }
            if (np.length < 6) { U.toast('كلمة السر ٦ حروف على الأقل', 'bad'); return; }
            SB.rpc('phone_reset_password', { p_phone: SB.normPhone(ph), p_recovery: cd, p_new_password: np })
              .then(function (ok) {
                if (ok === true) {
                  U.closeModal();
                  return SB.signInPhone(ph, np).then(function () { return enter(); });
                }
                U.toast('الرقم أو كود الاسترجاع مش صح', 'bad');
              })
              .catch(function (e) { U.toast(e.message, 'bad'); });
          });
        } }
    );
  }

  function errNote(msg) { U.toast(msg, 'bad'); }

  function bind() {
    var app = U.$('#app');
    U.delegate(app, 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'obTab') { tab = el.getAttribute('data-tab'); signInScreen(); return; }
      if (act === 'obBack') { location.hash = '#/'; return; }
      if (act === 'obForgot') { forgotOwner(); return; }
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
        var code = String(Math.floor(100000 + Math.random() * 900000));
        SB.signUpPhone(em2, pw2).then(function (r) {
          if (!r.session) throw new Error('الحساب اتعمل بس محتاج تأكيد من إدارة البرنامج.');
          return SB.rpc('phone_signup', { p_phone: SB.normPhone(em2), p_recovery: code, p_name: '' })
            .then(function () { return enter(true); })
            .then(function () { showRecovery(code); });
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
          store_code: U.val('#crCode').trim(),
          owner_name: U.val('#crOwner').trim(),
          city: 'سوهاج'
        };
        if (!p.name) return errNote('اكتب اسم المطعم');
        if (!/^\d{6,12}$/.test(p.phone)) return errNote('رقم الموبايل أرقام بس');
        if (!/^\d{3,8}$/.test(p.store_code)) return errNote('رقم المطعم أرقام بس (٣ لـ ٨ أرقام)');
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

  // بعد الدخول: عنده مطعم ولا لأ
  function enter() {
    var u = SB.user();
    if (!u) { signInScreen(); return Promise.resolve(); }
    return SB.get('staff', 'select=restaurant_id,name,role&auth_uid=' + SB.eq(u.id))
      .then(function (rows) {
        var mine = Array.isArray(rows) ? rows[0] : null;
        if (mine) {
          DB.setActive(mine.restaurant_id);
          Session.set('restaurant', { role: 'restaurant', staffId: null, name: mine.name || '', roleName: mine.role || 'مالك مطعم', restaurantId: mine.restaurant_id, owner: true, at: Date.now() });
          return SYNC.pull(null, false).then(function () { DB.rebuild(); U.go('r/board'); });
        }
        createScreen();
      })
      .catch(function () {
        // مفيش صلاحية قراءة أو مشكلة شبكة: نعرض شاشة الإنشاء لو مفيش مطاعم محليًا
        if (DB.all('restaurants').length) {
          Session.set('restaurant', { role: 'restaurant', staffId: null, name: '', roleName: 'مالك مطعم', restaurantId: DB.activeId, owner: true, at: Date.now() });
          U.go('r/board');
        } else {
          createScreen();
        }
      });
  }

  function render() {
    bind();
    if (!SB.configured()) {
      U.mount(box('<div class="card card-pad">البرنامج شغال على الجهاز بس. حط عنوان ومفتاح سوبابيز في config.js عشان حساب المطعم يشتغل.</div>'));
      return;
    }
    if (SB.user()) { enter(); return; }
    signInScreen();
  }

  return { render: render, enter: enter };
})();
