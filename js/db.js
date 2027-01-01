/* ==========================================================================
   لمّة — طبقة البيانات
   --------------------------------------------------------------------------
   القراءة من النسخة المحلية على الجهاز (LOCAL)، والكتابة محليًا فورًا
   وبعدين بتتبعت لسوبابيز في الخلفية (SYNC). الشاشات كلها بتقرا من الذاكرة،
   فمفيش أي شاشة بتستنى شبكة.

   لو config.js فاضي (مفيش مشروع سوبابيز): البرنامج بيشتغل محلي بالبيانات
   التجريبية زي الأول.
   ========================================================================== */
window.DB = (function () {
  'use strict';

  var CLOUD = !!(window.SB && SB.configured());
  var LS_LOCAL = 'lamma.data.v3';       // الوضع المحلي بس
  var LS_ACTIVE = 'lamma.activeRestaurant';

  var COLS = ['restaurants', 'orders', 'tables', 'bookings', 'inventory', 'staff', 'offers', 'riders', 'settings', 'profile', 'invoices', 'reviews', 'waitlist', 'coupons', 'attendance'];

  var state = {};
  var listeners = [];
  var errorListeners = [];
  var lastError = null;
  var activeId = null;

  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(n) { return Number(n) || 0; }
  function emit(col) { listeners.forEach(function (f) { try { f(col); } catch (e) {} }); }
  function fail(e, action) {
    lastError = { message: (e && e.message) || 'مش قادر أحفظ على السيرفر', at: Date.now(), action: action || '' };
    errorListeners.forEach(function (f) { try { f(lastError); } catch (err) {} });
    return lastError;
  }

  /* ---------------- الوضع المحلي (بدون سوبابيز) ---------------- */
  var saveTimer = null;
  function persistLocal() {
    if (CLOUD || saveTimer) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      try { localStorage.setItem(LS_LOCAL, JSON.stringify(state)); } catch (e) {}
    }, 60);
  }

  /* ---------------- بناء الحالة من الصفوف المحلية ---------------- */
  function rows(table) {
    var t = CLOUD ? LOCAL.tables[table] : null;
    return Array.isArray(t) ? t.filter(function (r) { return r && !r.deleted_at; }) : [];
  }
  function bySort(a, b) { return num(a.sort_order) - num(b.sort_order); }

  function menuFor(restaurantId) {
    var cats = rows('menu_categories').filter(function (c) { return c.restaurant_id === restaurantId; }).sort(bySort);
    var items = rows('menu_items').filter(function (i) { return i.restaurant_id === restaurantId; }).sort(bySort);
    return cats.map(function (c) {
      return {
        id: c.id,
        name: c.name,
        sort: num(c.sort_order),
        items: items.filter(function (i) { return i.category_id === c.id; }).map(function (i) {
          return {
            id: i.id, name: i.name, desc: i.description || '', price: num(i.price),
            img: i.image || '', kcal: i.kcal == null ? null : num(i.kcal),
            grams: i.grams && typeof i.grams === 'object' ? i.grams : {},
            sizes: Array.isArray(i.sizes) ? i.sizes : [],
            extras: Array.isArray(i.extras) ? i.extras : [],
            available: i.is_available !== false,
            sort: num(i.sort_order)
          };
        })
      };
    });
  }

  function rebuild() {
    if (!CLOUD) return state;
    state.restaurants = rows('restaurants').map(function (r) {
      var o = MAP.restaurantFrom(r);
      o.menu = menuFor(o.id);
      return o;
    });
    state.tables = rows('hall_tables').map(MAP.tableFrom);
    state.orders = rows('orders').map(function (r) {
      var items = rows('order_items').filter(function (i) { return i.order_id === r.id; });
      return MAP.orderFrom(r, items);
    }).sort(function (a, b) { return b.createdAt - a.createdAt; });
    state.bookings = rows('bookings').map(MAP.bookingFrom).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    state.waitlist = rows('waitlist').map(MAP.waitFrom).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    state.inventory = rows('inventory_items').map(function (r) {
      var w = rows('waste_entries').filter(function (x) { return x.inventory_item_id === r.id; });
      return MAP.inventoryFrom(r, w);
    });
    state.staff = rows('staff').map(MAP.staffFrom);
    state.offers = rows('offers').map(MAP.offerFrom);
    state.reviews = rows('reviews').map(MAP.reviewFrom).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    state.riders = rows('riders').map(MAP.riderFrom);
    state.attendance = rows('attendance').map(MAP.attendanceFrom);
    state.coupons = [];
    state.invoices = [];
    state.profile = state.profile && state.profile.length ? state.profile : [localProfile()];

    // المطعم النشط + إعداداته
    if (!activeId) { try { activeId = localStorage.getItem(LS_ACTIVE) || null; } catch (e) {} }
    // المطعم النشط اللي اتحدد (من جلسة صاحب المطعم) بيفضل هو، حتى لو لسه
    // ما وصلش في القايمة المحلية — القايمة بتتحدث بعد المزامنة.
    if (!activeId) {
      activeId = state.restaurants.length ? state.restaurants[0].id : null;
    }
    var srow = rows('restaurant_settings').filter(function (s) { return s.restaurant_id === activeId; })[0];
    state.settings = srow ? MAP.settingsFrom(srow) : defaultSettings(activeId);
    return state;
  }

  function defaultSettings(rid) {
    return {
      restaurantId: rid || null, storeCode: '', open: true, accepting: true, busy: false,
      autoPrint: false, paper: '80', commission: 8, whatsappCustomer: false,
      openTime: '10:00', closeTime: '02:00', qrBase: '', planImage: '', manager: null, pause: null
    };
  }
  function localProfile() {
    var p = { id: 'me', name: '', phone: '', address: '', gov: 'سوهاج', points: 0, stamps: 0, referrals: 0, addresses: [] };
    try {
      var s = JSON.parse(localStorage.getItem('lamma.profile.v1') || 'null');
      if (s) p = Object.assign(p, s);
    } catch (e) {}
    return p;
  }
  function saveLocalProfile() {
    try { localStorage.setItem('lamma.profile.v1', JSON.stringify((state.profile || [])[0] || {})); } catch (e) {}
  }

  /* ---------------- كتابة محلية + طابور مزامنة ---------------- */
  function writeRow(table, row) {
    if (!CLOUD) return;
    var cur = (LOCAL.tables[table] || []).filter(function (r) { return r.id !== row.id; });
    cur.push(row);
    LOCAL.setTable(table, cur);
  }
  function dropRow(table, id) {
    if (!CLOUD) return;
    LOCAL.setTable(table, (LOCAL.tables[table] || []).filter(function (r) { return r.id !== id; }));
  }
  function pushRow(table, row) {
    if (!CLOUD) return;
    row.updated_at = new Date().toISOString();
    writeRow(table, row);
    SYNC.enqueue(table, row.id, 'upsert', row);
  }
  function pushDelete(table, id) {
    if (!CLOUD) return;
    dropRow(table, id);
    SYNC.enqueue(table, id, 'delete', null);
  }

  /* ---------------- تحويلات لكل مجموعة ---------------- */
  function toRowFor(col, obj) {
    switch (col) {
      case 'restaurants': return MAP.restaurantTo(obj);
      case 'tables': return MAP.tableTo(obj);
      case 'orders': return MAP.orderTo(obj);
      case 'bookings': return MAP.bookingTo(obj);
      case 'waitlist': return MAP.waitTo(obj);
      case 'inventory': return MAP.inventoryTo(obj);
      case 'staff': return MAP.staffTo(obj);
      case 'offers': return MAP.offerTo(obj);
      case 'reviews': return MAP.reviewTo(obj);
      case 'riders': return MAP.riderTo(obj);
      case 'attendance': return MAP.attendanceTo(obj);
      default: return null;
    }
  }
  function tableFor(col) {
    return {
      restaurants: 'restaurants', tables: 'hall_tables', orders: 'orders',
      bookings: 'bookings', waitlist: 'waitlist', inventory: 'inventory_items',
      staff: 'staff', offers: 'offers', reviews: 'reviews', riders: 'riders',
      attendance: 'attendance'
    }[col] || null;
  }

  /* ---------------- المنيو (فئات وأصناف) ---------------- */
  function saveMenu(restaurantId, menu) {
    if (!CLOUD) return;
    var oldCats = rows('menu_categories').filter(function (c) { return c.restaurant_id === restaurantId; });
    var oldItems = rows('menu_items').filter(function (i) { return i.restaurant_id === restaurantId; });
    var keepCats = {}, keepItems = {};
    (menu || []).forEach(function (c, ci) {
      var cid = c.id || uid('c');
      c.id = cid;
      keepCats[cid] = 1;
      var crow = MAP.categoryTo({ id: cid, name: c.name, sort: ci }, restaurantId);
      pushRow('menu_categories', crow);
      (c.items || []).forEach(function (it, ii) {
        var iid = it.id || uid('i');
        it.id = iid;
        keepItems[iid] = 1;
        pushRow('menu_items', MAP.menuItemTo(it, restaurantId, cid));
      });
    });
    oldItems.forEach(function (i) { if (!keepItems[i.id]) pushDelete('menu_items', i.id); });
    oldCats.forEach(function (c) { if (!keepCats[c.id]) pushDelete('menu_categories', c.id); });
  }

  /* ---------------- الهالك ---------------- */
  function saveWaste(item) {
    if (!CLOUD) return;
    var old = rows('waste_entries').filter(function (w) { return w.inventory_item_id === item.id; });
    var keep = {};
    (item.waste || []).forEach(function (w) {
      var wid = w.id || uid('w');
      w.id = wid;
      keep[wid] = 1;
      pushRow('waste_entries', MAP.wasteTo(w, item.restaurantId, item.id));
    });
    old.forEach(function (w) { if (!keep[w.id]) pushDelete('waste_entries', w.id); });
  }

  /* ---------------- التحميل ---------------- */
  function load() {
    if (!CLOUD) {
      // الوضع المحلي: نفس السلوك القديم بالبيانات التجريبية
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(LS_LOCAL)); } catch (e) {}
      var defaults = window.LAMMA_SEED ? window.LAMMA_SEED() : {};
      if (raw && raw.restaurants && raw.restaurants.length) {
        COLS.forEach(function (c) {
          if (c === 'settings') {
            var st = (raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings)) ? raw.settings : {};
            state[c] = Object.assign({}, defaults[c] || {}, st);
            return;
          }
          state[c] = (raw[c] && raw[c].length) ? raw[c] : (defaults[c] || []);
        });
      } else {
        COLS.forEach(function (c) { state[c] = defaults[c] || []; });
        persistLocal();
      }
      activeId = (state.settings && state.settings.restaurantId) || (state.restaurants[0] && state.restaurants[0].id) || null;
      return Promise.resolve(state);
    }

    return LOCAL.load().then(function () {
      rebuild();
      return state;
    });
  }

  function reset() {
    try { localStorage.removeItem(LS_LOCAL); localStorage.removeItem('lamma.seen'); } catch (e) {}
    if (!CLOUD) {
      var defaults = window.LAMMA_SEED ? window.LAMMA_SEED() : {};
      COLS.forEach(function (c) { state[c] = defaults[c] || []; });
      persistLocal();
      emit('*');
      return;
    }
    // في وضع السحابة: نمسح النسخة المحلية ونعيد السحب
    LOCAL.replace(LOCAL.blank());
    rebuild();
    emit('*');
    return SYNC.pull(null, true).then(function () { rebuild(); emit('*'); });
  }

  /* ---------------- الواجهة ---------------- */
  var api = {
    get mode() { return CLOUD ? 'cloud' : 'local'; },
    get ready() { return CLOUD ? !!LOCAL.meta.pulledAt : true; },
    get activeId() { return activeId; },
    get lastError() { return lastError; },
    uid: uid, num: num, clone: clone,
    load: load, reset: reset, rebuild: rebuild,
    on: function (fn) { listeners.push(fn); },
    onError: function (fn) { errorListeners.push(fn); },
    clearError: function () { lastError = null; },

    all: function (col) { var v = state[col]; return Array.isArray(v) ? v.slice() : []; },
    get: function (col, id) { return (state[col] || []).filter(function (x) { return x.id === id; })[0] || null; },
    where: function (col, fn) { var v = state[col]; return Array.isArray(v) ? v.filter(fn) : []; },

    setActive: function (id) {
      activeId = id;
      try { localStorage.setItem(LS_ACTIVE, id || ''); } catch (e) {}
      rebuild();
      emit('settings');
    },

    add: function (col, obj) {
      if (!obj.id) obj.id = uid(col.slice(0, 2));
      (state[col] = state[col] || []).unshift(obj);
      emit(col);
      if (!CLOUD) { persistLocal(); return obj; }
      var row = toRowFor(col, obj);
      if (col === 'staff' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'inventory' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'riders' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'offers' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'reviews' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'tables' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'bookings' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'waitlist' && !obj.restaurantId) obj.restaurantId = activeId;
      if (col === 'attendance' && !obj.restaurantId) obj.restaurantId = activeId;
      row = toRowFor(col, obj);
      if (row) pushRow(tableFor(col), row);
      if (col === 'inventory' && obj.waste) saveWaste(obj);
      return obj;
    },

    patch: function (col, id, changes) {
      var row = (state[col] || []).filter(function (x) { return x.id === id; })[0];
      if (!row) return null;
      Object.assign(row, changes);
      emit(col);
      if (!CLOUD) { persistLocal(); return row; }
      if (col === 'restaurants' && changes && changes.menu) {
        saveMenu(id, row.menu);
        var r2 = MAP.restaurantTo(row);
        delete r2.menu;
        pushRow('restaurants', r2);
        return row;
      }
      if (col === 'inventory' && changes && changes.waste) saveWaste(row);
      var r = toRowFor(col, row);
      if (r) pushRow(tableFor(col), r);
      if (col === 'profile') { saveLocalProfile(); api.saveCustomer(); }
      return row;
    },

    remove: function (col, id) {
      state[col] = (state[col] || []).filter(function (x) { return x.id !== id; });
      emit(col);
      if (!CLOUD) { persistLocal(); return; }
      pushDelete(tableFor(col), id);
    },

    /* ---- الطلبات ---- */
    restaurant: function (id) { return this.get('restaurants', id || activeId); },
    settings: function () { return state.settings || defaultSettings(activeId); },
    pauseState: function () {
      var p = (state.settings || {}).pause;
      if (!p || !p.to) return { paused: false, from: 0, to: 0, scheduled: false };
      var now = Date.now(), from = Number(p.from || 0), to = Number(p.to || 0);
      return { paused: now >= from && now < to, from: from, to: to, scheduled: now < from };
    },
    setPause: function (from, to) { return this.patchSettings({ pause: { from: from, to: to } }); },
    clearPause: function () { return this.patchSettings({ pause: null }); },
    patchSettings: function (changes) {
      Object.assign(state.settings, changes);
      emit('settings');
      if (!CLOUD) { persistLocal(); return state.settings; }
      var row = MAP.settingsTo(state.settings);
      pushRow('restaurant_settings', row);
      return state.settings;
    },

    appendItems: function (orderId, items, extra) {
      var ord = (state.orders || []).filter(function (x) { return x.id === orderId; })[0];
      if (!ord) return null;
      var added = [];
      (items || []).forEach(function (i) {
        var it = {
          id: i.id, name: i.name, price: num(i.price), qty: num(i.qty) || 1,
          size: i.size || '', note: i.note || '',
          extras: (i.extras || []).map(function (e) { return { name: e.name, price: num(e.price) }; })
        };
        ord.items.push(it);
        added.push(it);
      });
      ord.subtotal = ord.items.reduce(function (s2, i) { return s2 + i.price * i.qty; }, 0);
      ord.total = Math.max(0, ord.subtotal + num(ord.deliveryFee) + num(ord.tip) - num(ord.promoDiscount) - num(ord.pointsDiscount));
      ord.updatedAt = Date.now();
      if (extra) Object.assign(ord, extra);
      emit('orders');
      if (!CLOUD) { persistLocal(); return ord; }
      pushRow('orders', MAP.orderTo(ord));
      added.forEach(function (it) { pushRow('order_items', MAP.itemTo(it, ord.id)); });
      return ord;
    },

    createOrder: function (o) {
      var code = 'LM-' + String(1000 + Math.floor(Math.random() * 8999));
      var order = Object.assign({
        id: uid('o'), code: code, restaurantId: activeId, branch: (this.restaurant() || {}).branch || '',
        status: 'new', createdAt: Date.now(), synced: true, source: 'customer', paid: false, proof: null
      }, o);
      order.items = (o.items || []).map(function (i) {
        return {
          id: i.id, name: i.name, price: num(i.price), qty: num(i.qty) || 1,
          size: i.size || '', note: i.note || '',
          extras: (i.extras || []).map(function (e) { return { name: e.name, price: num(e.price) }; })
        };
      });
      order.subtotal = order.items.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
      order.deliveryFee = order.type === 'delivery' ? num(o.deliveryFee) : 0;
      order.promoDiscount = num(o.discount);
      order.pointsDiscount = num(o.pointsDiscount);
      order.total = Math.max(0, order.subtotal + order.deliveryFee + num(order.tip) - order.promoDiscount - order.pointsDiscount);
      (state.orders = state.orders || []).unshift(order);
      emit('orders');
      if (!CLOUD) { persistLocal(); return order; }
      pushRow('orders', MAP.orderTo(order));
      order.items.forEach(function (it) { pushRow('order_items', MAP.itemTo(it, order.id)); });
      return order;
    },

    setOrderStatus: function (id, status, extra) {
      var o = this.get('orders', id);
      if (!o) return null;
      var patch = Object.assign({ status: status }, extra || {});
      if (status === 'preparing') patch.acceptedAt = Date.now();
      if (status === 'ready') patch.readyAt = Date.now();
      if (status === 'done') { patch.doneAt = Date.now(); patch.paid = true; }
      if (status === 'canceled') patch.canceledAt = Date.now();
      this.patch('orders', id, patch);
      if (o.type === 'dinein' && o.tableNo) {
        var rid0 = o.restaurantId;
        var t = this.where('tables', function (x) { return x.restaurantId === rid0 && String(x.no) === String(o.tableNo); })[0];
        if (t) this.patch('tables', t.id, { status: status === 'done' || status === 'canceled' ? 'free' : 'busy', orderCode: status === 'done' ? null : o.code });
      }
      return this.get('orders', id);
    },

    pendingSync: function () { return CLOUD ? (LOCAL.meta.queue || []).length : 0; },
    flush: function () { return CLOUD ? SYNC.push().catch(function (e) { fail(e, 'flush'); return 0; }) : Promise.resolve(0); },

    /* ---- إنشاء أول مطعم (بيانات المالك) ---- */
    createRestaurant: function (p) {
      if (!CLOUD) {
        var nr = {
          id: uid('r'), name: p.name, kind: p.kind || '', area: p.area || '', city: p.city || 'سوهاج',
          branch: p.branch || 'الفرع الرئيسي', rating: 0, reviews: 0, open: true,
          deliveryTime: '30-40', deliveryFee: num(p.deliveryFee) || 10, minOrder: num(p.minOrder) || 0,
          cover: '', phone: p.phone || '', whatsapp: p.whatsapp || '', cuisine: p.cuisine || '',
          hours: '', tablesCount: 0, commission: 8, paymentMethods: ['cash'], instapay: '', vodafoneCash: '', menu: []
        };
        state.restaurants.push(nr);
        persistLocal();
        return Promise.resolve(nr);
      }
      return SB.rpc('create_restaurant', { p: p }).then(function (res) {
        var rid = Array.isArray(res) ? res[0] : res;
        if (typeof rid === 'object' && rid) rid = rid.create_restaurant || rid.id;
        if (!rid) throw new Error('السيرفر مرجّعش رقم المطعم');
        activeId = rid;
        try { localStorage.setItem(LS_ACTIVE, rid); } catch (e) {}
        return SYNC.pull(null, true).then(function () { rebuild(); emit('*'); return api.restaurant(rid); });
      });
    },


    /* ---- حساب العميل: العنوان من الحساب مش من الكود ---- */
    loadCustomer: function () {
      if (!CLOUD || !window.SB || !SB.user || !SB.user()) return Promise.resolve(null);
      var uid = SB.user().id;
      return Promise.all([
        SB.get('customers', 'select=*&id=' + SB.eq(uid)).catch(function () { return []; }),
        SB.get('customer_addresses', 'select=*&customer_id=' + SB.eq(uid)).catch(function () { return []; })
      ]).then(function (res) {
        var c = (res[0] || [])[0] || {};
        // لو الحساب لسه ملهوش سجل في جدول العملاء (حساب قديم أو ناقص) نعمله مرة واحدة
        if (!c.id) {
          var seed = { id: uid, name: '', phone: '' };
          return SB.insert('customers', [seed], { resolution: 'resolution=merge-duplicates' })
            .catch(function () { return null; })
            .then(function () {
              return Promise.all([
                SB.get('customers', 'select=*&id=' + SB.eq(uid)).catch(function () { return []; }),
                SB.get('customer_addresses', 'select=*&customer_id=' + SB.eq(uid)).catch(function () { return []; })
              ]);
            })
            .then(function (r2) { return finish(r2); });
        }
        return finish(res);
      }).catch(function () { return null; });

      function finish(res) {
        var c = (res[0] || [])[0] || {};
        var addrs = (res[1] || []).map(function (a) {
          return { id: a.id, label: a.label || 'عنوان', text: a.address || '', selected: !!a.is_default };
        }).filter(function (a) { return a.text; });
        var prof = (state.profile || [])[0] || localProfile();
        var next = Object.assign({}, prof, {
          name: c.name || prof.name || '',
          phone: c.phone || prof.phone || '',
          governorate: c.governorate || prof.governorate || '',
          address: c.address || prof.address || '',
          points: c.points != null ? Number(c.points) : Number(prof.points || 0),
          addresses: addrs.length ? addrs : (prof.addresses || [])
        });
        state.profile = [next];
        saveLocalProfile();
        emit('profile');
        return next;
      }
    },

    // حفظ بيانات العميل في حسابه (اسم/موبايل/محافظة/عنوان + العناوين)
    saveCustomer: function () {
      if (!CLOUD || !window.SB || !SB.user || !SB.user()) return Promise.resolve(null);
      var prof = (state.profile || [])[0] || {};
      var uid = SB.user().id;
      // بنبعت الحقول اللي فيها قيمة بس، عشان ما نمسحش بيانات متخزنة بقيم فاضية
      var row = {};
      if (prof.name) row.name = prof.name;
      if (prof.phone) row.phone = prof.phone;
      if (prof.governorate) row.governorate = prof.governorate;
      if (prof.address) row.address = prof.address;
      if (!Object.keys(row).length) return Promise.resolve(null);
      return SB.patch('customers', 'id=' + SB.eq(uid), row).catch(function (e) { fail(e, 'customer'); });
    },

    // حالة المطعم للعميل والضيف: فاتح؟ بيسقبل؟ مشغول؟ + رسمة الصالة.
    // إعدادات المطعم نفسها مش مفتوحة للضيف، فبنجيب الجزء المسموح بس.
    loadRestaurantState: function (rid) {
      if (!CLOUD || !rid || !window.SB || !SB.rpc) return Promise.resolve(null);
      return SB.rpc('restaurant_state', { p_id: rid }).then(function (st) {
        if (!st) return null;
        var row = (state.settings || []).filter(function (x) { return x.restaurantId === rid; })[0];
        var patch = {
          open: st.is_open !== false,
          accepting: st.accepting !== false,
          busy: !!st.busy,
          planImage: st.plan_image || ''
        };
        if (row) Object.assign(row, patch);
        else {
          row = Object.assign({ id: rid, restaurantId: rid }, patch);
          (state.settings = state.settings || []).push(row);
        }
        persistLocal();
        return row;
      }).catch(function () { return null; });
    },

    /* ---- إحصائيات المطعم ---- */
    stats: function (restaurantId) {
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var t0 = today.getTime();
      var rid = restaurantId || activeId;
      var rs = (state.orders || []).filter(function (o) { return o.restaurantId === rid; });
      var todays = rs.filter(function (o) { return o.createdAt >= t0 && o.status !== 'canceled'; });
      var revenue = todays.reduce(function (s, o) { return s + o.total; }, 0);
      var done = todays.filter(function (o) { return o.status === 'done'; });
      var avgPrep = 0;
      var preps = todays.filter(function (o) { return o.acceptedAt && o.readyAt; });
      if (preps.length) avgPrep = Math.round(preps.reduce(function (s, o) { return s + (o.readyAt - o.acceptedAt); }, 0) / preps.length / 60000);
      var late = todays.filter(function (o) {
        if (o.status === 'done' || o.status === 'canceled') return false;
        return (Date.now() - o.createdAt) > 12 * 60000;
      }).length;
      var items = todays.reduce(function (s, o) { return s + o.items.reduce(function (a, i) { return a + i.qty; }, 0); }, 0);
      return {
        orders: todays.length, revenue: revenue, avgPrep: avgPrep || 0, late: late, items: items,
        avgTicket: todays.length ? Math.round(revenue / todays.length) : 0,
        done: done.length
      };
    },
    minutesAgo: function (ts) { return Math.max(0, Math.round((Date.now() - ts) / 60000)); }
  };

  return api;
})();
