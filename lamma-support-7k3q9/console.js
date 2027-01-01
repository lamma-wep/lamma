/* ==========================================================================
   لمّة — لوحة إدارة المنصة (صفحة مستقلة، لصاحب المنصة بس)
   الدخول: حساب صاحب المنصة + كلمة سر خاصة بالصفحة.
   ========================================================================== */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var toasts = document.getElementById('toasts');
  var unlocked = false;
  var section = 'overview';
  var cache = {};

  /* ---------------- أدوات ---------------- */
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString('ar-EG', { maximumFractionDigits: 0 }); }
  function money(n) { return num(Math.round(Number(n) || 0)) + ' ج.م'; }
  function when(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    function p2(x) { return x < 10 ? '0' + x : String(x); }
    var today = new Date();
    var same = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
    var hm = (d.getHours() % 12 || 12) + ':' + p2(d.getMinutes()) + ' ' + (d.getHours() >= 12 ? 'م' : 'ص');
    var dm = p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear();
    return same ? hm : dm + ' · ' + hm;
  }
  function fail(e) {
    var m = String((e && e.message) || '');
    try { console.warn('[lamma-admin]', (e && e.status) || '', m); } catch (x) {}
    if (/مسموح|دعم لمّة|42501/.test(m)) return 'مش مسموح';
    if (/مفيش|مش موجود/.test(m)) return m;
    return /[\u0600-\u06FF]/.test(m) ? m : 'مش قادر أنفّذ دلوقتي';
  }
  function confirmBox(title, text, onYes, danger) {
    var w = document.createElement('div');
    w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>' + esc(title) + '</h3><p class="small muted" style="margin:0 0 14px">' + esc(text || '') + '</p>' +
      '<div class="row" style="justify-content:flex-end"><button class="btn ghost" data-no>إلغاء</button>' +
      '<button class="btn ' + (danger ? 'danger' : '') + '" data-yes>تأكيد</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () { w.remove(); onYes(); };
  }

  /* ---------------- الدخول ---------------- */
  function loginScreen(msg) {
    h('<div class="login"><div class="card panel">' +
      '<div class="brand"><img src="assets/img/logo.png" alt=""><div><b>لمّة</b><span>إدارة المنصة</span></div></div>' +
      '<h2 style="margin:4px 0 12px;font-size:16px">دخول صاحب المنصة</h2>' +
      '<label>رقم الموبايل</label><input id="ph" inputmode="tel" placeholder="01001234567">' +
      '<label>كلمة السر</label><input id="pw" type="password" placeholder="••••••">' +
      '<button class="btn" id="go" style="width:100%;margin-top:14px">دخول</button>' +
      (msg ? '<p class="small" style="color:var(--danger);margin:10px 0 0">' + esc(msg) + '</p>' : '') +
      '</div></div>');
    q('#go').onclick = function () {
      var ph = q('#ph').value.trim(), pw = q('#pw').value;
      if (!/^0\d{9,10}$/.test(ph)) return loginScreen('اكتب رقم موبايل صح');
      if (!pw) return loginScreen('اكتب كلمة السر');
      this.disabled = true;
      SB.signInPhone(ph, pw).then(route).catch(function () { loginScreen('الرقم أو كلمة السر مش صح'); });
    };
  }

  function passScreen(hasPass, msg) {
    h('<div class="login"><div class="card panel">' +
      '<div class="brand"><img src="assets/img/logo.png" alt=""><div><b>لمّة</b><span>إدارة المنصة</span></div></div>' +
      '<h2 style="margin:4px 0 10px;font-size:16px">' + (hasPass ? 'كلمة سر الصفحة' : 'ظبّط كلمة سر الصفحة') + '</h2>' +
      '<p class="small muted" style="margin:0 0 10px">' + (hasPass ? 'كلمة السر الخاصة بالصفحة، غير كلمة سر حسابك.' : 'أول مرة: اختار كلمة سر خاصة بالصفحة (٨ حروف على الأقل).') + '</p>' +
      '<label>' + (hasPass ? 'كلمة السر' : 'كلمة السر الجديدة') + '</label><input id="p1" type="password">' +
      (hasPass ? '' : '<label>تأكيد كلمة السر</label><input id="p2" type="password">') +
      '<div class="row" style="margin-top:14px"><button class="btn" id="go">' + (hasPass ? 'دخول' : 'حفظ') + '</button>' +
      '<button class="btn ghost" id="out">خروج</button></div>' +
      (msg ? '<p class="small" style="color:var(--danger);margin:10px 0 0">' + esc(msg) + '</p>' : '') +
      '</div></div>');
    q('#out').onclick = function () { SB.signOut(); loginScreen(); };
    q('#go').onclick = function () {
      var a = q('#p1').value, b = hasPass ? null : q('#p2').value, btn = this;
      if (a.length < 8) return passScreen(hasPass, 'كلمة السر ٨ حروف على الأقل');
      if (!hasPass && a !== b) return passScreen(hasPass, 'كلمتين السر مش زي بعض');
      btn.disabled = true;
      var p = hasPass ? SB.rpc('admin_pass_check', { p_pass: a }) : SB.rpc('admin_pass_set', { p_pass: a });
      p.then(function (res) {
        if (hasPass && !res) { btn.disabled = false; return passScreen(true, 'كلمة السر مش صح'); }
        unlocked = true; shell();
      }).catch(function (e) {
        btn.disabled = false;
        var m = String((e && e.message) || '');
        try { console.warn('[lamma-admin] pass', m); } catch (x) {}
        if (/قبل كده/.test(m)) return passScreen(true, 'الكلمة متظبطة قبل كده — اكتبها في خانة كلمة السر');
        passScreen(hasPass, /٨/.test(m) ? 'كلمة السر ٨ حروف على الأقل' : fail(e));
      });
    };
  }

  function route() {
    if (!(SB.user && SB.user())) return loginScreen();
    SB.rpc('admin_pass_status').then(function (st) {
      st = st || {};
      if (!st.is_admin) { SB.signOut(); h('<div class="login"><div class="card panel" style="text-align:center"><h2>الشاشة دي لدعم لمّة بس</h2><p class="small muted">مفيش حاجة تانية هنا.</p></div></div>'); return; }
      passScreen(!!st.has_pass);
    }).catch(function () {
      h('<div class="login"><div class="card panel" style="text-align:center"><h2>الشاشة دي لدعم لمّة بس</h2><p class="small muted">مفيش حاجة تانية هنا.</p></div></div>');
    });
  }

  /* ---------------- الهيكل ---------------- */
  var NAV = [
    { k: 'overview', t: 'نظرة عامة' },
    { k: 'restaurants', t: 'المطاعم' },
    { k: 'orders', t: 'الطلبات' },
    { k: 'branches', t: 'الفروع' },
    { k: 'riders', t: 'المناديب' },
    { k: 'staff', t: 'الموظفين' },
    { k: 'commissions', t: 'العمولات' },
    { k: 'governorates', t: 'المحافظات' },
    { k: 'requests', t: 'طلبات الانضمام' },
    { k: 'customers', t: 'العملاء' },
    { k: 'settings', t: 'الإعدادات' },
    { k: 'audit', t: 'السجل' }
  ];

  /* ملفات الإعداد: نشوف إيه اللي متشغّل وإيه اللي لسه */
  var setupState = null;
  function probe(fn) {
    return SB.rpc(fn).then(function () { return true; }).catch(function (e) {
      var st = e && e.status;
      if (st === 404) return false;
      return true;   // موجود بس ردّ برسالة تانية
    });
  }
  function checkSetup(done) {
    if (setupState) { done(setupState); return; }
    Promise.all([probe('admin_dashboard'), probe('admin_staff'), SB.rpc('admin_restaurants').then(function (r) { return true; }).catch(function (e) { return e && e.status === 404 ? 'no11' : true; })])
      .then(function (res) {
        var missing = [];
        if (!res[0]) missing.push('ملف لوحة الأرقام (v10)');
        if (!res[1]) missing.push('ملف الصلاحيات الكاملة (v11)');
        setupState = missing;
        done(missing);
      }).catch(function () { setupState = []; done([]); });
  }
  function showBanner(missing) {
    var old = document.getElementById('setupBar');
    if (old) old.remove();
    if (!missing || !missing.length) return;
    var d = document.createElement('div');
    d.id = 'setupBar';
    d.className = 'panel';
    d.style.cssText = 'border-color:#f0c9a8;background:#fdf3e3;margin-bottom:14px';
    d.innerHTML = '<b>الإعداد لسه مش كامل</b>' +
      '<p class="small" style="margin:6px 0 0">الأقسام دي مش هتشتغل غير لما يتشغّل: ' + esc(missing.join(' و ')) + '. ' +
      'شغّل الملفات في سوبابيز بالترتيب، وبعدين اضغط تحديث.</p>';
    var view = q('#view');
    view.parentNode.insertBefore(d, view);
  }

  function shell() {
    h('<div class="app"><aside class="side">' +
      '<div class="brand"><img src="assets/img/logo.png" alt=""><div><b>لمّة</b><span>إدارة المنصة</span></div></div>' +
      '<nav class="nav" id="nav">' + NAV.map(function (n) {
        return '<button data-k="' + n.k + '" class="' + (n.k === section ? 'on' : '') + '">' + n.t + '<span class="badge" id="b-' + n.k + '" hidden></span></button>';
      }).join('') + '</nav></aside>' +
      '<main class="main"><div class="top"><div><h1 id="title"></h1><div class="sub" id="subtitle"></div></div>' +
      '<div class="row"><button class="btn ghost sm" id="refresh">تحديث</button><button class="btn ghost sm" id="out">خروج</button></div></div>' +
      '<div id="view"></div></main></div>');
    q('#nav').addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      section = b.getAttribute('data-k'); shell();
    });
    q('#out').onclick = function () { unlocked = false; SB.signOut(); loginScreen(); };
    q('#refresh').onclick = function () { render(true); };
    render();
  }

  function setTitle(t, s) { q('#title').textContent = t; q('#subtitle').textContent = s || ''; }
  function loading() { q('#view').innerHTML = '<div class="panel"><div class="empty">بجيب البيانات…</div></div>'; }

  function render(force) {
    if (setupState === null) { checkSetup(function () { render(force); }); }
    var btn = q('#nav').querySelector('[data-k="' + section + '"]');
    Array.prototype.forEach.call(q('#nav').children, function (b) { b.classList.toggle('on', b === btn); });
    showBanner(setupState);
    loading();
    var f = {
      overview: renderOverview, restaurants: renderRestaurants, orders: renderOrders, branches: renderBranches,
      riders: renderRiders, commissions: renderCommissions, governorates: renderGovs, requests: renderRequests,
      customers: renderCustomers, settings: renderSettings, staff: renderStaff, audit: renderAudit
    }[section];
    f(force);
  }

  /* ---------------- نظرة عامة ---------------- */
  function renderOverview() {
    setTitle('نظرة عامة', 'أرقام المنصة النهاردة');
    SB.rpc('admin_dashboard').then(function (d) {
      d = d || {};
      var bars = d.last7 || [];
      var max = Math.max.apply(null, bars.map(function (b) { return Number(b.sales) || 0; }).concat([1]));
      q('#view').innerHTML =
        '<div class="cards">' +
          kpi('مطاعم', num(d.restaurants_total), num(d.restaurants_live) + ' شغال · ' + num(d.restaurants_pending) + ' مستني') +
          kpi('عملاء', num(d.customers_total), '') +
          kpi('مناديب', num(d.riders_total), num(d.riders_active) + ' شغال') +
          kpi('طلبات النهاردة', num(d.orders_today), num(d.orders_pending) + ' لسه شغال') +
          kpi('مبيعات النهاردة', money(d.sales_today), '') +
          kpi('مبيعات الشهر', money(d.sales_month), '') +
          kpi('عمولة المنصة (الشهر)', money(d.commission_month), '') +
        '</div>' +
        '<div class="panel"><h2>آخر ٧ أيام</h2>' +
          (bars.length ? '<div class="bars">' + bars.map(function (b) {
            var v = Number(b.sales) || 0;
            var hh = Math.max(4, Math.round(v / max * 110));
            return '<div class="b"><div class="bar" style="height:' + hh + 'px" title="' + money(v) + '"></div>' +
              '<div class="d">' + esc(dayName(b.d)) + '</div><div class="tiny muted">' + num(b.orders) + ' طلب</div></div>';
          }).join('') + '</div>' : '<div class="empty">مفيش بيانات لسه</div>') +
        '</div>' +
        '<div class="panel"><h2>آخر الطلبات</h2>' + ordersTable(d.recent_orders || []) + '</div>';
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }
  function kpi(label, value, sub) {
    return '<div class="card kpi"><div class="l">' + esc(label) + '</div><div class="v">' + value + '</div>' +
      (sub ? '<div class="tiny muted" style="margin-top:4px">' + esc(sub) + '</div>' : '') + '</div>';
  }
  function statusPill(s) {
    var map = { new: ['جديد', 'brand'], preparing: ['بيتحضّر', 'warn'], ready: ['جاهز', 'warn'], done: ['اتسلّم', 'ok'], canceled: ['ملغي', 'bad'] };
    var m = map[s] || [s || '-', ''];
    return '<span class="pill ' + m[1] + '">' + esc(m[0]) + '</span>';
  }
  function ordersTable(rows, withActions) {
    if (!rows.length) return '<div class="empty">مفيش طلبات</div>';
    return '<table><thead><tr><th>الكود</th><th>المطعم</th><th>العميل</th><th>النوع</th><th>الإجمالي</th><th>الحالة</th><th>الوقت</th>' + (withActions ? '<th></th>' : '') + '</tr></thead><tbody>' +
      rows.map(function (o) {
        var acts = '';
        if (withActions) {
          acts = '<td><div class="row">' +
            ['preparing','ready','done'].map(function (st) {
              return '<button class="btn sm ghost" data-st="' + st + '" data-oid="' + esc(o.id) + '">' + ({preparing:'تحضير',ready:'جاهز',done:'تسليم'})[st] + '</button>';
            }).join('') +
            '<button class="btn sm danger" data-odel="' + esc(o.id) + '">حذف</button></div></td>';
        }
        return '<tr><td><b>' + esc(o.code) + '</b></td><td>' + esc(o.restaurant || '-') + '</td><td>' + esc(o.customer_name || '-') +
          '</td><td>' + esc(o.type === 'delivery' ? 'دليفري' : o.type === 'pickup' ? 'استلام' : 'ترابيزة') + '</td>' +
          '<td>' + money(o.total) + '</td><td>' + statusPill(o.status) + '</td><td class="tiny muted">' + esc(when(o.created_at)) + '</td>' + acts + '</tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------------- المطاعم ---------------- */
  function renderRestaurants() {
    setTitle('المطاعم', 'كل المطاعم وحالتها');
    SB.rpc('admin_restaurants').then(function (rows) {
      rows = rows || [];
      q('#view').innerHTML = '<div class="panel"><table><thead><tr><th>المطعم</th><th>رقم المطعم</th><th>المالك</th><th>المحافظة</th><th>الحالة</th><th>مفتوح</th><th>الطلبات</th><th>المبيعات</th><th>العمولة</th><th></th></tr></thead><tbody>' +
        rows.map(function (r) {
          var st = r.approval;
          var pill = st === 'approved' ? '<span class="pill ok">مقبول</span>' : st === 'pending' ? '<span class="pill warn">مستني</span>' : st === 'suspended' ? '<span class="pill bad">موقوف</span>' : '<span class="pill bad">مرفوض</span>';
          var codeCell = r.store_code
            ? '<b style="font-size:15px;letter-spacing:1px">' + esc(r.store_code) + '</b><div style="margin-top:4px"><button class="btn sm ghost" data-copy="' + esc(r.store_code) + '">نسخ</button></div>'
            : '<span class="tiny muted">' + (st === 'approved' ? 'بيتولّد…' : 'بعد الموافقة') + '</span>';
          return '<tr><td><b>' + esc(r.name) + '</b><div class="tiny muted">' + esc(r.kind || '') + '</div></td>' +
            '<td>' + codeCell + '</td>' +
            '<td>' + esc(r.owner || '-') + '<div class="tiny muted">' + esc(r.owner_phone || r.phone || '') + '</div></td>' +
            '<td>' + esc(r.city || '-') + '</td><td>' + pill + '</td>' +
            '<td>' + (r.is_open ? '<span class="pill ok">فاتح</span>' : '<span class="pill">مقفول</span>') + '</td>' +
            '<td>' + num(r.orders_total) + '</td><td>' + money(r.sales_total) + '</td><td>' + num(r.commission) + '%</td>' +
            '<td><div class="row"><button class="btn sm ghost" data-edit="' + esc(r.id) + '">تعديل</button>' +
            '<button class="btn sm ghost" data-menu="' + esc(r.id) + '">المنيو</button>' +
            '<button class="btn sm ' + (r.bookings_on === false ? 'ok' : 'ghost') + '" data-book="' + esc(r.id) + '" data-on="' + (r.bookings_on === false ? '0' : '1') + '">' + (r.bookings_on === false ? 'الحجز مقفول' : 'الحجز مفتوح') + '</button>' +
            (st === 'approved' ? '<button class="btn sm danger" data-suspend="' + esc(r.id) + '">إيقاف</button>' : '<button class="btn sm ok" data-approve="' + esc(r.id) + '">تشغيل</button>') +
            '<button class="btn sm danger" data-del="' + esc(r.id) + '" data-n="' + esc(r.name) + '">حذف</button>' +
            '</div></td></tr>';
        }).join('') + '</tbody></table>' + (rows.length ? '' : '<div class="empty">مفيش مطاعم</div>') + '</div>';
      var byId = {}; rows.forEach(function (r) { byId[r.id] = r; });
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-approve')) return approveRestaurant(t, t.getAttribute('data-approve'));
        if (t.hasAttribute('data-copy')) return copyCode(t.getAttribute('data-copy'));
        if (t.hasAttribute('data-suspend')) act(t, 'admin_restaurant_state', { p_id: t.getAttribute('data-suspend'), p_state: 'suspended' }, 'اتوقف');
        if (t.hasAttribute('data-edit')) editRestaurant(byId[t.getAttribute('data-edit')]);
        if (t.hasAttribute('data-menu')) menuForm(byId[t.getAttribute('data-menu')]);
        if (t.hasAttribute('data-book')) act(t, 'admin_booking_toggle', { p_restaurant: t.getAttribute('data-book'), p_branch: null, p_on: t.getAttribute('data-on') !== '1' }, 'اتغيّر مفتاح الحجز');
        if (t.hasAttribute('data-del')) act(t, 'admin_restaurant_delete', { p_id: t.getAttribute('data-del') }, 'اتحذف');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* نسخ رقم المطعم */
  function copyCode(code) {
    if (!code) return;
    function fallback() {
      var a = document.createElement('textarea');
      a.value = code; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); toast('الرقم اتنسخ', 'ok'); } catch (e) { toast('الرقم: ' + code, 'ok'); }
      a.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(String(code)).then(function () { toast('الرقم اتنسخ', 'ok'); }).catch(fallback);
    } else fallback();
  }

  /* الموافقة على مطعم: بيتفتح، ورقم المطعم بيظهر على طول */
  function approveRestaurant(btn, id) {
    btn.disabled = true;
    SB.rpc('admin_restaurant_state', { p_id: id, p_state: 'approved' })
      .then(function () { return SB.rpc('admin_restaurants'); })
      .then(function (rows) {
        var r = (rows || []).filter(function (x) { return x.id === id; })[0] || {};
        var code = r.store_code;
        var w = document.createElement('div');
        w.className = 'modal';
        w.innerHTML = '<div class="box" style="max-width:420px;text-align:center">' +
          '<h3 style="margin-bottom:6px">' + esc(r.name || 'المطعم') + ' اتفتح</h3>' +
          '<p class="small muted" style="margin:0 0 12px">ده رقم المطعم اللي الموظفين بيدخلوا بيه. ابعته لصاحب المطعم.</p>' +
          (code
            ? '<div style="font-size:30px;font-weight:800;letter-spacing:3px;margin:6px 0 12px">' + esc(code) + '</div>' +
              '<div class="row" style="justify-content:center"><button class="btn" data-copy2="' + esc(code) + '">انسخ الرقم</button>' +
              '<button class="btn ghost" data-close>تمام</button></div>'
            : '<p class="small" style="color:var(--danger)">الرقم لسه بيتولّد، افتح قايمة المطاعم بعد لحظة وهتلاقيه.</p>' +
              '<button class="btn ghost" data-close>تمام</button>') +
          '</div>';
        document.body.appendChild(w);
        w.addEventListener('click', function (e) {
          var c = e.target.closest('[data-copy2]');
          if (c) return copyCode(c.getAttribute('data-copy2'));
          if (e.target.closest('[data-close]') || e.target === w) w.remove();
        });
        render(true);
      })
      .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
  }

  function act(btn, fn, args, okMsg) {
    btn.disabled = true;
    SB.rpc(fn, args).then(function () { toast(okMsg || 'تم', 'ok'); render(true); })
      .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
  }

  function editRestaurant(r) {
    if (!r) return;
    var w = document.createElement('div');
    w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>' + esc(r.name) + '</h3>' +
      '<div class="grid2"><div><label>الاسم</label><input id="e-name" value="' + esc(r.name || '') + '"></div>' +
      '<div><label>النوع</label><input id="e-kind" value="' + esc(r.kind || '') + '"></div>' +
      '<div><label>المنطقة</label><input id="e-area" value="' + esc(r.area || '') + '"></div>' +
      '<div><label>المحافظة</label><input id="e-city" value="' + esc(r.city || '') + '"></div>' +
      '<div><label>الفرع الرئيسي</label><input id="e-branch" value="' + esc(r.branch || '') + '"></div>' +
      '<div><label>الموبايل</label><input id="e-phone" value="' + esc(r.phone || '') + '"></div>' +
      '<div><label>التوصيل (ج.م)</label><input id="e-fee" type="number" value="' + Number(r.delivery_fee || 0) + '"></div>' +
      '<div><label>أقل طلب (ج.م)</label><input id="e-min" type="number" value="' + Number(r.min_order || 0) + '"></div>' +
      '<div><label>عمولة المنصة %</label><input id="e-com" type="number" value="' + Number(r.commission || 8) + '"></div>' +
      '<div><label>مفتوح؟</label><select id="e-open"><option value="true"' + (r.is_open ? ' selected' : '') + '>فاتح</option><option value="false"' + (!r.is_open ? ' selected' : '') + '>مقفول</option></select></div>' +
      '</div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-no>إلغاء</button><button class="btn" data-yes>حفظ</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () {
      var btn = this; btn.disabled = true;
      var p = {
        id: r.id, name: w.querySelector('#e-name').value.trim(), kind: w.querySelector('#e-kind').value.trim(), area: w.querySelector('#e-area').value.trim(),
        city: w.querySelector('#e-city').value.trim(), branch: w.querySelector('#e-branch').value.trim(), phone: w.querySelector('#e-phone').value.trim(),
        delivery_fee: w.querySelector('#e-fee').value, min_order: w.querySelector('#e-min').value, commission: w.querySelector('#e-com').value,
        is_open: w.querySelector('#e-open').value === 'true'
      };
      SB.rpc('admin_restaurant_save', { p: p }).then(function () { w.remove(); toast('اتحفظ', 'ok'); render(true); })
        .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
    };
  }

  /* ---------------- الطلبات ---------------- */
  function renderOrders() {
    setTitle('الطلبات', 'آخر ٥٠ طلب على المنصة');
    SB.rpc('admin_orders', { p_limit: 50 }).then(function (rows) {
      q('#view').innerHTML = '<div class="panel">' + ordersTable(rows || [], true) + '</div>';
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-st')) {
          var st = t.getAttribute('data-st');
          act(t, 'admin_order_set_status', { p_id: t.getAttribute('data-oid'), p_status: st }, 'اتغيّرت الحالة');
        }
        if (t.hasAttribute('data-odel')) act(t, 'admin_order_delete', { p_id: t.getAttribute('data-odel') }, 'اتحذف');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- الفروع ---------------- */
  function renderBranches() {
    setTitle('الفروع', 'فروع كل مطعم');
    Promise.all([SB.rpc('admin_branches'), SB.rpc('admin_restaurants')]).then(function (res) {
      var rows = res[0] || [], rests = res[1] || [];
      q('#view').innerHTML = '<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:10px">' +
        '<h2 style="margin:0">الفروع</h2><button class="btn sm" id="addBr">إضافة فرع</button></div>' +
        (rows.length ? '<table><thead><tr><th>الفرع</th><th>المطعم</th><th>المنطقة</th><th>الموبايل</th><th>الطلبات</th><th>مفتوح</th><th></th></tr></thead><tbody>' +
          rows.map(function (b) {
            return '<tr><td><b>' + esc(b.name) + '</b></td><td>' + esc(b.restaurant || '-') + '</td><td>' + esc(b.area || '-') + '</td>' +
              '<td>' + esc(b.phone || '-') + '</td><td>' + num(b.orders) + '</td><td>' + (b.is_open ? '<span class="pill ok">فاتح</span>' : '<span class="pill">مقفول</span>') + '</td>' +
              '<td><div class="row"><button class="btn sm ghost" data-bbook="' + esc(b.id) + '" data-rid="' + esc(b.restaurant_id) + '" data-on="' + (b.bookings_on === false ? '0' : '1') + '">' + (b.bookings_on === false ? 'حجز مقفول' : 'حجز مفتوح') + '</button>' +
              '<button class="btn sm danger" data-del="' + esc(b.id) + '" data-n="' + esc(b.name) + '">حذف</button></div></td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">مفيش فروع مسجلة</div>') + '</div>';
      q('#addBr').onclick = function () { branchForm(rests); };
      q('#view').addEventListener('click', function (e) {
        var bb = e.target.closest('[data-bbook]');
        if (bb) return act(bb, 'admin_booking_toggle', { p_restaurant: bb.getAttribute('data-rid'), p_branch: bb.getAttribute('data-bbook'), p_on: bb.getAttribute('data-on') !== '1' }, 'اتغيّر مفتاح الحجز');
        var t = e.target.closest('[data-del]'); if (!t) return;
        act(t, 'admin_branch_delete', { p_id: t.getAttribute('data-del') }, 'اتحذف');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  function branchForm(rests) {
    var w = document.createElement('div'); w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>فرع جديد</h3>' +
      '<label>المطعم</label><select id="b-rest">' + rests.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select>' +
      '<label>اسم الفرع</label><input id="b-name" placeholder="فرع شارع الجمهورية">' +
      '<label>المنطقة</label><input id="b-area">' +
      '<label>الموبايل</label><input id="b-phone" inputmode="tel">' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-no>إلغاء</button><button class="btn" data-yes>إضافة</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () {
      var btn = this;
      var payload = { restaurant_id: w.querySelector('#b-rest').value, name: w.querySelector('#b-name').value.trim(), area: w.querySelector('#b-area').value.trim(), phone: w.querySelector('#b-phone').value.trim() };
      if (!payload.name) return toast('اكتب اسم الفرع', 'bad');
      confirmBox('إضافة فرع', 'هيتضاف فرع "' + payload.name + '" للمطعم المختار.', function () {
        btn.disabled = true;
        SB.rpc('admin_branch_save', { p: payload })
          .then(function () { w.remove(); toast('اتضاف', 'ok'); render(true); })
          .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
      });
    };
  }

  /* ---------------- المناديب ---------------- */
  function renderRiders() {
    setTitle('المناديب', 'كل المناديب وحسابهم');
    Promise.all([SB.rpc('admin_riders'), SB.rpc('admin_restaurants')]).then(function (res) {
      var rows = res[0] || [], rests = res[1] || [];
      q('#view').innerHTML = '<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:10px">' +
        '<h2 style="margin:0">المناديب</h2><button class="btn sm" id="addRd">إضافة مندوب</button></div>' +
        (rows.length ? '<table><thead><tr><th>المندوب</th><th>المطعم</th><th>الموبايل</th><th>الطلبات</th><th>حساب الطلب</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          rows.map(function (d) {
            return '<tr><td><b>' + esc(d.name) + '</b></td><td>' + esc(d.restaurant || '-') + '</td><td>' + esc(d.phone || '-') + '</td>' +
              '<td>' + num(d.deliveries) + '</td><td>' + money(d.per_order) + '</td>' +
              '<td>' + (d.status === 'active' ? '<span class="pill ok">شغال</span>' : '<span class="pill bad">موقوف</span>') + '</td>' +
              '<td><div class="row"><button class="btn sm ghost" data-rd="' + esc(d.id) + '">تعديل</button>' +
              '<button class="btn sm ' + (d.status === 'active' ? 'danger' : 'ok') + '" data-toggle="' + esc(d.id) + '" data-st="' + esc(d.status) + '">' + (d.status === 'active' ? 'إيقاف' : 'تشغيل') + '</button></div></td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">مفيش مناديب</div>') + '</div>';
      var byId = {}; rows.forEach(function (d) { byId[d.id] = d; });
      q('#addRd').onclick = function () { riderForm(rests, null); };
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-rd')) riderForm(rests, byId[t.getAttribute('data-rd')]);
        if (t.hasAttribute('data-toggle')) {
          var on = t.getAttribute('data-st') === 'active';
          act(t, 'admin_rider_save', { p: { id: t.getAttribute('data-toggle'), status: on ? 'suspended' : 'active' } }, on ? 'اتوقف' : 'اتشغّل');
        }
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  function riderForm(rests, d) {
    var w = document.createElement('div'); w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>' + (d ? 'تعديل مندوب' : 'مندوب جديد') + '</h3>' +
      (d ? '' : '<label>المطعم</label><select id="r-rest">' + rests.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select>') +
      '<label>الاسم</label><input id="r-name" value="' + esc(d ? d.name : '') + '">' +
      '<label>الموبايل</label><input id="r-phone" inputmode="tel" value="' + esc(d ? d.phone : '') + '">' +
      '<label>حساب المندوب للطلب (ج.م)</label><input id="r-fee" type="number" value="' + Number(d ? d.per_order : 5) + '">' +
      '<label>الحالة</label><select id="r-st"><option value="active"' + (d && d.status === 'active' ? ' selected' : '') + '>شغال</option><option value="suspended"' + (d && d.status === 'suspended' ? ' selected' : '') + '>موقوف</option></select>' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-no>إلغاء</button><button class="btn" data-yes>حفظ</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () {
      var btn = this; btn.disabled = true;
      var p = { name: w.querySelector('#r-name').value.trim(), phone: w.querySelector('#r-phone').value.trim(), per_order: w.querySelector('#r-fee').value, status: w.querySelector('#r-st').value };
      if (d) p.id = d.id; else p.restaurant_id = w.querySelector('#r-rest').value;
      SB.rpc('admin_rider_save', { p: p }).then(function () { w.remove(); toast('اتحفظ', 'ok'); render(true); })
        .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
    };
  }

  /* ---------------- العمولات ---------------- */
  function renderCommissions() {
    setTitle('العمولات', 'عمولة المنصة من كل مطعم');
    SB.rpc('admin_commissions').then(function (rows) {
      rows = rows || [];
      var total = rows.reduce(function (s, r) { return s + Number(r.due || 0); }, 0);
      var month = rows.reduce(function (s, r) { return s + Number(r.sales_month || 0) * Number(r.rate || 0) / 100; }, 0);
      q('#view').innerHTML = '<div class="cards">' +
          kpi('عمولة مستحقة (إجمالي)', money(total), '') +
          kpi('عمولة الشهر', money(month), '') +
        '</div>' +
        '<div class="panel"><table><thead><tr><th>المطعم</th><th>النسبة</th><th>مبيعات الشهر</th><th>إجمالي المبيعات</th><th>العمولة</th><th></th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + num(r.rate) + '%</td><td>' + money(r.sales_month) + '</td>' +
            '<td>' + money(r.sales) + '</td><td><b>' + money(r.due) + '</b></td>' +
            '<td><button class="btn sm ghost" data-com="' + esc(r.id) + '" data-rate="' + Number(r.rate) + '" data-n="' + esc(r.name) + '">تغيير النسبة</button></td></tr>';
        }).join('') + '</tbody></table>' + (rows.length ? '' : '<div class="empty">مفيش بيانات</div>') + '</div>';
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('[data-com]'); if (!t) return;
        var rate = prompt('نسبة عمولة المنصة من ' + t.getAttribute('data-n') + ' (0 - 50)%', t.getAttribute('data-rate'));
        if (rate === null) return;
        act(t, 'admin_set_commission', { p_id: t.getAttribute('data-com'), p_rate: Number(rate) }, 'اتغيرت النسبة');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- المحافظات ---------------- */
  function renderGovs() {
    setTitle('المحافظات', 'اللي مفتوح بيظهر للعملاء والمطاعم');
    SB.rpc('admin_governorates').then(function (rows) {
      rows = rows || [];
      q('#view').innerHTML = '<div class="panel"><div class="row" style="margin-bottom:10px;gap:8px">' +
        '<input id="govNew" placeholder="اسم محافظة جديدة" style="max-width:240px"><button class="btn sm" id="govAdd">إضافة</button></div>' +
        (rows.length ? '<table><thead><tr><th>المحافظة</th><th>مطاعم</th><th>عملاء</th><th>طلبات النهاردة</th><th>مبيعات</th><th>الحالة</th></tr></thead><tbody>' +
          rows.map(function (g) {
            return '<tr><td><b>' + esc(g.name) + '</b></td><td>' + num(g.restaurants) + '</td><td>' + num(g.customers) + '</td>' +
              '<td>' + num(g.orders_today) + '</td><td>' + money(g.sales_total) + '</td>' +
              '<td><button class="btn sm ' + (g.is_on ? 'ghost' : 'ok') + '" data-g="' + esc(g.id) + '" data-on="' + (g.is_on ? '1' : '0') + '">' + (g.is_on ? 'مفتوحة' : 'مقفولة') + '</button></td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">مفيش محافظات</div>') + '</div>';
      q('#govAdd').onclick = function () {
        var v = q('#govNew').value.trim(); if (v.length < 2) return toast('اكتب اسم المحافظة', 'bad');
        act(this, 'admin_governorate_add', { p_name: v }, 'اتضافت');
      };
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('[data-g]'); if (!t) return;
        act(t, 'admin_governorate_toggle', { p_id: t.getAttribute('data-g'), p_on: t.getAttribute('data-on') !== '1' }, 'اتغيرت');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- طلبات الانضمام ---------------- */
  function renderRequests() {
    setTitle('طلبات الانضمام', 'مطاعم مستنية الموافقة');
    SB.rpc('admin_restaurant_requests').then(function (rows) {
      rows = rows || [];
      q('#view').innerHTML = '<div class="panel">' +
        (rows.length ? rows.map(function (r) {
          return '<div style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="row" style="justify-content:space-between">' +
            '<div><b>' + esc(r.name) + '</b><div class="tiny muted">' + esc(r.owner || '') + ' · ' + esc(r.owner_phone || r.phone || '') + ' · ' + esc(r.city || '') + ' · ' + esc(when(r.created_at)) + '</div></div>' +
            '<div class="row"><button class="btn sm ok" data-ok="' + esc(r.id) + '">موافقة</button>' +
            '<button class="btn sm danger" data-no="' + esc(r.id) + '">رفض</button></div></div></div>';
        }).join('') : '<div class="empty">مفيش طلبات جديدة</div>') + '</div>';
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-ok')) {
          var rid = t.getAttribute('data-ok');
          t.disabled = true;
          SB.rpc('admin_restaurant_decide', { p_id: rid, p_ok: true })
            .then(function () { return approveRestaurant(t, rid); })
            .catch(function (e) { t.disabled = false; toast(fail(e), 'bad'); });
          return;
        }
        if (t.hasAttribute('data-no')) act(t, 'admin_restaurant_decide', { p_id: t.getAttribute('data-no'), p_ok: false }, 'اترفض');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- العملاء ---------------- */
  function renderCustomers() {
    setTitle('العملاء', 'بحث بالرقم أو الاسم، ولينك استرجاع كلمة السر');
    q('#view').innerHTML = '<div class="panel"><div class="row" style="gap:8px;margin-bottom:12px">' +
      '<input id="cSearch" placeholder="رقم موبايل أو اسم" style="max-width:280px"><button class="btn sm" id="cGo">بحث</button></div>' +
      '<div id="cList"><div class="empty">اكتب رقم أو اسم وابدأ البحث</div></div></div>';
    q('#cGo').onclick = function () { loadCustomers(q('#cSearch').value.trim()); };
    q('#cSearch').addEventListener('keydown', function (e) { if (e.key === 'Enter') loadCustomers(this.value.trim()); });
  }
  function loadCustomers(term) {
    var digits = String(term || '').replace(/[^0-9]/g, '');
    var alt = (digits && digits.length >= 6) ? normPhone(digits) : '';
    var req = SB.rpc('admin_customers', { p_search: term || null });
    if (alt && alt !== digits) {
      // الرقم ممكن يكون متخزن بصيغة 20… أو 0…، فبندوّر بالاتنين
      req = req.then(function (rows) {
        if (Array.isArray(rows) && rows.length) return rows;
        return SB.rpc('admin_customers', { p_search: alt }).then(function (r2) { return r2 || []; });
      });
    }
    req.then(function (rows) {
      rows = rows || [];
      var box = q('#cList');
      if (!rows.length) { box.innerHTML = '<div class="empty">مفيش نتائج</div>'; return; }
      box.innerHTML = '<table><thead><tr><th>العميل</th><th>الموبايل</th><th>المحافظة</th><th>طلبات</th><th>إجمالي</th><th>من</th><th></th></tr></thead><tbody>' +
        rows.map(function (c) {
          return '<tr><td><b>' + esc(c.name || '-') + '</b><div class="tiny muted">' + esc(c.address || '') + '</div></td>' +
            '<td>' + esc(c.phone || '-') + '</td><td>' + esc(c.governorate || '-') + '</td><td>' + num(c.orders) + '</td>' +
            '<td>' + money(c.orders_total) + '</td><td class="tiny muted">' + esc(when(c.created_at)) + '</td>' +
            '<td><div class="row"><button class="btn sm ghost" data-link="' + esc(c.phone || '') + '">لينك استرجاع</button>' +
            '<button class="btn sm ghost" data-ced="' + esc(c.id) + '">تعديل</button>' +
            '<button class="btn sm danger" data-cdel="' + esc(c.id) + '">حذف</button></div></td></tr>';
        }).join('') + '</tbody></table>';
      var byId = {}; rows.forEach(function (c) { byId[c.id] = c; });
      box.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-link')) makeLink(t.getAttribute('data-link'));
        if (t.hasAttribute('data-ced')) customerForm(byId[t.getAttribute('data-ced')]);
        if (t.hasAttribute('data-cdel')) act(t, 'admin_customer_delete', { p_id: t.getAttribute('data-cdel') }, 'اتحذف');
      });
    }).catch(function (e) { q('#cList').innerHTML = '<div class="empty">' + esc(fail(e)) + '</div>'; });
  }
  function customerForm(c) {
    if (!c) return;
    var w = document.createElement('div'); w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>بيانات العميل</h3>' +
      '<label>الاسم</label><input id="c-name" value="' + esc(c.name || '') + '">' +
      '<label>الموبايل</label><input id="c-phone" value="' + esc(c.phone || '') + '">' +
      '<label>المحافظة</label><input id="c-gov" value="' + esc(c.governorate || '') + '">' +
      '<label>العنوان</label><input id="c-addr" value="' + esc(c.address || '') + '">' +
      '<label>نقاط لمّة</label><input id="c-points" type="number" value="' + Number(c.points || 0) + '">' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-no>إلغاء</button><button class="btn" data-yes>حفظ</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () {
      var btn = this; btn.disabled = true;
      SB.rpc('admin_customer_save', { p: { id: c.id, name: w.querySelector('#c-name').value.trim(), phone: w.querySelector('#c-phone').value.trim(),
        governorate: w.querySelector('#c-gov').value.trim(), address: w.querySelector('#c-addr').value.trim(), points: w.querySelector('#c-points').value } })
        .then(function () { w.remove(); toast('اتحفظ', 'ok'); loadCustomers(q('#cSearch').value.trim()); })
        .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
    };
  }

  /* الرقم بالشكل اللي بيتخزن بيه: 01xxxxxxxxx → 201xxxxxxxxx */
  function normPhone(v) {
    var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    else if (d.length === 10 && d.charAt(0) === '1') d = '20' + d;
    return d;
  }

  function makeLink(phone) {
    var num = normPhone(phone);
    if (!num || num.length < 10) return toast('العميل ده مش مسجل برقم', 'bad');
    SB.rpc('admin_create_reset_link', { p_phone: num }).then(function (res) {
      var d = res && res.token ? res : (Array.isArray(res) ? res[0] : res);
      if (!d || !d.token) throw new Error('مفيش لينك');
      var link = 'https://la-mma.pages.dev/#/reset/' + d.token;
      var note = d.kind === 'social'
        ? 'الحساب ده بيدخل بجوجل أو فيسبوك. اللينك ده بيديله كلمة سر يدخل بيها برقم موبايله من بعد كده.'
        : 'مرة واحدة، وصالح ٢٤ ساعة.';
      var w = document.createElement('div'); w.className = 'modal';
      w.innerHTML = '<div class="box"><h3>لينك استرجاع</h3><p class="small muted" style="margin:0 0 10px">' + esc(note) + '</p>' +
        '<input id="lk" value="' + esc(link) + '" readonly>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-no>إغلاق</button><button class="btn" data-copy>انسخ</button></div></div>';
      document.body.appendChild(w);
      w.querySelector('[data-no]').onclick = function () { w.remove(); };
      w.querySelector('[data-copy]').onclick = function () {
        var inp = w.querySelector('#lk'); inp.select();
        try { navigator.clipboard.writeText(inp.value); } catch (e) {}
        toast('اتنسخ', 'ok');
      };
    }).catch(function (e) {
      var m = String((e && e.message) || '');
      if (/مفيش حساب/.test(m)) return toast('مفيش حساب بالرقم ده', 'bad');
      if (/جوجل|فيسبوك/.test(m)) return toast('الحساب ده بيدخل بجوجل أو فيسبوك، مفيش كلمة سر تتغير', 'bad');
      toast(fail(e), 'bad');
    });
  }


  /* ---------------- الموظفين والفروع ---------------- */
  function renderStaff() {
    setTitle('الموظفين', 'كل موظف على فرعه، أو على كل الفروع');
    Promise.all([SB.rpc('admin_staff'), SB.rpc('admin_restaurants'), SB.rpc('admin_branches')]).then(function (res) {
      var rows = res[0] || [], rests = res[1] || [], brs = res[2] || [];
      q('#view').innerHTML = '<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:10px">' +
        '<h2 style="margin:0">الموظفين</h2><button class="btn sm" id="addSt">إضافة موظف</button></div>' +
        (rows.length ? '<table><thead><tr><th>الموظف</th><th>المطعم</th><th>الوظيفة</th><th>الفرع</th><th>الكود</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          rows.map(function (x) {
            return '<tr><td><b>' + esc(x.name) + '</b><div class="tiny muted">' + esc(x.phone || '') + '</div></td>' +
              '<td>' + esc(x.restaurant || '-') + '</td><td>' + esc(x.role || '-') + '</td>' +
              '<td><select data-br="' + esc(x.id) + '" style="padding:5px 8px;border-radius:8px">' +
                '<option value=""' + (x.all_branches ? ' selected' : '') + '>كل الفروع</option>' +
                brs.filter(function (b) { return b.restaurant_id === x.restaurant_id; }).map(function (b) {
                  return '<option value="' + esc(b.id) + '"' + (x.branch_id === b.id ? ' selected' : '') + '>' + esc(b.name) + '</option>';
                }).join('') + '</select></td>' +
              '<td>' + esc(x.code || '-') + '</td>' +
              '<td>' + (x.is_active ? '<span class="pill ok">شغال</span>' : '<span class="pill bad">موقوف</span>') + '</td>' +
              '<td><div class="row"><button class="btn sm ghost" data-ed="' + esc(x.id) + '">تعديل</button>' +
              '<button class="btn sm ' + (x.is_active ? 'danger' : 'ok') + '" data-tg="' + esc(x.id) + '" data-a="' + (x.is_active ? '1' : '0') + '">' + (x.is_active ? 'إيقاف' : 'تشغيل') + '</button>' +
              '<button class="btn sm danger" data-dl="' + esc(x.id) + '">حذف</button></div></td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">مفيش موظفين</div>') + '</div>';
      var byId = {}; rows.forEach(function (x) { byId[x.id] = x; });
      q('#addSt').onclick = function () { staffForm(rests, brs, null); };
      q('#view').addEventListener('change', function (e) {
        var sel = e.target.closest('[data-br]'); if (!sel) return;
        var x = byId[sel.getAttribute('data-br')];
        SB.rpc('admin_staff_save', { p: { id: x.id, name: x.name, branch_id: sel.value || null } })
          .then(function () { toast('اتنقل', 'ok'); render(true); })
          .catch(function (er) { toast(fail(er), 'bad'); });
      });
      q('#view').addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.hasAttribute('data-ed')) staffForm(rests, brs, byId[t.getAttribute('data-ed')]);
        if (t.hasAttribute('data-tg')) {
          var x = byId[t.getAttribute('data-tg')];
          act(t, 'admin_staff_save', { p: { id: x.id, name: x.name, is_active: t.getAttribute('data-a') !== '1' } }, 'اتغيّر');
        }
        if (t.hasAttribute('data-dl')) act(t, 'admin_staff_delete', { p_id: t.getAttribute('data-dl') }, 'اتحذف');
      });
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  function staffForm(rests, brs, x) {
    var w = document.createElement('div'); w.className = 'modal';
    w.innerHTML = '<div class="box"><h3>' + (x ? 'تعديل موظف' : 'موظف جديد') + '</h3>' +
      (x ? '' : '<label>المطعم</label><select id="s-rest">' + rests.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select>') +
      '<label>الاسم</label><input id="s-name" value="' + esc(x ? x.name : '') + '">' +
      '<label>الوظيفة</label><input id="s-role" value="' + esc(x ? x.role : 'كاشير') + '">' +
      '<label>الموبايل</label><input id="s-phone" value="' + esc(x ? x.phone : '') + '">' +
      '<label>الفرع</label><select id="s-branch"><option value="">كل الفروع</option>' +
        brs.map(function (b) { return '<option value="' + esc(b.id) + '"' + (x && x.branch_id === b.id ? ' selected' : '') + '>' + esc(b.restaurant + ' — ' + b.name) + '</option>'; }).join('') +
      '</select>' +
      '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-no>إلغاء</button><button class="btn" data-yes>حفظ</button></div></div>';
    document.body.appendChild(w);
    w.querySelector('[data-no]').onclick = function () { w.remove(); };
    w.querySelector('[data-yes]').onclick = function () {
      var btn = this; btn.disabled = true;
      var p = { name: w.querySelector('#s-name').value.trim(), role: w.querySelector('#s-role').value.trim(), phone: w.querySelector('#s-phone').value.trim(), branch_id: w.querySelector('#s-branch').value || null };
      if (x) p.id = x.id; else p.restaurant_id = w.querySelector('#s-rest').value;
      SB.rpc('admin_staff_save', { p: p }).then(function () { w.remove(); toast('اتحفظ', 'ok'); render(true); })
        .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
    };
  }

  /* ---------------- المنيو ---------------- */
  function menuForm(r) {
    if (!r) return;
    SB.rpc('admin_menu', { p_restaurant: r.id }).then(function (rows) {
      rows = rows || [];
      var w = document.createElement('div'); w.className = 'modal';
      w.innerHTML = '<div class="box"><h3>منيو ' + esc(r.name) + '</h3>' +
        '<div class="row" style="gap:6px;margin-bottom:10px"><input id="mn-name" placeholder="اسم الصنف" style="flex:1;min-width:120px">' +
        '<input id="mn-price" type="number" placeholder="السعر" style="width:90px"><button class="btn sm" id="mn-add">إضافة</button></div>' +
        '<div id="mn-list">' + (rows.length ? rows.map(function (m) {
          return '<div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)">' +
            '<div><b>' + esc(m.name) + '</b> <span class="tiny muted">' + esc(m.category || '') + '</span></div>' +
            '<div class="row"><span>' + money(m.price) + '</span><button class="btn sm danger" data-mdel="' + esc(m.id) + '">حذف</button></div></div>';
        }).join('') : '<div class="empty">المنيو فاضي</div>') + '</div>' +
        '<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-no>إغلاق</button></div></div>';
      document.body.appendChild(w);
      w.querySelector('[data-no]').onclick = function () { w.remove(); };
      w.querySelector('#mn-add').onclick = function () {
        var nm = w.querySelector('#mn-name').value.trim(); if (!nm) return toast('اكتب اسم الصنف', 'bad');
        SB.rpc('admin_menu_save', { p: { restaurant_id: r.id, name: nm, price: w.querySelector('#mn-price').value || 0 } })
          .then(function () { w.remove(); toast('اتضاف', 'ok'); menuForm(r); })
          .catch(function (e) { toast(fail(e), 'bad'); });
      };
      w.addEventListener('click', function (e) {
        var t = e.target.closest('[data-mdel]'); if (!t) return;
        SB.rpc('admin_menu_delete', { p_id: t.getAttribute('data-mdel') })
          .then(function () { w.remove(); toast('اتحذف', 'ok'); menuForm(r); })
          .catch(function (er) { toast(fail(er), 'bad'); });
      });
    }).catch(function (e) { toast(fail(e), 'bad'); });
  }

  /* ---------------- السجل ---------------- */
  function renderAudit() {
    setTitle('السجل', 'آخر التغييرات اللي اتعملت من إدارة المنصة');
    SB.rpc('admin_audit_list', { p_limit: 100 }).then(function (rows) {
      rows = rows || [];
      q('#view').innerHTML = '<div class="panel">' + (rows.length ? '<table><thead><tr><th>الوقت</th><th>الإجراء</th><th>النوع</th><th>المعرّف</th></tr></thead><tbody>' +
        rows.map(function (a) {
          return '<tr><td class="tiny muted">' + esc(when(a.at)) + '</td><td>' + esc(a.action) + '</td><td>' + esc(a.entity || '-') + '</td><td class="tiny muted">' + esc(a.entity_id || '-') + '</td></tr>';
        }).join('') + '</tbody></table>' : '<div class="empty">مفيش تغييرات مسجلة</div>') + '</div>';
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- الإعدادات ---------------- */
  function renderSettings() {
    setTitle('الإعدادات', 'إعدادات المنصة العامة');
    SB.rpc('admin_settings_get').then(function (s) {
      s = s || {};
      q('#view').innerHTML = '<div class="panel" style="max-width:560px">' +
        '<label>اسم المنصة</label><input id="s-name" value="' + esc(s.platform_name || 'لمّة') + '">' +
        '<label>رقم دعم واتساب</label><input id="s-wa" value="' + esc(s.support_whatsapp || '') + '" inputmode="tel">' +
        '<label>العمولة الافتراضية للمطاعم الجديدة %</label><input id="s-com" type="number" value="' + esc(s.default_commission || '8') + '">' +
        '<button class="btn" id="sSave" style="margin-top:14px">حفظ الإعدادات</button>' +
        '<p class="tiny muted" style="margin-top:12px">كلمة سر الصفحة بتتغير من مكان تاني، ومحدش غيرك يقدر يغيّرها.</p></div>';
      q('#sSave').onclick = function () {
        var btn = this; btn.disabled = true;
        SB.rpc('admin_settings_save', { p: { platform_name: q('#s-name').value.trim(), support_whatsapp: q('#s-wa').value.trim(), default_commission: q('#s-com').value } })
          .then(function () { btn.disabled = false; toast('اتحفظ', 'ok'); })
          .catch(function (e) { btn.disabled = false; toast(fail(e), 'bad'); });
      };
    }).catch(function (e) { q('#view').innerHTML = '<div class="panel"><div class="empty">' + esc(fail(e)) + '</div></div>'; });
  }

  /* ---------------- بدء ---------------- */
  if (SB.oauthFinish) { try { SB.oauthFinish(); } catch (e) {} }
  route();
})();
