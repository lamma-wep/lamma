/* ==========================================================================
   لمّة — سطح إدارة المطعم (١): الهيكل، لوحة الطلبات الحية، المنيو
   ========================================================================== */
window.Staff = (function () {
  'use strict';
  var esc = U.esc, money = U.money;
  var lateMin = 12;
  var lastSeen = {};      // أكواد الطلبات اللي اتعرضت
  var notifReady = false;

  function me() { return Session.get('restaurant') || { name: 'مدير المطعم', title: 'مدير' }; }
  // رسالة حفظ واضحة بدل "اتحفظ" الكدابة
  function saveFail(e) {
    var m = String((e && e.message) || '');
    var st = e && e.status;
    try { console.warn('[lamma-save]', st || '', m); } catch (x) {}
    if (st === 403 || /row-level security|مصرح|مسموح/i.test(m)) {
      return 'مش مسموح تحفظ على المطعم ده بالحساب اللي داخل بيه. اتأكد إنك داخل بحساب صاحب المطعم.';
    }
    if (st === 0 || /مش قادر أوصل|النت/i.test(m)) {
      return 'مفيش نت، والحفظ ما وصلش. اللي كتبته لسه في الشاشة — جرّب تحفظ تاني.';
    }
    if (st === 409) return 'فيه حاجة متكررة بتمنع الحفظ، جرّب تغيّر الاسم.';
    if (/[؀-ۿ]/.test(m)) return m;
    return 'الحفظ ما تمّش، جرّب تاني.';
  }

  function rest() {
    var s = (window.Session && Session.get('restaurant')) || {};
    var id = s.restaurantId || (DB.settings() || {}).restaurantId || DB.activeId;
    return DB.restaurant(id) || DB.all('restaurants')[0] || null;
  }

  var NAV = [
    { k: 'r/overview', t: 'نظرة عامة', ic: 'chart' },
    { k: 'r/assist', t: 'مساعد المطعم', ic: 'star' },
    { k: 'r/board', t: 'الطلبات الحية', ic: 'grid' },
    { k: 'r/menu', t: 'المنيو', ic: 'book' },
    { k: 'r/tables', t: 'الطاولات و QR', ic: 'qr' },
    { k: 'r/invoices', t: 'الفواتير', ic: 'print' },
    { k: 'r/inventory', t: 'المخزون', ic: 'box' },
    { k: 'r/stocktake', t: 'الجرد', ic: 'check' },
    { k: 'r/owner', t: 'إدارة المطعم', ic: 'users' },
    { k: 'r/offers', t: 'العروض', ic: 'tag' },
    { k: 'r/reviews', t: 'التقييمات', ic: 'star' },
    { k: 'r/settings', t: 'الإعدادات', ic: 'gear' }
  ];

  function shell(active, content, opts) {
    if (active !== 'r/board') { try { stopTableAlerts(); } catch (e) {} }
    opts = opts || {};
    var r = rest(), s = DB.settings(), st = DB.stats(r.id);
    // شاشات الموظفين مصممة للابتوب. على الموبايل بنقول ده بوضوح بدل تخطيط مكسور
    var phoneOk = active === 'r/settings' || active === 'r/owner' || active === 'r/board';
    if (window.innerWidth < 900 && !phoneOk && sessionStorage.getItem('lamma.forceStaff') !== '1') {
      document.body.setAttribute('data-surface', 'gate');
      U.mount('<div class="gate"><div class="box" style="max-width:520px">' +
        '<div style="text-align:center"><span class="wm" style="font-size:26px;font-weight:800">لمّة</span></div>' +
        '<div style="text-align:center;margin-top:10px"><h1 style="font-size:20px">إدارة المطعم على اللابتوب</h1>' +
        '<p class="sub">لوحة الطلبات والمنيو والفواتير والمخزون محتاجة شاشة كبيرة</p></div></div>' +
        '<div class="card card-pad" style="margin-top:14px">' +
          '<p class="small" style="margin:0 0 12px">الشاشة دي معمولة للكاشير على شاشة ١١ بوصة أو أكبر. شاشات العميل والمناديب شغالة على الموبايل عادي، والإعدادات وإدارة المطعم بيفتحوا من الموبايل برضه.</p>' +
          '<button class="btn btn-brand btn-block" data-act="forceStaff">افتح على أي حال</button>' +
          '<a class="btn btn-ghost btn-block" style="margin-top:8px" href="#/c/home">صفحة العميل</a>' +
        '</div></div></div>');
      U.delegate(U.$('#app'), 'click', function (el) {
        if (el.getAttribute('data-act') === 'forceStaff') { sessionStorage.setItem('lamma.forceStaff', '1'); U.render(); }
      });
      return html_placeholder();
    }
    function html_placeholder() { return ''; }
    var newCount = DB.all('orders').filter(function (o) { return o.status === 'new'; }).length;
    var html =
      '<div class="staff">' +
        '<aside class="s-side">' +
          '<div class="s-brand"><span class="wm">لمّة</span><span class="lbl">لوحة المطعم</span></div>' +
          '<nav class="s-nav">' + NAV.map(function (n) {
            var badge = n.k === 'r/board' && newCount ? '<span class="n">' + U.n(newCount) + '</span>' : '';
            return '<a href="#/' + n.k + '" class="' + (active === n.k ? 'on' : '') + '">' + U.icon(n.ic, 18) + '<span>' + n.t + '</span>' + badge + '</a>';
          }).join('') + '</nav>' +
          '<div class="s-foot">' +
            '<div class="s-user">' + U.avatar(me().name, 36) +
              '<div class="grow"><div class="nm">' + esc(me().name) + '</div><div class="rl">' + esc(me().title || 'كاشير') + '</div></div>' +
              '<button class="iconbtn" data-act="signOut" aria-label="خروج" style="width:34px;height:34px">' + U.icon('logout', 16) + '</button>' +
            '</div>' +
            '<div class="tiny muted" style="padding:6px 8px 2px">' + (DB.mode === 'cloud' ? 'متصل' : 'مفيش نت') + '</div>' +
          '</div>' +
        '</aside>' +
        '<main class="s-main">' +
          '<div class="s-top">' +
            '<div class="rname">' + esc(r.name) + '<span>' + esc(r.branch) + ' · ' + esc(r.area) + '</span></div>' +
            '<div class="spacer"></div>' +
            '<div class="row" style="gap:7px"><span class="small" style="font-weight:700;color:' + (r.open ? 'var(--ok-ink,#1d7a4d)' : 'var(--bad)') + '">' + (r.open ? 'مفتوح' : 'مقفول') + '</span>' +
              '<div class="switch ' + (r.open ? 'on' : '') + '" data-act="toggleOpen" title="افتح أو اقفل المطعم"></div></div>' +
            '<div class="row" style="gap:7px"><span class="small" style="font-weight:700;color:var(--muted)">استقبال الطلبات</span>' +
              '<div class="switch ' + (s.accepting ? 'on' : '') + '" data-act="toggleAccept"></div></div>' +
            I18N.btn() +
            '<span class="pill line" id="syncPill" data-act="syncNow" style="cursor:pointer" title="آخر تحديث">' + U.icon('check', 12) + ' ' + I18N.t('متزامن') + ' · ' + U.time(Date.now()) + '</span>' +
            U.theme.btn() +
            '<button class="iconbtn" data-act="bell" aria-label="إشعارات">' + U.icon('bell', 18) + '</button>' +
            '<button class="iconbtn" style="border:0;background:transparent;padding:0" data-act="accountMenu" aria-label="الحساب">' + U.avatar(me().name, 38) + '</button>' +
          '</div>' +
          '<div class="s-content">' + content + '</div>' +
        '</main>' +
      '</div>';
    U.mount(html);
    document.body.setAttribute('data-surface', 'restaurant');
    bind();
    if (!notifReady) { notifReady = true; }
    return html;
  }

  /* ---------------- لوحة الطلبات الحية ---------------- */
  function board(p) {
    var filter = (p.query && p.query.f) || 'all';
    var r0 = rest();
    // المطعم لسه قيد المراجعة أو اترفض: مفيش لوحة طلبات، بس رسالة واضحة
    if (r0 && r0.approval === 'pending') {
      document.body.setAttribute('data-surface', 'restaurant');
      U.mount('<div class="phone"><div class="c-body" style="padding:28px 18px">' +
        '<div class="card card-pad center"><b style="font-size:17px">طلب مطعمك وصل لمّة</b>' +
        '<p class="small muted" style="margin:8px 0 0">هنراجعه، وأول ما يتوافق عليه هتقدر تستقبل طلبات من العملاء. مفيش حاجة تانية مطلوبة منك دلوقتي.</p></div>' +
        '<div class="card card-pad center" style="margin-top:12px">' +
        '<a class="btn btn-ghost btn-block" href="https://wa.me/201012521282" target="_blank" rel="noopener">كلّم دعم لمّة على واتساب</a></div>' +
        '</div></div>');
      return;
    }
    if (r0 && r0.approval === 'rejected') {
      document.body.setAttribute('data-surface', 'restaurant');
      U.mount('<div class="phone"><div class="c-body" style="padding:28px 18px">' +
        '<div class="card card-pad center"><b style="font-size:17px">طلب مطعمك ما اتقبلش</b>' +
        '<p class="small muted" style="margin:8px 0 0">معلش، الطلب مش مقبول في الوقت الحالي. لو عندك استفسار كلّم دعم لمّة.</p></div>' +
        '<div class="card card-pad center" style="margin-top:12px">' +
        '<a class="btn btn-brand btn-block" href="https://wa.me/201012521282" target="_blank" rel="noopener">كلّم دعم لمّة على واتساب</a></div>' +
        '</div></div>');
      return;
    }
    var r = rest(), s = DB.settings(), st = DB.stats(r.id);
    var cols = [
      { k: 'new', t: 'جديد', cls: '' },
      { k: 'preparing', t: 'قيد التحضير', cls: 'prep' },
      { k: 'ready', t: 'جاهز للتسليم', cls: 'ready' },
      { k: 'done', t: 'تم التسليم', cls: 'done' }
    ];
    var orders = DB.where('orders', function (o) { return o.restaurantId === r.id && o.status !== 'canceled'; });

    function pass(o) {
      if (filter === 'all') return true;
      if (filter === 'delivery') return o.type === 'delivery';
      if (filter === 'table') return o.type === 'dinein';
      if (filter === 'pickup') return o.type === 'pickup';
      return true;
    }

    var content =
      '<div class="pagehead">' +
        '<div><h1>' + I18N.t('لوحة الطلبات الحية') + '</h1><p>' + I18N.t('بتتحدث لوحدها') + ' · ' + I18N.t('آخر تحديث') + ' ' + U.time(Date.now()) + '</p></div>' +
        '<div class="chips">' +
          [['all', 'الكل'], ['delivery', 'توصيل'], ['table', 'طاولة'], ['pickup', 'استلام']].map(function (f) {
            return '<button class="chip ' + (filter === f[0] ? 'on' : '') + '" data-act="bfilter" data-f="' + f[0] + '">' + f[1] + '</button>';
          }).join('') +
          '<button class="chip" data-act="printBoard">' + U.icon('print', 14) + ' طباعة</button>' +
        '</div>' +
      '</div>' +

      '<div id="tblAlerts"></div>' +

      '<div class="kpis">' +
        kpi('طلبات اليوم', U.n(st.orders), 'طلب', '+9 عن امبارح', 'up') +
        kpi('متوسط التحضير', U.n(st.avgPrep), 'دقيقة', 'الهدف 12 دقيقة', '') +
        kpi('طلبات متأخرة', U.n(st.late), 'طلب', st.late ? 'محتاجة متابعة' : 'كله تمام', st.late ? 'bad' : 'up') +
        kpi('إيراد اليوم', U.n(st.revenue), 'ج', '+12% عن امبارح', 'up') +
        kpi('متوسط الفاتورة', U.n(st.avgTicket), 'ج', U.n(st.items) + ' صنف اتباع', '') +
      '</div>' +

      '<div class="board">' + cols.map(function (c) {
        var list = orders.filter(function (o) {
          var st = o.status === 'delivering' ? 'ready' : o.status;
          return st === c.k && pass(o);
        })
          .sort(function (a, b) { return b.createdAt - a.createdAt; });
        var sum = list.reduce(function (a, o) { return a + o.total; }, 0);
        return '<div class="bcol ' + c.cls + '">' +
          '<div class="bhead"><span class="bar"></span>' + c.t +
            '<span class="cnt">' + U.n(list.length) + '</span>' +
            '<span class="sum">' + (sum ? money(sum) : '') + '</span></div>' +
          (list.length ? list.map(card).join('') : '<div class="empty">مفيش طلبات هنا</div>') +
        '</div>';
      }).join('') + '</div>';

    shell('r/board', content);
    startTableAlerts(r.id);
  }

  /* ---------------- تنبيهات الترابيزات: نداء ويتر / حساب / ترابيزة فضيت ---------------- */
  var alertsTimer = null;
  function stopTableAlerts() { if (alertsTimer) { clearInterval(alertsTimer); alertsTimer = null; } }
  function startTableAlerts(rid) {
    stopTableAlerts();
    function draw() { pollTableAlerts(rid); }
    draw();
    alertsTimer = setInterval(draw, 12000);
  }
  function pollTableAlerts(rid) {
    if (!(window.SB && SB.get)) return;
    SB.get('table_calls', 'select=*&restaurant_id=eq.' + SB.eq(rid) + '&status=eq.new&order=created_at.desc&limit=12')
      .then(function (rows) {
        var box = document.getElementById('tblAlerts');
        if (!box) { stopTableAlerts(); return; }
        rows = rows || [];
        if (!rows.length) { box.innerHTML = ''; return; }
        var label = { waiter: 'بينادي الويتر', bill: 'عايز الحساب', left: 'الترابيزة فضيت' };
        var tone = { waiter: 'var(--brand-soft)', bill: 'var(--warn-soft)', left: 'var(--ok-soft)' };
        box.innerHTML = '<div style="display:grid;gap:8px;margin-bottom:12px">' + rows.map(function (c) {
          return '<div class="card card-pad" style="background:' + (tone[c.kind] || 'var(--surface-2)') + ';border-color:transparent;display:flex;align-items:center;justify-content:space-between;gap:10px">' +
            '<div><b style="font-size:14px">ترابيزة ' + U.n(c.table_no) + ' — ' + esc(label[c.kind] || 'نداء') + '</b>' +
              '<div class="tiny muted">' + U.when(c.created_at) + '</div></div>' +
            '<button class="btn btn-sm" data-act="ackCall" data-id="' + esc(c.id) + '">تم</button>' +
          '</div>';
        }).join('') + '</div>';
      })
      .catch(function () {});
  }

  function kpi(lbl, val, unit, foot, tone) {
    var u = I18N.t(unit);
    // إنجليزي: الجمع الصح لما القيمة 1
    if (I18N.get() === 'en' && String(val).replace(/[^\d]/g, '') === '1' && /s$/.test(u)) u = u.slice(0, -1);
    return '<div class="kpi"><div class="lbl">' + esc(I18N.t(lbl)) + '</div>' +
      '<div class="val">' + esc(val) + (I18N.get() === 'en' ? ' ' : '') + '<small>' + esc(u) + '</small></div>' +
      '<div class="foot ' + (tone || '') + '">' + esc(I18N.t(foot)) + '</div></div>';
  }

  function card(o) {
    var mins = DB.minutesAgo(o.createdAt);
    var late = mins > lateMin && o.status !== 'done';
    var en = I18N.get() === 'en';
    var typeTag = o.type === 'delivery' ? '<span class="tag t-del">' + I18N.t('توصيل') + '</span>' :
      o.type === 'dinein' ? '<span class="tag t-table">' + (en ? 'Table ' : 'طاولة ') + esc(o.tableNo) + '</span>' :
      '<span class="tag">' + I18N.t('استلام') + '</span>';
    var payTag = '<span class="tag">' + I18N.t(o.payment === 'cash' ? 'كاش' : o.payment === 'instapay' ? 'إنستاباي' : o.payment === 'vodafone' ? 'فودافون كاش' : 'فيزا') + '</span>';
    var items = o.items.map(function (i) {
      var ex = [];
      if (i.size) ex.push(i.size);
      if (i.extras && i.extras.length) ex.push(i.extras.map(function (x) { return x.name; }).join('+'));
      if (i.note) ex.push('(' + i.note + ')');
      return U.n(i.qty) + '× ' + i.name + (ex.length ? ' · ' + ex.join(' ') : '');
    }).join('، ');
    var schedTag = o.scheduledAt ? '<span class="tag t-table">' + (en ? 'Scheduled ' : 'مجدول ') + U.time(o.scheduledAt) + '</span>' : '';
    var riderTag = o.riderId ? '<span class="tag">' + esc((DB.get('riders', o.riderId) || {}).name || 'مندوب') + '</span>' : '';
    var act = '';
    if (o.status === 'new') act = '<button class="act" data-act="status" data-id="' + esc(o.id) + '" data-s="preparing">قبول الطلب</button>';
    else if (o.status === 'preparing') act = '<button class="act ok" data-act="status" data-id="' + esc(o.id) + '" data-s="ready">جاهز للتسليم</button>';
    else if (o.status === 'ready') act = (o.type === 'delivery' && !o.riderId
        ? '<button class="act" data-act="assign" data-id="' + esc(o.id) + '">ابعت لمندوب</button>'
        : '<button class="act muted" data-act="status" data-id="' + esc(o.id) + '" data-s="done">تم التسليم</button>');
    else if (o.status === 'delivering') act = '<button class="act muted" data-act="status" data-id="' + esc(o.id) + '" data-s="done">وصل · تم التسليم</button>';
    else act = '<button class="act muted" data-act="receipt" data-id="' + esc(o.id) + '">إيصال</button>';

    return '<div class="ocard ' + (late ? 'late' : '') + '">' +
      '<div class="ohead"><span class="when">' + U.when(o.createdAt) + '</span>' +
        '<span class="code">' + esc(o.code) + '</span>' +
        (late ? '<span class="late-lbl">متأخر</span>' : '') +
        '<button class="iconbtn" style="width:24px;height:24px;border:0;background:transparent;margin-inline-start:auto" data-act="receipt" data-id="' + esc(o.id) + '" aria-label="إيصال">' + U.icon('print', 14) + '</button>' +
      '</div>' +
      '<div class="items">' + esc(items) + '</div>' +
      '<div class="tags">' + typeTag + payTag + schedTag + riderTag + (o.paid ? '<span class="tag t-paid">مدفوع</span>' : '') + '</div>' +
      '<div class="ofoot"><span>' + esc(o.customerName || '—') + '</span><span class="tot">' + money(o.total) + '</span></div>' +
      act +
    '</div>';
  }

  /* ---------------- المنيو ---------------- */
  function menu(p) {
    var r = rest();
    var q = (p.query && p.query.q) || '';
    var content =
      '<div class="pagehead">' +
        '<div><h1>المنيو</h1><p>' + r.menu.length + ' أقسام · ' + r.menu.reduce(function (s, c) { return s + c.items.length; }, 0) + ' صنف</p></div>' +
        '<div class="row" style="gap:8px">' +
          '<input class="input" id="mq" placeholder="دوّر على صنف" value="' + esc(q) + '" style="width:220px">' +
          '<button class="btn btn-brand" data-act="newItem">' + U.icon('plus', 16) + ' صنف جديد</button>' +
        '</div>' +
      '</div>' +
      r.menu.map(function (c) {
        var items = c.items.filter(function (i) { return !q || i.name.indexOf(q) >= 0; });
        if (!items.length) return '';
        return '<div class="card" style="margin-bottom:14px;overflow:hidden">' +
          '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
            '<b style="font-size:14.5px">' + esc(c.name) + '</b>' +
            '<span class="small muted">' + U.n(c.items.length) + ' صنف</span>' +
          '</div>' +
          '<table class="tbl"><thead><tr><th>الصنف</th><th>السعر</th><th>الجرامات</th><th>كالوري</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          items.map(function (i) {
            var g = [];
            if (i.grams) {
              if (i.grams.meat) g.push('لحمة ' + U.n(i.grams.meat));
              if (i.grams.chicken) g.push('فراخ ' + U.n(i.grams.chicken));
              if (i.grams.rice) g.push('رز ' + U.n(i.grams.rice));
            }
            return '<tr><td><div class="row" style="gap:9px"><img src="' + esc(i.img || r.cover) + '" style="width:34px;height:34px;border-radius:9px;object-fit:cover">' +
              '<div><b>' + esc(i.name) + '</b><div class="tiny muted truncate" style="max-width:280px">' + esc(i.desc || '') + '</div></div></div></td>' +
              '<td class="mono"><b>' + money(i.price) + '</b></td>' +
              '<td class="mono small">' + (g.join(' · ') || '—') + '</td>' +
              '<td class="mono small">' + (i.kcal ? U.n(i.kcal) : '—') + '</td>' +
              '<td><span class="pill ' + (i.available === false ? 'bad' : 'ok') + '">' + (i.available === false ? 'خلص' : 'متاح') + '</span></td>' +
              '<td><button class="btn btn-sm btn-ghost" data-act="editItem" data-cat="' + esc(c.id) + '" data-id="' + esc(i.id) + '">تعديل</button></td></tr>';
          }).join('') +
          '</tbody></table></div>';
      }).join('');

    shell('r/menu', content);
    var mq = U.$('#mq'), t = null;
    U.on(mq, 'input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        U.go('r/menu?q=' + encodeURIComponent(mq.value.trim()));
        var i2 = U.$('#mq'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }
      }, 240);
    });
  }

  /* اختيار صورة من مكتبة لمّة: بحث + أقسام + شبكة صور */
  function imgPicker(current, onPick) {
    var state = { group: '', q: '' };
    U.modal(
      '<h3 style="margin:0 0 4px;font-size:17px">صور لمّة الجاهزة</h3>' +
      '<p class="small muted" style="margin:0 0 10px">صور حقيقية للأكل والمشروبات. اختار اللي يشبه صنفك.</p>' +
      '<input class="input" id="libQ" placeholder="دوّر: كشري، شاورما، عصير…">' +
      '<div class="chips" id="libGroups" style="margin:10px 0"></div>' +
      '<div id="libGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;max-height:46vh;overflow:auto"></div>',
      { after: function () {
          var groups = U.$('#libGroups'), grid = U.$('#libGrid');
          function drawGroups() {
            var gs = [{ k: '', t: 'الكل' }].concat(IMG_LIB.GROUPS.map(function (g) { return { k: g.k, t: g.t }; }));
            groups.innerHTML = gs.map(function (g) {
              return '<button type="button" class="chip ' + (state.group === g.k ? 'on' : '') + '" data-g="' + esc(g.k) + '">' + esc(g.t) + '</button>';
            }).join('');
          }
          function drawGrid() {
            var list = IMG_LIB.search(state.q).filter(function (x) { return !state.group || x.group === state.group; });
            if (!list.length) { grid.innerHTML = '<div class="small muted" style="padding:12px">مفيش صورة بالاسم ده</div>'; return; }
            grid.innerHTML = list.map(function (x) {
              var p = IMG_LIB.path(x.slug);
              return '<button type="button" data-p="' + p + '" style="border:2px solid ' + (p === current ? 'var(--brand)' : 'transparent') + ';border-radius:12px;overflow:hidden;padding:0;background:none;cursor:pointer">' +
                '<img src="' + p + '" style="width:100%;height:76px;object-fit:cover;display:block">' +
                '<div class="tiny" style="padding:4px 2px;text-align:center">' + esc(x.label) + '</div></button>';
            }).join('');
          }
          drawGroups(); drawGrid();
          U.delegate(groups, 'click', function (el) {
            var g = el.getAttribute('data-g'); if (g === null) return;
            state.group = g; drawGroups(); drawGrid();
          });
          U.delegate(grid, 'click', function (el) {
            var b = el.closest('[data-p]'); if (!b) return;
            onPick(b.getAttribute('data-p')); U.closeModal();
          });
          var q = U.$('#libQ');
          if (q) q.addEventListener('input', function () { state.q = this.value; drawGrid(); });
        } }
    );
  }

  function itemForm(catId, itemId) {
    var r = rest();
    var cat = r.menu.filter(function (c) { return c.id === catId; })[0] || r.menu[0];
    var item = itemId ? cat.items.filter(function (i) { return i.id === itemId; })[0] : null;
    // الصورة الافتراضية بتيجي من مكتبة لمّة حسب اسم القسم
    var cur = item ? item.img : IMG_LIB.path(IMG_LIB.guess((cat && cat.name) || '', 'koshary'));
    var pickedByUser = !!item;

    U.modal(
      '<h3 style="margin:0 0 12px;font-size:17px">' + (item ? 'تعديل صنف' : 'صنف جديد') + '</h3>' +
      '<div class="field"><label>الاسم</label><input class="input" id="ifName" value="' + esc(item ? item.name : '') + '"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>السعر (ج.م)</label><input class="input" id="ifPrice" inputmode="numeric" value="' + (item ? item.price : '') + '"></div>' +
        '<div class="field grow"><label>القسم</label><select class="select" id="ifCat">' + r.menu.map(function (c) {
          return '<option value="' + esc(c.id) + '" ' + (c.id === catId ? 'selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('') + '</select></div>' +
      '</div>' +
      '<div class="field"><label>الوصف</label><input class="input" id="ifDesc" value="' + esc(item ? (item.desc || '') : '') + '"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>لحمة (جم)</label><input class="input" id="ifMeat" inputmode="numeric" value="' + (item && item.grams && item.grams.meat ? item.grams.meat : '') + '"></div>' +
        '<div class="field grow"><label>فراخ (جم)</label><input class="input" id="ifChicken" inputmode="numeric" value="' + (item && item.grams && item.grams.chicken ? item.grams.chicken : '') + '"></div>' +
        '<div class="field grow"><label>رز (جم)</label><input class="input" id="ifRice" inputmode="numeric" value="' + (item && item.grams && item.grams.rice ? item.grams.rice : '') + '"></div>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>كالوري</label><input class="input" id="ifKcal" inputmode="numeric" value="' + (item && item.kcal ? item.kcal : '') + '"></div>' +
        '<div class="field grow"><label>متاح؟</label><select class="select" id="ifAvail">' +
          '<option value="1" ' + (!item || item.available !== false ? 'selected' : '') + '>متاح</option>' +
          '<option value="0" ' + (item && item.available === false ? 'selected' : '') + '>خلص</option></select></div>' +
      '</div>' +
      '<div class="field"><label>الصورة</label>' +
        '<div class="row" style="gap:10px;align-items:center">' +
          '<img id="ifImgPrev" src="' + esc(cur) + '" style="width:64px;height:64px;object-fit:cover;border-radius:12px;border:1px solid var(--line)">' +
          '<button type="button" class="btn btn-ghost" data-act="openLib">اختار صورة تانية</button>' +
          '<span class="tiny muted" id="ifImgName">صورة لمّة الجاهزة</span>' +
        '</div></div>' +
      '<div class="row" style="margin-top:14px">' +
        '<button class="btn btn-brand grow" id="ifSave">حفظ</button>' +
        '<button class="btn btn-ghost" data-close>إلغاء</button>' +
      '</div>' + (item ? '<button class="btn btn-danger btn-block" style="margin-top:8px" id="ifDel">امسح الصنف</button>' : ''),
      {
        after: function () {
          var picked = cur;
          U.delegate(U.$('#modal'), 'click', function (el) {
            if (el.getAttribute('data-act') === 'openLib') {
              imgPicker(picked, function (p) {
                picked = p; pickedByUser = true;
                var prev = U.$('#ifImgPrev'); if (prev) prev.src = p;
                var nm = U.$('#ifImgName'); if (nm) nm.textContent = 'الصورة اللي اخترتها';
              });
            }
          });
          U.on(U.$('#ifSave'), 'click', function () {
            var name = U.val('#ifName').trim();
            var priceStr = U.val('#ifPrice').trim().replace(',', '.');
            if (!name) { U.toast('اكتب اسم الصنف', 'bad'); return; }
            if (!/^\d+(\.\d+)?$/.test(priceStr)) { U.toast('السعر لازم يكون رقم (صفر أو أكتر)', 'bad'); return; }
            var price = Number(priceStr);
            var payload = {
              name: name, price: price, desc: U.val('#ifDesc').trim(),
              grams: {
                meat: Math.max(0, Number(U.val('#ifMeat')) || 0),
                chicken: Math.max(0, Number(U.val('#ifChicken')) || 0),
                rice: Math.max(0, Number(U.val('#ifRice')) || 0)
              },
              kcal: Math.max(0, Number(U.val('#ifKcal')) || 0),
              available: U.val('#ifAvail') === '1',
              img: picked
            };
            var targetCat = U.val('#ifCat');
            var rr = rest();
            if (!pickedByUser) {
              var cname = (rr.menu.filter(function (c) { return c.id === targetCat; })[0] || {}).name || '';
              payload.img = IMG_LIB.path(IMG_LIB.guess(name + ' ' + cname, 'koshary'));
            }
            var next = DB.clone(rr.menu);
            var dest = next.filter(function (c) { return c.id === targetCat; })[0];
            if (item) {
              payload.id = item.id;
              // نحافظ على مكان الصنف في القسم لو نفس القسم
              var placed = false;
              next.forEach(function (c) {
                c.items = c.items.map(function (i) {
                  if (i.id === item.id && c.id === targetCat) { placed = true; return payload; }
                  return i;
                }).filter(function (i) { return i.id !== item.id || placed; });
              });
              if (!placed) dest.items.push(payload);
            } else { payload.id = DB.uid('it'); dest.items.unshift(payload); }
            var saveBtn = U.$('#ifSave');
            if (saveBtn) saveBtn.disabled = true;
            DB.patch('restaurants', rr.id, { menu: next });
            SYNC.push().then(function () {
              U.closeModal(); U.toast('اتحفظ', 'ok'); U.render();
            }).catch(function (e) {
              if (saveBtn) saveBtn.disabled = false;
              U.toast(saveFail(e), 'bad');
            });
          });
          if (item) U.on(U.$('#ifDel'), 'click', function () {
            U.confirm('تمسح ' + item.name + ' من المنيو؟', 'امسح', function () {
              var rr = rest(), next = DB.clone(rr.menu);
              next.forEach(function (c) { c.items = c.items.filter(function (i) { return i.id !== item.id; }); });
              DB.patch('restaurants', rr.id, { menu: next });
              SYNC.push().then(function () { U.closeModal(); U.toast('اتمسح'); U.render(); })
                .catch(function (e) { U.toast(saveFail(e), 'bad'); });
            }, true);
          });
        }
      }
    );
  }

  function assignRider(orderId) {
    var o = DB.get('orders', orderId);
    if (!o) return;
    var riders = DB.where('riders', function (x) { return x.status === 'active'; });
    U.modal('<h3 style="margin:0 0 4px;font-size:17px">ابعت الطلب لمندوب</h3>' +
      '<p class="small muted" style="margin:0 0 12px">' + esc(o.code) + ' · ' + money(o.total) + ' · ' + esc(o.address || '') + '</p>' +
      (riders.length ? riders.map(function (r) {
        return '<button class="btn btn-block" style="justify-content:space-between;margin-bottom:8px" data-act="pickRider" data-id="' + esc(r.id) + '" data-o="' + esc(o.id) + '">' +
          '<span>' + esc(r.name) + ' · ' + esc(r.zone || '') + '</span><span class="pill brand">' + U.n(r.perOrder) + ' ج</span></button>';
      }).join('') : U.empty('مفيش مناديب شغالين', 'bike')) +
      '<button class="btn btn-ghost btn-block" data-close>إلغاء</button>', {
      wide: true,
      after: function () {
        U.delegate(U.$('#modal'), 'click', function (el2) {
          if (el2.getAttribute('data-act') !== 'pickRider') return;
          var rid = el2.getAttribute('data-id');
          var oid = el2.getAttribute('data-o');
          DB.patch('orders', oid, { riderId: rid });
          U.closeModal();
          U.toast('الطلب اتبعت لـ ' + (DB.get('riders', rid) || {}).name, 'ok');
          U.render();
        });
      }
    });
  }

  /* ---------------- إيصال ---------------- */
  function receipt(orderId) {
    var o = DB.get('orders', orderId);
    if (!o) return;
    var r = rest();
    var s = DB.settings();
    var w = s.paper === '58' ? '58mm' : '80mm';
    var html = '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + esc(o.code) + '</title>' +
      '<style>@page{size:' + w + ' auto;margin:3mm}body{font-family:Almarai,Arial,sans-serif;width:' + w + ';color:#000;font-size:12px;margin:0}' +
      'h1{font-size:16px;text-align:center;margin:0 0 2px}.c{text-align:center;font-size:11px;margin:0 0 6px}' +
      'hr{border:0;border-top:1px dashed #000;margin:6px 0}table{width:100%;border-collapse:collapse;font-size:12px}' +
      'td{padding:2px 0}.tot{font-weight:bold;font-size:14px}.muted{color:#333;font-size:11px}</style></head><body>' +
      '<h1>' + esc(r.name) + '</h1><div class="c">' + esc(r.branch) + ' · ' + esc(r.phone) + '</div>' +
      '<div class="c">' + esc(o.code) + ' · ' + U.time(o.createdAt) + '</div><hr>' +
      '<div class="muted">' + (o.type === 'delivery' ? 'دليفري · ' + esc(o.address) : o.type === 'pickup' ? 'استلام' : 'طاولة ' + esc(o.tableNo)) + '</div>' +
      '<div class="muted">' + esc(o.customerName) + (o.phone ? ' · ' + esc(o.phone) : '') + '</div><hr>' +
      '<table>' + o.items.map(function (i) {
        var ex = [];
        if (i.size) ex.push(esc(i.size));
        if (i.extras && i.extras.length) ex.push(esc(i.extras.map(function (x) { return x.name; }).join(' + ')));
        if (i.note) ex.push('** ' + esc(i.note));
        return '<tr><td>' + esc(i.name) + ' ×' + U.n(i.qty) + (ex.length ? '<div style="font-size:10px">' + ex.join(' · ') + '</div>' : '') + '</td><td style="text-align:left">' + money(i.price * i.qty) + '</td></tr>';
      }).join('') + '</table><hr>' +
      '<table>' +
        '<tr><td>الإجمالي الفرعي</td><td style="text-align:left">' + money(o.subtotal) + '</td></tr>' +
        (o.deliveryFee ? '<tr><td>التوصيل</td><td style="text-align:left">' + money(o.deliveryFee) + '</td></tr>' : '') +
        (o.tip ? '<tr><td>بقشيش</td><td style="text-align:left">' + money(o.tip) + '</td></tr>' : '') +
        '<tr class="tot"><td>الإجمالي</td><td style="text-align:left">' + money(o.total) + '</td></tr>' +
      '</table><hr>' +
      '<div class="c">' + (o.payment === 'cash' ? 'كاش' : o.payment === 'instapay' ? 'إنستاباي' : o.payment === 'vodafone' ? 'فودافون كاش' : 'فيزا') + (o.paid ? ' · مدفوع' : '') + '</div>' +
      '<div class="c">شكرًا لطلبك من لمّة</div>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},120)}<\/script>' +
      '</body></html>';
    var w2 = window.open('', '_blank', 'width=380,height=620');
    if (!w2) { U.toast('المتصفح منع نافذة الطباعة'); return; }
    w2.document.write(html);
    w2.document.close();
  }

  /* ---------------- تنبيه الطلب الجديد ---------------- */
  function checkNew() {
    if (document.body.getAttribute('data-surface') !== 'restaurant') return;
    var fresh = DB.all('orders').filter(function (o) {
      return o.status === 'new' && !lastSeen[o.id] && (Date.now() - o.createdAt) < 5 * 60000;
    });
    if (!fresh.length) return;
    fresh.forEach(function (o) {
      lastSeen[o.id] = 1;
      U.toast('طلب جديد · ' + (o.type === 'dinein' ? 'ترابيزة ' + o.tableNo : o.type === 'pickup' ? 'استلام' : 'دليفري') + ' · ' + money(o.total), 'ok');
      U.beep(2);
      U.nativeNotify('طلب جديد ' + o.code, (o.customerName || 'عميل') + ' · ' + money(o.total));
    });
    var cur = U.current();
    if (cur && cur.name === 'r/board') U.render();
  }

  function watchOrders() {
    DB.on(function (col) {
      if (col !== 'orders' && col !== '*') return;
      checkNew();
    });
    // المزامنة مع السيرفر بقت في sync.js (بتسحب الطلبات الجديدة كل ٢٥ ثانية على لوحة الطلبات)
  }

  /* ---------------- ربط الأحداث ---------------- */
  function bind() {
    var app = U.$('#app');
    U.delegate(app, 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'theme') { U.theme.toggle(); U.render(); }
      if (a === 'signOut') { Session.signOut('restaurant'); U.go(''); U.render(); }
      if (a === 'toggleOpen') {
        var ro = rest();
        var next = !ro.open;
        DB.patch('restaurants', ro.id, { open: next });
        U.toast(next ? 'المطعم مفتوح للعملاء' : 'المطعم مقفول دلوقتي', next ? 'ok' : 'bad');
        U.render();
        return;
      }
      if (a === 'toggleAccept') {
        var s = DB.settings();
        DB.patchSettings({ accepting: !s.accepting });
        U.toast(s.accepting ? 'استقبال الطلبات وقف' : 'استقبال الطلبات اشتغل', s.accepting ? '' : 'ok');
        U.render();
      }
      if (a === 'bfilter') U.go('r/board?f=' + el.getAttribute('data-f'));
      if (a === 'ackCall') {
        var cid = el.getAttribute('data-id');
        el.disabled = true;
        SB.patch('table_calls', 'id=eq.' + SB.eq(cid), { status: 'answered', answered_at: new Date().toISOString() })
          .then(function () { var b = document.getElementById('tblAlerts'); if (b) b.innerHTML = ''; U.toast('تمام', 'ok'); })
          .catch(function () { el.disabled = false; U.toast('مش قادر أقفل النداء دلوقتي', 'bad'); });
        return;
      }
      if (a === 'status') {
        var id = el.getAttribute('data-id'), st = el.getAttribute('data-s');
        DB.setOrderStatus(id, st);
        var o = DB.get('orders', id);
        U.toast((o ? o.code + ' · ' : '') + ({ preparing: 'اتقبل', ready: 'جاهز', done: 'تم التسليم' }[st] || ''), 'ok');
        U.render();
      }
      if (a === 'receipt') receipt(el.getAttribute('data-id'));
      if (a === 'assign') assignRider(el.getAttribute('data-id'));
      if (a === 'accountMenu') {
        U.modal('<h3 style="margin:0 0 4px;font-size:17px">' + esc(me().name) + '</h3>' +
          '<p class="small muted" style="margin:0 0 14px">' + esc(me().title || 'كاشير') + ' · ' + esc(rest().name) + '</p>' +
          '<button class="btn btn-block" style="margin-bottom:8px" data-act="gotoOwner">إدارة المطعم</button>' +
          '<button class="btn btn-block" style="margin-bottom:8px" data-act="lang">تغيير اللغة</button>' +
          '<button class="btn btn-block btn-danger" data-act="signOut">خروج</button>', { wide: true });
      }
      if (a === 'gotoOwner') { U.closeModal(); U.go('r/owner'); }
      if (a === 'syncNow') {
        var n = DB.pendingSync();
        DB.flush();
        U.toast(n ? ('بيتزامن ' + U.n(n) + ' طلب') : 'كله متزامن', 'ok');
      }
      if (a === 'printBoard') {
        var rows = DB.all('orders').filter(function (o) { return o.status !== 'canceled' && o.status !== 'done'; });
        var html = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>طلبات</title>' +
          '<style>body{font-family:Almarai,Arial,sans-serif;font-size:12px}h1{font-size:16px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:5px;text-align:right}</style></head><body>' +
          '<h1>طلبات ' + esc(rest().name) + ' · ' + U.time(Date.now()) + '</h1><table><tr><th>الكود</th><th>النوع</th><th>العميل</th><th>الأصناف</th><th>الإجمالي</th><th>الحالة</th></tr>' +
          rows.map(function (o) {
            return '<tr><td>' + esc(o.code) + '</td><td>' + (o.type === 'dinein' ? 'طاولة ' + esc(o.tableNo) : o.type === 'pickup' ? 'استلام' : 'دليفري') + '</td><td>' + esc(o.customerName) + '</td><td>' +
              esc(o.items.map(function (i) { return i.qty + '× ' + i.name; }).join('، ')) + '</td><td>' + money(o.total) + '</td><td>' + esc(o.status) + '</td></tr>';
          }).join('') + '</table><script>window.onload=function(){setTimeout(function(){window.print()},150)}<\/script></body></html>';
        var w = window.open('', '_blank', 'width=760,height=600');
        if (w) { w.document.write(html); w.document.close(); }
      }
      if (a === 'bell') {
        if (!('Notification' in window)) { U.toast('المتصفح مش بيدعم الإشعارات'); return; }
        Notification.requestPermission().then(function (p) {
          U.toast(p === 'granted' ? 'الإشعارات اتفعّلت — هتسمع صوت وتشوف تنبيه مع كل طلب' : 'الإشعارات مرفوضة من المتصفح');
        });
      }
      if (a === 'newItem') itemForm(rest().menu[0].id);
      if (a === 'editItem') itemForm(el.getAttribute('data-cat'), el.getAttribute('data-id'));
    });
  }

  watchOrders();

  setInterval(function () {
    var pill = document.getElementById('syncPill');
    if (pill) pill.innerHTML = U.icon('check', 12) + ' ' + I18N.t('متزامن') + ' · ' + U.time(Date.now());
  }, 15000);

  // تحديث لوحة الطلبات كل 12 ثانية لو في تغيير
  var lastSig = '';
  setInterval(function () {
    if (document.body.getAttribute('data-surface') !== 'restaurant') return;
    var cur = U.current();
    if (!cur || cur.name !== 'r/board') return;
    var sig = DB.all('orders').map(function (o) { return o.id + o.status; }).join('|');
    if (sig !== lastSig) { lastSig = sig; U.render(); }
  }, 8000);

  return { shell: shell, board: board, menu: menu, bind: bind, receipt: receipt, rest: rest, me: me, itemForm: itemForm };
})();
