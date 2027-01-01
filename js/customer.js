/* ==========================================================================
   لمّة — سطح العميل: الرئيسية، المطعم والمنيو، السلة والطلب
   ========================================================================== */
window.Cart = (function () {
  'use strict';
  var K = 'lamma.cart.v3';
  var state = null;
  function blank() {
    return { restaurantId: null, items: [], type: 'delivery', tableNo: '', notes: '', name: '', phone: '', address: '', payment: 'cash', tip: 0, promo: '', discount: 0, usePoints: false, schedule: 'now' };
  }
  function load() {
    if (state) return state;
    try { state = JSON.parse(localStorage.getItem(K)) || blank(); } catch (e) { state = blank(); }
    if (!state.items) state = blank();
    // جوّه شبكة المطعم: الطلب على الترابيزة اللي في اللينك
    if (window.LAN && LAN.active && LAN.tableFromUrl() && !state.items.length) {
      state.type = 'dinein';
      state.tableNo = LAN.tableFromUrl();
    }
    return state;
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(state)); } catch (e) {} }
  function reset() { state = blank(); save(); }
  function count() { return load().items.reduce(function (s, i) { return s + i.qty; }, 0); }
  function subtotal() { return load().items.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function add(item, restaurantId, opts) {
    var c = load();
    opts = opts || {};
    if (c.restaurantId && c.restaurantId !== restaurantId && c.items.length) {
      U.confirm('السلة فيها طلبات من مطعم تاني. نفضّيها ونبدأ من ' + (DB.restaurant(restaurantId) || {}).name + '؟', 'ابدأ من هنا', function () {
        state = blank(); state.restaurantId = restaurantId; save(); add(item, restaurantId, opts); U.render();
      }, true);
      return false;
    }
    c.restaurantId = restaurantId;
    var sizeName = opts.size || '';
    var extras = opts.extras || [];
    var key = item.id + (sizeName ? '|' + sizeName : '') + (extras.length ? '|' + extras.map(function (e) { return e.name; }).join('+') : '');
    var unit = Number(item.price) + Number(opts.sizeDelta || 0) + extras.reduce(function (s, e) { return s + Number(e.price || 0); }, 0);
    var found = c.items.filter(function (x) { return x.key === key; })[0];
    if (found) found.qty++;
    else c.items.push({ key: key, id: item.id, name: item.name, price: unit, base: item.price, qty: 1, img: item.img, size: sizeName, extras: extras, note: opts.note || '' });
    save();
    if (!opts.silent) U.toast('اتضاف للسلة · ' + item.name, 'ok');
    return true;
  }
  function setQty(id, delta) {
    var c = load();
    var it = c.items.filter(function (x) { return (x.key || x.id) === id; })[0];
    if (!it) return;
    it.qty += delta;
    if (it.qty <= 0) c.items = c.items.filter(function (x) { return (x.key || x.id) !== id; });
    if (!c.items.length) c.restaurantId = null;
    save();
  }
  return {
    get: load, save: save, reset: reset, count: count, subtotal: subtotal, add: add, setQty: setQty
  };
})();

