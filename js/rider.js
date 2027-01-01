/* ==========================================================================
   لمّة — سطح المناديب: الطلبات المتاحة، توصيلاتي، الحساب الأسبوعي
   ========================================================================== */
window.Rider = (function () {
  'use strict';
  var esc = U.esc, money = U.money;

  function me() {
    var s = Session.get('rider') || {};
    return DB.get('riders', s.riderId) || DB.all('riders')[0] || { name: 'مندوب', perOrder: 5, status: 'active' };
  }
  function mine() {
    var r = me();
    return DB.where('orders', function (o) { return o.riderId === r.id; });
  }
  function available() {
    return DB.where('orders', function (o) {
      return o.type === 'delivery' && !o.riderId && o.status === 'ready';
    }).sort(function (a, b) { return b.createdAt - a.createdAt; });
  }

  function tab(active) {
    var m = mine().filter(function (o) { return o.status !== 'done'; }).length;
    var tabs = [
      { k: 'd/home', ic: 'bike', t: 'المتاح', b: available().length },
      { k: 'd/mine', ic: 'orders', t: 'توصيلاتي', b: m },
      { k: 'd/account', ic: 'user', t: 'حسابي' }
    ];
    return '<nav class="tabbar"><div class="in" style="grid-template-columns:repeat(3,1fr)">' + tabs.map(function (x) {
      return '<a href="#/' + x.k + '" class="' + (active === x.k ? 'on' : '') + '">' + U.icon(x.ic, 22, active === x.k ? 2.1 : 1.8) +
        (x.b ? '<span class="b">' + U.n(x.b) + '</span>' : '') + '<span>' + x.t + '</span></a>';
    }).join('') + '</div></nav>';
  }

  function header(title, sub) {
    return '<header class="c-head" style="padding-bottom:16px"><div class="top">' +
      '<div class="wordmark">' + esc(title) + '</div><div class="spacer"></div>' +
      I18N.btn('on-brand') +
      U.theme.btn('on-brand') +
      '<button class="iconbtn on-brand" data-act="signOut" aria-label="خروج">' + U.icon('logout', 18) + '</button>' +
      '</div>' + (sub ? '<div class="loc" style="justify-content:flex-start;margin:4px 0 0">' + U.icon('bike', 15) + '<b>' + esc(sub) + '</b></div>' : '') +
      '</header>';
  }

  /* ---------------- المتاح ---------------- */
  function home() {
    var r = me();
    var suspended = r.status === 'suspended';
    var list = available();
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var doneToday = mine().filter(function (o) { return o.status === 'done' && o.doneAt >= today.getTime(); });

    U.mount('<div class="phone">' + header('المناديب', r.name + ' · ' + (r.zone || 'سوهاج')) +
      '<div class="c-body">' +
        (suspended ? '<div class="card card-pad" style="margin-top:12px;border-color:var(--danger);background:var(--danger-soft)">' +
          '<b style="color:var(--danger)">حسابك موقوف</b><p class="small" style="margin:4px 0 0">فيه مستحقات مش متسددة. سدّد الحساب الأسبوعي عشان ترجع تستقبل طلبات.</p></div>' : '') +
        '<div class="stat3" style="margin-top:12px">' +
          '<div class="st"><b>' + U.n(doneToday.length) + '</b><span>توصيلة النهاردة</span></div>' +
          '<div class="st"><b>' + money(doneToday.length * r.perOrder) + '</b><span>أرباح النهاردة</span></div>' +
          '<div class="st"><b>' + U.n(list.length) + '</b><span>طلب متاح</span></div>' +
        '</div>' +
        '<div class="sec-head"><h2 style="font-size:15px">طلبات متاحة للتوصيل</h2><span class="small muted">' + U.n(r.perOrder) + ' ج للطلب</span></div>' +
        (suspended ? U.empty('مش هتقدر تستقبل طلبات وانت موقوف', 'bike') :
          list.length ? list.map(function (o) { return avCard(o, r); }).join('') : U.empty('مفيش طلبات متاحة دلوقتي — هيتحدث لوحده', 'bike')) +
        '<div style="height:20px"></div>' +
      '</div>' + tab('d/home') + '</div>');
    document.body.setAttribute('data-surface', 'rider');
    bind();
  }

  function avCard(o, r) {
    var rest = DB.restaurant(o.restaurantId) || { name: 'مطعم' };
    return '<div class="rd-card">' +
      '<div class="top"><span class="pill brand">' + esc(o.code) + '</span>' + U.since(o.createdAt) +
        '<span class="fee">' + money(r.perOrder) + '</span></div>' +
      '<h4>' + esc(rest.name) + ' · ' + esc(rest.branch || '') + '</h4>' +
      '<div class="addr">' + U.icon('pin', 13) + ' ' + esc(o.address || 'العنوان مش مكتوب') + '</div>' +
      '<div class="addr" style="margin-top:3px">' + U.icon('phone', 13) + ' ' + esc(o.customerName) + ' · ' + esc(o.phone) + '</div>' +
      '<div class="acts"><button class="btn btn-brand" data-act="accept" data-id="' + esc(o.id) + '">استلم الطلب</button>' +
        '<a class="btn btn-ghost" href="tel:' + esc(o.phone) + '">اتصل</a></div>' +
    '</div>';
  }

  /* ---------------- توصيلاتي ---------------- */
  function minePage() {
    var r = me();
    var list = mine().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var active = list.filter(function (o) { return o.status !== 'done' && o.status !== 'canceled'; });

    U.mount('<div class="phone">' + header('توصيلاتي', U.n(active.length) + ' شغال دلوقتي') +
      '<div class="c-body">' +
        (active.length ? active.map(function (o) { return myCard(o); }).join('') : U.empty('مفيش توصيلات شغالة', 'orders')) +
        '<div class="sec-head"><h2 style="font-size:15px">خلصت</h2></div>' +
        (list.filter(function (o) { return o.status === 'done'; }).slice(0, 8).map(function (o) {
          var rest = DB.restaurant(o.restaurantId) || { name: 'مطعم' };
          return '<div class="card card-pad" style="margin-bottom:8px"><div class="row-between">' +
            '<div><b style="font-size:13.5px">' + esc(rest.name) + '</b><div class="tiny muted">' + esc(o.code) + ' · ' + U.since(o.doneAt || o.createdAt) + '</div></div>' +
            '<span class="pill ok">' + money(r.perOrder) + '</span></div></div>';
        }).join('') || U.empty('لسه مخلصتش توصيلات', 'check')) +
        '<div style="height:20px"></div>' +
      '</div>' + tab('d/mine') + '</div>');
    document.body.setAttribute('data-surface', 'rider');
    bind();
  }

  function myCard(o) {
    var rest = DB.restaurant(o.restaurantId) || { name: 'مطعم' };
    var next = o.status === 'ready' ? { s: 'delivering', t: 'استلمت من المطعم' } :
      o.status === 'delivering' ? { s: 'done', t: 'تم التسليم' } : { s: 'ready', t: 'مستني المطعم يجهز' };
    return '<div class="rd-card">' +
      '<div class="top"><span class="pill brand">' + esc(o.code) + '</span>' +
        '<span class="pill ' + (o.status === 'delivering' ? 'warn' : 'line') + '">' + (o.status === 'delivering' ? 'في الطريق' : 'جاهز للاستلام') + '</span>' +
        '<span class="fee">' + money(me().perOrder) + '</span></div>' +
      '<h4>' + esc(rest.name) + '</h4>' +
      '<div class="addr">' + U.icon('pin', 13) + ' ' + esc(o.address || '') + '</div>' +
      '<div class="addr" style="margin-top:3px">' + U.icon('phone', 13) + ' ' + esc(o.customerName) + ' · ' + esc(o.phone) + '</div>' +
      '<div class="addr" style="margin-top:3px">' + U.icon('wallet', 13) + ' ' + money(o.total) + ' · ' + (o.payment === 'cash' ? 'كاش' : 'مدفوع') + '</div>' +
      '<div class="acts">' +
        (o.status === 'ready' || o.status === 'delivering'
          ? '<button class="btn btn-brand" data-act="rstatus" data-id="' + esc(o.id) + '" data-s="' + next.s + '">' + next.t + '</button>'
          : '<button class="btn btn-ghost" disabled>' + next.t + '</button>') +
        '<a class="btn btn-ghost" href="tel:' + esc(o.phone) + '">اتصل</a>' +
      '</div></div>';
  }

  /* ---------------- الحساب ---------------- */
  function account() {
    var r = me();
    var done = mine().filter(function (o) { return o.status === 'done'; });
    var weekAgo = Date.now() - 7 * 86400000;
    var week = done.filter(function (o) { return (o.doneAt || 0) >= weekAgo; });
    var owed = week.length * r.perOrder;

    U.mount('<div class="phone">' + header('حسابي', r.name) +
      '<div class="c-body">' +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<div class="row" style="gap:12px">' + U.avatar(r.name, 50) +
            '<div class="grow"><b style="font-size:16px">' + esc(r.name) + '</b>' +
              '<div class="small muted">' + esc(r.phone) + ' · ' + esc(r.zone || 'سوهاج') + '</div></div>' +
            '<span class="pill ' + (r.status === 'suspended' ? 'bad' : 'ok') + '"><span class="dot"></span>' + (r.status === 'suspended' ? 'موقوف' : 'شغال') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="stat3" style="margin-top:12px">' +
          '<div class="st"><b>' + U.n(done.length) + '</b><span>إجمالي التوصيلات</span></div>' +
          '<div class="st"><b>' + U.n(week.length) + '</b><span>هذا الأسبوع</span></div>' +
          '<div class="st"><b>' + money(owed) + '</b><span>مستحق للمنصة</span></div>' +
        '</div>' +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<b style="font-size:14px">الحساب الأسبوعي</b>' +
          '<div class="divider"></div>' +
          '<div class="row-between" style="padding:5px 0"><span class="small">سعر التوصيلة</span><b>' + money(r.perOrder) + '</b></div>' +
          '<div class="row-between" style="padding:5px 0"><span class="small">توصيلات الأسبوع</span><b>' + U.n(week.length) + '</b></div>' +
          '<div class="row-between" style="padding:5px 0;border-top:1px dashed var(--line);margin-top:6px"><span class="small bold">المستحق</span><b style="color:var(--brand)">' + money(owed) + '</b></div>' +
          '<p class="tiny muted" style="margin:8px 0 0">بيتحسب كل أسبوع، والشهر الأول مجاني. اللي مش بيسدد بيتوقف عن استقبال الطلبات.</p>' +
        '</div>' +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<div class="row-between"><div><b style="font-size:13.5px">الوضع الليلي</b><div class="tiny muted">بيتبع تليفونك</div></div>' +
          '<div class="switch ' + (U.theme.current() === 'dark' ? 'on' : '') + '" data-act="toggleTheme"></div></div>' +
        '</div>' +
        '<button class="btn btn-ghost btn-block" style="margin:16px 0 24px" data-act="signOut">خروج</button>' +
      '</div>' + tab('d/account') + '</div>');
    document.body.setAttribute('data-surface', 'rider');
    bind();
  }

  /* ---------------- ربط ---------------- */
  function bind() {
    var app = U.$('#app');
    U.delegate(app, 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'theme' || a === 'toggleTheme') { U.theme.toggle(); U.render(); return; }
      if (a === 'signOut') { Session.signOut('rider'); U.go(''); U.render(); return; }
      if (a === 'accept') {
        var o = DB.get('orders', el.getAttribute('data-id'));
        if (!o) return;
        DB.patch('orders', o.id, { riderId: me().id });
        U.toast('الطلب بقى عليك · ' + o.code, 'ok');
        U.go('d/mine');
      }
      if (a === 'rstatus') {
        var id = el.getAttribute('data-id'), st = el.getAttribute('data-s');
        DB.setOrderStatus(id, st);
        var oo = DB.get('orders', id);
        if (st === 'done') {
          var r = me();
          DB.patch('riders', r.id, { deliveries: (r.deliveries || 0) + 1 });
          U.toast('تم التسليم · اتضاف ' + money(r.perOrder) + ' لحسابك', 'ok');
        } else U.toast('يلا وصلها', 'ok');
        U.render();
      }
    });
  }

  U.route('d/home', home);
  U.route('d/mine', minePage);
  U.route('d/account', account);

  return { home: home, minePage: minePage, account: account, me: me };
})();
