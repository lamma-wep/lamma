/* ==========================================================================
   لمّة — الترجمة بين حقول البرنامج (camelCase) وأعمدة سوبابيز (snake_case).
   --------------------------------------------------------------------------
   كل التحويلات هنا وبس. مفيش أي شاشة بتعرف اسم عمود في الداتابيز.
   ========================================================================== */
window.MAP = (function () {
  'use strict';

  /* ---------------- أدوات ---------------- */
  function ms(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v;
    var t = Date.parse(v);
    return isNaN(t) ? null : t;
  }
  function iso(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return v;
    var t = typeof v === 'number' ? v : Date.parse(v);
    if (!t || isNaN(t)) return null;
    return new Date(t).toISOString();
  }
  function day(v) {
    if (!v) return null;
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    var t = typeof v === 'number' ? v : Date.parse(v);
    if (!t || isNaN(t)) return null;
    var d = new Date(t);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function n(v, dflt) { var x = Number(v); return isFinite(x) ? x : (dflt || 0); }
  function bool(v, dflt) { return v == null ? (dflt || false) : !!v; }
  function s(v) { return v == null ? '' : String(v); }

  // الجداول اللي البرنامج بيكتب فيها
  var TABLE = {
    restaurants: 'restaurants',
    settings: 'restaurant_settings',
    tables: 'hall_tables',
    orders: 'orders',
    order_items: 'order_items',
    bookings: 'bookings',
    waitlist: 'waitlist',
    inventory: 'inventory_items',
    waste: 'waste_entries',
    staff: 'staff',
    offers: 'offers',
    reviews: 'reviews',
    riders: 'riders',
    attendance: 'attendance',
    categories: 'menu_categories',
    menu_items: 'menu_items'
  };

  /* ---------------- المطعم ---------------- */
  function restaurantFrom(r) {
    return {
      id: s(r.id),
      name: s(r.name),
      approval: s(r.approval) || 'approved',
      bookingsOn: r.bookings_on === false ? false : true,
      kind: s(r.kind),
      area: s(r.area),
      city: s(r.city),
      branch: s(r.branch),
      rating: n(r.rating),
      reviews: n(r.reviews_count),
      open: bool(r.is_open, true),
      deliveryTime: s(r.delivery_time),
      deliveryFee: n(r.delivery_fee),
      minOrder: n(r.min_order),
      cover: s(r.cover),
      phone: s(r.phone),
      whatsapp: s(r.whatsapp),
      cuisine: s(r.cuisine),
      hours: s(r.hours),
      tablesCount: n(r.tables_count),
      commission: n(r.commission),
      paymentMethods: Array.isArray(r.payment_methods) ? r.payment_methods.slice() : [],
      instapay: s(r.instapay),
      vodafoneCash: s(r.vodafone_cash),
      menu: []
    };
  }
  function restaurantTo(o) {
    var row = {
      id: o.id,
      name: o.name,
      kind: o.kind || null,
      area: o.area || null,
      city: o.city || null,
      branch: o.branch || null,
      rating: n(o.rating),
      reviews_count: n(o.reviews),
      is_open: bool(o.open, true),
      delivery_time: o.deliveryTime || null,
      delivery_fee: n(o.deliveryFee),
      min_order: n(o.minOrder),
      cover: o.cover || null,
      phone: o.phone || null,
      whatsapp: o.whatsapp || null,
      cuisine: o.cuisine || null,
      hours: o.hours || null,
      tables_count: n(o.tablesCount),
      commission: n(o.commission),
      payment_methods: Array.isArray(o.paymentMethods) ? o.paymentMethods : [],
      instapay: o.instapay || null,
      vodafone_cash: o.vodafoneCash || null
    };
    Object.keys(row).forEach(function (k) { if (row[k] === undefined) delete row[k]; });
    return row;
  }

  /* ---------------- الإعدادات ---------------- */
  function settingsFrom(r) {
    var pause = null;
    if (r.pause_from || r.pause_to) pause = { from: ms(r.pause_from) || 0, to: ms(r.pause_to) || 0 };
    return {
      id: s(r.restaurant_id),
      restaurantId: s(r.restaurant_id),
      storeCode: s(r.store_code),
      open: bool(r.is_open, true),
      accepting: bool(r.accepting, true),
      busy: bool(r.busy),
      autoPrint: bool(r.auto_print),
      paper: s(r.paper) || '80',
      commission: n(r.commission),
      whatsappCustomer: bool(r.whatsapp_customer),
      openTime: s(r.open_time) || '10:00',
      closeTime: s(r.close_time) || '02:00',
      qrBase: s(r.qr_base),
      planImage: s(r.plan_image),
      manager: r.manager && typeof r.manager === 'object' ? r.manager : null,
      pause: pause
    };
  }
  function settingsTo(o) {
    var row = {
      restaurant_id: o.restaurantId,
      store_code: o.storeCode || null,
      is_open: bool(o.open, true),
      accepting: bool(o.accepting, true),
      busy: bool(o.busy),
      auto_print: bool(o.autoPrint),
      paper: o.paper || '80',
      commission: n(o.commission),
      whatsapp_customer: bool(o.whatsappCustomer),
      open_time: o.openTime || '10:00',
      close_time: o.closeTime || '02:00',
      qr_base: o.qrBase || null,
      plan_image: o.planImage || null,
      manager: o.manager || null,
      pause_from: o.pause && o.pause.from ? iso(o.pause.from) : null,
      pause_to: o.pause && o.pause.to ? iso(o.pause.to) : null
    };
    Object.keys(row).forEach(function (k) { if (row[k] === undefined) delete row[k]; });
    return row;
  }

  /* ---------------- الطاولات ---------------- */
  function tableFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      no: n(r.no),
      label: s(r.label),
      seats: n(r.seats, 4),
      status: s(r.status) || 'free',
      orderCode: r.order_code || null,
      since: ms(r.since),
      x: r.x == null ? null : n(r.x),
      y: r.y == null ? null : n(r.y)
    };
  }
  function tableTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      no: n(o.no),
      label: o.label || null,
      seats: n(o.seats, 4) || 4,
      status: o.status || 'free',
      order_code: o.orderCode || null,
      since: iso(o.since),
      x: o.x == null ? null : n(o.x),
      y: o.y == null ? null : n(o.y)
    };
  }

  /* ---------------- الطلبات ---------------- */
  function orderFrom(r, items) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      code: s(r.code),
      branch: s(r.branch),
      type: s(r.type) || 'delivery',
      tableNo: r.table_no == null ? null : s(r.table_no),
      customerId: s(r.customer_id),
      customerName: s(r.customer_name),
      phone: s(r.phone),
      address: s(r.address),
      notes: s(r.notes),
      subtotal: n(r.subtotal),
      deliveryFee: n(r.delivery_fee),
      tip: n(r.tip),
      promoDiscount: n(r.promo_discount),
      pointsDiscount: n(r.points_discount),
      total: n(r.total),
      payment: s(r.payment) || 'cash',
      paid: bool(r.is_paid),
      proof: r.proof || null,
      status: s(r.status) || 'new',
      source: s(r.source) || 'customer',
      scheduledAt: ms(r.scheduled_at),
      riderId: r.rider_id || null,
      rating: r.rating == null ? null : n(r.rating),
      createdAt: ms(r.created_at) || Date.now(),
      acceptedAt: ms(r.accepted_at),
      readyAt: ms(r.ready_at),
      doneAt: ms(r.done_at),
      synced: true,
      items: (items || []).map(itemFrom)
    };
  }
  function itemFrom(r) {
    return {
      id: s(r.id),
      name: s(r.name),
      price: n(r.price),
      qty: n(r.qty, 1) || 1,
      size: s(r.size),
      note: s(r.note),
      extras: Array.isArray(r.extras) ? r.extras.map(function (e) { return { name: s(e.name), price: n(e.price) }; }) : []
    };
  }
  function orderTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      code: o.code,
      branch: o.branch || null,
      type: o.type || 'delivery',
      table_no: o.tableNo ? Number(o.tableNo) : null,
      customer_id: o.customerId || null,
      customer_name: o.customerName || null,
      phone: o.phone || null,
      address: o.address || null,
      notes: o.notes || null,
      subtotal: n(o.subtotal),
      delivery_fee: n(o.deliveryFee),
      tip: n(o.tip),
      promo_discount: n(o.promoDiscount),
      points_discount: n(o.pointsDiscount),
      total: n(o.total),
      payment: o.payment || 'cash',
      is_paid: bool(o.paid),
      proof: o.proof || null,
      status: o.status || 'new',
      source: o.source || 'customer',
      scheduled_at: iso(o.scheduledAt),
      rider_id: o.riderId || null,
      rating: o.rating == null ? null : n(o.rating),
      created_at: iso(o.createdAt),
      accepted_at: iso(o.acceptedAt),
      ready_at: iso(o.readyAt),
      done_at: iso(o.doneAt)
    };
  }
  function itemTo(it, orderId) {
    // كل سطر في الطلب ليه معرّف خاص بيه — مش معرّف الصنف في المنيو،
    // وإلا نفس الصنف في طلبين بيتصادم.
    var lineId = (orderId ? orderId + '-' : '') + (it.id || 'x') + '-' + Math.random().toString(36).slice(2, 7);
    return {
      id: it.lineId || lineId,
      order_id: orderId,
      menu_item_id: it.menuItemId || it.id || null,
      name: it.name,
      price: n(it.price),
      qty: n(it.qty, 1) || 1,
      size: it.size || null,
      note: it.note || null,
      extras: Array.isArray(it.extras) ? it.extras : []
    };
  }

  /* ---------------- المنيو ---------------- */
  function categoryTo(c, restaurantId) {
    return { id: c.id, restaurant_id: restaurantId, name: c.name, sort_order: n(c.sort) };
  }
  function menuItemTo(i, restaurantId, categoryId) {
    return {
      id: i.id,
      restaurant_id: restaurantId,
      category_id: categoryId || null,
      name: i.name,
      description: i.desc || null,
      price: n(i.price),
      image: i.img || null,
      kcal: i.kcal == null ? null : n(i.kcal),
      grams: i.grams && typeof i.grams === 'object' ? i.grams : {},
      sizes: Array.isArray(i.sizes) ? i.sizes : [],
      extras: Array.isArray(i.extras) ? i.extras : [],
      is_available: bool(i.available, true),
      sort_order: n(i.sort)
    };
  }

  /* ---------------- الحجوزات ---------------- */
  function bookingFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      name: s(r.name),
      phone: s(r.phone),
      date: s(r.booking_date),
      time: s(r.start_time),
      duration: n(r.duration_min, 90),
      people: n(r.people, 2),
      tableNo: r.table_no == null ? null : n(r.table_no),
      deposit: n(r.deposit),
      status: s(r.status) || 'pending',
      createdAt: ms(r.created_at)
    };
  }
  function bookingTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      name: o.name || null,
      phone: o.phone || null,
      booking_date: day(o.date) || day(Date.now()),
      start_time: o.time || '20:00',
      duration_min: n(o.duration, 90),
      people: n(o.people, 2) || 2,
      table_no: o.tableNo == null || o.tableNo === '' ? null : n(o.tableNo),
      deposit: n(o.deposit),
      status: o.status || 'pending',
      created_at: iso(o.createdAt)
    };
  }

  /* ---------------- قايمة الانتظار ---------------- */
  function waitFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      name: s(r.name),
      phone: s(r.phone),
      people: n(r.people, 2),
      status: s(r.status) || 'waiting',
      at: ms(r.created_at)
    };
  }
  function waitTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      name: o.name || null,
      phone: o.phone || null,
      people: n(o.people, 2) || 2,
      status: o.status || 'waiting',
      created_at: iso(o.at)
    };
  }

  /* ---------------- المخزون والهالك ---------------- */
  function inventoryFrom(r, waste) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      name: s(r.name),
      unit: s(r.unit) || 'كجم',
      qty: n(r.qty),
      purchasePrice: n(r.purchase_price),
      lowAt: n(r.low_at, 5),
      expires: r.expires ? s(r.expires) : '',
      waste: (waste || []).map(function (w) {
        return { id: s(w.id), qty: n(w.qty), at: ms(w.recorded_at) };
      })
    };
  }
  function inventoryTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      name: o.name,
      unit: o.unit || 'كجم',
      qty: n(o.qty),
      purchase_price: n(o.purchasePrice),
      low_at: n(o.lowAt, 5),
      expires: o.expires ? day(o.expires) : null
    };
  }
  function wasteTo(w, restaurantId, itemId) {
    return {
      id: w.id,
      restaurant_id: restaurantId,
      inventory_item_id: itemId,
      qty: n(w.qty),
      recorded_at: iso(w.at)
    };
  }

  /* ---------------- الموظفين ---------------- */
  function staffFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      name: s(r.name),
      role: s(r.role),
      code: s(r.code),
      phone: s(r.phone),
      password: s(r.password_hash),
      active: bool(r.is_active, true),
      branch: s(r.branch),
      authUid: r.auth_uid || null
    };
  }
  function staffTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      name: o.name,
      role: o.role || 'وايتر',
      code: o.code || null,
      phone: o.phone || null,
      password_hash: o.password || null,
      is_active: bool(o.active, true),
      branch: o.branch || null
    };
  }

  /* ---------------- العروض ---------------- */
  function offerFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      title: s(r.title),
      type: s(r.type) || 'percent',
      value: n(r.value),
      code: s(r.code),
      active: bool(r.is_active, true),
      from: r.valid_from ? s(r.valid_from) : '',
      to: r.valid_to ? s(r.valid_to) : '',
      placement: s(r.placement) || 'عادي',
      uses: n(r.uses)
    };
  }
  function offerTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      title: o.title || 'عرض',
      type: o.type || 'percent',
      value: n(o.value),
      code: o.code || null,
      is_active: bool(o.active, true),
      valid_from: o.from ? day(o.from) : null,
      valid_to: o.to ? day(o.to) : null,
      placement: o.placement || 'عادي',
      uses: n(o.uses)
    };
  }

  /* ---------------- التقييمات ---------------- */
  function reviewFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      orderCode: s(r.order_code),
      name: s(r.name),
      stars: n(r.stars),
      text: s(r.body),
      kind: s(r.kind) || 'review',
      status: s(r.status) || 'open',
      reply: s(r.reply),
      at: ms(r.created_at)
    };
  }
  function reviewTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      order_code: o.orderCode || null,
      name: o.name || null,
      stars: n(o.stars),
      body: o.text || null,
      kind: o.kind || 'review',
      status: o.status || 'open',
      reply: o.reply || null,
      created_at: iso(o.at)
    };
  }

  /* ---------------- المناديب ---------------- */
  function riderFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      name: s(r.name),
      phone: s(r.phone),
      status: s(r.status) || 'active',
      perOrder: n(r.per_order, 5),
      zone: s(r.zone),
      joined: r.joined_on ? s(r.joined_on) : '',
      deliveries: n(r.deliveries),
      authUid: r.auth_uid || null
    };
  }
  function riderTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      name: o.name,
      phone: o.phone || null,
      status: o.status || 'active',
      per_order: n(o.perOrder, 5),
      zone: o.zone || null,
      joined_on: o.joined ? day(o.joined) : null,
      deliveries: n(o.deliveries)
    };
  }

  /* ---------------- الحضور ---------------- */
  function attendanceFrom(r) {
    return {
      id: s(r.id),
      restaurantId: s(r.restaurant_id),
      staffId: s(r.staff_id),
      in: ms(r.check_in),
      out: ms(r.check_out)
    };
  }
  function attendanceTo(o) {
    return {
      id: o.id,
      restaurant_id: o.restaurantId,
      staff_id: o.staffId,
      check_in: iso(o.in),
      check_out: iso(o.out)
    };
  }

  return {
    TABLE: TABLE,
    ms: ms, iso: iso, day: day,
    restaurantFrom: restaurantFrom, restaurantTo: restaurantTo,
    settingsFrom: settingsFrom, settingsTo: settingsTo,
    tableFrom: tableFrom, tableTo: tableTo,
    orderFrom: orderFrom, orderTo: orderTo, itemFrom: itemFrom, itemTo: itemTo,
    categoryTo: categoryTo, menuItemTo: menuItemTo,
    bookingFrom: bookingFrom, bookingTo: bookingTo,
    waitFrom: waitFrom, waitTo: waitTo,
    inventoryFrom: inventoryFrom, inventoryTo: inventoryTo, wasteTo: wasteTo,
    staffFrom: staffFrom, staffTo: staffTo,
    offerFrom: offerFrom, offerTo: offerTo,
    reviewFrom: reviewFrom, reviewTo: reviewTo,
    riderFrom: riderFrom, riderTo: riderTo,
    attendanceFrom: attendanceFrom, attendanceTo: attendanceTo
  };
})();
