/* ==========================================================================
   لمّة — البيانات التجريبية للوضع المحلي بس (لما config.js فاضي).
   لو فيه مشروع سوبابيز متظبط، الملف ده مش بيستخدم خالص.
   ========================================================================== */
window.LAMMA_SEED = (function () {
  'use strict';
  function T(min) { return Date.now() - min * 60000; }
  function todayAt(h, m) { var d = new Date(); d.setHours(h, m || 0, 0, 0); return d.getTime(); }

  function seed() {
    var R = [];

    /* ---------- 1) كشري التحرير ---------- */
    var koshary = {
      id: 'koshary', name: 'كشري التحرير', kind: 'كشري · أكل مصري', area: 'شارع الجمهورية · سوهاج',
      city: 'سوهاج', branch: 'فرع شارع الجمهورية', rating: 4.7, reviews: 312, open: true,
      deliveryTime: '25-35', deliveryFee: 10, minOrder: 50, cover: 'assets/img/koshary.jpg',
      phone: '01023456789', whatsapp: '201023456789', cuisine: 'كشري',
      hours: '10:00 ص - 2:00 ص', tablesCount: 12, commission: 8,
      paymentMethods: ['cash', 'instapay', 'vodafone'],
      instapay: 'koshary@instapay', vodafoneCash: '01023456789',
      menu: [
        { id: 'k-main', name: 'أطباق الكشري', items: [
          { id: 'k1', name: 'كشري وسط', desc: 'أرز وعدس ومكرونة وصلصة وداكة', price: 45, img: 'assets/img/koshary.jpg', grams: { rice: 200, carb: 120 }, kcal: 520, available: true },
          { id: 'k2', name: 'كشري كبير', desc: 'نفس الطبق بحجم أكبر يكفي واحد جوعان', price: 65, img: 'assets/img/koshary.jpg', grams: { rice: 300, carb: 160 }, kcal: 720, available: true },
          { id: 'k3', name: 'كشري جومبو', desc: 'كشري + سلطة + مشروب', price: 85, img: 'assets/img/rice.jpg', grams: { rice: 300 }, kcal: 810, available: true }
        ]},
        { id: 'k-pasta', name: 'المكرونة', items: [
          { id: 'k4', name: 'مكرونة بالبشاميل', desc: 'مكرونة باللحمة المفرومة والبشاميل', price: 95, img: 'assets/img/pasta-alfredo.jpg', grams: { meat: 90, carb: 180 }, kcal: 690, available: true },
          { id: 'k5', name: 'مكرونة نجرسكو', desc: 'مكرونة بالفراخ والمشروم', price: 90, img: 'assets/img/pasta-arrabbiata.jpg', grams: { chicken: 110, carb: 170 }, kcal: 640, available: true }
        ]},
        { id: 'k-grill', name: 'المشويات', items: [
          { id: 'k6', name: 'شيش طاووق', desc: 'سيخ فراخ متبل مشوي على الفحم', price: 160, img: 'assets/img/shish-tawook.jpg', grams: { chicken: 180 }, kcal: 430, available: true },
          { id: 'k7', name: 'كفتة مشوية', desc: 'كفتة لحمة بالتوابل مع طحينة', price: 140, img: 'assets/img/kofta.jpg', grams: { meat: 160 }, kcal: 480, available: true },
          { id: 'k8', name: 'مشويات مشكل', desc: 'كباب وكفتة وشيش طاووق', price: 350, img: 'assets/img/kebab.jpg', grams: { meat: 260, chicken: 120 }, kcal: 980, available: true },
          { id: 'k9', name: 'طرب', desc: 'طرب لحمة مشوي', price: 105, img: 'assets/img/kofta.jpg', grams: { meat: 130 }, kcal: 390, available: false }
        ]},
        { id: 'k-side', name: 'المقبلات', items: [
          { id: 'k10', name: 'سلطة خضراء', desc: 'سلطة بالليمون والكمون', price: 25, img: 'assets/img/salad.jpg', grams: {}, kcal: 90, available: true },
          { id: 'k11', name: 'طحينة', desc: 'طحينة بالليمون', price: 20, img: 'assets/img/molokhia.jpg', grams: {}, kcal: 160, available: true },
          { id: 'k12', name: 'أرز بلبن', desc: 'أرز بلبن بالقشطة', price: 35, img: 'assets/img/rice-pudding.jpg', grams: {}, kcal: 260, available: true }
        ]},
        { id: 'k-drink', name: 'المشروبات', items: [
          { id: 'k13', name: 'كولا', desc: 'كانز 330 مل', price: 20, img: 'assets/img/soft-drink.jpg', grams: {}, kcal: 140, available: true },
          { id: 'k14', name: 'عصير ليمون', desc: 'ليمون بالنعناع', price: 25, img: 'assets/img/lemon-mint.jpg', grams: {}, kcal: 110, available: true },
          { id: 'k15', name: 'شاي', desc: 'شاي مصري', price: 10, img: 'assets/img/tea.jpg', grams: {}, kcal: 40, available: true }
        ]}
      ]
    };

    /* ---------- 2) مشويات الأصيل ---------- */
    var aseel = {
      id: 'aseel', name: 'مشويات الأصيل', kind: 'مشويات شرقية', area: 'شارع الجمهورية · سوهاج',
      city: 'سوهاج', branch: 'الفرع الرئيسي', rating: 4.6, reviews: 208, open: true,
      deliveryTime: '30-40', deliveryFee: 15, minOrder: 80, cover: 'assets/img/kebab.jpg',
      phone: '01198765432', whatsapp: '201198765432', cuisine: 'مشويات',
      hours: '12:00 م - 1:00 ص', tablesCount: 10, commission: 8,
      paymentMethods: ['cash', 'instapay'],
      instapay: 'aseel@instapay', vodafoneCash: '',
      menu: [
        { id: 'a-grill', name: 'المشويات', items: [
          { id: 'a1', name: 'كباب لحم', desc: 'كباب مشوي على الفحم', price: 185, img: 'assets/img/kebab.jpg', grams: { meat: 180 }, kcal: 520, available: true },
          { id: 'a2', name: 'كفتة مشوية', desc: 'كفتة بالخضرة', price: 140, img: 'assets/img/kofta.jpg', grams: { meat: 160 }, kcal: 470, available: true },
          { id: 'a3', name: 'شيش طاووق', desc: 'فراخ متبلة', price: 160, img: 'assets/img/shish-tawook.jpg', grams: { chicken: 180 }, kcal: 430, available: true },
          { id: 'a4', name: 'فراخ مشوية (نص)', desc: 'نص فرخة مشوية', price: 145, img: 'assets/img/grilled-chicken.jpg', grams: { chicken: 450 }, kcal: 760, available: true },
          { id: 'a5', name: 'مشويات مشكل', desc: 'تشكيلة مشويات تكفي اتنين', price: 350, img: 'assets/img/kebab.jpg', grams: { meat: 300, chicken: 150 }, kcal: 1150, available: true }
        ]},
        { id: 'a-side', name: 'مع المشويات', items: [
          { id: 'a6', name: 'أرز', desc: 'أرز بالشعرية', price: 20, img: 'assets/img/rice.jpg', grams: { rice: 180 }, kcal: 240, available: true },
          { id: 'a7', name: 'سلطة', desc: 'سلطة خضراء', price: 25, img: 'assets/img/salad.jpg', grams: {}, kcal: 90, available: true },
          { id: 'a8', name: 'كولا', desc: 'كانز', price: 20, img: 'assets/img/soft-drink.jpg', grams: {}, kcal: 140, available: true }
        ]}
      ]
    };

    /* ---------- 3) بحر وملح ---------- */
    var bahr = {
      id: 'bahr', name: 'بحر وملح', kind: 'أسماك ومأكولات بحرية', area: 'كورنيش النيل · سوهاج',
      city: 'سوهاج', branch: 'الفرع الرئيسي', rating: 4.8, reviews: 96, open: false,
      deliveryTime: '35-45', deliveryFee: 20, minOrder: 120, cover: 'assets/img/grilled-fish.jpg',
      phone: '01211223344', whatsapp: '201211223344', cuisine: 'بحري',
      hours: '1:00 م - 12:00 ص', tablesCount: 8, commission: 8,
      paymentMethods: ['cash'],
      instapay: '', vodafoneCash: '',
      menu: [
        { id: 'b-main', name: 'الأسماك', items: [
          { id: 'b1', name: 'سمك بلطي مشوي', desc: 'بلطي طازج مشوي', price: 180, img: 'assets/img/grilled-fish.jpg', grams: {}, kcal: 340, available: true },
          { id: 'b2', name: 'جمبري مشوي', desc: 'جمبري جامبو', price: 320, img: 'assets/img/grilled-fish.jpg', grams: {}, kcal: 280, available: true },
          { id: 'b3', name: 'كاليماري', desc: 'كاليماري مقلي', price: 190, img: 'assets/img/grilled-fish.jpg', grams: {}, kcal: 410, available: true }
        ]},
        { id: 'b-side', name: 'مع الأسماك', items: [
          { id: 'b4', name: 'رز صيادية', desc: 'أرز بالبصل والكمون', price: 60, img: 'assets/img/rice.jpg', grams: { rice: 200 }, kcal: 280, available: true },
          { id: 'b5', name: 'سلطة بحرية', desc: 'سلطة بالليمون', price: 45, img: 'assets/img/salad.jpg', grams: {}, kcal: 110, available: true },
          { id: 'b6', name: 'ليمون مينت', desc: 'عصير ليمون بالنعناع', price: 25, img: 'assets/img/lemon-mint.jpg', grams: {}, kcal: 110, available: true }
        ]}
      ]
    };

    R = [koshary, aseel, bahr];

    /* أحجام وإضافات للأصناف اللي بتتجاب بالحجم (زي الديمو) */
    var sized = { k1: 1, k2: 1, k4: 1, k6: 1, k7: 1, k8: 1, a1: 1, a3: 1, a5: 1, b1: 1 };
    R.forEach(function (rr) {
      rr.menu.forEach(function (c) {
        c.items.forEach(function (i) {
          if (sized[i.id]) {
            i.sizes = [
              { name: 'وسط', delta: 0 },
              { name: 'كبير', delta: Math.round(i.price * 0.35) }
            ];
            i.extras = [
              { name: 'جبنة إضافية', price: 10 },
              { name: 'بطاطس مقلية', price: 15 },
              { name: 'عيش زيادة', price: 5 }
            ];
          }
        });
      });
    });

    /* ---------- الطاولات ---------- */
    var tables = [];
    for (var i = 1; i <= 12; i++) {
      tables.push({ id: 't' + i, no: i, restaurantId: 'koshary', seats: i % 3 === 0 ? 6 : 4, status: 'free', orderCode: null, since: null });
    }
    function setTable(no, status, code) {
      var t = tables.filter(function (x) { return x.no === no; })[0];
      if (t) { t.status = status; t.orderCode = code || null; t.since = status === 'free' ? null : T(20); }
    }
    // طاولات باقي المطاعم
    ['aseel', 'bahr'].forEach(function (rid, ri) {
      var n = ri === 0 ? 10 : 8;
      for (var k = 1; k <= n; k++) {
        tables.push({ id: 'tb-' + rid + '-' + k, no: k, restaurantId: rid, seats: k % 4 === 0 ? 6 : 4, status: k <= 2 ? 'busy' : 'free', orderCode: null, since: k <= 2 ? T(25) : null });
      }
    });

    setTable(1, 'busy', 'LM-1054'); setTable(2, 'busy', 'LM-1055'); setTable(3, 'busy', 'LM-1050');
    setTable(6, 'busy', 'LM-1053'); setTable(4, 'reserved'); setTable(9, 'reserved');

    /* ---------- الطلبات (لوحة مليانة زي التصميم) ---------- */
    function it(name, price, qty, id) { return { id: id || name, name: name, price: price, qty: qty }; }
    function ord(o) {
      var sub = o.items.reduce(function (s, x) { return s + x.price * x.qty; }, 0);
      var fee = o.type === 'delivery' ? 10 : 0;
      return {
        id: o.id, code: o.code, restaurantId: 'koshary', branch: 'فرع شارع الجمهورية',
        type: o.type, tableNo: o.table || null, customerName: o.name || '', phone: o.phone || '',
        address: o.address || '', notes: o.notes || '', items: o.items,
        subtotal: sub, deliveryFee: fee, tip: o.tip || 0, total: sub + fee + (o.tip || 0),
        payment: o.pay || 'cash', paid: !!o.paid, proof: null,
        status: o.status, createdAt: T(o.ago), acceptedAt: o.ago > 5 ? T(o.ago - 2) : null,
        readyAt: null, doneAt: null, riderId: o.rider || null, source: 'seed', synced: true, rating: null
      };
    }
    var orders = [
      ord({ id: 'o1056', code: 'LM-1056', type: 'delivery', name: 'أحمد سامي', phone: '01000000001', address: 'شارع الجمهورية، سوهاج', status: 'new', ago: 1, pay: 'cash', items: [it('كشري وسط', 45, 1, 'k1'), it('سلطة', 25, 1, 'k10')] }),
      ord({ id: 'o1055', code: 'LM-1055', type: 'dinein', table: '6', name: 'كريم عبد الله', status: 'new', ago: 2, pay: 'cash', items: [it('كشري كبير', 65, 2, 'k2'), it('مكرونة بالبشاميل', 95, 2, 'k4'), it('كولا', 20, 2, 'k13')] }),
      ord({ id: 'o1054', code: 'LM-1054', type: 'pickup', name: 'سارة محمد', phone: '01000000002', status: 'new', ago: 3, pay: 'instapay', items: [it('كشري وسط', 45, 1, 'k1'), it('أرز بلبن', 35, 1, 'k12')] }),
      ord({ id: 'o1053', code: 'LM-1053', type: 'delivery', name: 'كريم عبد الله', phone: '01000000003', address: 'شارع الجمهورية، سوهاج', status: 'new', ago: 5, pay: 'vodafone', items: [it('كشري وسط', 45, 1, 'k1'), it('عصير ليمون', 25, 2, 'k14')] }),
      ord({ id: 'o1052', code: 'LM-1052', type: 'dinein', table: '3', name: 'منة', status: 'new', ago: 7, pay: 'cash', items: [it('مشويات مشكل', 350, 1, 'k8'), it('كفتة مشوية', 140, 1, 'k7')] }),
      ord({ id: 'o1051', code: 'LM-1051', type: 'delivery', name: 'منار', phone: '01000000004', address: 'شارع النصر، سوهاج', status: 'preparing', ago: 9, pay: 'visa', notes: 'من غير بصل', items: [it('كشري وسط', 45, 1, 'k1'), it('شيش طاووق', 160, 1, 'k6'), it('كفتة مشوية', 140, 1, 'k7')] }),
      ord({ id: 'o1050', code: 'LM-1050', type: 'dinein', table: '2', name: 'محمد فتحي', status: 'preparing', ago: 11, pay: 'cash', items: [it('كشري كبير', 65, 2, 'k2'), it('سلطة', 25, 1, 'k10')] }),
      ord({ id: 'o1049', code: 'LM-1049', type: 'delivery', name: 'كريم عبد الله', phone: '01000000005', address: 'المراغة، سوهاج', status: 'preparing', ago: 13, pay: 'cash', items: [it('كشري وسط', 45, 2, 'k1'), it('عصير ليمون', 25, 1, 'k14')] }),
      ord({ id: 'o1048', code: 'LM-1048', type: 'delivery', name: 'أحمد سامي', phone: '01000000006', address: 'شارع الجمهورية، سوهاج', status: 'ready', ago: 16, pay: 'cash', items: [it('كشري وسط', 45, 1, 'k1'), it('مكرونة بالبشاميل', 95, 1, 'k4')] }),
      ord({ id: 'o1047', code: 'LM-1047', type: 'dinein', table: '3', name: 'تاني', status: 'ready', ago: 18, pay: 'cash', items: [it('كشري وسط', 45, 1, 'k1'), it('كفتة مشوية', 140, 1, 'k7'), it('كولا', 20, 2, 'k13')] }),
      ord({ id: 'o1046', code: 'LM-1046', type: 'pickup', name: 'سارة', phone: '01000000007', status: 'ready', ago: 20, pay: 'cash', items: [it('كشري كبير', 65, 2, 'k2')] }),
      ord({ id: 'o1045', code: 'LM-1045', type: 'delivery', name: 'منة الله', phone: '01000000008', address: 'شارع الجمهورية، سوهاج', status: 'done', ago: 24, pay: 'cash', paid: true, items: [it('كشري وسط', 45, 1, 'k1'), it('سلطة', 25, 1, 'k10')] }),
      ord({ id: 'o1044', code: 'LM-1044', type: 'delivery', name: 'محمد', phone: '01000000009', address: 'سوهاج', status: 'done', ago: 27, pay: 'cash', paid: true, items: [it('كشري كبير', 65, 3, 'k2'), it('عصير ليمون', 25, 2, 'k14')] }),
      ord({ id: 'o1043', code: 'LM-1043', type: 'pickup', name: 'أحمد', phone: '01000000010', status: 'done', ago: 31, pay: 'cash', paid: true, items: [it('كشري وسط', 45, 1, 'k1'), it('مكرونة بالبشاميل', 95, 1, 'k4')] }),
      ord({ id: 'o1042', code: 'LM-1042', type: 'dinein', table: '5', name: 'سارة', status: 'done', ago: 34, pay: 'cash', paid: true, items: [it('كشري كبير', 65, 3, 'k2'), it('سلطة', 25, 2, 'k10')] }),
      ord({ id: 'o1041', code: 'LM-1041', type: 'dinein', table: '8', name: 'كريم', status: 'done', ago: 38, pay: 'cash', paid: true, items: [it('كشري وسط', 45, 1, 'k1'), it('أرز بلبن', 35, 1, 'k12')] })
    ];

    /* ---------- الموظفين ---------- */
    var staff = [
      { id: 's1', name: 'محمود عبد الرحمن', role: 'كاشير', code: '1001', phone: '01000000101', password: '1001', active: true, branch: 'فرع شارع الجمهورية' },
      { id: 's2', name: 'سارة محمد', role: 'مدير صالة', code: '1002', password: '1002', phone: '01000000102', active: true, branch: 'فرع شارع الجمهورية' },
      { id: 's3', name: 'كريم عبد الله', role: 'شيف', code: '1003', password: '1003', phone: '01000000103', active: true, branch: 'فرع شارع الجمهورية' },
      { id: 's4', name: 'أحمد سامي', role: 'وايتر', code: '1004', password: '1004', phone: '01000000104', active: true, branch: 'فرع شارع الجمهورية' },
      { id: 's5', name: 'منة الله حسن', role: 'مدير فرع', code: '1005', password: '1005', phone: '01000000105', active: false, branch: 'فرع شارع الجمهورية' }
    ];

    /* ---------- المخزون ---------- */
    var inventory = [
      { id: 'i1', name: 'أرز مصري', unit: 'كجم', qty: 40, purchasePrice: 28, lowAt: 10, waste: [{ qty: 2, at: T(180) }] },
      { id: 'i2', name: 'مكرونة', unit: 'كجم', qty: 25, purchasePrice: 22, lowAt: 8, waste: [] },
      { id: 'i3', name: 'عدس', unit: 'كجم', qty: 18, purchasePrice: 34, lowAt: 6, waste: [{ qty: 1, at: T(300) }] },
      { id: 'i4', name: 'دجاج', unit: 'كجم', qty: 22, purchasePrice: 95, lowAt: 8, expires: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), waste: [{ qty: 1.5, at: T(90) }] },
      { id: 'i5', name: 'لحمة مفرومة', unit: 'كجم', qty: 6, purchasePrice: 320, lowAt: 8, expires: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), waste: [] },
      { id: 'i6', name: 'طماطم', unit: 'كجم', qty: 30, purchasePrice: 12, lowAt: 10, expires: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10), waste: [{ qty: 3, at: T(60) }] },
      { id: 'i7', name: 'زيت', unit: 'لتر', qty: 12, purchasePrice: 65, lowAt: 6, waste: [] },
      { id: 'i8', name: 'بصل', unit: 'كجم', qty: 20, purchasePrice: 9, lowAt: 8, waste: [] },
      { id: 'i9', name: 'مشروبات غازية', unit: 'علبة', qty: 48, purchasePrice: 11, lowAt: 24, waste: [] }
    ];

    /* ---------- العروض ---------- */
    var offers = [
      { id: 'of1', title: 'خصم 15% على الكشري', type: 'percent', value: 15, code: 'KOSHARY15', active: true, from: '2027-01-01', to: '2027-01-15', placement: 'أول 5 صفوف', uses: 24 },
      { id: 'of2', title: 'توصيل مجاني فوق 250 ج', type: 'delivery', value: 0, code: '', active: true, from: '2027-01-01', to: '2027-02-01', placement: 'عادي', uses: 61 },
      { id: 'of3', title: 'عرض الغداة العائلية', type: 'amount', value: 40, code: 'FAMILY40', active: false, from: '2026-12-20', to: '2026-12-31', placement: 'عادي', uses: 12 }
    ];

    /* ---------- المناديب ---------- */
    var riders = [
      { id: 'd1', name: 'محمود سيد', phone: '01000000201', status: 'active', perOrder: 5, zone: 'شارع الجمهورية', joined: '2026-12-10', deliveries: 34 },
      { id: 'd2', name: 'عمرو حسن', phone: '01000000202', status: 'active', perOrder: 5, zone: 'الجمهورية', joined: '2026-12-18', deliveries: 12 },
      { id: 'd3', name: 'طارق فتحي', phone: '01000000203', status: 'suspended', perOrder: 5, zone: 'المراغة', joined: '2026-12-02', deliveries: 21 }
    ];

    /* ---------- الحجوزات ---------- */
    var bookings = [
      { id: 'bk1', restaurantId: 'koshary', name: 'أسرة عبد الرحمن', phone: '01000000301', date: '2027-01-02', time: '21:00', duration: 90, people: 6, tableNo: 9, deposit: 100, status: 'confirmed', createdAt: T(200) },
      { id: 'bk2', restaurantId: 'koshary', name: 'محمد فتحي', phone: '01000000302', date: '2027-01-03', time: '14:00', duration: 60, people: 4, tableNo: 4, deposit: 0, status: 'pending', createdAt: T(90) }
    ];

    var settings = {
      restaurantId: 'koshary', storeCode: 'LM-0001', open: true, accepting: true, busy: false,
      autoPrint: false, paper: '80', commission: 8, whatsappCustomer: false,
      openTime: '10:00', closeTime: '02:00'
    };

    var profile = {
      id: 'me', name: '', phone: '', address: 'شارع الجمهورية، سوهاج', gov: 'سوهاج',
      points: 120, stamps: 3, referrals: 2,
      addresses: [
        { id: 'ad1', label: 'البيت', text: 'شارع الجمهورية، سوهاج' },
        { id: 'ad2', label: 'الشغل', text: 'شارع النصر، شارع الجمهورية، سوهاج' }
      ]
    };

    /* ---------- تقييمات وشكاوى ---------- */
    var reviews = [
      { id: 'rv1', restaurantId: 'koshary', orderCode: 'LM-1042', name: 'سارة', stars: 5, text: 'الكشري تحفة والتوصيل سريع', kind: 'review', at: T(240), reply: '' },
      { id: 'rv2', restaurantId: 'koshary', orderCode: 'LM-1044', name: 'محمد', stars: 3, text: 'الطلب وصل بارد شوية', kind: 'review', at: T(300), reply: '' },
      { id: 'rv3', restaurantId: 'koshary', orderCode: 'LM-1043', name: 'أحمد', stars: 0, text: 'نسيتوا السلطة في الطلب', kind: 'complaint', at: T(120), status: 'open', reply: '' }
    ];

    /* ---------- قايمة الانتظار ---------- */
    var waitlist = [
      { id: 'wl1', restaurantId: 'koshary', name: 'أسرة فتحي', phone: '01000000401', people: 4, at: T(12), status: 'waiting' }
    ];

    /* ---------- كوبونات ---------- */
    var coupons = [
      { id: 'cp1', code: 'LAMMA10', type: 'percent', value: 10, minOrder: 100, active: true, used: 8, restaurantId: 'koshary' },
      { id: 'cp2', code: 'WELCOME25', type: 'amount', value: 25, minOrder: 150, active: true, used: 31, restaurantId: 'koshary' }
    ];

    return { restaurants: R, orders: orders, tables: tables, bookings: bookings, inventory: inventory, staff: staff, offers: offers, riders: riders, settings: settings, profile: [profile], invoices: [], reviews: reviews, waitlist: waitlist, coupons: coupons, attendance: [] };
  }
  return seed;
})();
