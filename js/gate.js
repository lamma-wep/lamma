/* ==========================================================================
   لمّة — شاشة البداية: اختيار الحساب (عميل / إدارة المطعم / مندوب)
   الدخول هنا تجريبي على الجهاز. الحساب الحقيقي (باسورد وكود موظف وصلاحيات)
   بيفتح مع سوبابيز — راجع README.
   ========================================================================== */
window.Session = (function () {
  var K = 'lamma.sessions.v3';
  function all() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function save(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function get(role) { var a = all(); return role ? (a[role] || null) : (a[a.last] || null); }
  function set(role, s) { var a = all(); a[role] = s; a.last = role; save(a); }
  function clear(role) { var a = all(); if (role) delete a[role]; else a = {}; save(a); }
  return { get: get, set: set, clear: clear, all: all };
})();

window.Gate = (function () {
  'use strict';

  var gateTab = 'new';
  function render() {
    var a = Session.all();
    if (a.last && a[a.last]) {
      var role = a.last;
      U.go(role === 'restaurant' ? 'r/board' : role === 'rider' ? 'd/home' : 'c/home');
      return;
    }
    document.body.setAttribute('data-surface', 'gate');
    U.mount(
      '<div class="gate"><div class="box">' +
        '<div class="row-between" style="margin-bottom:18px">' +
          '<div class="brandrow" style="margin:0">' +
            '<img src="assets/img/logo.png" alt="لمّة">' +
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
            ? '<div class="field"><label>الاسم</label><input class="input" id="gName" placeholder="اسمك"></div>' +
              '<div class="field"><label>رقم الموبايل</label><input class="input" id="gPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
              '<div class="field"><label>كلمة السر</label><input class="input" id="gPass" type="password" placeholder="٦ حروف على الأقل" autocomplete="new-password"></div>' +
              '<div class="field"><label>المحافظة</label><select class="select" id="gGov">' +
                ['سوهاج', 'أسيوط', 'المنيا', 'قنا', 'الأقصر', 'الجيزة', 'القاهرة'].map(function (g) {
                  return '<option>' + g + '</option>';
                }).join('') + '</select></div>' +
              '<div class="field"><label>العنوان</label><input class="input" id="gAddr" placeholder="الشارع، المنطقة، علامة مميزة"></div>' +
              '<button class="btn btn-brand btn-block" data-act="gateCreate">إنشاء الحساب والدخول</button>' +
              '<p class="tiny muted" style="margin:8px 0 0">بياناتك بتتسجل على الجهاز. في النسخة الحقيقية بيوصلك كود تفعيل على واتساب.</p>'
            : '<div class="field"><label>رقم الموبايل</label><input class="input" id="gPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
              '<div class="field"><label>كلمة السر</label><input class="input" id="gPass" type="password" placeholder="••••••" autocomplete="current-password"></div>' +
              '<button class="btn btn-brand btn-block" data-act="gateSignIn">دخول</button>' +
              '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="gateForgot">نسيت كلمة السر</button>' +
              '<p class="tiny muted" style="margin:8px 0 0">الدخول برقم الموبايل وكلمة السر. مفيش رسائل SMS ولا أكواد.</p>') +
        '</div>' +
        '<div class="tiny muted" style="margin:0 0 8px">أو ادخل كضيف:</div>' +
        '<div class="roles">' +
          '<button class="role" data-act="pick" data-role="guest">' +
            '<div class="ic">' + U.icon('user', 22) + '</div>' +
            '<b>دخول سريع</b><span>اتفرج واطلب من غير ما تسجل</span>' +
          '</button>' +
          '<button class="role" data-act="pick" data-role="restaurant">' +
            '<div class="ic">' + U.icon('store', 22) + '</div>' +
            '<b>دخول الموظفين والإدارة</b><span>برقم المطعم والرقم السري الشخصي</span>' +
          '</button>' +
          '<button class="role" data-act="pick" data-role="owner">' +
            '<div class="ic">' + U.icon('store', 22) + '</div>' +
            '<b>حساب المطعم</b><span>دخول المالك أو إنشاء أول مطعم</span>' +
          '</button>' +
          '<button class="role" data-act="pick" data-role="rider">' +
            '<div class="ic">' + U.icon('bike', 22) + '</div>' +
            '<b>المناديب</b><span>الطلبات المتاحة والتوصيل والحساب الأسبوعي</span>' +
          '</button>' +
        '</div>' +
        '<div class="note" id="gateNote">كل الصفحات في برنامج واحد. البيانات بتتحفظ على الجهاز وبتتزامن مع سوبابيز تلقائي.</div>' +
      '</div></div>'
    );
    U.delegate(U.$('#app'), 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'gateTab') { gateTab = el.getAttribute('data-tab'); render(); return; }
      if (act === 'gateCreate') {
        var nm = U.val('#gName').trim(), ph = U.val('#gPhone').trim();
        var gov = U.val('#gGov'), adr = U.val('#gAddr').trim();
        var pw = U.val('#gPass') || '';
        if (!nm) { U.toast('اكتب الاسم', 'bad'); return; }
        if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
        if (pw.length < 6) { U.toast('كلمة السر ٦ حروف على الأقل', 'bad'); return; }
        var addrs = [{ id: 'ad-home', label: 'البيت', text: adr || gov }];
        if (window.DB && DB.mode === 'cloud') {
          el.disabled = true;
          var code = String(Math.floor(100000 + Math.random() * 900000));
          SB.signUpPhone(ph, pw)
            .then(function (r) {
              if (!r.session) throw new Error('الحساب اتعمل بس محتاج تأكيد من إدارة البرنامج.');
              return SB.rpc('phone_signup', { p_phone: SB.normPhone(ph), p_recovery: code, p_name: nm });
            })
            .then(function () {
              var prof = DB.all('profile')[0];
              if (prof) DB.patch('profile', prof.id, { name: nm, phone: ph, governorate: gov, address: adr, addresses: addrs });
              Session.set('customer', { role: 'customer', name: nm, phone: ph, governorate: gov, at: Date.now() });
              showRecovery(code);
              U.go('c/home');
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
      if (act === 'gateSignIn') {
        var ph2 = U.val('#gPhone').trim();
        var pw2 = U.val('#gPass') || '';
        if (!/^0\d{9,10}$/.test(ph2)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
        if (window.DB && DB.mode === 'cloud') {
          el.disabled = true;
          SB.signInPhone(ph2, pw2).then(function () {
            var p2 = DB.all('profile')[0] || {};
            var nm2 = (p2 && p2.name) || '';
            Session.set('customer', { role: 'customer', name: nm2, phone: ph2, governorate: (p2 && p2.governorate) || '', at: Date.now() });
            U.go('c/home');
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
      if (act === 'gateForgot') { forgotScreen(); return; }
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



  // مشاركة كود الاسترجاع على واتساب: واتساب بيفتح برسالة جاهزة، والمستخدم بيختار
  // يبعتها لنفسه أو للمطعم. مفيش API ولا تكلفة، ومفيش SMS.
  function waRecoveryLink(code, who) {
    var msg = 'كود استرجاع حساب' + (who ? ' ' + who : '') + ' في لمّة: ' + code +
      '\nاحتفظ بيه في مكان آمن — لو نسيت كلمة السر هتحتاجه.';
    return 'https://wa.me/?text=' + encodeURIComponent(msg);
  }

  // بعد إنشاء الحساب: كود الاسترجاع مرة واحدة
  function showRecovery(code) {
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">احفظ كود الاسترجاع</h3>' +
      '<p class="small muted" style="margin:0 0 12px">لو نسيت كلمة السر، الكود ده هو الطريقة الوحيدة لاسترجاع حسابك. مفيش SMS ولا رسائل.</p>' +
      '<div class="card card-pad" style="text-align:center;font-size:26px;font-weight:800;letter-spacing:6px">' + U.esc(code) + '</div>' +
      '<p class="tiny muted" style="margin:10px 0 0">اكتبه في مكان آمن، أو ابعته لنفسك على واتساب. مش هيظهر تاني.</p>' +
      '<div class="row" style="margin-top:14px">' +
        '<a class="btn btn-brand grow" href="' + waRecoveryLink(code, '') + '" target="_blank" rel="noopener">ابعته على واتساب</a>' +
        '<button class="btn btn-ghost grow" data-close>حفظته</button>' +
      '</div>'
    );
  }

  function forgotScreen() {
    U.modal(
      '<h3 style="margin:0 0 6px;font-size:17px">نسيت كلمة السر</h3>' +
      '<p class="small muted" style="margin:0 0 12px">اكتب رقمك وكود الاسترجاع اللي خدته وقت إنشاء الحساب، واختار كلمة سر جديدة.</p>' +
      '<div class="field"><label>رقم الموبايل</label><input class="input" id="fpPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      '<div class="field"><label>كود الاسترجاع</label><input class="input" id="fpCode" inputmode="numeric" placeholder="٦ أرقام"></div>' +
      '<div class="field"><label>كلمة السر الجديدة</label><input class="input" id="fpPass" type="password" placeholder="٦ حروف على الأقل"></div>' +
      '<div class="row" style="margin-top:14px">' +
        '<button class="btn btn-brand grow" id="fpGo">تغيير كلمة السر</button>' +
        '<button class="btn btn-ghost" data-close>إلغاء</button>' +
      '</div>' +
      '<p class="tiny muted" style="margin:12px 0 0">لو كود الاسترجاع نفسه ضاع، صاحب المطعم يقدر يصفّر كلمة السر لك بعد ما يتأكد منك.</p>',
      {
        after: function () {
          U.on(U.$('#fpGo'), 'click', function () {
            var ph = U.val('#fpPhone').trim(), cd = U.val('#fpCode').trim(), np = U.val('#fpPass');
            if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس', 'bad'); return; }
            if (cd.length < 4) { U.toast('اكتب كود الاسترجاع', 'bad'); return; }
            if (np.length < 6) { U.toast('كلمة السر ٦ حروف على الأقل', 'bad'); return; }
            SB.rpc('phone_reset_password', { p_phone: SB.normPhone(ph), p_recovery: cd, p_new_password: np })
              .then(function (ok) {
                if (ok === true) {
                  return SB.signInPhone(ph, np).then(function () {
                    U.closeModal();
                    U.toast('اتغيرت، دخلت على حسابك', 'good');
                    U.go('c/home');
                  });
                }
                U.toast('الرقم أو كود الاسترجاع مش صح', 'bad');
              })
              .catch(function (e) { U.toast(e.message, 'bad'); });
          });
        }
      }
    );
  }

  function login(role) {
    var isR = role === 'restaurant', isD = role === 'rider';
    var staff = DB.all('staff');
    var riders = DB.all('riders');
    var body =
      '<h3 style="margin:0 0 4px;font-size:17px">' + (isR ? 'دخول إدارة المطعم' : isD ? 'دخول مندوب' : 'دخول العميل') + '</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' +
        (isR ? 'كود الموظف بيحدد الصلاحيات. هنا تجريبي — أي كود بيدخل.' : isD ? 'اختار اسمك من المناديب.' : 'اكتب اسمك ورقمك عشان طلباتك تتحفظ.') +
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
        '<div class="field"><label>الموبايل</label><input class="input" id="gatePhone" value="' + U.esc(p.phone || '') + '" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
        '<div class="field"><label>المحافظة</label><select class="select" id="gateGov">' +
          ['سوهاج', 'أسيوط', 'المنيا', 'قنا', 'الأقصر', 'الجيزة', 'القاهرة'].map(function (g) {
            return '<option ' + ((p.governorate || 'سوهاج') === g ? 'selected' : '') + '>' + g + '</option>';
          }).join('') + '</select></div>' +
        '<div class="field"><label>العنوان</label><input class="input" id="gateAddr" value="' + U.esc(p.address || '') + '" placeholder="الشارع، المنطقة، علامة مميزة"></div>';
    }

    body +=
      '<div class="row" style="margin-top:16px">' +
        '<button class="btn btn-brand grow" id="gateGo">دخول</button>' +
        '<button class="btn btn-ghost" data-close>رجوع</button>' +
      '</div>' +
      '<p class="tiny muted" style="margin:12px 0 0">الدخول التجريبي شغال على الجهاز. الحساب الحقيقي وكلمة السر وصلاحيات كل موظف بيتفعّلوا مع سوبابيز.</p>';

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

  return { render: render, login: login };
})();