window.Customer = (function () {
  'use strict';
  var esc = U.esc, money = U.money;

  /* ---------------- الهيكل ---------------- */
  function tabbar(active) {
    var c = Cart.count();
    var tabs = [
      { k: 'c/home', ic: 'home', t: 'الرئيسية' },
      { k: 'c/orders', ic: 'orders', t: 'طلباتي' },
      { k: 'c/cart', ic: 'cart', t: 'السلة', badge: c },
      { k: 'c/account', ic: 'user', t: 'حسابي' }
    ];
    return '<nav class="tabbar"><div class="in">' + tabs.map(function (x) {
      return '<a href="#/' + x.k + '" class="' + (active === x.k ? 'on' : '') + '">' +
        U.icon(x.ic, 22, active === x.k ? 2.1 : 1.8) +
        (x.badge ? '<span class="b">' + U.n(x.badge) + '</span>' : '') +
        '<span>' + x.t + '</span></a>';
    }).join('') + '</div></nav>';
  }
  function cartbar() {
    var c = Cart.count();
    if (!c) return '';
    return '<div class="cartbar"><div class="in">' +
      '<div class="grow"><b>' + U.n(c) + ' ' + U.plural(c, 'صنف', 'صنفين', 'أصناف') + '</b>' +
      '<div class="small" style="opacity:.8">' + money(Cart.subtotal()) + '</div></div>' +
      '<button class="go" data-act="goCart">السلة</button></div></div>';
  }
  function head(opts) {
    opts = opts || {};
    return '<header class="c-head">' +
      '<div class="top">' +
        '<div class="wordmark">لمّة</div>' +
        '<button class="iconbtn" data-act="scanQR" aria-label="امسح كود الطاولة" title="امسح كود الطاولة" style="margin-inline-start:6px">' + U.icon('qr', 19) + '</button>' +
        '<nav class="dnav">' +
          '<a href="#/c/home" class="' + (opts.active === 'c/home' ? 'on' : '') + '">الرئيسية</a>' +
          '<a href="#/c/orders" class="' + (opts.active === 'c/orders' ? 'on' : '') + '">طلباتي</a>' +
          '<a href="#/c/budget">بالميزانية</a>' +
          '<a href="#/c/book">حجز طاولة</a>' +
          '<a href="#/c/account" class="' + (opts.active === 'c/account' ? 'on' : '') + '">حسابي</a>' +
        '</nav>' +
        '<div class="spacer"></div>' +
        I18N.btn('on-brand') +
        U.theme.btn('on-brand') +
        '<button class="iconbtn on-brand" data-act="notify" aria-label="الإشعارات">' + U.icon('bell', 19) + '</button>' +
        '<a class="iconbtn on-brand" href="#/c/cart" aria-label="السلة">' + U.icon('cart', 19) +
          (Cart.count() ? '<span class="badge">' + U.n(Cart.count()) + '</span>' : '') + '</a>' +
      '</div>' +
      (opts.noLoc ? '' : locBar()) +
      (opts.search === false ? '' : '<div class="searchbar">' +
        '<div class="fieldbox">' +
          '<span style="color:#a89f96">' + U.icon('search', 19) + '</span>' +
          '<input id="q" type="search" placeholder="دوّر على مطعم أو أكلة" value="' + esc(opts.q || '') + '">' +
        '</div>' +
        '<button class="fbtn" data-act="scanQR" title="امسح كود الترابيزة" aria-label="امسح كود الترابيزة" style="background:var(--surface);color:var(--brand-ink);border:1px solid var(--line)">' + U.icon('qr', 20) + '</button>' +
        '<button class="fbtn" data-act="filters">' + U.icon('filter', 20) + '</button>' +
      '</div>') +
      '</header>';
  }


  /* ---------------- عنوان التوصيل في الهيدر ----------------
     مفيش عنوان مكتوب في الكود. الضيف بيشوف ترابيزته (هو ترابيزة بس)،
     والعميل بيشوف عنوانه المحفوظ، ولو مفيش عنوان بنطلبه منه صريح. */
  function myProfile() { return DB.all('profile')[0] || null; }
  function myAddresses() {
    var p = myProfile() || {};
    var list = (p.addresses || []).filter(function (a) { return a && a.text; });
    return list;
  }
  function selectedAddress() {
    var p = myProfile() || {};
    if (p.address) return p.address;
    var list = myAddresses();
    var def = list.filter(function (a) { return a.selected; })[0] || list[0];
    return def ? def.text : '';
  }
  function locBar() {
    if (U.isGuest()) {
      var tno = (window.LAN && LAN.tableFromUrl && LAN.tableFromUrl()) || (Cart.get() || {}).tableNo || '';
      if (tno) {
        return '<div class="loc">' + U.icon('pin', 15) +
          '<span class="thin">الطلب على ترابيزة</span> <b>' + U.n(tno) + '</b></div>';
      }
      return '<button class="loc" data-act="scanQR" style="border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:14px;padding:8px 12px;font:inherit;font-weight:800;display:flex;align-items:center;gap:7px;width:100%">' +
        U.icon('qr', 17) + '<span>امسح كود الترابيزة عشان تطلب</span>' +
        '<span style="margin-inline-start:auto;opacity:.9">' + U.icon('chev', 15) + '</span></button>';
    }
    var addr = selectedAddress();
    if (!addr) {
      return '<a class="loc" href="#/c/account" style="color:var(--brand-ink)">' + U.icon('pin', 15) +
        '<b>حدد عنوانك</b><span class="chev">' + U.icon('chev', 14) + '</span></a>';
    }
    var list = myAddresses();
    var short = addr.length > 34 ? addr.slice(0, 34) + '…' : addr;
    return '<div class="loc" data-act="addrSwitch" style="cursor:pointer">' + U.icon('pin', 15) +
      '<span class="thin">التوصيل إلى</span> <b>' + esc(short) + '</b>' +
      (list.length > 1 ? '<span class="chev">' + U.icon('chevDown', 14) + '</span>' : '') + '</div>';
  }

  /* ---------------- الرئيسية ---------------- */
  function home(p) {
    var q = (p.query && p.query.q) || '';
    var cat = (p.query && p.query.cat) || 'الكل';
    // المطاعم اللي لسه قيد المراجعة أو مرفوضة مش بتظهر للعميل
    var all = DB.all('restaurants').filter(function (r) { return !r.approval || r.approval === 'approved'; });
    var cuisines = ['الكل'].concat(all.map(function (r) { return r.cuisine; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));

    var f = (p.query && p.query.f) || '';
    var sort = (p.query && p.query.sort) || '';
    function match(r) {
      if (cat !== 'الكل' && r.cuisine !== cat) return false;
      if (f === 'rating' && Number(r.rating) < 4.5) return false;
      if (f === 'open' && !r.open) return false;
      if (f === 'free' && Number(r.deliveryFee) > 0) return false;
      if (!q) return true;
      if ((r.name + ' ' + r.kind).indexOf(q) >= 0) return true;
      return r.menu.some(function (c) { return c.items.some(function (i) { return i.name.indexOf(q) >= 0; }); });
    }
    var list = all.filter(match);
    if (sort === 'rating') list = list.slice().sort(function (a, b) { return b.rating - a.rating; });
    if (sort === 'fast') list = list.slice().sort(function (a, b) { return parseInt(a.deliveryTime) - parseInt(b.deliveryTime); });
    if (sort === 'cheap') list = list.slice().sort(function (a, b) { return a.deliveryFee - b.deliveryFee; });

    var lanBar = LAN.active ? '<div class="card card-pad" style="margin-top:10px;display:flex;gap:9px;align-items:center;background:var(--ok-soft);border-color:transparent">' +
      '<span style="color:var(--ok-ink)">' + U.icon('store', 18) + '</span>' +
      '<div class="grow small" style="font-weight:700">أنت على شبكة المطعم · الطلب بيروح للكاشير على طول' +
      (LAN.tableFromUrl() ? ' · ترابيزة ' + U.n(LAN.tableFromUrl()) : '') + '</div></div>' : '';
    var html = head({ q: q }) +
      '<div class="c-body">' + lanBar +
        '<div class="chips" style="margin-top:2px">' + cuisines.map(function (c) {
          return '<button class="chip ' + (c === cat ? 'on' : '') + '" data-act="cat" data-cat="' + esc(c) + '">' + esc(c === 'الكل' ? I18N.t('الكل') : I18N.cuisine(c)) + '</button>';
        }).join('') + '</div>' +

        '<a href="#/c/assist" class="card" style="margin:14px 0 0;padding:14px;display:flex;gap:11px;align-items:center;background:linear-gradient(135deg,var(--brand),#ff8a4c);border-color:transparent;color:#fff">' +
          '<span style="width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.22);display:grid;place-items:center;flex:0 0 auto">' + U.icon('fire', 20) + '</span>' +
          '<span class="grow" style="min-width:0"><b style="display:block;font-size:14.5px">مساعد لمّة</b>' +
          '<span class="tiny" style="opacity:.95">قول لي عايز إيه — أرشّح لك أكل حقيقي من مطاعم مفتوحة</span></span>' +
          '<span style="opacity:.9">' + U.icon('back', 18) + '</span></a>' +
        '<div class="quick" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 4px">' +
          '<a href="#/c/budget" class="card" style="padding:13px;display:flex;gap:9px;align-items:center">' +
            '<span style="width:34px;height:34px;border-radius:11px;background:var(--brand-soft);color:var(--brand-ink);display:grid;place-items:center">' + U.icon('wallet', 18) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13.5px">اطلب بميزانيتك</b><span class="tiny muted">قول المبلغ وعدد الأفراد</span></span></a>' +
          '<a href="#/c/book" class="card" style="padding:13px;display:flex;gap:9px;align-items:center">' +
            '<span style="width:34px;height:34px;border-radius:11px;background:var(--brand-soft);color:var(--brand-ink);display:grid;place-items:center">' + U.icon('book', 18) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13.5px">' + I18N.t('احجز طاولة') + '</b><span class="tiny muted">تاريخ ووقت وعدد أفراد</span></span></a>' +
        '</div>' +


        '<div class="sec-head"><h2>' + I18N.t('مطاعم قريبة منك') + '</h2><span class="small muted">' + (I18N.get() === 'en' ? U.n(list.length) + ' restaurants' : U.n(list.length) + ' ' + U.plural(list.length, 'مطعم', 'مطعمين', 'مطاعم')) + '</span></div>' +
        '<div class="r-grid">' + (list.length ? list.map(rCard).join('')
          : (all.length ? U.empty('مفيش نتايج للبحث ده', 'search')
                        : U.empty('مفيش مطاعم مسجلة لسه على لمّة — أول مطعم لما ينضم هيظهر هنا', 'store'))) + '</div>' +
        '<div style="height:14px"></div>' +
      '</div>' +
      tabbar('c/home');

    U.mount(html);
    document.body.setAttribute('data-surface', 'customer');
    var input = U.$('#q');
    var t = null;
    U.on(input, 'input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var val = input.value.trim();
        var keep = document.activeElement === input;
        U.go('c/home?q=' + encodeURIComponent(val) + '&cat=' + encodeURIComponent(cat) + '&f=' + f + '&sort=' + sort);
        if (keep) { var i2 = U.$('#q'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }
      }, 220);
    });
  }

  function rCard(r) {
    return '<a class="r-card" href="#/c/r/' + esc(r.id) + '">' +
      '<div class="photo"><img src="' + esc(r.cover) + '" alt="' + esc(r.name) + '" loading="lazy">' +
        (function () {
          var pz = DB.pauseState();
          if (r.open && pz.paused) return '<span class="status closed"><span class="dot"></span>' + I18N.t('الطلبات متوقفة لحد') + ' ' + U.when(pz.to) + '</span>';
          return '<span class="status ' + (r.open ? '' : 'closed') + '"><span class="dot"></span>' + (r.open ? 'مفتوح' : 'مغلق') + '</span>';
        })() +
        '<span class="rate">' + U.icon('star', 12, 0) + ' ' + U.n(r.rating) + '</span>' +
      '</div>' +
      '<div class="meta"><h3>' + esc(r.name) + '</h3><p>' + esc(r.kind) + '</p>' +
        '<div class="line"><span>' + esc(r.deliveryTime) + (I18N.get() === 'en' ? ' min' : ' د') + '</span><span class="sep">·</span><span>' + I18N.t('توصيل') + ' ' + money(r.deliveryFee) + '</span></div>' +
      '</div></a>';
  }

  /* ---------------- صفحة المطعم ---------------- */
  function restaurant(p) {
    var tbl = p && p.query && (p.query.t || p.query.table);
    if (tbl) { var cq = Cart.get(); cq.type = 'dinein'; cq.tableNo = tbl; Cart.save(); }
    // نجيب حالة المطعم المسموح بيها للعميل/الضيف (فاتح، بيسقبل، رسمة الصالة)
    if (p && p.id && DB.loadRestaurantState) {
      DB.loadRestaurantState(p.id).then(function (st) { if (st) U.render(); });
    }
    var r = DB.restaurant(p.id);
    if (r && LAN.active && LAN.state.menu && LAN.state.menu.items && LAN.state.menu.items.length) {
      r = Object.assign({}, r, {
        menu: [{ id: 'lan', name: 'منيو المطعم', items: LAN.state.menu.items.map(function (i) {
          return Object.assign({ available: true }, i);
        }) }]
      });
    }
    if (!r) { U.mount('<div style="padding:40px;text-align:center">المطعم مش موجود</div>'); return; }
    var cat = (p.query && p.query.cat) || 'all';
    var q = (p.query && p.query.q) || '';
    var cats = r.menu;
    var items = [];
    cats.forEach(function (c) {
      if (cat !== 'all' && c.id !== cat) return;
      c.items.forEach(function (i) { if (!q || i.name.indexOf(q) >= 0) items.push(Object.assign({ catName: c.name }, i)); });
    });

    var html =
      '<div class="phone" style="padding-bottom:' + (Cart.count() ? 150 : 96) + 'px">' +
      '<div class="cover"><img src="' + esc(U.photo(r.cover, r.kind || r.name)) + '" alt="" onerror="this.style.display=\'none\'">' +
        '<button class="back" data-act="back">' + U.icon('back', 20) + '</button>' +
        '<span class="fav">' + U.icon('star', 18) + '</span>' +
      '</div>' +
      '<div class="r-info">' +
        ((DB.settings() || {}).busy && r.id === (DB.settings() || {}).restaurantId ? '<div class="card card-pad" style="margin-bottom:12px;background:var(--warn-soft);border-color:transparent">' +
          '<b style="font-size:13.5px;color:var(--warn)">المطعم مزدحم دلوقتي</b>' +
          '<p class="small" style="margin:4px 0 8px">الأكل جوه المطعم متوقف مؤقتًا. التوصيل والاستلام شغالين عادي، أو سجّل في قايمة الانتظار وهناديك.</p>' +
          '<button class="btn btn-sm btn-brand" data-act="joinWait" data-r="' + esc(r.id) + '">سجّل في الانتظار</button></div>' : '') +
        '<div class="row-between"><h1>' + esc(r.name) + '</h1>' +
          (function () {
            var pz = DB.pauseState();
            if (r.open && pz.paused) return '<span class="pill bad"><span class="dot"></span>' + I18N.t('الطلبات متوقفة لحد') + ' ' + U.when(pz.to) + '</span>';
            return '<span class="pill ' + (r.open ? 'ok' : 'bad') + '"><span class="dot"></span>' + (r.open ? 'مفتوح' : 'مغلق') + '</span>';
          })() + '</div>' +
        '<p class="sub">' + esc(r.kind) + ' · ' + esc(r.area) + '</p>' +
        '<div class="facts">' +
          '<span class="pill">' + U.icon('star', 13, 0) + ' ' + U.n(r.rating) + ' (' + U.n(r.reviews) + ')</span>' +
          '<span class="pill">' + U.icon('clock', 13) + ' ' + esc(r.deliveryTime) + ' د</span>' +
          '<span class="pill">' + U.icon('bike', 13) + ' توصيل ' + U.n(r.deliveryFee) + ' ج</span>' +
          '<span class="pill">' + esc(r.hours) + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;background:var(--surface-2);border:1px solid var(--line);border-radius:14px;padding:0 12px;height:44px;margin-top:12px">' +
          '<span style="color:var(--muted)">' + U.icon('search', 18) + '</span>' +
          '<input id="mq" type="search" placeholder="دوّر في منيو ' + esc(r.name) + '" value="' + esc(q) + '" style="flex:1;border:0;outline:none;background:transparent;height:100%">' +
        '</div>' +
      '</div>' +
      '<div class="menu-cats"><button class="chip ' + (cat === 'all' ? 'on' : '') + '" data-act="mcat" data-cat="all">الكل</button>' +
        cats.map(function (c) { return '<button class="chip ' + (cat === c.id ? 'on' : '') + '" data-act="mcat" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>'; }).join('') +
      '</div>' +
      '<div class="menu-list">' + (items.length ? items.map(function (i) { return itemRow(r, i); }).join('') : U.empty('مفيش أصناف بالبحث ده', 'search')) + '</div>' +
      tableBar(r) +
      '</div>' + cartbar() + tabbar('c/home');

    U.mount(html);
    document.body.setAttribute('data-surface', 'customer');
    var mq = U.$('#mq'), t = null;
    U.on(mq, 'input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var v = mq.value.trim();
        U.go('c/r/' + r.id + '?q=' + encodeURIComponent(v) + '&cat=' + encodeURIComponent(cat));
        var i2 = U.$('#mq'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); }
      }, 240);
    });
  }

  function itemRow(r, i) {
    var inCart = Cart.get().items.filter(function (x) { return x.id === i.id; })[0];
    var grams = [];
    if (i.grams && i.grams.meat) grams.push('لحمة ' + U.n(i.grams.meat) + ' جم');
    if (i.grams && i.grams.chicken) grams.push('فراخ ' + U.n(i.grams.chicken) + ' جم');
    if (i.grams && i.grams.rice) grams.push('رز ' + U.n(i.grams.rice) + ' جم');
    if (i.kcal) grams.push(U.n(i.kcal) + ' كالوري');
    var hasOpts = (i.sizes && i.sizes.length > 1) || (i.extras && i.extras.length);
    return '<div class="m-item" data-act="' + (hasOpts ? 'openItem' : 'quickAdd') + '" data-id="' + esc(i.id) + '" data-r="' + esc(r.id) + '">' +
      '<div class="txt"><h4>' + esc(i.name) + '</h4>' +
        '<p class="desc">' + esc(i.desc || '') + '</p>' +
        (grams.length ? '<p class="desc" style="color:var(--brand-ink);font-weight:700">' + grams.join(' · ') + '</p>' : '') +
        '<div class="price">' + money(i.price) + (i.available === false ? ' <small>· خلص</small>' : '') + '</div>' +
      '</div>' +
      '<div class="thumbwrap"><img class="thumb" src="' + esc(U.photo(i.img || r.cover, i.name)) + '" alt="" loading="lazy" onerror="this.src=\'' + IMG_LIB.path(IMG_LIB.guess(i.name, 'koshary')) + '\'">' +
        (i.available === false ? '' :
          inCart
            ? '<div class="qtybox" style="position:absolute;bottom:4px;inset-inline-end:4px;background:var(--surface)"><button data-act="q-" data-id="' + esc(i.id) + '">−</button><span>' + U.n(inCart.qty) + '</span><button data-act="q+" data-id="' + esc(i.id) + '" data-r="' + esc(r.id) + '">+</button></div>'
            : '<button class="addbtn" style="bottom:5px;inset-inline-end:5px" data-act="add" data-id="' + esc(i.id) + '" data-r="' + esc(r.id) + '">' + U.icon('plus', 18, 2.4) + '</button>') +
      '</div></div>';
  }

  function itemSheet(rid, itemId) {
    var r = DB.restaurant(rid);
    var item = null;
    r.menu.forEach(function (c) { c.items.forEach(function (i) { if (i.id === itemId) item = Object.assign({ cat: c.name }, i); }); });
    if (!item) return;
    var grams = [];
    if (item.grams) Object.keys(item.grams).forEach(function (k) {
      var lbl = k === 'meat' ? 'لحمة' : k === 'chicken' ? 'فراخ' : k === 'rice' ? 'رز' : 'نشويات';
      if (item.grams[k]) grams.push('<span class="pill">' + lbl + ' ' + U.n(item.grams[k]) + ' جم</span>');
    });
    if (item.kcal) grams.push('<span class="pill">' + U.n(item.kcal) + ' كالوري</span>');

    var sizes = (item.sizes && item.sizes.length) ? item.sizes : [{ name: '', delta: 0 }];
    var extras = item.extras || [];
    var picked = { size: sizes[0], extras: [], qty: 1 };

    function body() {
      return '<div style="display:flex;gap:12px;align-items:flex-start">' +
        '<img src="' + esc(item.img || r.cover) + '" style="width:96px;height:96px;border-radius:16px;object-fit:cover">' +
        '<div class="grow"><h3 style="margin:0 0 3px;font-size:17px">' + esc(item.name) + '</h3>' +
          '<p class="small muted" style="margin:0 0 6px">' + esc(item.desc || '') + '</p>' +
          '<div class="row" style="gap:5px;flex-wrap:wrap">' + grams.join('') + '</div>' +
        '</div></div>' +
        (sizes.length > 1 ? '<div class="sec-head"><h2 style="font-size:14px">الحجم</h2></div>' +
          '<div class="chips">' + sizes.map(function (s) {
            return '<button class="chip ' + (picked.size.name === s.name ? 'on' : '') + '" data-act="sz" data-n="' + esc(s.name) + '" data-d="' + s.delta + '">' +
              esc(s.name) + (s.delta ? ' +' + U.n(s.delta) + ' ج' : '') + '</button>';
          }).join('') + '</div>' : '') +
        (extras.length ? '<div class="sec-head"><h2 style="font-size:14px">إضافات</h2></div>' +
          '<div class="chips">' + extras.map(function (x) {
            var on = picked.extras.some(function (e) { return e.name === x.name; });
            return '<button class="chip ' + (on ? 'on' : '') + '" data-act="ex" data-n="' + esc(x.name) + '" data-p="' + x.price + '">' +
              esc(x.name) + ' +' + U.n(x.price) + ' ج</button>';
          }).join('') + '</div>' : '') +
        '<div class="divider"></div>' +
        '<div class="field"><label>ملاحظات على الصنف</label><textarea class="textarea" id="itemNote" placeholder="مثلاً: من غير بصل"></textarea></div>' +
        '<div class="row-between" style="margin-top:6px">' +
          '<div class="qtybox" style="height:44px"><button data-act="isheet-" style="width:40px;height:42px">−</button><span id="isheetQty" style="font-size:16px">1</span><button data-act="isheet+" style="width:40px;height:42px">+</button></div>' +
          '<button class="btn btn-brand grow" style="margin-inline-start:10px" id="addToCart" data-act="sheetAdd">أضف للسلة · ' + money(unitPrice()) + '</button>' +
        '</div>';
    }
    function unitPrice() {
      return Number(item.price) + Number(picked.size.delta || 0) +
        picked.extras.reduce(function (s, e) { return s + Number(e.price); }, 0);
    }

    U.modal(body(), {
      after: function () {
        // تفويض على #modal: بيتنضف مع كل مودال، فمافيش مستمعين متراكمة
        U.delegate(U.$('#modal'), 'click', function (b) {
          var a = b.getAttribute('data-act');
          if (a === 'isheet+') { picked.qty++; repaint(); }
          if (a === 'isheet-') { picked.qty = Math.max(1, picked.qty - 1); repaint(); }
          if (a === 'sz') {
            picked.size = sizes.filter(function (s) { return s.name === b.getAttribute('data-n'); })[0] || sizes[0];
            repaint();
          }
          if (a === 'sheetAdd') {
            var note = (U.$('#itemNote') || {}).value || '';
            for (var k = 0; k < picked.qty; k++) {
              Cart.add(item, rid, { size: sizes.length > 1 ? picked.size.name : '', sizeDelta: picked.size.delta, extras: picked.extras, note: note.trim() });
            }
            U.closeModal();
            U.render();
            return;
          }
          if (a === 'ex') {
            var nm = b.getAttribute('data-n'), pr = Number(b.getAttribute('data-p'));
            var has = picked.extras.some(function (x) { return x.name === nm; });
            if (has) picked.extras = picked.extras.filter(function (x) { return x.name !== nm; });
            else picked.extras.push({ name: nm, price: pr });
            repaint();
          }
        });
      }
    });
    function repaint() {
      var note = (U.$('#itemNote') || {}).value || '';
      U.$('#modal').innerHTML = '<div class="scrim"></div><div class="sheetbox"><div class="grab"></div>' + body() + '</div>';
      var nt = U.$('#itemNote');
      if (nt) nt.value = note;
      U.$('#isheetQty').textContent = U.n(picked.qty);
      U.$('#addToCart').textContent = 'أضف للسلة · ' + money(unitPrice() * picked.qty);
    }
  }

  /* ---------------- مسح كود الطاولة بالكاميرا ---------------- */
  var scanStream = null, scanTimer = null, scanBusy = false;

  function stopScan() {
    if (scanTimer) { clearTimeout(scanTimer); scanTimer = null; }
    if (scanStream) {
      scanStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
      scanStream = null;
    }
    scanBusy = false;
  }

  function scanMsg(txt, bad) {
    var el = U.$('#scanState');
    if (el) { el.textContent = txt; el.style.color = bad ? 'var(--danger)' : 'var(--muted)'; }
  }

  // الكود اللي المطعم بيطبعه = لينك فيه المطعم ورقم الطاولة
  function applyCode(raw) {
    var m = String(raw || '').trim().match(/([a-zA-Z0-9_-]+)\/(\d+)\/?$/);
    if (!m) { scanMsg('الكود ده مش كود ترابيزة من لمّة', true); return false; }
    var rid = m[1], no = Number(m[2]);
    var rest = DB.restaurant(rid);
    if (!rest) { scanMsg('المطعم ده مش موجود على لمّة', true); return false; }
    if (rest.open === false) { scanMsg(rest.name + ' مقفول دلوقتي', true); return false; }
    var pz = DB.pauseState();
    if (pz.paused) { scanMsg('الطلبات متوقفة مؤقتًا لحد ' + U.when(pz.to), true); return false; }
    var tb = DB.where('tables', function (t) { return t.restaurantId === rest.id && String(t.no) === String(no); })[0];
    if (!tb) { scanMsg('الطاولة دي مش موجودة في المطعم ده', true); return false; }
    if (tb.status !== 'free') { scanMsg('الطاولة دي مشغولة دلوقتي، كلّم المطعم', true); return false; }
    var c0 = Cart.get();
    c0.type = 'dinein'; c0.tableNo = tb.no; Cart.save();
    stopScan();
    U.closeModal();
    U.toast(esc(rest.name) + ' · الطاولة ' + U.n(tb.no) + ' اتحددت', 'ok');
    U.go('c/r/' + rest.id);
    return true;
  }

  function scanSheet() {
    U.modal('<h3 style="margin:0 0 4px;font-size:17px">امسح كود الطاولة</h3>' +
      '<p class="small muted" style="margin:0 0 12px">وجّه الكاميرا ناحية الكود اللي على الترابيزة.</p>' +
      '<div style="position:relative;border-radius:18px;overflow:hidden;background:#000;aspect-ratio:4/3">' +
        '<video id="scanVideo" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover"></video>' +
        '<div style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none">' +
          '<div style="width:62%;aspect-ratio:1;border:3px solid rgba(255,255,255,.85);border-radius:16px"></div>' +
        '</div>' +
      '</div>' +
      '<div class="tiny" id="scanState" style="margin:8px 0 0;color:var(--muted)">بنجهّز الكاميرا…</div>' +
      '<div class="field" style="margin-top:12px"><label>أو اكتب الكود</label>' +
        '<input class="input" id="scanCode" placeholder="https://…/t/…/5"></div>' +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn-brand grow" data-act="scanDo">تأكيد الكود</button>' +
        '<button class="btn btn-ghost" data-close data-act="scanClose">إلغاء</button>' +
      '</div>', {
      wide: true,
      after: function () {
        startCamera();
        U.delegate(U.$('#modal'), 'click', function (el) {
          var act = el.getAttribute('data-act');
          if (act === 'scanClose') { stopScan(); return; }
          if (act === 'scanDo') { applyCode(U.val('#scanCode')); }
        });
      }
    });
  }

  function startCamera() {
    var video = U.$('#scanVideo');
    if (!video) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      scanMsg('الجهاز ده مفيش فيه كاميرا متاحة — اكتب الكود تحت', true);
      return;
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (stream) {
        scanStream = stream;
        video.srcObject = stream;
        var play = video.play();
        if (play && play.catch) play.catch(function () {});
        scanMsg('وجّه الكاميرا ناحية الكود');
        scanLoop(video);
      })
      .catch(function (err) {
        var n = (err && err.name) || '';
        if (n === 'NotAllowedError' || n === 'SecurityError') scanMsg('السماح بالكاميرا مرفوض — تقدر تسمح من إعدادات المتصفح، أو تكتب الكود تحت', true);
        else if (n === 'NotFoundError' || n === 'OverconstrainedError') scanMsg('مفيش كاميرا على الجهاز ده — اكتب الكود تحت', true);
        else if (n === 'NotReadableError') scanMsg('الكاميرا مشغولة ببرنامج تاني — اقفلها وارجع، أو اكتب الكود تحت', true);
        else scanMsg('مش قادر أشغّل الكاميرا — اكتب الكود تحت', true);
      });
  }

  function scanLoop(video) {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var detector = (window.BarcodeDetector && !window.__noBarcodeDetector) ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;

    function step() {
      if (!scanStream) return;
      if (video.readyState === 4 && !scanBusy) {
        scanBusy = true;
        var done = function (txt) {
          scanBusy = false;
          if (txt) { if (applyCode(txt)) return; }
          scanTimer = setTimeout(step, 300);
        };
        if (detector) {
          detector.detect(video).then(function (codes) {
            done(codes && codes.length ? codes[0].rawValue : null);
          }).catch(function () { window.__noBarcodeDetector = true; detector = null; done(null); });
        } else if (window.jsQR) {
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          var img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          var res = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          done(res && res.data ? res.data : null);
        } else {
          scanBusy = false;
          scanMsg('الجهاز ده مش بيدعم المسح — اكتب الكود تحت', true);
          return;
        }
        return;
      }
      scanTimer = setTimeout(step, 300);
    }
    step();
  }

  /* ---------------- الترابيزة: نادي الويتر / الحساب / مشيت ---------------- */
  function tableNo() {
    var t = (window.LAN && LAN.tableFromUrl && LAN.tableFromUrl()) || (Cart.get() || {}).tableNo || '';
    return t ? String(t) : '';
  }
  function tableBar(r) {
    var no = tableNo();
    if (!no || !r) return '';
    return '<div class="card card-pad" style="margin:12px 0 0">' +
      '<div class="row-between" style="margin-bottom:10px"><b style="font-size:14px">انت على ترابيزة ' + U.n(no) + '</b>' +
        '<span class="tiny muted">' + esc(r.name) + '</span></div>' +
      '<div class="row" style="gap:8px">' +
        (tableHasOrder(r.id, no)
          ? '<button class="btn btn-brand grow" data-act="addToTableOrder" data-r="' + esc(r.id) + '">أضف للطلب</button>'
          : '<button class="btn btn-brand grow" data-act="callWaiter" data-r="' + esc(r.id) + '" data-t="' + esc(no) + '">نادي الويتر</button>') +
        '<button class="btn btn-ghost grow" data-act="askBill" data-r="' + esc(r.id) + '" data-t="' + esc(no) + '">الحساب</button>' +
      '</div>' +
      '<button data-act="leftTable" data-r="' + esc(r.id) + '" data-t="' + esc(no) + '" ' +
        'style="margin-top:10px;background:none;border:0;padding:0;font:inherit;font-size:12.5px;color:var(--muted);text-decoration:underline;cursor:pointer">مشيت · فضّي الترابيزة</button>' +
      '</div>';
  }
  function tableHasOrder(rid, no) {
    return DB.all('orders').some(function (o) {
      return o.restaurantId === rid && String(o.tableNo) === String(no) &&
        ['done', 'delivered', 'canceled', 'cancelled'].indexOf(String(o.status || '')) < 0;
    });
  }
  function freeTable(lr, lt) {
    var done = function () { U.toast('تمام، الترابيزة فضيت', 'ok'); U.go('c/home'); };
    var trow = DB.all('tables').filter(function (t) { return t.restaurantId === lr && Number(t.no) === Number(lt); })[0];
    var tcode = (trow && trow.orderCode) || '';
    if (!tcode) {
      var myOrd = DB.all('orders').filter(function (o) { return o.restaurantId === lr && Number(o.tableNo) === Number(lt) && o.code; })[0];
      if (myOrd) tcode = myOrd.code;
    }
    if (window.SB && SB.rpc) SB.rpc('table_free', { p_restaurant: lr, p_table: Number(lt), p_code: tcode || null }).then(done).catch(done);
    else done();
  }

  function sendTableCall(rid, no, kind, okMsg) {
    if (!(window.SB && SB.insert)) { U.toast('محتاج نت عشان تبعت النداء', 'bad'); return; }
    SB.insert('table_calls', { restaurant_id: rid, table_no: Number(no), kind: kind })
      .then(function () { U.toast(okMsg, 'ok'); })
      .catch(function () { U.toast('النداء ما وصلش، جرّب تاني', 'bad'); });
  }

  /* ---------------- السلة والطلب ---------------- */
  function cart() {
    var c = Cart.get();
    var r = c.restaurantId ? DB.restaurant(c.restaurantId) : null;
    if (!c.items.length) {
      U.mount('<div class="phone narrow">' + head({ noLoc: true, search: false }) +
        '<div class="c-body" style="padding-top:40px">' +
        '<div style="text-align:center;padding:30px 10px">' +
          '<div style="width:74px;height:74px;border-radius:50%;background:var(--surface-2);display:grid;place-items:center;margin:0 auto 14px;color:var(--muted)">' + U.icon('cart', 32) + '</div>' +
          '<h3 style="margin:0 0 4px">السلة فاضية</h3>' +
          '<p class="small muted">اختار مطعم وابدأ تضيف أصناف.</p>' +
          '<a class="btn btn-brand" style="margin-top:14px" href="#/c/home">اتفرج على المطاعم</a>' +
        '</div></div>' + tabbar('c/cart'));
      document.body.setAttribute('data-surface', 'customer');
      return;
    }
    var cartTotal = orderTotal();
    var methods = (r.paymentMethods || ['cash']).map(function (m) {
      var lbl = { cash: 'كاش عند الاستلام', instapay: 'إنستاباي', vodafone: 'فودافون كاش', visa: 'فيزا' }[m] || m;
      return '<button class="chip ' + (c.payment === m ? 'on' : '') + '" data-act="pay" data-pay="' + m + '">' + lbl + '</button>';
    }).join('');

    var html = '<div class="phone narrow">' +
      '<header class="c-head" style="padding-bottom:16px"><div class="top">' +
        '<button class="iconbtn on-brand" data-act="back">' + U.icon('back', 19) + '</button>' +
        '<b style="font-size:17px">السلة والطلب</b><div class="spacer"></div>' +
        '<button class="iconbtn on-brand" data-act="clearCart" aria-label="فضّي السلة">' + U.icon('trash', 18) + '</button>' +
      '</div>' +
      (r ? '<div class="loc" style="justify-content:flex-start;margin:6px 0 0">' + U.icon('store', 15) + '<b>' + esc(r.name) + '</b><span class="thin">· ' + esc(r.branch) + '</span></div>' : '') +
      '</header>' +

      '<div class="c-body"><div class="cart-2col"><div class="main">' +
        '<div class="card card-pad" style="margin-top:12px">' +
          c.items.map(function (i) {
            return '<div class="c-line">' +
              '<img src="' + esc(U.photo(i.img, i.name)) + '" style="width:46px;height:46px;border-radius:12px;object-fit:cover">' +
              '<div class="n"><b>' + esc(i.name) + (i.size ? ' · ' + esc(i.size) : '') + '</b><span>' + money(i.price) +
                (i.extras && i.extras.length ? ' · ' + esc(i.extras.map(function (x) { return x.name; }).join(' + ')) : '') +
                (i.note ? ' · ' + esc(i.note) : '') + '</span></div>' +
              '<div class="qtybox"><button data-act="q-" data-id="' + esc(i.key || i.id) + '">−</button><span>' + U.n(i.qty) + '</span><button data-act="q+" data-id="' + esc(i.key || i.id) + '">+</button></div>' +
              '<b style="min-width:56px;text-align:end">' + money(i.price * i.qty) + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">نوع الطلب</h2></div>' +
        '<div class="seg">' +
          (U.isGuest()
            ? '<button class="on" data-act="otype" data-t="dinein">على الترابيزة</button>' +
              '<span class="tiny muted" style="align-self:center;margin-inline-start:8px">الدليفري والاستلام محتاجين حساب</span>'
            : '<button class="' + (c.type === 'delivery' ? 'on' : '') + '" data-act="otype" data-t="delivery">دليفري</button>' +
              '<button class="' + (c.type === 'pickup' ? 'on' : '') + '" data-act="otype" data-t="pickup">استلام</button>' +
              '<button class="' + (c.type === 'dinein' ? 'on' : '') + '" data-act="otype" data-t="dinein">على الترابيزة</button>') +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">وقت الطلب</h2></div>' +
        '<div class="chips">' +
          [['now', 'دلوقتي'], ['30', 'بعد 30 دقيقة'], ['60', 'بعد ساعة'], ['120', 'بعد ساعتين']].map(function (x) {
            return '<button class="chip ' + ((c.schedule || 'now') === x[0] ? 'on' : '') + '" data-act="sched" data-v="' + x[0] + '">' + x[1] + '</button>';
          }).join('') +
        '</div>' +
        ((c.schedule && c.schedule !== 'now') ? '<p class="tiny muted" style="margin:6px 0 0">المطعم هيبدأ يجهز الطلب الساعة ' + U.time(Date.now() + Number(c.schedule) * 60000) + '</p>' : '') +
        (c.type === 'dinein' ? '<div class="field" style="margin-top:12px"><label>رقم الترابيزة</label>' +
          '<select class="select" id="tableNo"><option value="">اختار الترابيزة</option>' +
          DB.where('tables', function (t) { return t.restaurantId === r.id; }).map(function (t) {
            return '<option value="' + t.no + '" ' + (String(c.tableNo) === String(t.no) ? 'selected' : '') + '>ترابيزة ' + t.no + ' · ' + (t.seats) + ' أفراد' + (t.status === 'busy' ? ' (مشغولة)' : '') + '</option>';
          }).join('') + '</select></div>' : '') +

        '<div class="sec-head"><h2 style="font-size:15px">بيانات الطلب</h2></div>' +
        '<div class="card card-pad">' +
          '<div class="field"><label>الاسم</label><input class="input" id="cName" value="' + esc(c.name || (Session.get('customer') || {}).name || '') + '" placeholder="اسمك"></div>' +
          '<div class="field"><label>الموبايل</label><input class="input" id="cPhone" inputmode="tel" value="' + esc(c.phone || (Session.get('customer') || {}).phone || '') + '" placeholder="01001234567"></div>' +
          (c.type === 'delivery' ? '<div class="field" style="margin-bottom:0"><label>العنوان</label><textarea class="textarea" id="cAddr" placeholder="شارع الجمهورية، سوهاج">' + esc(c.address) + '</textarea></div>' : '') +
        '</div>' +

        '<div class="sec-head"><h2 style="font-size:15px">الدفع</h2></div>' +
        '<div class="chips">' + methods + '</div>' +
        (c.payment !== 'cash' && c.payment !== 'visa' ? '<div class="card card-pad" style="margin-top:10px">' +
          '<p class="small" style="margin:0 0 6px">حوّل على <b>' + esc(c.payment === 'instapay' ? (r.instapay || '-') : (r.vodafoneCash || '-')) + '</b> وارفع صورة التحويل.</p>' +
          '<label class="btn btn-soft btn-sm" style="cursor:pointer">' + U.icon('upload', 16) + ' ارفع إثبات التحويل' +
            '<input type="file" id="proof" accept="image/*" hidden></label>' +
          '<span class="small muted" id="proofName" style="margin-inline-start:8px">' + (c.proof ? esc(c.proof) : 'مفيش ملف') + '</span>' +
        '</div>' : '') +

        '<div class="sec-head"><h2 style="font-size:15px">بقشيش للمندوب</h2></div>' +
        '<div class="chips">' + [0, 5, 10, 15].map(function (v) {
          return '<button class="chip ' + (Number(c.tip) === v ? 'on' : '') + '" data-act="tip" data-v="' + v + '">' + (v ? U.n(v) + ' ج' : 'بدون') + '</button>';
        }).join('') + '</div>' +

        '<div class="card card-pad" style="margin-top:14px">' +
          '<div class="row-between"><div><b style="font-size:13.5px">نقاط لمّة</b>' +
            '<div class="tiny muted">عندك ' + U.n(profileNow().points || 0) + ' نقطة · كل 10 نقاط = 1 ج.م</div></div>' +
            '<div class="switch ' + (Cart.get().usePoints ? 'on' : '') + '" data-act="usePoints"></div></div>' +
        '</div>' +
        '</div><div class="side">' +
        '<div class="card card-pad" style="margin-top:14px">' +
          '<div class="row" style="gap:8px;margin-bottom:10px">' +
            '<input class="input" id="promo" placeholder="كود خصم" value="' + esc(c.promo) + '" style="flex:1">' +
            '<button class="btn btn-sm" data-act="applyPromo">تطبيق</button>' +
          '</div>' +
          '<div class="tiny" id="promoErr" style="margin:-4px 0 8px"></div>' +
          '<div class="totals">' +
            '<div class="t"><span>الإجمالي الفرعي</span><span>' + money(Cart.subtotal()) + '</span></div>' +
            (c.type === 'delivery' ? '<div class="t"><span>التوصيل</span><span>' + money(r.deliveryFee) + '</span></div>' : '') +
            (Number(c.tip) ? '<div class="t"><span>بقشيش</span><span>' + money(c.tip) + '</span></div>' : '') +
            (c.discount ? '<div class="t" style="color:var(--ok-ink)"><span>خصم' + (c.promo ? ' (' + esc(c.promo) + ')' : '') + '</span><span>− ' + money(c.discount) + '</span></div>' : '') +
            '<div class="t big"><span>الإجمالي</span><span>' + money(cartTotal) + '</span></div>' +
            (pointsValue() ? '<div class="t" style="color:var(--ok-ink)"><span>خصم نقاط لمّة (' + U.n(pointsValue() * 10) + ' نقطة)</span><span>− ' + money(pointsValue()) + '</span></div>' : '') +
            '<div class="t" style="color:var(--brand-ink);font-weight:700"><span>هتكسب مع الطلب</span><span>' + U.n(Math.floor(cartTotal / 10)) + ' نقطة لمّة</span></div>' +
          '</div>' +
        '</div>' +
        '<div style="height:16px"></div>' +
        '<button class="btn btn-brand btn-lg btn-block" data-act="placeOrder">تأكيد الطلب · ' + money(cartTotal) + '</button>' +
        '<p class="tiny muted center" style="margin:10px 0 24px">الطلب بيوصل للمطعم على طول، والدفع كاش أو تحويل حسب اللي المطعم مفعّله.</p>' +
        '</div></div></div></div>' + tabbar('c/cart');

    U.mount(html);
    document.body.setAttribute('data-surface', 'customer');

    U.on(U.$('#proof'), 'change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var cc = Cart.get(); cc.proof = f.name; Cart.save();
      U.$('#proofName').textContent = f.name;
      U.toast('اترفق إثبات التحويل', 'ok');
    });
    ['cName', 'cPhone', 'cAddr'].forEach(function (id) {
      var el = U.$('#' + id);
      if (!el) return;
      U.on(el, 'input', function () {
        var cc = Cart.get();
        if (id === 'cName') cc.name = el.value;
        if (id === 'cPhone') cc.phone = el.value;
        if (id === 'cAddr') cc.address = el.value;
        Cart.save();
      });
    });
    U.on(U.$('#tableNo'), 'change', function (e) { var cc = Cart.get(); cc.tableNo = e.target.value; Cart.save(); });
  }

  function profileNow() { return DB.all('profile')[0] || { points: 0 }; }
  function pointsValue() {
    var c = Cart.get();
    if (!c.usePoints) return 0;
    var balance = Number(profileNow().points || 0);
    var cap = Cart.subtotal() + (c.type === 'delivery' ? (DB.restaurant(c.restaurantId) || { deliveryFee: 0 }).deliveryFee : 0) - Number(c.discount || 0);
    return Math.min(Math.floor(balance / 10), Math.max(0, Math.floor(cap)));
  }

  function orderTotal() {
    var c = Cart.get();
    var r = c.restaurantId ? DB.restaurant(c.restaurantId) : { deliveryFee: 0 };
    return Math.max(0, Cart.subtotal() + (c.type === 'delivery' ? r.deliveryFee : 0) + Number(c.tip || 0) - Number(c.discount || 0) - pointsValue());
  }

  function placeOrder() {
    var c = Cart.get();
    var r = DB.restaurant(c.restaurantId);
    var s = DB.settings();
    if (!c.items.length) { U.toast('السلة فاضية', 'bad'); return; }
    if (U.isGuest() && c.type !== 'dinein') { U.requireAccount('الطلب دليفري أو استلام'); return; }
    if (r && r.open === false) { U.toast('المطعم مقفول دلوقتي', 'bad'); return; }
    if (s && s.accepting === false) { U.toast('المطعم مش بيستقبل طلبات دلوقتي', 'bad'); return; }
    var pz0 = DB.pauseState();
    if (pz0.paused) { U.toast('الطلبات متوقفة لحد ' + U.when(pz0.to), 'bad'); return; }

    // القيم من اللي المستخدم شايفه في الفورم (مش من الحالة المخزنة)
    var name = (U.$('#cName') ? U.val('#cName') : c.name || '').trim();
    var phone = (U.$('#cPhone') ? U.val('#cPhone') : c.phone || '').trim();
    var addr = (U.$('#cAddr') ? U.val('#cAddr') : c.address || '').trim();
    var tableNo = U.$('#tableNo') ? U.val('#tableNo') : c.tableNo;

    if (!name) { U.toast('اكتب الاسم', 'bad'); return; }
    if (!/^0\d{9,10}$/.test(phone)) { U.toast('رقم الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
    if (c.type === 'delivery' && !addr) {
      U.toast('اكتب عنوان التوصيل الأول', 'bad');
      if (!U.$('#cAddr')) U.go('c/account');
      return;
    }
    if (c.type === 'dinein' && !tableNo) { U.toast('اختار رقم الترابيزة', 'bad'); return; }

    // النقاط بتتحسب قبل ما السلة تتفضى
    var usedPoints = pointsValue();
    var total = orderTotal();

    // لو في طلب شغال لنفس المطعم، الأصناف بتتضاف عليه مش طلب جديد
    var active = DB.all('orders').filter(function (o) {
      return o.restaurantId === r.id && o.source === 'customer' && ['new', 'preparing', 'ready'].indexOf(o.status) >= 0;
    })[0];
    if (active) {
      DB.appendItems(active.id, c.items, { customerName: name, phone: phone, notes: c.notes || '' });
      var prof2 = profileNow();
      if (prof2 && prof2.id) {
        DB.patch('profile', prof2.id, { points: Math.max(0, Number(prof2.points || 0) - usedPoints * 10 + Math.floor(total / 10)) });
      }
      Cart.reset();
      U.toast('اتضافت على طلبك ' + active.code, 'ok');
      U.go('c/track/' + active.id);
      return;
    }

    var me = (!U.isGuest() && window.SB && SB.user) ? SB.user() : null;
    var order = DB.createOrder({
      restaurantId: r.id, customerId: me ? me.id : null, type: c.type, tableNo: c.type === 'dinein' ? tableNo : null,
      customerName: name, phone: phone, address: c.type === 'delivery' ? addr : '',
      notes: c.notes || '', items: c.items, deliveryFee: r.deliveryFee, tip: Number(c.tip || 0),
      payment: c.payment, proof: c.proof || null, discount: Number(c.discount || 0),
      pointsDiscount: usedPoints,
      scheduledAt: (c.schedule && c.schedule !== 'now') ? Date.now() + Number(c.schedule) * 60000 : null
    });

    // أول طلب دليفري: العنوان بيتحفظ في الحساب وبيتعدل من «حسابي» بعد كده
    if (c.type === 'delivery' && addr) {
      var pr3 = DB.all('profile')[0];
      if (pr3 && !pr3.address) {
        DB.patch('profile', pr3.id, { address: addr, addresses: [{ id: 'ad-home', label: 'البيت', text: addr }] });
        if (DB.saveCustomer) DB.saveCustomer();
      }
    }
    if (window.NOTIFY) { NOTIFY.rememberOrder(order.id); NOTIFY.ask(); }
    if (c.type === 'dinein' && tableNo) {
      var t = DB.where('tables', function (x) { return x.restaurantId === r.id && String(x.no) === String(tableNo); })[0];
      if (t) DB.patch('tables', t.id, { status: 'busy', orderCode: order.code, since: Date.now() });
    }

    // نقاط لمّة + كارت الختم
    var prof = profileNow();
    if (prof && prof.id) {
      var earned = Math.floor(total / 10);
      var drinks = 0;
      order.items.forEach(function (i) { if (/كولا|عصير|شاي|قهوة|مياه|ليمون|مينت|مشروب/.test(i.name)) drinks += i.qty; });
      var stamps = Number(prof.stamps || 0) + drinks;
      var freeDrink = 0;
      if (stamps >= 10) { stamps -= 10; freeDrink = 1; }
      DB.patch('profile', prof.id, {
        points: Math.max(0, Number(prof.points || 0) - usedPoints * 10 + earned),
        stamps: stamps, freeDrinks: Number(prof.freeDrinks || 0) + freeDrink
      });
    }

    if (LAN.active) {
      LAN.postOrder(order).then(function (res) {
        if (res && res.ok) {
          DB.patch('orders', order.id, { code: res.code || order.code, total: res.total || order.total, source: 'table', synced: true });
          U.render();
        }
      });
    }
    Cart.reset();
    U.go('c/track/' + order.id);
  }

  /* ---------------- أكشنات مشتركة ---------------- */
  function bindCommon(root) {
    U.delegate(root, 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'theme') { U.theme.toggle(); U.render(); }
      if (act === 'scanQR') { scanSheet(); }
      if (act === 'back') { U.back('c/home'); }
      if (act === 'cat') {
        var cq = U.current().params.query || {};
        U.go('c/home?cat=' + encodeURIComponent(el.getAttribute('data-cat')) + '&q=' + encodeURIComponent(cq.q || '') + '&f=' + (cq.f || '') + '&sort=' + (cq.sort || ''));
      }
      if (act === 'mcat') {
        var cur = U.current();
        U.go('c/r/' + cur.params.id + '?cat=' + encodeURIComponent(el.getAttribute('data-cat')));
      }
      if (act === 'add') {
        var rid = el.getAttribute('data-r'), iid = el.getAttribute('data-id');
        var r = DB.restaurant(rid);
        var item = null;
        r.menu.forEach(function (c) { c.items.forEach(function (i) { if (i.id === iid) item = i; }); });
        if (item) { Cart.add(item, rid); U.render(); }
      }
      if (act === 'q+') {
        var rid2 = el.getAttribute('data-r');
        var iid2 = el.getAttribute('data-id');
        if (rid2) {
          var rr = DB.restaurant(rid2), it = null;
          rr.menu.forEach(function (c) { c.items.forEach(function (i) { if (i.id === iid2) it = i; }); });
          if (it) Cart.add(it, rid2);
        } else Cart.setQty(iid2, 1);
        U.render();
      }
      if (act === 'q-') { Cart.setQty(el.getAttribute('data-id'), -1); U.render(); }
      if (act === 'openItem') { itemSheet(el.getAttribute('data-r'), el.getAttribute('data-id')); }
      if (act === 'goCart') { U.go('c/cart'); }
      if (act === 'joinWait') {
        var prof = DB.all('profile')[0] || {};
        DB.add('waitlist', {
          restaurantId: el.getAttribute('data-r'), name: prof.name || 'عميل',
          phone: prof.phone || '', people: 2, at: Date.now(), status: 'waiting'
        });
        U.toast('انت سجلت في الانتظار · هناديك', 'ok');
      }
      if (act === 'addrSwitch') {
        var list = myAddresses();
        if (list.length < 2) { U.go('c/account'); return; }
        U.modal('<h3 style="margin:0 0 10px;font-size:17px">عنوان التوصيل</h3>' +
          list.map(function (a, i) {
            return '<button class="btn btn-ghost btn-block" style="margin-bottom:8px;justify-content:flex-start" data-act="addrPick" data-i="' + i + '">' +
              esc(a.label || 'عنوان') + ' — ' + esc(a.text) + '</button>';
          }).join('') +
          '<button class="btn btn-brand btn-block" data-act="addrNew">عنوان جديد</button>');
        return;
      }
      if (act === 'addrPick') {
        var idx = Number(el.getAttribute('data-i'));
        var prof = myProfile(); if (!prof) return;
        var l2 = myAddresses().map(function (a, i) { return Object.assign({}, a, { selected: i === idx }); });
        DB.patch('profile', prof.id, { addresses: l2, address: (l2[idx] || {}).text || prof.address });
        U.closeModal(); U.render();
        return;
      }
      if (act === 'addrNew') { U.closeModal(); U.go('c/account'); return; }
      if (act === 'otype') {
        var want = el.getAttribute('data-t');
        if (U.isGuest() && want !== 'dinein') { U.requireAccount('الطلب دليفري أو استلام'); return; }
        var cc = Cart.get(); cc.type = want; Cart.save(); U.render();
      }
      if (act === 'pay') { var c2 = Cart.get(); c2.payment = el.getAttribute('data-pay'); Cart.save(); U.render(); }
      if (act === 'tip') { var c3 = Cart.get(); c3.tip = Number(el.getAttribute('data-v')); Cart.save(); U.render(); }
      if (act === 'sched') { var c6 = Cart.get(); c6.schedule = el.getAttribute('data-v'); Cart.save(); U.render(); }
      if (act === 'usePoints') { var c5 = Cart.get(); c5.usePoints = !c5.usePoints; Cart.save(); U.render(); }
      if (act === 'applyPromo') {
        var code = (U.val('#promo') || '').trim().toUpperCase();
        var c4 = Cart.get();
        if (!code) { c4.promo = ''; c4.discount = 0; Cart.save(); U.toast('اتشال الخصم'); U.render(); return; }
        var offer = DB.all('offers').filter(function (o) { return o.active && o.code && o.code.toUpperCase() === code; })[0];
        if (!offer) {
          var errEl = U.$('#promoErr');
          if (errEl) { errEl.textContent = 'الكود مش شغال أو منتهي'; errEl.style.color = 'var(--danger)'; }
          U.toast('الكود مش شغال', 'bad');
          return;
        }
        c4.promo = code;
        c4.discount = offer.type === 'percent' ? Math.round(Cart.subtotal() * offer.value / 100) : Number(offer.value);
        Cart.save(); U.toast('اتطبق الخصم', 'ok'); U.render();
      }
      if (act === 'clearCart') {
        U.confirm('نفضّي السلة؟', 'فضّي', function () { Cart.reset(); U.render(); }, true);
      }
      if (act === 'placeOrder') { placeOrder(); }
      if (act === 'quickAdd') {
        var qr = DB.restaurant(el.getAttribute('data-r'));
        var qi = null;
        if (qr) qr.menu.forEach(function (c) { c.items.forEach(function (x) { if (x.id === el.getAttribute('data-id')) qi = x; }); });
        if (!qi) return;
        if (qi.available === false) { U.toast('الصنف ده خلص', 'bad'); return; }
        Cart.add({ id: qi.id, name: qi.name, price: qi.price, qty: 1 }, qr.id);
        U.render();
        return;
      }
      if (act === 'addToTableOrder') { var ar = el.getAttribute('data-r'); if (ar) U.go('c/r/' + ar); return; }
      if (act === 'callWaiter') { sendTableCall(el.getAttribute('data-r'), el.getAttribute('data-t'), 'waiter', 'ناديت الويتر، جاي'); return; }
      if (act === 'askBill') { sendTableCall(el.getAttribute('data-r'), el.getAttribute('data-t'), 'bill', 'طلبت الحساب، جاي'); return; }
      if (act === 'leftTable') {
        var lr = el.getAttribute('data-r'), lt = el.getAttribute('data-t');
        U.confirm('مشيت من الترابيزة؟ هتفضى وتقفل الحساب عليها.', 'أيوه مشيت', function () { freeTable(lr, lt); }, true);
        return;
      }
      if (act === 'notify') { askNotify(); }
      if (act === 'filters') { filterSheet(); }
    });
  }

  function filterSheet() {
    var cur = U.current();
    var q = cur.params.query || {};
    var f = q.f || '', sort = q.sort || '';
    function opt(val, label, active) {
      return '<button class="chip ' + (active ? 'on' : '') + '" data-act="setFilter" data-k="f" data-v="' + val + '">' + label + '</button>';
    }
    function optS(val, label, active) {
      return '<button class="chip ' + (active ? 'on' : '') + '" data-act="setFilter" data-k="sort" data-v="' + val + '">' + label + '</button>';
    }
    U.modal('<h3 style="margin:0 0 10px;font-size:17px">فلتر وترتيب</h3>' +
      '<div class="sec-head"><h2 style="font-size:14px">فلتر</h2></div>' +
      '<div class="chips">' + opt('', 'كل المطاعم', f === '') + opt('rating', 'تقييم 4.5+', f === 'rating') +
        opt('open', 'مفتوح الآن', f === 'open') + opt('free', 'توصيل مجاني', f === 'free') + '</div>' +
      '<div class="sec-head"><h2 style="font-size:14px">ترتيب</h2></div>' +
      '<div class="chips">' + optS('', 'الافتراضي', sort === '') + optS('rating', 'الأعلى تقييماً', sort === 'rating') +
        optS('fast', 'الأسرع توصيل', sort === 'fast') + optS('cheap', 'الأرخص توصيل', sort === 'cheap') + '</div>' +
      '<button class="btn btn-brand btn-block" style="margin-top:14px" data-close>تم</button>', {
      after: function () {
        U.delegate(U.$('#modal'), 'click', function (el) {
          if (el.getAttribute('data-act') !== 'setFilter') return;
          var k = el.getAttribute('data-k'), v = el.getAttribute('data-v');
          var nf = k === 'f' ? v : f, ns = k === 'sort' ? v : sort;
          U.closeModal();
          U.go('c/home?q=' + encodeURIComponent(q.q || '') + '&cat=' + encodeURIComponent(q.cat || '') + '&f=' + nf + '&sort=' + ns);
        });
      }
    });
  }

  function askNotify() {
    if (!('Notification' in window)) { U.toast('المتصفح مش بيدعم الإشعارات'); return; }
    if (Notification.permission === 'granted') { U.toast('الإشعارات شغالة'); return; }
    Notification.requestPermission().then(function (p) {
      U.toast(p === 'granted' ? 'الإشعارات اتفعّلت' : 'الإشعارات مرفوضة من المتصفح');
    });
  }

  return {
    home: home, restaurant: restaurant, cart: cart, bind: bindCommon,
    orderTotal: orderTotal, placeOrder: placeOrder, head: head, tabbar: tabbar
  };
})();
