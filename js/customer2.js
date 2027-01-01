/* ==========================================================================
   لمّة — سطح العميل (٢): تتبع الطلب، طلباتي، حسابي، الطلب بالميزانية، حجز طاولة
   ========================================================================== */
(function () {
  'use strict';
  var esc = U.esc, money = U.money;

  var STATUS = {
    new: { t: 'وصل للمطعم', c: 'brand' },
    preparing: { t: 'قيد التحضير', c: 'warn' },
    ready: { t: 'جاهز', c: 'ok' },
    done: { t: 'تم التسليم', c: 'ok' },
    canceled: { t: 'ملغي', c: 'bad' }
  };

  /* ---------------- تتبع الطلب ---------------- */
  function track(p) {
    var o = DB.get('orders', p.id);
    if (!o) { U.mount('<div class="phone narrow" style="padding:40px;text-align:center">الطلب مش موجود</div>'); return; }
    var r = DB.restaurant(o.restaurantId) || { name: 'المطعم' };
    var stepIdx = o.status === 'new' ? 0 : o.status === 'preparing' ? 1 : o.status === 'ready' ? 2 : o.status === 'done' ? 3 : 0;
    var steps = [
      { t: 'الطلب وصل المطعم', s: U.time(o.createdAt) },
      { t: 'المطعم بدأ التحضير', s: o.acceptedAt ? U.time(o.acceptedAt) : 'مستني' },
      { t: o.type === 'delivery' ? 'جاهز وفي انتظار المندوب' : 'جاهز للاستلام', s: o.readyAt ? U.time(o.readyAt) : 'مستني' },
      { t: o.type === 'delivery' ? 'تم التسليم' : 'تم', s: o.doneAt ? U.time(o.doneAt) : 'مستني' }
    ];
    var rider = o.riderId ? DB.get('riders', o.riderId) : null;

    U.mount('<div class="phone narrow">' +
      '<header class="c-head" style="padding-bottom:16px"><div class="top">' +
        '<button class="iconbtn on-brand" data-act="back">' + U.icon('back', 19) + '</button>' +
        '<b style="font-size:17px">تتبع الطلب</b><div class="spacer"></div>' +
        '<span class="pill" style="background:rgba(255,255,255,.18);color:#fff">' + esc(o.code) + '</span>' +
      '</div>' +
      '<div class="loc" style="justify-content:flex-start;margin:6px 0 0">' + U.icon('store', 15) + '<b>' + esc(r.name) + '</b>' +
        '<span class="thin">· ' + (o.type === 'delivery' ? 'دليفري' : o.type === 'pickup' ? 'استلام' : 'ترابيزة ' + esc(o.tableNo)) + '</span></div>' +
      '</header>' +

      '<div class="c-body">' +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<div class="row-between" style="margin-bottom:14px">' +
            '<div><div class="small muted">حالة الطلب</div><b style="font-size:17px">' + esc((STATUS[o.status] || {}).t || o.status) + '</b></div>' +
            '<span class="pill ' + ((STATUS[o.status] || {}).c || '') + '"><span class="dot"></span>' + esc((STATUS[o.status] || {}).t || '') + '</span>' +
          '</div>' +
          '<div class="steps">' + steps.map(function (s, i) {
            return '<div class="step ' + (i < stepIdx ? 'done' : i === stepIdx ? 'now' : '') + '">' +
              '<div class="bullet">' + (i < stepIdx ? U.icon('check', 15, 2.4) : U.icon(i === 3 ? 'store' : i === 2 ? 'box' : i === 1 ? 'fire' : 'check', 14, 2)) + '</div>' +
              '<div class="t"><b>' + esc(s.t) + '</b><span>' + esc(s.s) + '</span></div></div>';
          }).join('') + '</div>' +
        '</div>' +

        (rider ? '<div class="card card-pad" style="margin-top:12px"><div class="row">' +
          '<span style="width:38px;height:38px;border-radius:50%;background:var(--brand-soft);color:var(--brand-ink);display:grid;place-items:center">' + U.icon('bike', 19) + '</span>' +
          '<div class="grow"><b style="display:block;font-size:13.5px">المندوب: ' + esc(rider.name) + '</b><span class="small muted">' + esc(rider.phone) + '</span></div>' +
          '<a class="btn btn-sm btn-soft" href="tel:' + esc(rider.phone) + '">اتصل</a></div></div>' : '') +

        (o.type === 'delivery' && o.address ? '<div class="card card-pad" style="margin-top:12px"><div class="row" style="gap:9px">' +
          '<span style="color:var(--brand)">' + U.icon('pin', 18) + '</span><div><b style="font-size:13.5px">عنوان التوصيل</b>' +
          '<div class="small muted">' + esc(o.address) + '</div></div></div></div>' : '') +
        (o.scheduledAt ? '<div class="card card-pad" style="margin-top:12px;display:flex;gap:9px;align-items:center">' +
          '<span style="color:var(--brand)">' + U.icon('clock', 18) + '</span>' +
          '<div><b style="font-size:13.5px">طلب مجدول</b><div class="small muted">المطعم يبدأ التجهيز الساعة ' + U.time(o.scheduledAt) + '</div></div></div>' : '') +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<b style="font-size:14px">تفاصيل الطلب</b>' +
          '<div class="divider" style="margin:10px 0"></div>' +
          o.items.map(function (i) {
            var extra = [];
            if (i.size) extra.push(esc(i.size));
            if (i.extras && i.extras.length) extra.push(esc(i.extras.map(function (x) { return x.name; }).join(' + ')));
            if (i.note) extra.push(esc(i.note));
            return '<div class="row-between" style="padding:5px 0;font-size:13.5px"><span>' + esc(i.name) + ' × ' + U.n(i.qty) +
              (extra.length ? '<span class="tiny muted" style="display:block">' + extra.join(' · ') + '</span>' : '') + '</span><b>' + money(i.price * i.qty) + '</b></div>';
          }).join('') +
          '<div class="divider" style="margin:10px 0"></div>' +
          '<div class="totals">' +
            (o.deliveryFee ? '<div class="t"><span>التوصيل</span><span>' + money(o.deliveryFee) + '</span></div>' : '') +
            (o.tip ? '<div class="t"><span>بقشيش</span><span>' + money(o.tip) + '</span></div>' : '') +
            '<div class="t big"><span>الإجمالي</span><span>' + money(o.total) + '</span></div>' +
          '</div>' +
          '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">' +
            '<span class="pill brand">' + U.n(Math.floor(o.total / 10)) + ' نقطة لمّة</span>' +
            '<span class="pill">' + (o.payment === 'cash' ? 'كاش' : o.payment === 'instapay' ? 'إنستاباي' : o.payment === 'vodafone' ? 'فودافون كاش' : 'فيزا') + '</span>' +
            (o.paid ? '<span class="pill ok">مدفوع</span>' : '<span class="pill warn">لسه متدفعش</span>') +
            (o.proof ? '<span class="pill line">إثبات: ' + esc(o.proof) + '</span>' : '') +
          '</div>' +
        '</div>' +

        '<div class="card card-pad" style="margin-top:12px">' +
          '<div class="row-between"><div><b style="font-size:13.5px">تقسيم الفاتورة</b>' +
            '<div class="tiny muted">لو الطلب مشترك، اعرف نصيب كل واحد</div></div>' +
            '<div class="qtybox"><button data-act="split-" data-id="' + esc(o.id) + '">−</button>' +
              '<span id="splitN">' + U.n(Number((U.current().params.query || {}).split || 1)) + '</span>' +
              '<button data-act="split+" data-id="' + esc(o.id) + '">+</button></div></div>' +
          '<div class="row-between" style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line-2)">' +
            '<span class="small muted">نصيب الفرد</span>' +
            '<b style="font-size:17px">' + money(Math.ceil(o.total / Math.max(1, Number((U.current().params.query || {}).split || 1)))) + '</b></div>' +
        '</div>' +
        (o.status === 'done' ? rateBox(o) : '') +
        '<div class="row" style="gap:8px;margin:14px 0 26px">' +
          '<a class="btn btn-ghost grow" href="tel:' + esc(r.phone || '') + '">' + U.icon('phone', 17) + ' كلم المطعم</a>' +
          (['new', 'preparing', 'ready'].indexOf(o.status) >= 0 && o.source !== 'seed'
            ? '<span class="btn btn-brand grow" data-act="addItems" data-id="' + esc(o.id) + '">أضف أصناف للطلب</span>'
            : '<a class="btn btn-brand grow" href="#/c/r/' + esc(o.restaurantId) + '">اطلب من المطعم تاني</a>') +
        '</div>' +
      '</div>' + Customer.tabbar('c/orders') + '</div>');
    document.body.setAttribute('data-surface', 'customer');
    Customer.bind(U.$('#app'));
  }

  function rateBox(o) {
    var mine = DB.where('reviews', function (x) { return x.orderCode === o.code; })[0];
    if (mine) {
      return '<div class="card card-pad" style="margin-top:12px"><div class="row-between">' +
        '<b style="font-size:13.5px">تقييمك</b><span class="pill ok">' + U.n(mine.stars) + ' من 5</span></div>' +
        (mine.text ? '<div class="small muted" style="margin-top:4px">' + esc(mine.text) + '</div>' : '') + '</div>';
    }
    return '<div class="card card-pad" style="margin-top:12px">' +
      '<b style="font-size:13.5px">قيّم الطلب</b>' +
      '<div class="row" style="gap:6px;margin:8px 0 10px" id="rateStars">' +
        [1, 2, 3, 4, 5].map(function (s) {
          return '<button data-act="star" data-v="' + s + '" style="color:var(--muted);padding:2px">' + U.iconFill('star', 26) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="field" style="margin:0"><input class="input" id="rateText" placeholder="اكتب رأيك (اختياري)"></div>' +
      '<div class="row" style="gap:8px;margin-top:10px">' +
        '<button class="btn btn-brand grow" data-act="sendRate" data-code="' + esc(o.code) + '" data-r="' + esc(o.restaurantId) + '">ابعت التقييم</button>' +
        '<button class="btn btn-ghost" data-act="sendComplaint" data-code="' + esc(o.code) + '" data-r="' + esc(o.restaurantId) + '">' + U.icon('bell', 15) + ' شكوى</button>' +
      '</div></div>';
  }

  /* ---------------- طلباتي ---------------- */
  function orders() {
    var list = DB.all('orders').filter(function (o) { return o.source !== 'seed' || true; });
    var html = '<div class="phone">' +
      '<header class="c-head" style="padding-bottom:18px"><div class="top">' +
        '<div class="wordmark">طلباتي</div><div class="spacer"></div>' + U.theme.btn('on-brand') +
      '</div></header>' +
      '<div class="c-body">' +
      (list.length ? list.map(function (o) {
        var st = STATUS[o.status] || { t: o.status, c: '' };
        var r = DB.restaurant(o.restaurantId) || { name: 'مطعم' };
        return '<a class="card card-pad" style="display:block;margin-top:12px" href="#/c/track/' + esc(o.id) + '">' +
          '<div class="row-between"><div class="row" style="gap:8px">' +
            '<b style="font-size:14.5px">' + esc(r.name) + '</b>' +
            '<span class="pill ' + st.c + '"><span class="dot"></span>' + esc(st.t) + '</span>' +
          '</div><span class="small muted">' + esc(o.code) + '</span></div>' +
          '<div class="small muted" style="margin:6px 0 8px">' +
            (o.type === 'delivery' ? I18N.t('دليفري') + ' · ' + esc(o.address) : o.type === 'pickup' ? I18N.t('استلام') : I18N.t('على الترابيزة') + ' ' + esc(o.tableNo)) +
            ' · ' + U.when(o.createdAt) + '</div>' +
          '<div class="row-between"><span class="small muted">' + o.items.length + ' أصناف</span><b>' + money(o.total) + '</b></div>' +
          '<div class="row" style="gap:6px;margin-top:10px">' +
            (['new', 'preparing', 'ready'].indexOf(o.status) >= 0 && o.source !== 'seed' ? '<span class="btn btn-sm btn-soft" data-act="addItems" data-id="' + esc(o.id) + '">أضف أصناف</span>' : '') +
            '<span class="btn btn-sm btn-ghost" data-act="openOrder" data-id="' + esc(o.id) + '">تفاصيل</span>' +
          '</div>' +
        '</a>';
      }).join('') : U.empty('لسه مفيش طلبات', 'orders')) +
      '<div style="height:16px"></div></div>' + Customer.tabbar('c/orders') + '</div>';
    U.mount(html);
    document.body.setAttribute('data-surface', 'customer');
    Customer.bind(U.$('#app'));
  }

  /* ---------------- حسابي ---------------- */
  function account() {
    var prof = DB.all('profile')[0] || { name: '', phone: '', points: 0, addresses: [] };
    setTimeout(function () {
      var el = U.$('#ptsWorth');
      if (!el || !(window.SB && SB.rpc)) return;
      SB.rpc('points_config', {}).then(function (c) {
        var pts = Number(prof.points || 0);
        var worth = (pts * Number(c.value || 0.1)).toFixed(2);
        el.textContent = 'تساوي ' + worth + ' ج.م · أقل استبدال ' + c.min_redeem + ' نقطة' + (c.enabled ? '' : ' · الاستبدال مقفول دلوقتي');
      }).catch(function () { el.textContent = 'نقطة بتتجمع مع كل طلب'; });
    }, 60);
    var s = Session.get('customer') || {};
    var myOrders = DB.all('orders').length;

    U.mount('<div class="phone">' +
      '<header class="c-head" style="padding-bottom:18px"><div class="top">' +
        '<div class="wordmark">حسابي</div><div class="spacer"></div>' + U.theme.btn('on-brand') +
      '</div></header>' +
      '<div class="c-body">' +
        '<div class="card card-pad" style="margin-top:12px">' +
          '<div class="row" style="gap:12px">' + U.avatar(prof.name || s.name || 'ع', 52) +
            '<div class="grow"><b style="font-size:16px">' + esc(prof.name || s.name || 'عميل لمّة') + '</b>' +
            '<div class="small muted">' + esc(prof.phone || s.phone || 'مفيش رقم') + '</div></div>' +
            '<span class="pill brand">' + U.n(prof.points || 0) + ' نقطة لمّة</span>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="row" style="gap:8px">' +
            '<div class="grow center"><b style="font-size:17px">' + U.n(myOrders) + '</b><div class="tiny muted">طلب</div></div>' +
            '<div class="grow center"><b style="font-size:17px">' + U.n(prof.points || 0) + '</b><div class="tiny muted">نقاط لمّة</div></div>' +
            '<div class="grow center"><b style="font-size:17px">' + U.n(DB.all('bookings').length) + '</b><div class="tiny muted">حجز</div></div>' +
          '</div>' +
        '</div>' +

        (U.isGuest() ? '<div class="card card-pad" style="margin-top:12px;background:var(--brand-soft);border-color:transparent">' +
          '<b style="font-size:15px">اعمل حسابك عشان تطلب</b>' +
          '<p class="small muted" style="margin:6px 0 10px">بتحفظ طلباتك وعناوينك ونقاطك، وتقدر تتابع الطلب لحظة بلحظة.</p>' +
          '<button class="btn btn-brand btn-block" data-act="openAuth">تسجيل الدخول أو حساب جديد</button></div>' : '') +
        '<div class="card card-pad" style="margin-top:12px;background:var(--brand-soft);border-color:transparent">' +
          '<div class="row-between"><div><b style="font-size:14px">نقاط لمّة</b>' +
            '<div class="tiny" id="ptsWorth" style="color:var(--brand-ink)">بتتحسب قيمتها…</div></div>' +
            '<b style="font-size:22px;color:var(--brand-ink)">' + U.n(prof.points || 0) + '</b></div>' +
          '<button class="btn btn-sm" style="margin-top:10px;background:var(--surface)" data-act="invite">' + U.icon('users', 15) + ' اعزم صاحبك (+10 نقطة لك وله)</button>' +
          '<div class="tiny muted" style="margin-top:6px">' + U.n(prof.referrals || 0) + ' صاحب طلبوا من لينكك</div>' +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">عناويني</h2></div>' +
        '<div class="card">' +
          (prof.addresses || []).map(function (a) {
            return '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
              '<div><b style="font-size:13.5px">' + esc(a.label) + '</b><div class="tiny muted">' + esc(a.text) + '</div></div>' +
              '<button class="btn btn-sm btn-ghost" data-act="delAddr" data-id="' + esc(a.id) + '">مسح</button></div>';
          }).join('') +
          '<div class="card-pad"><div class="row" style="gap:8px">' +
            '<input class="input" id="addrLabel" placeholder="البيت / الشغل" style="width:120px">' +
            '<input class="input" id="addrText" placeholder="شارع الجمهورية، سوهاج" style="flex:1">' +
            '<button class="btn btn-sm btn-brand" data-act="addAddr">أضف</button></div></div>' +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">بياناتي</h2></div>' +
        '<div class="card card-pad">' +
          '<div class="field"><label>الاسم</label><input class="input" id="pfName" value="' + esc(prof.name || '') + '"></div>' +
          '<div class="field"><label>الموبايل</label><input class="input" id="pfPhone" inputmode="tel" value="' + esc(prof.phone || '') + '"></div>' +
          '<div class="field" style="margin-bottom:0"><label>العنوان الافتراضي</label><input class="input" id="pfAddr" value="' + esc(prof.address || '') + '"></div>' +
          '<button class="btn btn-brand btn-block" style="margin-top:12px" data-act="saveProfile">حفظ</button>' +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">إعدادات</h2></div>' +
        '<div class="card">' +
          '<div class="card-pad" style="border-bottom:1px solid var(--line)">' +
            '<b style="font-size:13.5px">مظهر البرنامج</b>' +
            '<div class="row" style="gap:6px;margin-top:8px">' +
              ['auto', 'light', 'dark'].map(function (m) {
                var lbl = { auto: 'تلقائي', light: 'فاتح', dark: 'غامق' }[m];
                return '<button class="chip ' + (U.theme.mode() === m ? 'on' : '') + '" data-act="setTheme" data-m="' + m + '">' + lbl + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
            '<div><b style="font-size:13.5px">الإشعارات</b></div>' +
            '<div class="switch ' + (('Notification' in window) && Notification.permission === 'granted' ? 'on' : '') + '" data-act="askNotify"></div>' +
          '</div>' +
          '<div class="row-between card-pad">' +
            '<div><b style="font-size:13.5px">بياناتك</b></div>' +
            '<button class="btn btn-sm btn-ghost" data-act="resetData">امسح</button>' +
          '</div>' +
        '</div>' +

        '<button class="btn btn-ghost btn-block" style="margin:16px 0 26px" data-act="signOut">خروج</button>' +
      '</div>' + Customer.tabbar('c/account') + '</div>');
    document.body.setAttribute('data-surface', 'customer');
    Customer.bind(U.$('#app'));

    U.on(U.$('[data-act="saveProfile"]'), 'click', function () {
      var nm = U.val('#pfName').trim(), ph = U.val('#pfPhone').trim(), ad = U.val('#pfAddr').trim();
      if (prof.id) DB.patch('profile', prof.id, { name: nm, phone: ph, address: ad });
      var s2 = Session.get('customer') || {}; s2.name = nm; s2.phone = ph; Session.set('customer', s2);
      U.toast('اتحفظ', 'ok');
    });
  }

  /* ---------------- الطلب بالميزانية ---------------- */
  function budget() {
    var cur = U.current();
    var amount = Number(cur.params.query.amount || 150);
    var people = Number(cur.params.query.people || 1);

    // كل الأصناف من كل المطاعم، ونرشح اللي داخل الميزانية
    var pool = [];
    DB.all('restaurants').forEach(function (r) {
      if (r.open === false) return;   // المطعم المقفول مايتقترحش
      r.menu.forEach(function (c) {
        c.items.forEach(function (i) {
          if (i.available === false) return;
          pool.push({ r: r, item: i, per: Math.round(i.price / Math.max(1, (i.grams && i.grams.rice ? 2 : 1))) });
        });
      });
    });
    var perPerson = amount / Math.max(1, people);
    var fits = pool.filter(function (x) { return x.item.price <= perPerson; });

    // اختيار بسيط: أرخص وجبة رئيسية + مشروب/مقبل لو فاضل
    var byRest = {};
    fits.forEach(function (x) { (byRest[x.r.id] = byRest[x.r.id] || []).push(x); });

    var suggestions = Object.keys(byRest).map(function (rid) {
      var arr = byRest[rid].slice().sort(function (a, b) { return a.item.price - b.item.price; });
      var chosen = [], total = 0;
      for (var k = 0; k < arr.length && chosen.length < Math.max(1, people + 1); k++) {
        if (total + arr[k].item.price <= amount) { chosen.push(arr[k]); total += arr[k].item.price; }
      }
      return { restaurant: arr[0].r, picks: chosen, total: total };
    }).filter(function (s) { return s.picks.length; })
      .sort(function (a, b) { return b.total - a.total; });

    U.mount('<div class="phone">' +
      '<header class="c-head" style="padding-bottom:16px"><div class="top">' +
        '<button class="iconbtn on-brand" data-act="back">' + U.icon('back', 19) + '</button>' +
        '<b style="font-size:17px">الطلب بالميزانية</b><div class="spacer"></div>' + U.theme.btn('on-brand') +
      '</div></header>' +
      '<div class="c-body">' +
        '<div class="budget-hero" style="margin-top:12px">' +
          '<div class="small muted">ميزانيتك</div>' +
          '<div class="big" id="bAmount">' + money(amount) + '</div>' +
          '<input type="range" min="30" max="1000" step="10" value="' + amount + '" id="bRange">' +
          '<div class="row-between small muted" style="margin-top:4px"><span>30 ج</span><span>1000 ج</span></div>' +
          '<div class="row" style="gap:8px;margin-top:12px">' +
            '<span class="small" style="font-weight:700">عدد الأفراد</span>' +
            '<div class="qtybox" style="background:var(--surface)"><button data-act="p-">−</button><span id="pCount">' + U.n(people) + '</span><button data-act="p+">+</button></div>' +
          '</div>' +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">اقتراحات داخل الميزانية</h2><span class="small muted">' + U.n(perPerson.toFixed(0)) + ' ج للفرد</span></div>' +
        (suggestions.length ? suggestions.map(function (s) {
          return '<div class="card card-pad" style="margin-bottom:12px">' +
            '<div class="row-between"><div class="row" style="gap:8px">' +
              '<img src="' + esc(s.restaurant.cover) + '" style="width:34px;height:34px;border-radius:10px;object-fit:cover">' +
              '<b style="font-size:14px">' + esc(s.restaurant.name) + '</b></div>' +
              '<b style="color:var(--brand)">' + money(s.total) + '</b></div>' +
            '<div class="divider" style="margin:10px 0"></div>' +
            s.picks.map(function (x) {
              return '<div class="row-between small" style="padding:4px 0"><span>' + esc(x.item.name) + '</span><span class="muted">' + money(x.item.price) + '</span></div>';
            }).join('') +
            '<button class="btn btn-brand btn-block btn-sm" style="margin-top:10px" data-act="takeBudget" data-r="' + esc(s.restaurant.id) + '">اطلب الاقتراح ده من ' + esc(s.restaurant.name) + '</button>' +
          '</div>';
        }).join('') : U.empty('الميزانية صغيرة على عدد الأفراد ده — زوّد المبلغ أو قلّل العدد', 'wallet')) +
        '<p class="tiny muted" style="margin:6px 0 26px">لو الاقتراح اتقسم على أكتر من مطعم، كل مطعم بيبقى فاتورة لوحده وكل واحد ليه مندوب.</p>' +
      '</div>' + Customer.tabbar('c/home') + '</div>');
    document.body.setAttribute('data-surface', 'customer');
    Customer.bind(U.$('#app'));

    var range = U.$('#bRange');
    U.on(range, 'change', function () { U.go('c/budget?amount=' + range.value + '&people=' + people); });
    U.on(range, 'input', function () { U.$('#bAmount').textContent = money(range.value); });
    U.delegate(U.$('#app'), 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'p+') U.go('c/budget?amount=' + range.value + '&people=' + Math.min(20, people + 1));
      if (a === 'p-') U.go('c/budget?amount=' + range.value + '&people=' + Math.max(1, people - 1));
      if (a === 'takeBudget') {
        var rid = el.getAttribute('data-r');
        var s = suggestions.filter(function (x) { return x.restaurant.id === rid; })[0];
        if (!s) return;
        if ((DB.restaurant(rid) || {}).open === false) { U.toast('المطعم مقفول دلوقتي', 'bad'); return; }
        Cart.reset();
        s.picks.forEach(function (x) { Cart.add(x.item, rid); });
        U.go('c/cart');
      }
    });
  }


  /* ---------------- مساعد لمّة ---------------- */
  var aiLog = [];
  function aiSuggestions() {
    return ['رشحلي أكل بميزانية 200 جنيه', 'عايز حاجة دايت', 'عايز بروتين عالي', 'إيه العروض؟', 'مين مفتوح دلوقتي؟', 'طلبي فين؟'];
  }
  function aiAnswer(q) {
    var t = String(q || '').trim();
    var openR = DB.all('restaurants').filter(function (r) { return r.open !== false; });
    var pz = DB.pauseState();
    function items(fn) {
      var out = [];
      DB.all('restaurants').forEach(function (r) {
        if (r.open === false) return;
        r.menu.forEach(function (c) { c.items.forEach(function (i) { if (i.available !== false && fn(r, i)) out.push({ r: r, i: i }); }); });
      });
      return out;
    }
    function line(x) { return '• ' + x.i.name + ' (' + U.money(x.i.price) + ') من ' + x.r.name; }

    if (/ميزانية|جنيه|فلوس|رخيص/.test(t)) {
      var m = t.match(/(\d{2,5})/);
      var budget = m ? Number(m[1]) : 200;
      var pick = items(function (r, i) { return i.price <= budget; }).sort(function (a, b) { return a.i.price - b.i.price; }).slice(0, 3);
      if (!pick.length) return 'مفيش حاجة داخل ' + U.money(budget) + ' دلوقتي. جرّب مبلغ أكبر شوية.';
      return 'داخل ' + U.money(budget) + ' عندك:\n' + pick.map(line).join('\n');
    }
    if (/دايت|صحي|سعرات|خفيف/.test(t)) {
      var light = items(function (r, i) { return Number(i.kcal || 0) > 0 && Number(i.kcal) <= 400; }).slice(0, 3);
      return light.length ? 'حاجات خفيفة:\n' + light.map(function (x) { return line(x) + ' · ' + U.n(x.i.kcal) + ' كالوري'; }).join('\n') : 'مفيش أصناف خفيفة مسجلة دلوقتي.';
    }
    if (/بروتين|لحمة|فراخ|دجاج/.test(t)) {
      var prot = items(function (r, i) { return Number((i.grams || {}).meat || 0) + Number((i.grams || {}).chicken || 0) >= 120; }).slice(0, 3);
      return prot.length ? 'أعلى بروتين:\n' + prot.map(line).join('\n') : 'مفيش أصناف بروتين عالية مسجلة.';
    }
    if (/عرض|عروض|خصم|كود/.test(t)) {
      var of = DB.all('offers').filter(function (o) { return o.active; });
      return of.length ? 'العروض الشغالة:\n' + of.map(function (o) { return '• ' + o.title + (o.code ? ' · كود ' + o.code : ''); }).join('\n') : 'مفيش عروض شغالة دلوقتي.';
    }
    if (/مفتوح|مقفول|شغال|متوقف/.test(t)) {
      var names = openR.map(function (r) { return r.name; });
      var extra = pz.paused ? '\nملحوظة: الطلبات متوقفة مؤقتًا لحد ' + U.when(pz.to) + '.' : '';
      return names.length ? 'مفتوح دلوقتي: ' + names.join('، ') + extra : 'مفيش مطاعم مفتوحة دلوقتي.';
    }
    if (/طلبي|فين|حالة/.test(t)) {
      var o = DB.all('orders').filter(function (x) { return x.source !== 'seed'; })[0];
      if (!o) return 'مفيش طلب لسه. اختار مطعم واطلب وأنا أتابعه معاك.';
      var st = (STATUS[o.status] || {}).t || o.status;
      return 'طلبك ' + o.code + ' من ' + ((DB.restaurant(o.restaurantId) || {}).name || '') + ' حالته: ' + st + '.';
    }
    return 'أقدر أساعدك في: وجبة داخل ميزانية، حاجة خفيفة، بروتين عالي، العروض، مين مفتوح، أو حالة طلبك. اختار من الاقتراحات تحت.';
  }
  function aiRender() {
    var body = '<h3 style="margin:0 0 4px;font-size:17px">مساعد لمّة</h3>' +
      
      '<div id="aiLog" style="max-height:44vh;overflow:auto;display:flex;flex-direction:column;gap:8px">' +
        aiLog.map(function (m) {
          var mine = m.who === 'me';
          return '<div style="align-self:' + (mine ? 'flex-end' : 'flex-start') + ';max-width:86%;background:' + (mine ? 'var(--brand)' : 'var(--surface-2)') + ';color:' + (mine ? '#fff' : 'var(--ink)') + ';padding:9px 12px;border-radius:14px;font-size:13.5px;line-height:1.6;white-space:pre-line">' + esc(m.text) + '</div>';
        }).join('') +
      '</div>' +
      '<div class="chips" style="margin-top:12px">' + aiSuggestions().map(function (x) {
        return '<button class="chip" data-act="aiAsk" data-q="' + esc(x) + '">' + esc(x) + '</button>';
      }).join('') + '</div>' +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<input class="input grow" id="aiInput" placeholder="اكتب سؤالك">' +
        '<button class="btn btn-brand" data-act="aiSend">إرسال</button>' +
      '</div>';
    U.modal(body, {
      wide: true,
      after: function () {
        U.delegate(U.$('#modal'), 'click', function (el) {
          var act = el.getAttribute('data-act');
          if (act === 'aiAsk') aiAsk(el.getAttribute('data-q'));
          if (act === 'aiSend') aiAsk(U.val('#aiInput'));
        });
        var lg = U.$('#aiLog'); if (lg) lg.scrollTop = lg.scrollHeight;
      }
    });
  }
  function aiAsk(q) {
    q = String(q || '').trim();
    if (!q) return;
    aiLog.push({ who: 'me', text: q });
    aiLog.push({ who: 'bot', text: aiAnswer(q) });
    aiRender();
  }
  function aiOpen() {
    if (!aiLog.length) aiLog.push({ who: 'bot', text: 'أهلاً بيك! أنا مساعد لمّة. اسألني عن أكل على حسب ميزانيتك أو ذوقك، أو عن العروض ومين مفتوح، أو عن طلبك.' });
    aiRender();
  }

  // المساعد بقى صفحة كاملة بأصناف حقيقية وأزرار إضافة للسلة
  window.openAiSheet = function () { U.go('c/assist'); };

  /* ---------------- حجز طاولة ---------------- */
  var bkDraft = { name: null, phone: null };
  var bkBusy = false;

  function book() {
    var cur = U.current();
    var restaurants = DB.all('restaurants').filter(function (x) { return !x.approval || x.approval === 'approved'; });
    var rid = cur.params.query.r || (restaurants[0] || {}).id;
    var r = DB.restaurant(rid);
    // الحجز ممكن يكون مقفول من إدارة المنصة للمطعم ده
    if (r && r.bookingsOn === false) {
      document.body.setAttribute('data-surface', 'customer');
      U.mount('<div class="phone"><div class="c-body" style="padding:28px 18px">' +
        '<div class="card card-pad center"><b style="font-size:16px">الحجز مقفول دلوقتي في ' + U.esc(r.name) + '</b>' +
        '<p class="small muted" style="margin:8px 0 14px">تقدر تطلب دليفري أو استلام عادي من نفس المطعم.</p>' +
        '<a class="btn btn-brand btn-block" href="#/c/r/' + U.esc(r.id) + '">افتح المنيو واطلب</a>' +
        '<a class="btn btn-ghost btn-block" style="margin-top:8px" href="#/c/home">رجوع للرئيسية</a></div>' +
        '</div></div>');
      return;
    }
    var dates = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(); d.setDate(d.getDate() + i);
      dates.push(d.toISOString().slice(0, 10));
    }
    var date = cur.params.query.d || dates[0];
    // الوقت مرن: ساعة ودقيقة، والمدة بيدخلها العميل
    var nowD = new Date();
    var hh = cur.params.query.h != null ? Number(cur.params.query.h) : Math.min(23, nowD.getHours() + 1);
    var mm = cur.params.query.mi != null ? Number(cur.params.query.mi) : 0;
    var dur = Number(cur.params.query.dur || 90);
    var people = Number(cur.params.query.p || 4);
    var time = U.pad(hh) + ':' + U.pad(mm);

    // الطاولات المتاحة بس (المشغولة أو المحجوزة ما تظهرش)
    var freeTables = DB.where('tables', function (t) {
      return t.restaurantId === rid && t.status === 'free' && Number(t.seats) >= people;
    });
    var pickedTable = cur.params.query.tb ? Number(cur.params.query.tb) : (freeTables[0] ? freeTables[0].no : null);
    var planImg = (DB.settings() || {}).planImage || '';
    var hasPlan = !!planImg || DB.where('tables', function (t) { return t.restaurantId === rid && t.x != null; }).length > 0;

    U.mount('<div class="phone">' +
      '<header class="c-head" style="padding-bottom:16px"><div class="top">' +
        '<button class="iconbtn on-brand" data-act="back">' + U.icon('back', 19) + '</button>' +
        '<b style="font-size:17px">حجز طاولة</b><div class="spacer"></div>' + U.theme.btn('on-brand') +
      '</div></header>' +
      '<div class="c-body">' +
        '<div class="field" style="margin-top:12px"><label>المطعم</label>' +
          '<select class="select" id="bkR">' + restaurants.map(function (x) {
            return '<option value="' + esc(x.id) + '" ' + (x.id === rid ? 'selected' : '') + '>' + esc(x.name) + ' · ' + esc(x.area) + '</option>';
          }).join('') + '</select></div>' +

        '<div class="sec-head"><h2 style="font-size:15px">اليوم</h2></div>' +
        '<div class="chips">' + dates.map(function (d, i) {
          var dd = new Date(d + 'T00:00:00');
          return '<button class="chip ' + (d === date ? 'on' : '') + '" data-act="bkDate" data-d="' + d + '">' +
            (i === 0 ? 'النهاردة' : i === 1 ? 'بكرة' : U.dayName(d)) + ' ' + U.n(dd.getDate()) + '</button>';
        }).join('') + '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">وقت البداية</h2></div>' +
        '<div class="card card-pad" style="padding:12px">' +
          '<div class="row-between" style="margin-bottom:2px">' +
            '<div><b style="font-size:16px">' + U.n(hh === 0 ? 12 : (hh > 12 ? hh - 12 : hh)) + ' ' + (hh < 12 ? 'ص' : 'م') + (mm ? ':' + U.pad(mm) : '') + '</b>' +
            '<div class="tiny muted">أقرب وقت متاح</div></div>' +
            '<button class="btn btn-sm btn-ghost" data-act="bkChangeTime">غيّر الوقت</button>' +
          '</div>' +
          '<div id="bkTimeBox" style="display:none;margin-top:10px"><div class="row" style="gap:10px">' +
            '<div class="field grow" style="margin:0"><label>الساعة</label><select class="select" id="bkHour">' +
              Array.from({ length: 24 }).map(function (_, i) {
                return '<option value="' + i + '" ' + (i === hh ? 'selected' : '') + '>' + U.n(i === 0 ? 12 : (i > 12 ? i - 12 : i)) + ' ' + (i < 12 ? 'ص' : 'م') + '</option>';
              }).join('') + '</select></div>' +
            '<div class="field grow" style="margin:0"><label>الدقيقة</label><select class="select" id="bkMin">' +
              [0, 15, 30, 45].map(function (m) {
                return '<option value="' + m + '" ' + (m === mm ? 'selected' : '') + '>' + U.pad(m) + '</option>';
              }).join('') + '</select></div>' +
          '</div>' +
          '<div class="tiny muted" style="margin-top:8px">وقت البداية بأي دقيقة داخل مواعيد المطعم · دلوقتي ' + U.when(Date.now()) + '</div></div>' +
        '</div>' +
        '<div class="sec-head"><h2 style="font-size:15px">مدة الحجز</h2></div>' +
        '<div class="chips">' + [[60, 'ساعة'], [90, 'ساعة ونص'], [120, 'ساعتين'], [180, '٣ ساعات']].map(function (d) {
          return '<button class="chip ' + (d[0] === dur ? 'on' : '') + '" data-act="bkDur" data-dur="' + d[0] + '">' + d[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="sec-head"><h2 style="font-size:15px">' + (hasPlan ? 'اختار طاولتك من رسمة المكان' : 'الطاولات المتاحة') + '</h2>' +
          '<span class="small muted">' + U.n(freeTables.length) + ' فاضية</span></div>' +
        (function () {
          var all = DB.where('tables', function (t) { return t.restaurantId === rid; }).sort(function (a, b) { return a.no - b.no; });
          if (!all.length) return '<div class="card card-pad"><div class="small muted">المطعم لسه مظبطش طاولاته</div></div>';
          if (hasPlan) {
            return '<div class="plan-view" ' + (planImg ? 'style="background-image:url(' + JSON.stringify(planImg).replace(/"/g, '&quot;') + ')"' : '') + '>' +
              all.map(function (t) {
                if (t.x == null) return '';
                var fits = Number(t.seats) >= people;
                var isFree = t.status === 'free' && fits;
                return '<button class="pt ' + (isFree ? 'free' : 'busy') + ((t.no === pickedTable && isFree) ? ' on' : '') + '" style="left:' + t.x + '%;top:' + t.y + '%" ' +
                  (isFree ? 'data-act="bkTable" data-no="' + t.no + '"' : 'disabled') + '>' +
                  '<b>' + esc(t.label || U.n(t.no)) + '</b><span>' + U.n(t.seats) + '</span></button>';
              }).join('') + '</div>' +
              '<div class="row" style="gap:14px;justify-content:center;margin-top:8px;font-size:11px;color:var(--muted)">' +
                '<span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--ok);margin-inline-end:4px"></i>فاضية</span>' +
                '<span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--bad);margin-inline-end:4px"></i>مشغولة أو محجوزة</span>' +
                '<span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--brand);margin-inline-end:4px"></i>اختيارك</span>' +
              '</div>';
          }
          return '<div class="chips">' + all.map(function (t) {
            var fits = Number(t.seats) >= people;
            var isFree = t.status === 'free' && fits;
            var why = t.status !== 'free' ? 'مشغولة' : (!fits ? 'صغيرة على العدد' : '');
            return '<button class="chip ' + (isFree && t.no === pickedTable ? 'on' : '') + '" ' +
              (isFree ? 'data-act="bkTable" data-no="' + t.no + '"' : 'disabled style="opacity:.5"') + '>' +
              'طاولة ' + esc(t.label || U.n(t.no)) + ' · ' + U.n(t.seats) + ' أفراد' + (why ? ' · ' + why : '') + '</button>';
          }).join('') + '</div>';
        })() +
        (freeTables.length ? '' : '<div class="card card-pad" style="margin-top:10px;background:var(--warn-soft);border-color:transparent"><b style="font-size:13px">مفيش طاولة فاضية للعدد ده</b><p class="small" style="margin:4px 0 0">قلّل عدد الأفراد أو غيّر الوقت، أو كلّم المطعم.</p></div>') +

        '<div class="card card-pad" style="margin-top:14px">' +
          '<div class="row-between"><div><b style="font-size:14px">عدد الأفراد</b><div class="tiny muted">المطعم بيحدد أقصى عدد للترابيزة</div></div>' +
            '<div class="qtybox"><button data-act="pp-">−</button><span id="bkPeople">' + U.n(people) + '</span><button data-act="pp+">+</button></div></div>' +
          '<div class="divider"></div>' +
          '<div class="field"><label>الاسم</label><input class="input" id="bkName" value="' + esc(bkDraft.name != null ? bkDraft.name : ((DB.all('profile')[0] || {}).name || '')) + '"></div>' +
          '<div class="field" style="margin-bottom:0"><label>الموبايل</label><input class="input" id="bkPhone" inputmode="tel" value="' + esc(bkDraft.phone != null ? bkDraft.phone : ((DB.all('profile')[0] || {}).phone || '')) + '"></div>' +
        '</div>' +

        '<div class="card card-pad" style="margin-top:12px;background:var(--brand-soft);border-color:transparent">' +
          '<b style="font-size:13.5px">تأمين الحجز</b>' +
          '<p class="small" style="margin:4px 0 0">المطعم بياخد تأمين 100 ج يتحسب من الفاتورة، عشان يقلل الغياب. لو عايز تحجز من غير تأمين كلّم المطعم.</p>' +
        '</div>' +

        '<button class="btn btn-brand btn-lg btn-block" style="margin:14px 0 8px" data-act="makeBooking">أكد الحجز</button>' +
        '<div class="sec-head"><h2 style="font-size:15px">حجوزاتي</h2></div>' +
        DB.all('bookings').slice(0, 5).map(function (b) {
          var rr = DB.restaurant(b.restaurantId) || { name: 'مطعم' };
          return '<div class="card card-pad" style="margin-bottom:10px">' +
            '<div class="row-between"><b style="font-size:13.5px">' + esc(rr.name) + '</b>' +
            '<span class="pill ' + (b.status === 'confirmed' ? 'ok' : 'warn') + '">' + (b.status === 'confirmed' ? 'مؤكد' : 'مستني تأكيد') + '</span></div>' +
            '<div class="small muted" style="margin-top:4px">' + esc(b.date) + ' · ' + esc(b.time) + ' · ' + U.n(b.people) + ' أفراد · ترابيزة ' + U.n(b.tableNo) + '</div>' +
          '</div>';
        }).join('') +
        '<div style="height:26px"></div>' +
      '</div>' + Customer.tabbar('c/home') + '</div>');
    document.body.setAttribute('data-surface', 'customer');
    Customer.bind(U.$('#app'));

    // اللي المستخدم كتبه بيفضل معاه لما يغيّر التاريخ أو الوقت أو العدد
    U.on(U.$('#bkName'), 'input', function (e) { bkDraft.name = e.target.value; });
    U.on(U.$('#bkPhone'), 'input', function (e) { bkDraft.phone = e.target.value; });
    U.on(U.$('#bkR'), 'change', function (e) { U.go('c/book?r=' + e.target.value + '&d=' + date + '&h=' + hh + '&mi=' + mm + '&dur=' + dur + '&p=' + people); });
    U.on(U.$('[data-act="bkChangeTime"]'), 'click', function () {
      var box = U.$('#bkTimeBox');
      if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
    });
    U.on(U.$('#bkHour'), 'change', function (e) { U.go('c/book?r=' + rid + '&d=' + date + '&h=' + e.target.value + '&mi=' + mm + '&dur=' + dur + '&p=' + people); });
    U.on(U.$('#bkMin'), 'change', function (e) { U.go('c/book?r=' + rid + '&d=' + date + '&h=' + hh + '&mi=' + e.target.value + '&dur=' + dur + '&p=' + people); });
    U.delegate(U.$('#app'), 'click', function (el) {
      var a = el.getAttribute('data-act');
      if (a === 'bkDate') U.go('c/book?r=' + rid + '&d=' + el.getAttribute('data-d') + '&h=' + hh + '&mi=' + mm + '&dur=' + dur + '&p=' + people + '&tb=' + (pickedTable || ''));
      if (a === 'bkDur') U.go('c/book?r=' + rid + '&d=' + date + '&h=' + hh + '&mi=' + mm + '&dur=' + el.getAttribute('data-dur') + '&p=' + people + '&tb=' + (pickedTable || ''));
      if (a === 'bkTable') U.go('c/book?r=' + rid + '&d=' + date + '&h=' + hh + '&mi=' + mm + '&dur=' + dur + '&p=' + people + '&tb=' + el.getAttribute('data-no'));
      if (a === 'pp+') U.go('c/book?r=' + rid + '&d=' + date + '&h=' + hh + '&mi=' + mm + '&dur=' + dur + '&p=' + Math.min(12, people + 1));
      if (a === 'pp-') U.go('c/book?r=' + rid + '&d=' + date + '&h=' + hh + '&mi=' + mm + '&dur=' + dur + '&p=' + Math.max(1, people - 1));
      if (a === 'makeBooking') {
        if (bkBusy) return;
        var nm = U.val('#bkName').trim(), ph = U.val('#bkPhone').trim();
        if (!nm) { U.toast('اكتب الاسم', 'bad'); return; }
        if (!/^0\d{9,10}$/.test(ph)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
        bkBusy = true;
        var free = DB.where('tables', function (t) { return t.restaurantId === rid && t.status === 'free' && t.seats >= people && (pickedTable ? t.no === pickedTable : true); })[0];
        if (!free) { U.toast('الطاولة دي مش فاضية، اختار طاولة تانية', 'bad'); return; }
        DB.add('bookings', {
          restaurantId: rid, name: nm, phone: ph, date: date, time: time, duration: dur,
          people: people, tableNo: free.no, deposit: 100, status: 'pending', createdAt: Date.now()
        });
        if (window.NOTIFY) NOTIFY.ask();   // نسأل على الإشعارات بعد الحجز مش أول ما يفتح
        if (free) DB.patch('tables', free.id, { status: 'reserved', since: Date.now() });
        bkDraft = { name: null, phone: null };
        U.toast('الحجز اتبعت للمطعم', 'ok');
        setTimeout(function () { bkBusy = false; }, 600);
        U.go('c/book?r=' + rid + '&d=' + date + '&t=' + time + '&p=' + people);
      }
    });
  }

  /* ---------------- التسجيل ---------------- */
  function withBind(fn) {
    return function (p) { fn(p); };
  }
  U.route('c/home', function (p) { Customer.home(p); Customer.bind(U.$('#app')); });
  U.route('c/r/:id', function (p) { Customer.restaurant(p); Customer.bind(U.$('#app')); });
  U.route('c/cart', function () { Customer.cart(); Customer.bind(U.$('#app')); });
  U.route('c/track/:id', track);
  U.route('c/orders', orders);
  U.route('c/account', account);
  U.route('c/budget', budget);
  U.route('c/book', book);

  // أكشنات الحساب
  var pickedStars = 0;
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var a = el.getAttribute('data-act');
    // الأكشنات جوه كارت لينك: نمنع اللينك إنه يخطف الضغطة
    if (e.target.closest('a[href^="#/"]')) e.preventDefault();
    if (a === 'toggleTheme') { U.theme.toggle(); U.render(); }
    if (a === 'aiOpen') { aiOpen(); return; }
    if (a === 'addItems') {
      var oadd = DB.get('orders', el.getAttribute('data-id'));
      if (!oadd) return;
      Cart.reset();
      Cart.get().type = oadd.type || 'delivery';
      if (oadd.tableNo) Cart.get().tableNo = oadd.tableNo;
      if (oadd.address) Cart.get().address = oadd.address;
      Cart.save();
      U.toast('اختار اللي تحبه وضيفه، وهيتبعت على نفس الطلب', 'ok');
      U.go('c/r/' + oadd.restaurantId);
      return;
    }
    if (a === 'again') {
      var oid2 = el.getAttribute('data-id');
      var ord = DB.get('orders', oid2);
      if (!ord) return;
      var rr = DB.restaurant(ord.restaurantId) || {};
      if (rr.open === false) { U.toast('المطعم مقفول دلوقتي', 'bad'); return; }
      var live = {};
      (rr.menu || []).forEach(function (c) { c.items.forEach(function (i) { live[i.id] = i; }); });
      var ready = ord.items.filter(function (i) { return live[i.id] && live[i.id].available !== false; });
      if (!ready.length) { U.toast('الأصناف دي مش متاحة دلوقتي', 'bad'); return; }
      var put = function () {
        Cart.reset();
        ready.forEach(function (i) {
          var it = live[i.id];
          var delta = 0;
          var sizes = it.sizes || [];
          if (i.size && sizes.length > 1) {
            var sz = sizes.filter(function (x) { return x.name === i.size; })[0];
            delta = sz ? sz.delta : 0;
          }
          for (var q = 0; q < (i.qty || 1); q++) {
            Cart.add(it, ord.restaurantId, { size: i.size || '', sizeDelta: delta, extras: i.extras || [], note: i.note || '', silent: true });
          }
        });
        U.toast('الطلب رجع للسلة', 'ok');
        U.go('c/cart');
      };
      var cur = Cart.get();
      if (cur.items.length && cur.restaurantId && cur.restaurantId !== ord.restaurantId) {
        var oldName = (DB.restaurant(cur.restaurantId) || {}).name || 'مطعم تاني';
        U.confirm('السلة فيها طلبات من ' + oldName + '. نفضّيها ونرجّع طلب ' + (rr.name || 'المطعم') + '؟', 'نفضّي وارجّع', put, true);
        return;
      }
      put();
      return;
    }
    if (a === 'openOrder') { U.go('c/track/' + el.getAttribute('data-id')); return; }
    if (a === 'split+' || a === 'split-') {
      var cur = U.current();
      var n = Math.max(1, Math.min(12, Number((cur.params.query || {}).split || 1) + (a === 'split+' ? 1 : -1)));
      U.go('c/track/' + el.getAttribute('data-id') + '?split=' + n);
      return;
    }
    if (a === 'star') {
      pickedStars = Number(el.getAttribute('data-v'));
      U.$$('#rateStars button').forEach(function (b) {
        b.style.color = Number(b.getAttribute('data-v')) <= pickedStars ? 'var(--brand)' : 'var(--muted)';
      });
      return;
    }
    if (a === 'sendRate' || a === 'sendComplaint') {
      var prof0 = DB.all('profile')[0] || {};
      var txt = (U.$('#rateText') || {}).value || '';
      var isC = a === 'sendComplaint';
      DB.add('reviews', {
        restaurantId: el.getAttribute('data-r'), orderCode: el.getAttribute('data-code'),
        name: prof0.name || 'عميل', stars: isC ? 0 : (pickedStars || 5),
        text: txt || (isC ? 'شكوى من العميل' : ''), kind: isC ? 'complaint' : 'review',
        status: isC ? 'open' : '', at: Date.now(), reply: ''
      });
      U.toast(isC ? 'الشكوى وصلت للمطعم' : 'شكرًا على تقييمك', 'ok');
      U.render();
      return;
    }
    if (a === 'openAuth') { if (window.openAuthScreen) window.openAuthScreen(); return; }
    if (a === 'invite') {
      var pf = DB.all('profile')[0];
      if (pf) {
        DB.patch('profile', pf.id, { referrals: Number(pf.referrals || 0) + 1, points: Number(pf.points || 0) + 10 });
        U.toast('اتحسبت دعوة · +10 نقطة لمّة', 'ok');
        U.render();
      }
      return;
    }
    if (a === 'addAddr') {
      var pf2 = DB.all('profile')[0];
      var lbl = (U.val('#addrLabel') || 'عنوان').trim();
      var txt2 = (U.val('#addrText') || '').trim();
      if (!txt2) { U.toast('اكتب العنوان', 'bad'); return; }
      var list = (pf2.addresses || []).concat([{ id: DB.uid('ad'), label: lbl, text: txt2 }]);
      DB.patch('profile', pf2.id, { addresses: list });
      U.toast('اتضاف العنوان', 'ok'); U.render();
      return;
    }
    if (a === 'delAddr') {
      var pf3 = DB.all('profile')[0];
      var id = el.getAttribute('data-id');
      DB.patch('profile', pf3.id, { addresses: (pf3.addresses || []).filter(function (x) { return x.id !== id; }) });
      U.render();
      return;
    }
    if (a === 'askNotify') {
      if (!('Notification' in window)) { U.toast('المتصفح مش بيدعم الإشعارات'); return; }
      Notification.requestPermission().then(function (p) {
        U.toast(p === 'granted' ? 'الإشعارات اتفعّلت' : 'مرفوضة من المتصفح'); U.render();
      });
    }
    if (a === 'signOut') { Session.signOut('customer'); U.go(''); U.render(); }
    if (a === 'setTheme') { U.theme.set(el.getAttribute('data-m')); U.render(); return; }
    if (a === 'resetData') {
      U.confirm('هتمسح كل البيانات اللي على الجهاز؟', 'امسح', function () {
        DB.reset(); Cart.reset(); U.toast('اتمسحت'); U.go('c/home'); U.render();
      }, true);
    }
  });
})();
