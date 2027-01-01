/* ==========================================================================
   لمّة — سطح إدارة المطعم (٢): الطاولات و QR، الفواتير، المخزون، الموظفين،
   العروض، الإعدادات
   ========================================================================== */
(function () {
  'use strict';
  var esc = U.esc, money = U.money;

  function rest() { return Staff.rest(); }

  // لينك الموقع اللي الموبايل هيفتحه. مفيش عنوان افتراضي متخيل.
  function qrBase() {
    var saved = String((DB.settings() || {}).qrBase || '').trim();
    return saved || siteBaseNow();   // لو المالك محطش لينك، بناخده من العنوان اللي اللوحة مفتوحة عليه
  }
  // لينك الموقع الحالي نفسه (بيتحسب من مكان ما البرنامج مفتوح دلوقتي)
  function siteBaseNow() {
    try {
      // لو اللوحة مفتوحة على نسخة الموظفين، الـQR لازم يفتح نسخة العملاء
      var cust = String(window.LAMMA_CUSTOMER_URL || '').trim();
      if (cust) return cust.replace(/\/?$/, '/') + 't/';
      var dir = location.pathname.replace(/[^\/]*$/, '');
      return location.origin + dir + 't/';
    } catch (e) { return ''; }
  }
  function qrBaseOk() { return /^https?:\/\/[^\s\/]+/i.test(qrBase()); }
  var NUMRE = /^\d+(\.\d+)?$/;
  function toNum(v) { return Number(String(v).replace(',', '.')); }

  /* ---------------- الطاولات و QR ---------------- */
  function tables() {
    var r = rest();
    var list = DB.where('tables', function (t) { return t.restaurantId === r.id; })
      .sort(function (a, b) { return a.no - b.no; });
    var free = list.filter(function (t) { return t.status === 'free'; }).length;
    var base = qrBase();

    var content =
      '<div class="pagehead"><div><h1>الطاولات و QR</h1><p>' + U.n(list.length) + ' طاولة · ' + U.n(free) + ' فاضية · ' +
        U.n(list.length - free) + ' مشغولة أو محجوزة</p></div>' +
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn-ghost" data-act="printQR">' + U.icon('print', 16) + ' اطبع كل QR</button>' +
          '<button class="btn btn-brand" data-act="addTable">' + U.icon('plus', 16) + ' طاولة</button>' +
        '</div></div>' +

      '<div class="card card-pad" style="margin-bottom:14px">' +
        '<div class="row" style="gap:10px;flex-wrap:wrap">' +
          '<div class="grow"><label class="small bold">لينك الموقع (اللي الموبايل هيفتحه)</label>' +
            '<input class="input" id="qrBase" value="' + esc(base) + '" placeholder="https://lamma.example.com/t/"></div>' +
          '<button class="btn" data-act="saveQRBase" style="align-self:flex-end">حفظ اللينك</button>' +
          '<button class="btn btn-ghost" data-act="autoQRBase" style="align-self:flex-end">لينك الموقع الحالي</button>' +
        '</div>' +
        '<p class="tiny muted" style="margin:8px 0 0">اللينك بيتظبط لوحده من العنوان اللي اللوحة مفتوحة عليه — عدّله بس لو المطعم عنده عنوان تاني.</p>' +
        '<p class="tiny muted" style="margin:8px 0 0">الـQR بيحمل اللينك ده + رقم الترابيزة، ففتحه بيفتح المنيو والطلب على ترابيزة رقمها متثبت.</p>' +
      '</div>' +

      (DB.where('waitlist', function (w) { return w.status === 'waiting'; }).length ? '<div class="card" style="margin-bottom:14px;overflow:hidden">' +
        '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)"><b style="font-size:14px">قايمة الانتظار</b>' +
          '<span class="small muted">' + U.n(DB.where('waitlist', function (w) { return w.status === 'waiting'; }).length) + ' مستني</span></div>' +
        DB.where('waitlist', function (w) { return w.status === 'waiting'; }).map(function (w) {
          return '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
            '<div><b style="font-size:13.5px">' + esc(w.name) + '</b>' +
              '<div class="tiny muted">' + U.n(w.people) + ' أفراد · ' + U.when(w.at) + (w.phone ? ' · ' + esc(w.phone) : '') + '</div></div>' +
            '<div class="row" style="gap:6px">' +
              '<button class="btn btn-sm btn-brand" data-act="callWait" data-id="' + esc(w.id) + '">نادي</button>' +
              '<button class="btn btn-sm btn-ghost" data-act="dropWait" data-id="' + esc(w.id) + '">شيل</button></div></div>';
        }).join('') + '</div>' : '') +
      (function () {
        var img = (DB.settings() || {}).planImage || '';
        var hasLayout = list.some(function (t) { return t.x != null; });
        return '<div class="card card-pad" style="margin-bottom:14px">' +
          '<div class="row-between" style="margin-bottom:8px"><b style="font-size:14px">رسمة الصالة (اختياري)</b>' +
            '<span class="small muted">ارفع صورة المكان وحط الطاولات عليها، والعميل هيشوف نفس الرسمة</span></div>' +
          (hasLayout || img
            ? '<div class="plan-canvas ' + (img ? 'has-img' : '') + '" id="planCanvas" ' + (img ? 'style="background-image:url(' + JSON.stringify(img).replace(/"/g, '&quot;') + ')"' : '') + '>' +
                list.map(function (t) {
                  if (t.x == null) return '';
                  return '<div class="pt ' + (t.status === 'free' ? '' : 'busy') + '" data-plan="' + esc(t.id) + '" style="left:' + t.x + '%;top:' + t.y + '%">' +
                    '<b>' + esc(t.label || U.n(t.no)) + '</b><span class="tiny muted">' + U.n(t.seats) + '</span></div>';
                }).join('') +
              '</div>' +
              '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">' +
                '<button class="btn btn-sm btn-brand" data-act="planAdd">' + U.icon('plus', 14) + ' طاولة</button>' +
                '<button class="btn btn-sm btn-ghost" data-act="planEdit">تعديل المختارة</button>' +
                '<button class="btn btn-sm btn-ghost" data-act="planDel">مسح المختارة</button>' +
                '<button class="btn btn-sm btn-ghost" data-act="planReset">مسح الرسمة</button>' +
                '<span class="small muted" id="planHint">اسحب أي طاولة لمكانها، والتغيير بيتحفظ لوحده</span>' +
              '</div>'
            : '<div class="row" style="gap:8px;flex-wrap:wrap">' +
                '<label class="btn btn-sm btn-brand" style="cursor:pointer">' + U.icon('upload', 14) + ' ارفع صورة الصالة' +
                  '<input type="file" id="planFile" accept="image/*" style="display:none"></label>' +
                '<button class="btn btn-sm btn-ghost" data-act="planBlank">ابدأ من صفحة فاضية</button>' +
              '</div>' +
              '<p class="tiny muted" style="margin:8px 0 0">لو مفيش رسمة، العميل بيشوف الطاولات الفاضية كقايمة. أول ما تحط رسمة، بيشوفها هو كمان.</p>');
      })() +
      '<div class="tblgrid">' + list.map(function (t) {
        return '<div class="tcard ' + (t.status === 'free' ? 'free' : t.status === 'busy' ? 'busy' : 'res') + '">' +
          '<div class="no">' + U.n(t.no) + '</div>' +
          '<div class="st">' + (t.status === 'free' ? 'فاضية' : t.status === 'busy' ? 'مشغولة' : 'محجوزة') + '</div>' +
          '<div class="tiny muted">' + U.n(t.seats) + ' أفراد' + (t.orderCode ? ' · ' + esc(t.orderCode) : '') + '</div>' +
          '<div class="row" style="gap:5px;margin-top:8px;justify-content:center">' +
            '<button class="btn btn-sm btn-ghost" data-act="qr" data-no="' + t.no + '" title="QR">' + U.icon('qr', 14) + '</button>' +
            '<button class="btn btn-sm btn-ghost" data-act="cycleTable" data-id="' + esc(t.id) + '" title="تغيير الحالة">' + U.icon('check', 14) + '</button>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>' +
      '<p class="tiny muted" style="margin-top:14px">الترابيزة بتتحول لمشغولة لوحدها لما طلب عليها، وبترجع فاضية لما الطلب يتم.</p>';

    Staff.shell('r/tables', content);
    U.on(U.$('#qrBase'), 'change', function (e) { DB.patchSettings({ qrBase: e.target.value }); });
    U.on(U.$('#qrBase'), 'change', function (e) { DB.patchSettings({ qrBase: e.target.value }); });
    bindPlan();
  }

  /* ---------------- رسمة الصالة ---------------- */
  var planPick = null;
  function bindPlan() {
    var file = U.$('#planFile');
    if (file) {
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (!f) return;
        var rd = new FileReader();
        rd.onload = function () {
          var im = new Image();
          im.onload = function () {
            var maxW = 900, sc = Math.min(1, maxW / im.width);
            var cv = document.createElement('canvas');
            cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
            cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            var data = cv.toDataURL('image/jpeg', 0.82);
            DB.patchSettings({ planImage: data });
            // الطاولات اللي لسه ملهاش مكان بتتحط في شبكة مبدئية
            var list = DB.where('tables', function (t) { return t.restaurantId === rest().id; }).sort(function (a, b) { return a.no - b.no; });
            list.forEach(function (t, i) {
              if (t.x == null) DB.patch('tables', t.id, { x: 20 + (i % 3) * 30, y: 18 + Math.floor(i / 3) * 22 });
            });
            U.toast('اتحفظت الصورة، اسحب الطاولات لمكانها', 'ok');
            U.render();
          };
          im.src = rd.result;
        };
        rd.readAsDataURL(f);
      });
    }
    var canvas = U.$('#planCanvas');
    if (!canvas) return;
    var drag = null;
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return {
        x: Math.round(Math.max(3, Math.min(97, ((e.clientX - r.left) / r.width) * 100))),
        y: Math.round(Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100)))
      };
    }
    // اختيار الطاولة بعد الرندر (لو اتعمل رندر والاختيار لسه موجود)
    if (planPick) {
      U.$$('#planCanvas .pt').forEach(function (p) {
        if (p.getAttribute('data-plan') === planPick) {
          p.classList.add('on');
          var h = U.$('#planHint'); if (h) h.textContent = 'مختارة: ' + p.querySelector('b').textContent;
        }
      });
    }
    canvas.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('[data-plan]');
      if (!el) return;
      planPick = el.getAttribute('data-plan');
      U.$$('#planCanvas .pt').forEach(function (p) { p.classList.toggle('on', p === el); });
      var hint = U.$('#planHint'); if (hint) hint.textContent = 'مختارة: ' + el.querySelector('b').textContent;
      drag = el; drag.classList.add('drag');
      drag.setAttribute('data-moved', '0');
      drag.setAttribute('data-x0', parseFloat(el.style.left) || 0);
      drag.setAttribute('data-y0', parseFloat(el.style.top) || 0);
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var p = pos(e);
      if (p.x !== Number(drag.getAttribute('data-x0')) || p.y !== Number(drag.getAttribute('data-y0'))) drag.setAttribute('data-moved', '1');
      drag.style.left = p.x + '%'; drag.style.top = p.y + '%';
    });
    canvas.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var p = pos(e), id = drag.getAttribute('data-plan'), moved = drag.getAttribute('data-moved') === '1';
      drag.classList.remove('drag');
      drag = null;
      if (moved) DB.patch('tables', id, { x: p.x, y: p.y });   // الضغطة العادية اختيار مش تحريك
    });
  }

  function planEdit() {
    if (!planPick) { U.toast('اختار طاولة من الرسمة الأول', 'bad'); return; }
    var t = DB.get('tables', planPick);
    if (!t) return;
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">بيانات الطاولة</h3>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>رقم أو اسم</label><input class="input" id="ptName" value="' + esc(t.label || t.no) + '"></div>' +
        '<div class="field grow"><label>عدد الأفراد</label><input class="input" id="ptSeats" inputmode="numeric" value="' + U.n(t.seats) + '"></div>' +
      '</div>' +
      '<button class="btn btn-brand btn-block" id="ptSave">حفظ</button>', {
      after: function () {
        U.on(U.$('#ptSave'), 'click', function () {
          var nmv = U.val('#ptName').trim(), seats = Number(U.val('#ptSeats'));
          if (!nmv) { U.toast('اكتب رقم أو اسم الطاولة', 'bad'); return; }
          if (!seats || seats < 1 || seats > 30) { U.toast('عدد الأفراد لازم يكون من ١ لـ ٣٠', 'bad'); return; }
          var isNum = /^\d+$/.test(nmv);
          DB.patch('tables', t.id, { label: isNum ? '' : nmv, no: isNum ? Number(nmv) : t.no, seats: seats });
          U.closeModal(); U.render();
        });
      }
    });
  }

  function qrModal(no) {
    var r = rest();
    var base = qrBase();
    if (!qrBaseOk()) {
      U.modal('<h3 style="margin:0 0 4px;font-size:17px">ترابيزة ' + U.n(no) + '</h3>' +
        '<div class="card card-pad" style="background:var(--warn-soft);border-color:transparent">' +
          '<b style="font-size:13.5px">QR الترابيزة محتاج لينك الموقع</b>' +
          '<p class="small" style="margin:4px 0 0">حط لينك الموقع في الخانة اللي فوق واحفظه، وبعدها نقدر نطبع QR لكل ترابيزة.</p>' +
        '</div>' +
        '<div class="row" style="margin-top:16px"><button class="btn btn-ghost btn-block" data-close>قفل</button></div>', { wide: true });
      return;
    }
    var link = base + r.id + '/' + no;
    var svg = '';
    try {
      var qr = qrcode(0, 'M');
      qr.addData(link);
      qr.make();
      svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch (e) { svg = '<div class="small muted">تعذر توليد الـQR</div>'; }
    U.modal('<h3 style="margin:0 0 4px;font-size:17px">ترابيزة ' + U.n(no) + '</h3>' +
      '<p class="small muted" style="margin:0 0 12px">' + esc(link) + '</p>' +
      '<div class="qrwrap"><div class="qrbox" style="width:240px">' + svg + '</div></div>' +
      '<div class="row" style="margin-top:16px"><button class="btn btn-brand grow" id="qrPrint">اطبع</button>' +
      '<button class="btn btn-ghost" data-close>قفل</button></div>', {
      wide: true,
      after: function () {
        U.on(U.$('#qrPrint'), 'click', function () { printQRs([{ no: no, svg: svg, link: link }]); });
      }
    });
  }

  function printQRs(rows) {
    var r = rest();
    var html = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>QR الطاولات</title><style>' +
      '@page{size:A4;margin:10mm}body{font-family:Almarai,Arial,sans-serif;margin:0}' +
      '.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm}' +
      '.cell{border:1px solid #ddd;border-radius:6mm;padding:6mm;text-align:center}' +
      '.cell h3{margin:0 0 2mm;font-size:16pt}.cell .n{font-size:30pt;font-weight:bold;margin:0}' +
      '.cell svg{width:40mm;height:40mm}.cell .l{font-size:8pt;color:#555;word-break:break-all}</style></head><body>' +
      '<h2>' + esc(r.name) + ' — QR الطاولات</h2><div class="grid">' +
      rows.map(function (x) {
        return '<div class="cell"><h3>ترابيزة</h3><p class="n">' + U.n(x.no) + '</p>' + x.svg + '<div class="l">' + esc(x.link) + '</div></div>';
      }).join('') + '</div><script>window.onload=function(){setTimeout(function(){window.print()},200)}<\/script></body></html>';
    var w = window.open('', '_blank', 'width=900,height=700');
    if (w) { w.document.write(html); w.document.close(); }
  }

  /* ---------------- نظرة عامة ---------------- */
  function overview() {
    var r = rest(), st = DB.stats(r.id);
    var orders = DB.where('orders', function (o) { return o.restaurantId === r.id && o.status !== 'canceled'; });
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var todayOrders = orders.filter(function (o) { return o.createdAt >= today.getTime(); });
    var weekAgo = Date.now() - 7 * 864e5;
    var weekOrders = orders.filter(function (o) { return o.createdAt >= weekAgo; });
    var inv = DB.all('inventory');
    var invValue = inv.reduce(function (t, i) { return t + i.qty * i.purchasePrice; }, 0);
    var wasteCost = inv.reduce(function (t, i) { return t + (i.waste || []).reduce(function (a, w) { return a + w.qty * i.purchasePrice; }, 0); }, 0);
    var low = inv.filter(function (i) { return i.qty <= i.lowAt; });
    var soon = inv.filter(function (i) { return i.expires && (new Date(i.expires).getTime() - Date.now()) <= 7 * 864e5; })
      .sort(function (a, b) { return new Date(a.expires) - new Date(b.expires); });
    var counts = {};
    orders.forEach(function (o) { (o.items || []).forEach(function (i) { counts[i.name] = (counts[i.name] || 0) + i.qty; }); });
    var top = Object.keys(counts).map(function (n) { return { n: n, q: counts[n] }; }).sort(function (a, b) { return b.q - a.q; }).slice(0, 3);
    var complaints = DB.where('reviews', function (x) { return x.kind === 'complaint' && x.status !== 'closed'; }).length;
    var avg = orders.length ? Math.round(orders.reduce(function (t, o) { return t + o.total; }, 0) / orders.length) : 0;
    var pz = DB.pauseState();

    function kpi(label, value, sub, link, cls) {
      return '<a class="card card-pad" href="#/' + (link || 'r/board') + '" style="text-decoration:none;color:inherit">' +
        '<div class="tiny muted">' + label + '</div>' +
        '<div style="font-size:24px;font-weight:800;margin-top:4px">' + value + '</div>' +
        (sub ? '<div class="tiny ' + (cls || 'muted') + '" style="margin-top:2px">' + sub + '</div>' : '') + '</a>';
    }

    var content =
      '<div class="pagehead"><div><h1>نظرة عامة</h1><p>كل أرقام المطعم في صفحة واحدة · ' + esc(r.name) + '</p></div>' +
        '<div class="row" style="gap:8px"><a class="btn btn-ghost" href="#/r/inventory">المخزون</a><a class="btn btn-brand" href="#/r/board">الطلبات</a></div></div>' +
      (pz.paused ? '<div class="card card-pad" style="margin-bottom:12px;background:var(--bad-soft);border-color:transparent"><b style="font-size:13.5px">الطلبات متوقفة مؤقتًا لحد ' + U.when(pz.to) + '</b></div>' : '') +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px">' +
        kpi('طلبات النهاردة', U.n(todayOrders.length), U.money(todayOrders.reduce(function (t, o) { return t + o.total; }, 0)) + ' إيراد النهاردة') +
        kpi('إجمالي الطلبات', U.n(orders.length), U.money(weekOrders.reduce(function (t, o) { return t + o.total; }, 0)) + ' آخر ٧ أيام', 'r/invoices') +
        kpi('متوسط الفاتورة', U.money(avg), U.n(orders.length) + ' طلب', 'r/invoices') +
        kpi('شكاوى مفتوحة', U.n(complaints), complaints ? 'محتاجة متابعة' : 'كله تمام', 'r/reviews', complaints ? 'bad' : 'ok') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">' +
        '<div class="card card-pad"><div class="row-between"><b style="font-size:14px">المخزون</b><a class="small" href="#/r/inventory">التفاصيل</a></div>' +
          '<div class="row" style="gap:18px;margin-top:10px">' +
            '<div><div class="tiny muted">قيمة المخزون</div><b style="font-size:18px">' + U.money(invValue) + '</b></div>' +
            '<div><div class="tiny muted">تكلفة الهالك</div><b style="font-size:18px;color:var(--bad)">' + U.money(wasteCost) + '</b></div>' +
            '<div><div class="tiny muted">أصناف تحت الحد</div><b style="font-size:18px;color:' + (low.length ? 'var(--warn)' : 'var(--ok)') + '">' + U.n(low.length) + '</b></div>' +
          '</div>' +
          (low.length ? '<div class="divider"></div>' + low.slice(0, 5).map(function (i) {
            return '<div class="row-between small" style="padding:3px 0"><span>' + esc(i.name) + '</span><span class="bad">' + U.n(i.qty) + ' ' + esc(i.unit) + ' (الحد ' + U.n(i.lowAt) + ')</span></div>';
          }).join('') : '<p class="tiny muted" style="margin:10px 0 0">المخزون تمام، مفيش أصناف تحت الحد الأدنى.</p>') +
        '</div>' +
        '<div class="card card-pad"><div class="row-between"><b style="font-size:14px">قرب ينتهي</b><a class="small" href="#/r/inventory">المخزون</a></div>' +
          (soon.length ? soon.slice(0, 5).map(function (i) {
            var days = Math.ceil((new Date(i.expires).getTime() - Date.now()) / 864e5);
            return '<div class="row-between small" style="padding:4px 0"><span>' + esc(i.name) + '</span><span class="' + (days <= 3 ? 'bad' : 'muted') + '">' + (days <= 0 ? 'انتهت' : 'باقي ' + U.n(days) + ' يوم') + '</span></div>';
          }).join('') : '<p class="tiny muted" style="margin:10px 0 0">مفيش أصناف قرب تنتهي.</p>') +
        '</div>' +
        '<div class="card card-pad"><b style="font-size:14px">الأكتر مبيعًا</b>' +
          (top.length ? top.map(function (t) {
            return '<div class="row-between small" style="padding:4px 0"><span>' + esc(t.n) + '</span><b>' + U.n(t.q) + ' طلب</b></div>';
          }).join('') : '<p class="tiny muted" style="margin:10px 0 0">لسه مفيش طلبات النهاردة تحدد الأكتر مبيعًا.</p>') +
        '</div>' +
        '<div class="card card-pad"><b style="font-size:14px">محتاج انتباهك</b>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
            '<a class="pill ' + (low.length ? 'warn' : 'ok') + '" href="#/r/inventory">' + U.n(low.length) + ' صنف تحت الحد</a>' +
            '<a class="pill ' + (soon.length ? 'bad' : 'ok') + '" href="#/r/inventory">' + U.n(soon.length) + ' قرب ينتهي</a>' +
            '<a class="pill ' + (complaints ? 'bad' : 'ok') + '" href="#/r/reviews">' + U.n(complaints) + ' شكوى مفتوحة</a>' +
            '<a class="pill" href="#/r/offers">' + U.n(DB.all('offers').filter(function (o) { return o.active; }).length) + ' عرض شغال</a>' +
          '</div>' +
          '<p class="tiny muted" style="margin:10px 0 0">الأرقام بتتحدث من نفس بيانات الإدارة.</p>' +
        '</div>' +
      '</div>';
    Staff.shell('r/overview', content);
  }

  /* ---------------- الفواتير ---------------- */
  function invoices() {
    var r = rest();
    var list = DB.where('orders', function (o) { return o.restaurantId === r.id && o.status !== 'canceled'; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    var paid = list.filter(function (o) { return o.paid; });
    var total = list.reduce(function (s, o) { return s + o.total; }, 0);
    var unpaid = list.filter(function (o) { return !o.paid; });

    var content =
      '<div id="stmtBox" style="margin-bottom:12px"></div>' +
      '<div class="pagehead"><div><h1>الفواتير</h1><p>' + U.n(list.length) + ' فاتورة · ' + U.n(unpaid.length) + ' لسه متدفعتش</p></div>' +
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn-ghost" data-act="exportInv">تصدير CSV</button>' +
          '<button class="btn btn-brand" data-act="printAllInv">' + U.icon('print', 16) + ' طباعة</button>' +
        '</div></div>' +
      '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
        '<div class="kpi"><div class="lbl">إجمالي اليوم</div><div class="val">' + U.n(total) + '<small>ج</small></div><div class="foot">' + U.n(list.length) + ' فاتورة</div></div>' +
        '<div class="kpi"><div class="lbl">مدفوع</div><div class="val">' + U.n(paid.reduce(function (s, o) { return s + o.total; }, 0)) + '<small>ج</small></div><div class="foot up">' + U.n(paid.length) + ' فاتورة</div></div>' +
        '<div class="kpi"><div class="lbl">متأخر</div><div class="val">' + U.n(unpaid.reduce(function (s, o) { return s + o.total; }, 0)) + '<small>ج</small></div><div class="foot ' + (unpaid.length ? 'bad' : 'up') + '">' + U.n(unpaid.length) + ' فاتورة</div></div>' +
      '</div>' +
      '<div class="card" style="overflow:hidden">' +
        '<table class="tbl"><thead><tr><th>الكود</th><th>الوقت</th><th>النوع</th><th>العميل</th><th>الإجمالي</th><th>الدفع</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        list.map(function (o) {
          return '<tr><td class="mono"><b>' + esc(o.code) + '</b></td>' +
            '<td class="mono small">' + U.time(o.createdAt) + '</td>' +
            '<td class="small">' + (o.type === 'delivery' ? 'دليفري' : o.type === 'pickup' ? 'استلام' : 'طاولة ' + esc(o.tableNo)) + '</td>' +
            '<td class="small">' + esc(o.customerName) + '</td>' +
            '<td class="mono"><b>' + money(o.total) + '</b></td>' +
            '<td class="small">' + (o.payment === 'cash' ? 'كاش' : o.payment === 'instapay' ? 'إنستاباي' : o.payment === 'vodafone' ? 'فودافون' : 'فيزا') + '</td>' +
            '<td><span class="pill ' + (o.paid ? 'ok' : 'warn') + '">' + (o.paid ? 'مدفوع' : 'مستني') + '</span></td>' +
            '<td><div class="row" style="gap:4px"><button class="btn btn-sm btn-ghost" data-act="receipt" data-id="' + esc(o.id) + '">إيصال</button>' +
            (o.paid ? '' : '<button class="btn btn-sm btn-soft" data-act="settle" data-id="' + esc(o.id) + '">تحصيل</button>') + '</div></td></tr>';
        }).join('') +
        '</tbody></table></div>';

    Staff.shell('r/invoices', content);
    // كشف حساب المنصة: المبيعات، العمولة، ونقاط العملاء اللي المنصة بتحمّلها
    var sb = U.$('#stmtBox');
    if (sb && window.SB && SB.rpc) {
      SB.rpc('restaurant_statement', { p_restaurant: r.id }).then(function (st) {
        if (!st) return;
        sb.innerHTML = '<div class="card card-pad"><div class="row-between"><b style="font-size:14px">كشف حساب المنصة</b>' +
          '<span class="pill brand">' + U.n(st.rate) + '% عمولة</span></div>' +
          '<div class="divider"></div>' +
          '<div class="row-between small" style="padding:4px 0"><span>إجمالي المبيعات (' + U.n(st.orders) + ' طلب)</span><b>' + U.money(st.sales) + '</b></div>' +
          '<div class="row-between small" style="padding:4px 0"><span>عمولة المنصة</span><b>' + U.money(st.commission) + '</b></div>' +
          '<div class="row-between small" style="padding:4px 0"><span>نقاط لمّة اللي المنصة بتحمّلها</span><b class="up">− ' + U.money(st.points_absorbed) + '</b></div>' +
          '<div class="divider"></div>' +
          '<div class="row-between"><b style="font-size:15px">المستحق للمنصة</b><b style="font-size:17px;color:var(--brand-ink)">' + U.money(st.due) + '</b></div>' +
          '<p class="tiny muted" style="margin:8px 0 0">خصم نقاط العملاء بيتحمّله حساب المنصة، مش المطعم.</p></div>';
      }).catch(function () {});
    }
  }

  /* ---------------- المخزون ---------------- */
  function inventory() {
    var list = DB.all('inventory');
    var value = list.reduce(function (s, i) { return s + i.qty * i.purchasePrice; }, 0);
    var wasteCost = list.reduce(function (s, i) { return s + i.waste.reduce(function (a, w) { return a + w.qty * i.purchasePrice; }, 0); }, 0);
    var low = list.filter(function (i) { return i.qty <= i.lowAt; });

    var content =
      '<div class="pagehead"><div><h1>المخزون</h1><p>' + U.n(list.length) + ' صنف · ' + U.n(low.length) + ' تحت الحد</p></div>' +
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn-ghost" data-act="addWaste">' + U.icon('trash', 15) + ' تسجيل هالك</button>' +
          '<button class="btn btn-brand" data-act="addInv">' + U.icon('plus', 16) + ' صنف</button>' +
        '</div></div>' +
      '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
        '<div class="kpi"><div class="lbl">قيمة المخزون</div><div class="val">' + U.n(value) + '<small>ج</small></div><div class="foot">بسعر الشراء</div></div>' +
        '<div class="kpi"><div class="lbl">هالك الشهر</div><div class="val">' + U.n(wasteCost) + '<small>ج</small></div><div class="foot ' + (wasteCost ? 'bad' : 'up') + '">' + U.n(list.reduce(function (s, i) { return s + i.waste.length; }, 0)) + ' تسجيل</div></div>' +
        '<div class="kpi"><div class="lbl">تحت الحد</div><div class="val">' + U.n(low.length) + '<small>صنف</small></div><div class="foot ' + (low.length ? 'bad' : 'up') + '">' + (low.length ? low.map(function (i) { return i.name; }).slice(0, 2).join(' · ') : 'كله تمام') + '</div></div>' +
      '</div>' +
      '<div class="card" style="overflow:hidden"><table class="tbl">' +
        '<thead><tr><th>الصنف</th><th>الكمية</th><th>سعر الشراء</th><th>القيمة</th><th>هالك</th><th></th></tr></thead><tbody>' +
        list.map(function (i) {
          var w = i.waste.reduce(function (a, x) { return a + x.qty; }, 0);
          return '<tr><td><b>' + esc(i.name) + '</b>' + (i.qty <= i.lowAt ? ' <span class="pill bad">تحت الحد</span>' : '') + '</td>' +
            '<td class="mono">' + U.n(i.qty) + ' ' + esc(i.unit) + '</td>' +
            '<td class="mono">' + money(i.purchasePrice) + '</td>' +
            '<td class="mono">' + money(i.qty * i.purchasePrice) + '</td>' +
            '<td class="mono small">' + (w ? U.n(w) + ' ' + esc(i.unit) : '—') + '</td>' +
            '<td><button class="btn btn-sm btn-ghost" data-act="editInv" data-id="' + esc(i.id) + '">تعديل</button></td></tr>';
        }).join('') +
      '</tbody></table></div>';

    Staff.shell('r/inventory', content);
  }

  /* ---------------- الموظفين ---------------- */
  function staffPage() {
    var list = DB.all('staff');
    var roles = ['مدير فرع', 'مدير صالة', 'كاشير', 'شيف', 'وايتر', 'مندوب'];
    var content =
      '<div class="pagehead"><div><h1>الموظفين</h1><p>' + U.n(list.length) + ' موظف · ' + U.n(list.filter(function (s) { return s.active; }).length) + ' شغال</p></div>' +
        '<button class="btn btn-brand" data-act="addStaff">' + U.icon('plus', 16) + ' موظف</button></div>' +
      '<div class="card" style="overflow:hidden"><table class="tbl">' +
        '<thead><tr><th>الاسم</th><th>الدور</th><th>الكود</th><th>الموبايل</th><th>الفرع</th><th>الحالة</th></tr></thead><tbody>' +
        list.map(function (s) {
          return '<tr data-act="openStaff" data-id="' + esc(s.id) + '" style="cursor:pointer"><td><div class="row" style="gap:9px">' + U.avatar(s.name, 32) + '<b>' + esc(s.name) + '</b></div></td>' +
            '<td class="small">' + esc(s.role) + '</td>' +
            '<td class="mono small">' + esc(s.code) + '</td>' +
            '<td class="mono small">' + esc(s.phone) + '</td>' +
            '<td class="small">' + esc(s.branch) + '</td>' +
            '<td><button class="switch ' + (s.active ? 'on' : '') + '" data-act="toggleStaff" data-id="' + esc(s.id) + '"></button></td></tr>';
        }).join('') +
      '</tbody></table></div>' +
      '<p class="tiny muted" style="margin-top:12px">كل موظف بيدخل بكوده، وكل دور شايف اللي يخصه: الكاشير على الطلبات، الشيف على التحضير، مدير الفرع على كل حاجة.</p>';

    Staff.shell('r/staff', content);
  }

  /* ---------------- العروض ---------------- */
  function offers() {
    var list = DB.all('offers');
    var content =
      '<div class="pagehead"><div><h1>العروض والخصومات</h1><p>' + U.n(list.filter(function (o) { return o.active; }).length) + ' عرض شغال</p></div>' +
        '<button class="btn btn-brand" data-act="addOffer">' + U.icon('plus', 16) + ' عرض</button></div>' +
      list.map(function (o) {
        return '<div class="card card-pad" style="margin-bottom:10px">' +
          '<div class="row-between"><div class="row" style="gap:9px">' +
            '<span style="width:36px;height:36px;border-radius:11px;background:var(--brand-soft);color:var(--brand-ink);display:grid;place-items:center">' + U.icon('tag', 18) + '</span>' +
            '<div><b style="font-size:14px">' + esc(o.title) + '</b>' +
            '<div class="tiny muted">' + (o.code ? 'كود ' + esc(o.code) + ' · ' : '') + 'من ' + esc(o.from) + ' إلى ' + esc(o.to) + ' · ' + esc(o.placement) + '</div></div>' +
          '</div>' +
          '<div class="row" style="gap:8px">' +
            '<span class="pill brand">' + (o.type === 'percent' ? U.n(o.value) + '%' : o.type === 'amount' ? U.n(o.value) + ' ج' : 'توصيل') + '</span>' +
            '<div class="switch ' + (o.active ? 'on' : '') + '" data-act="toggleOffer" data-id="' + esc(o.id) + '"></div>' +
            '<button class="btn btn-sm btn-ghost" data-act="delOffer" data-id="' + esc(o.id) + '">مسح</button>' +
          '</div></div>' +
          '<div class="small muted" style="margin-top:8px">اتستخدم ' + U.n(o.uses) + ' مرة</div>' +
        '</div>';
      }).join('');

    Staff.shell('r/offers', content);
  }

  /* ---------------- إدارة المطعم: المدير والصلاحيات والموظفين والمتابعة ---------------- */
  var PERMS = [
    { k: 'orders', t: 'الطلبات' }, { k: 'menu', t: 'المنيو' }, { k: 'invoices', t: 'الفواتير' },
    { k: 'inventory', t: 'المخزون' }, { k: 'staff', t: 'الموظفين' }, { k: 'offers', t: 'العروض' },
    { k: 'reports', t: 'المتابعة' }
  ];
  var BASE_ROLES = ['مالك مطعم', 'مدير كل الفروع', 'مدير فرع', 'مدير صالة', 'كاشير', 'ويتر', 'شيف', 'مخزن ومشتريات', 'موارد بشرية', 'مندوب'];
  function allRoles() {
    var extra = (DB.settings().customRoles || []).filter(function (r) { return r && BASE_ROLES.indexOf(r) < 0; });
    return BASE_ROLES.concat(extra);
  }
  var ROLES = BASE_ROLES;
  var PERMS_DEFAULT = {
    'مالك مطعم': ['orders', 'menu', 'invoices', 'inventory', 'staff', 'offers', 'reports', 'tables', 'settings'],
    'مدير كل الفروع': ['orders', 'menu', 'invoices', 'inventory', 'staff', 'offers', 'reports', 'tables'],
    'مدير فرع': ['orders', 'menu', 'invoices', 'inventory', 'staff', 'offers', 'reports', 'tables'],
    'مدير صالة': ['orders', 'invoices', 'offers', 'tables'],
    'كاشير': ['orders', 'invoices'],
    'ويتر': ['orders', 'tables'],
    'شيف': ['orders', 'inventory'],
    'مخزن ومشتريات': ['inventory', 'orders'],
    'موارد بشرية': ['staff'],
    'مندوب': ['orders']
  };
  // المحفوظ بيكمّل الافتراضي، والدور اللي مش متسجل بياخد افتراضي
  function permsMerged(stored) {
    var out = {};
    allRoles().forEach(function (role) {
      out[role] = (stored && Array.isArray(stored[role])) ? stored[role].slice() : (PERMS_DEFAULT[role] || []).slice();
    });
    return out;
  }

  function ownerPage() {
    var s = DB.settings(), r = rest();
    var mgr = s.manager || { name: 'منة الله حسن', phone: '01000000105', code: '1005', role: 'المدير' };
    var perms = permsMerged(s.permissions);
    var staff = DB.all('staff');
    var st = DB.stats(r.id);
    var openComplaints = DB.where('reviews', function (x) { return x.kind === 'complaint' && x.status !== 'closed'; }).length;
    var lowStock = DB.all('inventory').filter(function (i) { return i.qty <= i.lowAt; }).length;
    var recent = DB.all('orders').slice(0, 5);

    var content =
      '<div class="pagehead"><div><h1>إدارة المطعم</h1><p>المدير والصلاحيات والموظفين ومتابعة كل حاجة</p></div></div>' +

      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start">' +

        '<div class="card card-pad">' +
          '<b style="font-size:14px">المدير</b><div class="divider"></div>' +
          '<div class="row" style="gap:10px">' + U.avatar(mgr.name, 44) +
            '<div class="grow"><b style="font-size:14px">' + esc(mgr.name) + '</b>' +
              '<div class="tiny muted">' + esc(mgr.role) + ' · كود ' + esc(mgr.code) + ' · ' + esc(mgr.phone) + '</div></div>' +
            '<button class="btn btn-sm btn-ghost" data-act="editManager">تعديل</button>' +
          '</div>' +
          '<p class="tiny muted" style="margin:10px 0 0">المدير هو اللي بيدخل على كل حاجة: الطلبات والمنيو والفلوس والمخزون والموظفين، وبيحدد كل موظف يشوف إيه.</p>' +
        '</div>' +

        '<div class="card card-pad">' +
          '<div class="row-between"><b style="font-size:14px">المناديب</b>' +
            '<button class="btn btn-sm btn-ghost" data-act="riderNew">مندوب جديد</button></div>' +
          '<div class="divider"></div>' +
          '<div id="ridersBox" class="small muted">بنجهّز…</div>' +
        '</div>' +

        '<div class="card card-pad">' +
          '<b style="font-size:14px">متابعة كل حاجة</b><div class="divider"></div>' +
          '<div class="row" style="gap:8px;flex-wrap:wrap">' +
            '<span class="pill">' + U.n(st.orders) + ' طلب النهاردة</span>' +
            '<span class="pill">' + money(st.revenue) + '</span>' +
            '<span class="pill ' + (openComplaints ? 'bad' : 'ok') + '">' + U.n(openComplaints) + ' شكوى مفتوحة</span>' +
            '<span class="pill ' + (lowStock ? 'warn' : 'ok') + '">' + U.n(lowStock) + ' صنف تحت الحد</span>' +
            '<span class="pill">' + U.n(DB.all('staff').filter(function (x) { return x.active; }).length) + ' موظف شغال</span>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="tiny muted" style="margin-bottom:6px">آخر الطلبات</div>' +
          recent.map(function (o) {
            return '<div class="row-between small" style="padding:3px 0"><span>' + esc(o.code) + ' · ' + esc(o.customerName || '—') + '</span>' +
              '<span>' + money(o.total) + ' · ' + esc(o.status) + '</span></div>';
          }).join('') +
        '</div>' +

        '<div class="card" style="grid-column:1/-1;overflow:hidden">' +
          '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
            '<b style="font-size:14px">الصلاحيات</b><span class="small muted">كل دور بيشوف إيه</span></div>' +
          '<table class="tbl"><thead><tr><th>الدور</th>' + PERMS.map(function (p) { return '<th>' + p.t + '</th>'; }).join('') + '</tr></thead><tbody>' +
          allRoles().map(function (role) {
            var on = perms[role] || [];
            return '<tr><td><b>' + esc(role) + '</b></td>' + PERMS.map(function (p) {
              var has = on.indexOf(p.k) >= 0;
              return '<td><button class="switch ' + (has ? 'on' : '') + '" data-act="perm" data-role="' + esc(role) + '" data-p="' + p.k + '"></button></td>';
            }).join('') + '</tr>';
          }).join('') +
          '</tbody></table></div>' +

        '<div class="card card-pad" style="grid-column:1/-1">' +
          '<b style="font-size:14px">أضف دور من عندك</b>' +
          '<p class="tiny muted" style="margin:6px 0 10px">أي دور جديد بيظهر في جدول الصلاحيات وفي اختيار الدور عند إضافة موظف.</p>' +
          '<div class="row" style="gap:8px"><input class="input grow" id="newRoleName" placeholder="مثلاً: مشرف تيك أوت">' +
          '<button class="btn btn-brand" data-act="addRole">أضف الدور</button></div>' +
        '</div>' +
        '<div class="card" style="grid-column:1/-1;overflow:hidden">' +
          '<div class="row-between card-pad" style="border-bottom:1px solid var(--line)">' +
            '<b style="font-size:14px">الموظفين</b>' +
            '<button class="btn btn-sm btn-brand" data-act="addStaff">' + U.icon('plus', 14) + ' موظف</button></div>' +
          '<table class="tbl"><thead><tr><th>الاسم</th><th>الدور</th><th>الكود</th><th>الموبايل</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          staff.map(function (x) {
            return '<tr><td><div class="row" style="gap:9px">' + U.avatar(x.name, 30) + '<b>' + esc(x.name) + '</b></div></td>' +
              '<td class="small">' + esc(x.role) + '</td>' +
              '<td class="mono small">' + esc(x.code) + '</td>' +
              '<td class="mono small">' + esc(x.phone) + '</td>' +
              '<td><button class="switch ' + (x.active ? 'on' : '') + '" data-act="toggleStaff" data-id="' + esc(x.id) + '"></button></td>' +
              '<td>' + (x.role === 'مالك مطعم'
                ? '<span class="tiny muted">حساب المطعم</span>'
                : '<button class="btn btn-sm btn-ghost" data-act="delStaff" data-id="' + esc(x.id) + '">مسح</button>') + '</td></tr>';
          }).join('') +
          '</tbody></table>' +
          '<p class="tiny muted" style="margin:10px 14px 14px">حساب صاحب المطعم ومطعمه وفروعه مش بيتمسحوا من هنا — ده من إدارة لمّة بس.</p></div>' +

      '</div>';

    Staff.shell('r/owner', content);
    loadRiders();
  }

  /* ---------------- التقييمات والشكاوى ---------------- */
  function reviews() {
    var r = rest();
    var list = DB.where('reviews', function (x) { return !x.restaurantId || x.restaurantId === r.id; })
      .sort(function (a, b) { return b.at - a.at; });
    var revs = list.filter(function (x) { return x.kind === 'review'; });
    var comps = list.filter(function (x) { return x.kind === 'complaint'; });
    var avg = revs.length ? (revs.reduce(function (s, x) { return s + Number(x.stars || 0); }, 0) / revs.length) : 0;

    var content =
      '<div class="pagehead"><div><h1>التقييمات والشكاوى</h1><p>' + U.n(revs.length) + ' تقييم · ' + U.n(comps.filter(function (c) { return c.status !== 'closed'; }).length) + ' شكوى مفتوحة</p></div></div>' +
      '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
        '<div class="kpi"><div class="lbl">متوسط التقييم</div><div class="val">' + U.n(avg.toFixed(1)) + '<small>من 5</small></div><div class="foot">' + U.n(revs.length) + ' تقييم</div></div>' +
        '<div class="kpi"><div class="lbl">شكاوى مفتوحة</div><div class="val">' + U.n(comps.filter(function (c) { return c.status !== 'closed'; }).length) + '<small>شكوى</small></div><div class="foot">' + (comps.length ? 'محتاجة رد' : 'كله تمام') + '</div></div>' +
        '<div class="kpi"><div class="lbl">تقييمات 5 نجوم</div><div class="val">' + U.n(revs.filter(function (x) { return x.stars === 5; }).length) + '<small>تقييم</small></div><div class="foot up">آخر 7 أيام</div></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start">' +
        '<div class="card" style="overflow:hidden"><div class="card-pad" style="border-bottom:1px solid var(--line)"><b style="font-size:14px">التقييمات</b></div>' +
          (revs.length ? revs.map(function (x) {
            return '<div class="card-pad" style="border-bottom:1px solid var(--line)">' +
              '<div class="row-between"><b style="font-size:13.5px">' + esc(x.name) + '</b>' +
                '<span class="pill brand">' + U.icon('star', 12, 0) + ' ' + U.n(x.stars) + '</span></div>' +
              '<div class="small" style="margin-top:4px">' + esc(x.text) + '</div>' +
              '<div class="tiny muted" style="margin-top:4px">' + esc(x.orderCode) + ' · ' + U.when(x.at) + '</div>' +
              (x.reply ? '<div class="small" style="margin-top:6px;color:var(--brand-ink)">ردك: ' + esc(x.reply) + '</div>' :
                '<div class="row" style="gap:6px;margin-top:8px"><input class="input" data-reply="' + esc(x.id) + '" placeholder="اكتب رد" style="height:36px;font-size:13px">' +
                '<button class="btn btn-sm btn-soft" data-act="reply" data-id="' + esc(x.id) + '">رد</button></div>') +
            '</div>';
          }).join('') : '<div class="card-pad">' + U.empty('لسه مفيش تقييمات', 'star') + '</div>') +
        '</div>' +
        '<div class="card" style="overflow:hidden"><div class="card-pad" style="border-bottom:1px solid var(--line)"><b style="font-size:14px">الشكاوى</b></div>' +
          (comps.length ? comps.map(function (x) {
            return '<div class="card-pad" style="border-bottom:1px solid var(--line)">' +
              '<div class="row-between"><b style="font-size:13.5px">' + esc(x.name) + '</b>' +
                '<span class="pill ' + (x.status === 'closed' ? 'ok' : 'bad') + '">' + (x.status === 'closed' ? 'اتقفلت' : 'مفتوحة') + '</span></div>' +
              '<div class="small" style="margin-top:4px">' + esc(x.text) + '</div>' +
              '<div class="tiny muted" style="margin-top:4px">' + esc(x.orderCode) + ' · ' + U.when(x.at) + '</div>' +
              (x.status === 'closed' ? '' : '<button class="btn btn-sm btn-ghost" style="margin-top:8px" data-act="closeComplaint" data-id="' + esc(x.id) + '">اتكلمت مع العميل · اقفلها</button>') +
            '</div>';
          }).join('') : '<div class="card-pad">' + U.empty('مفيش شكاوى', 'check') + '</div>') +
        '</div>' +
      '</div>';

    Staff.shell('r/reviews', content);
  }

  /* ---------------- الإعدادات ---------------- */
  function settings() {
    var s = DB.settings(), r = rest();
    var content =
      '<div class="pagehead"><div><h1>الإعدادات</h1><p>المطعم والدفع والطباعة</p></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start">' +
        '<div class="card card-pad">' +
          '<b style="font-size:14px">المطعم</b><div class="divider"></div>' +
          rowSwitch('المطعم مفتوح', '', r.open, 'setOpen') +
          rowSwitch('استقبال الطلبات', '', s.accepting, 'setAccepting') +
          rowSwitch('مشغول / انتظار', '', s.busy, 'setBusy') +
          '<div class="row" style="gap:10px;margin-top:10px">' +
            '<div class="field grow" style="margin:0"><label>يفتح</label><input class="input" id="openT" value="' + esc(s.openTime || '10:00') + '"></div>' +
            '<div class="field grow" style="margin:0"><label>يقفل</label><input class="input" id="closeT" value="' + esc(s.closeTime || '02:00') + '"></div>' +
            '<button class="btn" data-act="saveHours" style="align-self:flex-end">حفظ</button>' +
          '</div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<b style="font-size:14px">الدفع</b><div class="divider"></div>' +
          ['cash', 'instapay', 'vodafone', 'visa'].map(function (m) {
            var lbl = { cash: 'كاش', instapay: 'إنستاباي', vodafone: 'فودافون كاش', visa: 'فيزا' }[m];
            var on = (r.paymentMethods || []).indexOf(m) >= 0;
            return rowSwitch(lbl, m === 'instapay' ? esc(r.instapay || 'حط رقم إنستاباي') : m === 'vodafone' ? esc(r.vodafoneCash || 'حط رقم فودافون') : '', on, 'togglePay', m);
          }).join('') +
        '</div>' +
        '<div class="card card-pad">' +
          '<b style="font-size:14px">إيقاف الطلبات مؤقتًا</b><div class="divider"></div>' +
          (function () {
            var pz = DB.pauseState();
            var pz2 = (DB.settings().pause || {});
            var fmt = function (ts) { return ts ? U.when(ts) : ''; };
            return (pz.paused
              ? '<div class="pill bad" style="margin-bottom:8px">الطلبات متوقفة لحد ' + fmt(pz.to) + '</div>' +
                '<button class="btn btn-brand btn-block" data-act="pauseClear">رجّع الطلبات دلوقتي</button>'
              : '<p class="small muted" style="margin:0 0 8px">لو المطبخ زحمة، وقّف الطلبات لفترة وحددها، وترجع لوحدها في ميعادها.</p>' +
                '<div class="row" style="gap:10px">' +
                  '<div class="field grow" style="margin:0"><label>الطلبات واقفة من</label>' + U.dateField({ id: 'pzFrom', withTime: true, value: new Date(pz2.from || Date.now()).toISOString() }) + '</div>' +
                  '<div class="field grow" style="margin:0"><label>وترجع تاني الساعة</label>' + U.dateField({ id: 'pzTo', withTime: true, value: new Date(pz2.to || (Date.now() + 3600000)).toISOString() }) + '</div>' +
                '</div>' +
                '<button class="btn btn-brand btn-block" style="margin-top:10px" data-act="pauseUntil">وقّف لحد الميعاد ده</button>');
          })() +
        '</div>' +
        '<div class="card card-pad">' +
          '<b style="font-size:14px">الطباعة</b><div class="divider"></div>' +
          rowSwitch('طباعة تلقائية مع كل طلب', 'محتاج الطابعة متوصلة بالجهاز', s.autoPrint, 'setAutoPrint') +
          '<div class="field" style="margin-top:8px"><label>عرض الورق</label>' +
            '<select class="select" id="paperSel"><option value="80" ' + (s.paper === '80' ? 'selected' : '') + '>80 مم</option>' +
            '<option value="58" ' + (s.paper === '58' ? 'selected' : '') + '>58 مم</option></select></div>' +
        '</div>' +
        '<div class="card card-pad">' +
          '<b style="font-size:14px">المنصة</b><div class="divider"></div>' +
          '<div class="row-between" style="padding:6px 0"><span class="small">عمولة المنصة</span><b>' + U.n(s.commission || r.commission || 8) + '%</b></div>' +

          '<div class="divider"></div>' +
          '<div class="row-between" style="padding:6px 0"><span class="small">البيانات</span>' +
            '<span class="pill ' + (DB.mode === 'cloud' ? 'ok' : 'line') + '">' + (DB.mode === 'cloud' ? 'متصل' : 'مفيش نت') + '</span></div>' +
          '<button class="btn btn-ghost btn-block btn-sm" data-act="resetData" style="margin-top:8px">امسح البيانات من الجهاز</button>' +
        '</div>' +
      '</div>';

    Staff.shell('r/settings', content);
    var sel = U.$('#paperSel');
    U.on(sel, 'change', function () { DB.patchSettings({ paper: sel.value }); U.toast('اتحفظ', 'ok'); });
  }

  /* ---------------- المناديب: المطعم بيدي كل مندوب كوده ---------------- */
  function loadRiders() {
    var box = U.$('#ridersBox');
    if (!box || !(window.SB && SB.configured && SB.configured())) return;
    SB.get('riders', 'select=*&restaurant_id=' + SB.eq(rest().id) + '&deleted_at=is.null&order=name.asc').then(function (list) {
      if (!box) return;
      box.innerHTML = (list || []).length ? (list || []).map(function (r2) {
        return '<div class="row-between" style="padding:7px 0;border-bottom:1px solid var(--line)">' +
          '<div><b style="font-size:13.5px">' + esc(r2.name) + '</b>' +
            '<div class="tiny muted">' + esc(r2.phone || '') + (r2.status === 'suspended' ? ' · موقوف' : '') + '</div></div>' +
          '<div class="row" style="gap:8px;align-items:center">' +
            '<span class="pill brand">كود ' + esc(r2.code || '—') + '</span>' +
            '<button class="btn btn-sm btn-ghost" data-act="riderCode" data-id="' + esc(r2.id) + '">كود جديد</button>' +
          '</div></div>';
      }).join('') : '<p class="small muted" style="margin:6px 0 0">مفيش مناديب لسه — ضيف مندوب وادّيه الكود بتاعه.</p>';
    }).catch(function () { if (box) box.innerHTML = '<p class="small muted">مش قادر أقرا المناديب دلوقتي.</p>'; });
  }

  function riderForm() {
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">مندوب جديد</h3>' +
      '<div class="field"><label>اسم المندوب</label><input class="input" id="rdName" placeholder="اسم المندوب"></div>' +
      '<div class="field"><label>رقم الموبايل</label><input class="input" id="rdPh" inputmode="tel" placeholder="01001234567"></div>' +
      '<div class="field"><label>أجر التوصيلة (جنيه)</label><input class="input" id="rdPay" inputmode="decimal" placeholder="10"></div>' +
      '<p class="tiny muted" style="margin:0 0 10px">الكود بيتولد لوحده، وتقدر تشوفه وتغيّره من القايمة.</p>' +
      '<button class="btn btn-brand btn-block" id="rdSave">حفظ المندوب</button>', {
      after: function () {
        U.on(U.$('#rdSave'), 'click', function () {
          var nm = U.val('#rdName').trim(), ph = U.val('#rdPh').trim();
          if (!nm) { U.toast('اكتب اسم المندوب', 'bad'); return; }
          if (!/^0\d{9,10}$/.test(ph)) { U.toast('اكتب رقم موبايل صح', 'bad'); return; }
          SB.insert('riders', { id: 'rd-' + Date.now().toString(36), restaurant_id: rest().id, name: nm, phone: ph,
            per_order: Number(U.val('#rdPay')) || 0, status: 'active', joined_on: new Date().toISOString().slice(0, 10) })
            .then(function () { U.closeModal(); U.toast('المندوب اتضاف — شوف كوده في القايمة', 'ok'); U.render(); })
            .catch(function (e) { U.toast('مش قادر أضيف: ' + (e.message || ''), 'bad'); });
        });
      }
    });
  }

  function rowSwitch(title, sub, on, act, val) {
    return '<div class="row-between" style="padding:7px 0">' +
      '<div><div class="small bold">' + title + '</div>' + (sub ? '<div class="tiny muted">' + sub + '</div>' : '') + '</div>' +
      '<div class="switch ' + (on ? 'on' : '') + '" data-act="' + act + '"' + (val ? ' data-v="' + val + '"' : '') + '></div></div>';
  }

  /* ---------------- فورمات ---------------- */
  function addTable() {
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">طاولة جديدة</h3>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>رقم الترابيزة</label><input class="input" id="tbNo" inputmode="numeric" value="' + (DB.all('tables').length + 1) + '"></div>' +
        '<div class="field grow"><label>عدد الأفراد</label><input class="input" id="tbSeats" inputmode="numeric" value="4"></div>' +
      '</div><button class="btn btn-brand btn-block" id="tbSave">إضافة</button>', {
      after: function () {
        U.on(U.$('#tbSave'), 'click', function () {
          var no = Number(U.val('#tbNo')), seats = Number(U.val('#tbSeats')) || 4;
          if (!no) { U.toast('اكتب رقم الترابيزة', 'bad'); return; }
          DB.add('tables', { no: no, seats: seats, restaurantId: rest().id, status: 'free', orderCode: null, since: null });
          U.closeModal(); U.render();
        });
      }
    });
  }

  // مفتاح الاسم: نفس الحروف مهما اختلفت الكتابة (أ/ا، ى/ي، ة/ه) والمسافات
  function nameKey(v) {
    return String(v || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')   // تشكيل وتطويل
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function invForm(id) {
    var it = id ? DB.get('inventory', id) : null;
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">' + (it ? 'تعديل صنف مخزون' : 'صنف مخزون') + '</h3>' +
      '<div class="field"><label>الصنف</label><input class="input" id="ivName" value="' + esc(it ? it.name : '') + '"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>الكمية</label><input class="input" id="ivQty" inputmode="numeric" value="' + (it ? it.qty : '') + '"></div>' +
        '<div class="field grow"><label>الوحدة</label><input class="input" id="ivUnit" value="' + esc(it ? it.unit : 'كجم') + '"></div>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>سعر الشراء</label><input class="input" id="ivPrice" inputmode="numeric" value="' + (it ? it.purchasePrice : '') + '"></div>' +
        '<div class="field grow"><label>حد التنبيه</label><input class="input" id="ivLow" inputmode="numeric" value="' + (it ? it.lowAt : 5) + '"></div>' +
      '</div>' +
      '<div class="field"><label>تاريخ الصلاحية (اختياري)</label>' + U.dateField({ id: 'ivExp', value: it && it.expires ? it.expires : '', clearable: true }) + '</div>' +
      '<button class="btn btn-brand btn-block" id="ivSave">حفظ</button>', {
      after: function () {
        U.on(U.$('#ivSave'), 'click', function () {
          var name = U.val('#ivName').trim();
          if (!name) { U.toast('اكتب اسم الصنف', 'bad'); return; }
          var qs = U.val('#ivQty').trim(), ps = U.val('#ivPrice').trim(), ls = U.val('#ivLow').trim();
          if (!NUMRE.test(qs)) { U.toast('الكمية لازم تكون رقم (صفر أو أكتر)', 'bad'); return; }
          if (ps !== '' && !NUMRE.test(ps)) { U.toast('سعر الشراء لازم يكون رقم', 'bad'); return; }
          if (ls !== '' && !NUMRE.test(ls)) { U.toast('حد التنبيه لازم يكون رقم', 'bad'); return; }
          var payload = {
            name: name, qty: toNum(qs), unit: U.val('#ivUnit').trim() || 'كجم',
            purchasePrice: ps === '' ? 0 : toNum(ps), lowAt: ls === '' ? 5 : toNum(ls),
            expires: (function () { var v = U.dateValue('#ivExp'); return v ? new Date(v).toISOString().slice(0, 10) : ''; })()
          };
          if (it) { DB.patch('inventory', it.id, payload); U.closeModal(); U.render(); return; }
          // نفس الصنف موجود؟ الكمية بتتضاف عليه، وسعر الشراء متوسط مرجّح
          var key = nameKey(name);
          var same = DB.all('inventory').filter(function (x) {
            return nameKey(x.name) === key && !x.deleted;
          })[0];
          if (same) {
            var qOld = Number(same.qty) || 0, pOld = Number(same.purchasePrice) || 0;
            var qNew = Number(payload.qty) || 0, pNew = Number(payload.purchasePrice) || 0;
            var qTot = qOld + qNew;
            var price = qTot > 0 ? ((qOld * pOld) + (qNew * pNew)) / qTot : pNew;
            DB.patch('inventory', same.id, {
              qty: Math.round(qTot * 1000) / 1000,
              purchasePrice: Math.round(price * 100) / 100,
              unit: same.unit || payload.unit,
              lowAt: payload.lowAt || same.lowAt,
              expires: payload.expires || same.expires
            });
            U.closeModal();
            U.toast('اتضافت على «' + same.name + '» — الكمية بقت ' + U.n(Math.round(qTot * 1000) / 1000) + ' ' + (same.unit || payload.unit), 'ok');
            U.render();
            return;
          }
          DB.add('inventory', Object.assign({ waste: [] }, payload));
          U.closeModal(); U.render();
        });
      }
    });
  }

  function wasteForm() {
    var list = DB.all('inventory');
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">تسجيل هالك</h3>' +
      '<div class="field"><label>الصنف</label><select class="select" id="wItem">' +
        list.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.name + ' (' + i.qty + ' ' + i.unit + ')') + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="field"><label>الكمية التالفة</label><input class="input" id="wQty" inputmode="decimal" placeholder="0"></div>' +
      '<button class="btn btn-brand btn-block" id="wSave">سجّل</button>' +
      '<p class="tiny muted" style="margin:10px 0 0">الكمية بتتخصم من المخزون، وبتتحسب في تكلفة الهالك بسعر الشراء.</p>', {
      after: function () {
        U.on(U.$('#wSave'), 'click', function () {
          var id = U.val('#wItem'), qty = Number(U.val('#wQty'));
          if (!qty) { U.toast('اكتب الكمية', 'bad'); return; }
          var it = DB.get('inventory', id);
          if (!it) return;
          var waste = it.waste.concat([{ qty: qty, at: Date.now() }]);
          DB.patch('inventory', id, { waste: waste, qty: Math.max(0, it.qty - qty) });
          U.closeModal(); U.toast('اتسجل الهالك', 'ok'); U.render();
        });
      }
    });
  }

  function nextStaffCode() {
    var used = DB.all('staff').map(function (x) { return String(x.code || ''); });
    var mgr = (DB.settings().manager || {}).code;
    if (mgr) used.push(String(mgr));
    var n = 1001;
    while (used.indexOf(String(n)) >= 0) n++;
    return n;
  }

  function staffFile(id) {
    var st = DB.get('staff', id);
    if (!st) return;
    var att = DB.where('attendance', function (a) { return a.staffId === id; }).sort(function (a, b) { return (b.in || 0) - (a.in || 0); });
    var days = {};
    att.forEach(function (a) { if (a.in) days[new Date(a.in).toDateString()] = 1; });
    var openShift = att.filter(function (a) { return a.in && !a.out; })[0];
    var monthDays = Object.keys(days).length;
    var hours = Math.round(att.reduce(function (t, a) { return t + (a.in && a.out ? (a.out - a.in) : 0); }, 0) / 3600000);
    U.modal('<h3 style="margin:0 0 2px;font-size:17px">' + esc(st.name) + '</h3>' +
      '<p class="small muted" style="margin:0 0 12px">' + esc(st.role) + ' · ' + esc(st.branch || '') + '</p>' +
      '<div class="card card-pad" style="background:var(--surface-2);border-color:transparent">' +
        '<div class="row-between small"><span class="muted">الكود</span><b class="mono">' + esc(st.code) + '</b></div>' +
        '<div class="row-between small" style="margin-top:6px"><span class="muted">الموبايل</span><b class="mono">' + esc(st.phone || '—') + '</b></div>' +
        '<div class="row-between small" style="margin-top:6px"><span class="muted">كلمة السر</span><b class="mono" id="stPassView">' + (st.password ? '••••••' : '—') + '</b></div>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button class="btn btn-sm grow" data-act="genPass" data-id="' + esc(st.id) + '">ولّد كلمة سر</button>' +
          '<button class="btn btn-sm grow" data-act="setPass" data-id="' + esc(st.id) + '">اكتبها بنفسك</button>' +
        '</div>' +
      '</div>' +
      '<div class="card card-pad" style="margin-top:10px">' +
        '<div class="row-between"><b style="font-size:13.5px">الحضور</b><span class="small muted">' + U.n(monthDays) + ' يوم · ' + U.n(hours) + ' ساعة</span></div>' +
        '<div class="row" style="gap:8px;margin-top:10px">' +
          '<button class="btn btn-sm btn-brand grow" data-act="clockIn" data-id="' + esc(st.id) + '" ' + (openShift ? 'disabled' : '') + '>تسجيل حضور</button>' +
          '<button class="btn btn-sm grow" data-act="clockOut" data-id="' + esc(st.id) + '" ' + (openShift ? '' : 'disabled') + '>تسجيل انصراف</button>' +
        '</div>' +
        (openShift ? '<div class="tiny" style="margin-top:8px;color:var(--brand-ink)">في الشغل من ' + U.when(openShift.in) + '</div>' : '') +
        (att.length ? '<div class="divider"></div>' + att.slice(0, 6).map(function (a) {
          return '<div class="row-between small" style="padding:3px 0"><span>' + U.dateOnly(a.in) + '</span><span class="muted">' + U.hm(a.in) + ' — ' + (a.out ? U.hm(a.out) : 'لسه') + '</span></div>';
        }).join('') : '<div class="tiny muted" style="margin-top:8px">مفيش تسجيلات حضور لسه</div>') +
      '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn btn-ghost btn-block" data-close>قفل</button></div>', {
      wide: true,
      after: function () {
        U.delegate(U.$('#modal'), 'click', function (el) {
          var a = el.getAttribute('data-act'), sid = el.getAttribute('data-id');
          if (a === 'genPass') {
            var pw = String(Math.floor(100000 + Math.random() * 900000));
            DB.patch('staff', sid, { password: pw });
            U.closeModal(); U.toast('كلمة السر: ' + pw, 'ok'); U.render();
          }
          if (a === 'setPass') {
            var v = prompt('اكتب كلمة السر الجديدة (٤ أرقام أو أكتر)');
            if (!v || v.length < 4) { U.toast('كلمة السر قصيرة', 'bad'); return; }
            DB.patch('staff', sid, { password: v });
            U.closeModal(); U.toast('اتحفظت', 'ok'); U.render();
          }
          if (a === 'clockIn') {
            DB.add('attendance', { staffId: sid, in: Date.now(), out: null });
            U.closeModal(); U.toast('اتسجل الحضور', 'ok'); U.render();
          }
          if (a === 'clockOut') {
            var open = DB.where('attendance', function (x) { return x.staffId === sid && x.in && !x.out; })[0];
            if (open) DB.patch('attendance', open.id, { out: Date.now() });
            U.closeModal(); U.toast('اتسجل الانصراف', 'ok'); U.render();
          }
        });
      }
    });
  }

  function staffForm() {
    var roles = allRoles();
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">موظف جديد</h3>' +
      '<div class="field"><label>الاسم</label><input class="input" id="stName"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>الدور</label><select class="select" id="stRole">' + roles.map(function (r) {
          return '<option ' + (r === 'ويتر' ? 'selected' : '') + '>' + r + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field grow"><label>الكود</label><input class="input" id="stCode" inputmode="numeric" value="' + nextStaffCode() + '"></div>' +
      '</div>' +
      '<div class="field"><label>الموبايل</label><input class="input" id="stPhone" inputmode="tel"></div>' +
      '<button class="btn btn-brand btn-block" id="stSave">إضافة</button>', {
      after: function () {
        U.on(U.$('#stSave'), 'click', function () {
          var name = U.val('#stName').trim();
          if (!name) { U.toast('اكتب الاسم', 'bad'); return; }
          var code = U.val('#stCode').trim(), phone = U.val('#stPhone').trim();
          if (!/^\d{3,6}$/.test(code)) { U.toast('الكود لازم يكون من ٣ لـ ٦ أرقام', 'bad'); return; }
          var mgr = DB.settings().manager || {};
          if (String(mgr.code || '') === code || DB.all('staff').filter(function (x) { return String(x.code) === code; }).length) {
            U.toast('الكود ده مستخدم، اختار كود تاني', 'bad'); return;
          }
          if (phone && (!/^\d+$/.test(phone) || !/^0\d{9,10}$/.test(phone))) { U.toast('الموبايل أرقام بس، ويبدأ بـ 0 ويكون ١٠ أو ١١ رقم', 'bad'); return; }
          DB.add('staff', {
            name: name, role: U.val('#stRole'), code: code,
            phone: phone, active: true, branch: rest().branch
          });
          U.closeModal(); U.render();
        });
      }
    });
  }

  function offerForm() {
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">عرض جديد</h3>' +
      '<div class="field"><label>العنوان</label><input class="input" id="ofTitle" placeholder="خصم 15% على الكشري"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>النوع</label><select class="select" id="ofType">' +
          '<option value="percent">نسبة %</option><option value="amount">مبلغ ثابت</option><option value="delivery">توصيل مجاني</option></select></div>' +
        '<div class="field grow"><label>القيمة</label><input class="input" id="ofValue" inputmode="numeric" placeholder="15"></div>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>كود</label><input class="input" id="ofCode" placeholder="KOSHARY15"></div>' +
        '<div class="field grow"><label>العرض شغال لحد تاريخ</label>' + U.dateField({ id: 'ofTo', clearable: true }) + '<span class="tiny muted">آخر يوم للعرض</span></div>' +
      '</div>' +
      '<button class="btn btn-brand btn-block" id="ofSave">إضافة</button>', {
      after: function () {
        U.on(U.$('#ofSave'), 'click', function () {
          var t = U.val('#ofTitle').trim();
          if (!t) { U.toast('اكتب عنوان العرض', 'bad'); return; }
          var type = U.val('#ofType'), vs = U.val('#ofValue').trim().replace(',', '.');
          var code = U.val('#ofCode').trim().toUpperCase();
          var from = new Date().toISOString().slice(0, 10), to = (function () { var v = U.dateValue('#ofTo'); return v ? new Date(v).toISOString().slice(0, 10) : ''; })();
          if (type !== 'delivery') {
            if (!NUMRE.test(vs) || Number(vs) <= 0) { U.toast('اكتب قيمة العرض', 'bad'); return; }
            if (type === 'percent' && Number(vs) > 100) { U.toast('النسبة لازم تكون من ١ لـ ١٠٠', 'bad'); return; }
          }
          if (to && to < from) { U.toast('تاريخ النهاية قبل البداية', 'bad'); return; }
          if (code) {
            var dup = DB.all('offers').filter(function (o) { return (o.code || '').toUpperCase() === code; })[0];
            if (dup) { U.toast('الكود ده مستخدم في عرض تاني: ' + dup.title, 'bad'); return; }
          }
          DB.add('offers', {
            title: t, type: type, value: type === 'delivery' ? 0 : toNum(vs),
            code: code, active: true,
            from: from, to: to || '2027-12-31',
            placement: 'عادي', uses: 0
          });
          U.closeModal(); U.render();
        });
      }
    });
  }

  /* ---------------- ربط ---------------- */
  U.delegate(document, 'click', function (el) {
    var a = el.getAttribute('data-act');
    if (!a) return;
    var s = DB.settings();
    if (a === 'cycleTable') {
      var t = DB.get('tables', el.getAttribute('data-id'));
      if (!t) return;
      var next = t.status === 'free' ? 'busy' : t.status === 'busy' ? 'reserved' : 'free';
      DB.patch('tables', t.id, { status: next, orderCode: next === 'free' ? null : t.orderCode });
      U.render();
    }
    if (a === 'callWait') { DB.patch('waitlist', el.getAttribute('data-id'), { status: 'called' }); U.toast('اتنادى', 'ok'); U.render(); }
    if (a === 'dropWait') { DB.patch('waitlist', el.getAttribute('data-id'), { status: 'dropped' }); U.render(); }
    if (a === 'qr') qrModal(el.getAttribute('data-no'));
    if (a === 'addTable') addTable();
    if (a === 'planEdit') planEdit();
    if (a === 'planBlank') {
      var rl = DB.where('tables', function (t) { return t.restaurantId === rest().id; }).sort(function (a, b) { return a.no - b.no; });
      rl.forEach(function (t, i) { DB.patch('tables', t.id, { x: 20 + (i % 3) * 30, y: 18 + Math.floor(i / 3) * 22 }); });
      U.toast('الصفحة جاهزة، اسحب الطاولات', 'ok'); U.render();
    }
    if (a === 'planAdd') {
      var rr4 = rest();
      var cnt = DB.where('tables', function (x) { return x.restaurantId === rr4.id; }).length;
      DB.add('tables', { restaurantId: rr4.id, no: cnt + 1, label: '', seats: 4, status: 'free', orderCode: null, since: null, x: 50, y: 50 });
      U.toast('اتضافت طاولة، اسحبها لمكانها', 'ok'); U.render();
    }
    if (a === 'planDel') {
      if (!planPick) { U.toast('اختار طاولة من الرسمة الأول', 'bad'); return; }
      var tt = DB.get('tables', planPick);
      if (tt && tt.status !== 'free') { U.toast('الطاولة مشغولة، اقفل حسابها الأول', 'bad'); return; }
      U.confirm('تمسح الطاولة دي؟', 'امسح', function () { DB.remove('tables', planPick); planPick = null; U.render(); }, true);
    }
    if (a === 'planReset') {
      U.confirm('تمسح رسمة الصالة؟ الطاولات هتفضل موجودة', 'امسح', function () {
        DB.patchSettings({ planImage: '' });
        DB.where('tables', function (t) { return t.restaurantId === rest().id; }).forEach(function (t) { DB.patch('tables', t.id, { x: null, y: null }); });
        U.render();
      }, true);
    }
    if (a === 'saveQRBase') {
      var vq = (U.$('#qrBase') ? String(U.val('#qrBase') || '') : '').trim();
      DB.patchSettings({ qrBase: vq });
      U.toast(qrBaseOk() ? 'اتحفظ لينك الموقع' : 'اللينك لازم يبدأ بـ https://', qrBaseOk() ? 'ok' : 'bad');
      U.render();
    }
    if (a === 'autoQRBase') {
      var sbq = siteBaseNow();
      if (!sbq) { U.toast('مش عارف أقرا لينك الموقع', 'bad'); return; }
      DB.patchSettings({ qrBase: sbq });
      U.toast('اتحفظ لينك الموقع الحالي', 'ok');
      U.render();
    }
    if (a === 'printQR') {
      if (!qrBaseOk()) { U.toast('حدد لينك الموقع في الإعدادات الأول', 'bad'); return; }
      var baseQ = qrBase(), rrQ = rest();
      var rowsQ = DB.where('tables', function (x) { return x.restaurantId === rrQ.id; }).map(function (x) {
        var svg = '', lk = baseQ + rrQ.id + '/' + x.no;
        try { var q = qrcode(0, 'M'); q.addData(lk); q.make(); svg = q.createSvgTag({ cellSize: 6, margin: 1, scalable: true }); } catch (e) {}
        return { no: x.no, svg: svg, link: lk };
      });
      printQRs(rowsQ);
    }
    if (a === 'riderNew') { riderForm(); return; }
    if (a === 'riderCode') {
      var nid = el.getAttribute('data-id');
      var nc = String(Math.floor(1000 + Math.random() * 9000));
      SB.patch('riders', 'id=' + SB.eq(nid), { code: nc })
        .then(function () { U.toast('الكود الجديد ' + nc, 'ok'); U.render(); })
        .catch(function (e) { U.toast('مش قادر أغيّر الكود: ' + (e.message || ''), 'bad'); });
      return;
    }
    if (a === 'settle') { DB.patch('orders', el.getAttribute('data-id'), { paid: true }); U.toast('اتحصلت', 'ok'); U.render(); }
    if (a === 'exportInv') {
      var rows2 = DB.where('orders', function (o) { return o.restaurantId === rest().id; });
      var csv = '\uFEFFالكود,الوقت,النوع,العميل,الإجمالي,الدفع,مدفوع\n' + rows2.map(function (o) {
        return [o.code, U.time(o.createdAt), o.type, o.customerName, o.total, o.payment, o.paid ? 'نعم' : 'لا'].join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a2 = document.createElement('a');
      a2.href = URL.createObjectURL(blob); a2.download = 'lamma-invoices.csv'; a2.click();
    }
    if (a === 'printAllInv') {
      var rows3 = DB.where('orders', function (o) { return o.restaurantId === rest().id && !o.paid; });
      if (!rows3.length) { U.toast('مفيش فواتير مستنية'); return; }
      Staff.receipt(rows3[0].id);
    }
    if (a === 'addInv') invForm();
    if (a === 'editInv') invForm(el.getAttribute('data-id'));
    if (a === 'addWaste') wasteForm();
    if (a === 'addStaff') staffForm();
    if (a === 'openStaff') staffFile(el.getAttribute('data-id'));
    if (a === 'delStaff') {
      var sid = el.getAttribute('data-id');
      var srow = DB.get('staff', sid);
      if (srow && srow.role === 'مالك مطعم') { U.toast('حساب صاحب المطعم مش بيتشال من هنا', 'bad'); return; }
      U.confirm('تمسح الموظف ده؟', 'امسح', function () { DB.remove('staff', sid); U.render(); }, true);
    }
    if (a === 'perm') {
      var s2 = DB.settings();
      var perms2 = permsMerged(s2.permissions);
      var role = el.getAttribute('data-role'), pk = el.getAttribute('data-p');
      var arr = perms2[role] || [];
      // كل مفتاح بيغيّر نفسه بس
      perms2[role] = arr.indexOf(pk) >= 0 ? arr.filter(function (x) { return x !== pk; }) : arr.concat([pk]);
      DB.patchSettings({ permissions: perms2 });
      U.render();
    }
    if (a === 'addRole') {
      var rn = String(U.val('#newRoleName') || '').replace(/\s+/g, ' ').trim();
      if (!rn) { U.toast('اكتب اسم الدور', 'bad'); return; }
      if (allRoles().indexOf(rn) >= 0) { U.toast('الدور ده موجود', 'bad'); return; }
      var cr = (DB.settings().customRoles || []).slice(); cr.push(rn);
      var pm = permsMerged(DB.settings().permissions); pm[rn] = ['orders'];
      DB.patchSettings({ customRoles: cr, permissions: pm });
      U.toast('اتضاف الدور', 'ok'); U.render();
    }
    if (a === 'editManager') {
      var s3 = DB.settings();
      var m = s3.manager || { name: 'منة الله حسن', phone: '01000000105', code: '1005', role: 'المدير' };
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">بيانات المدير</h3>' +
        '<div class="field"><label>الاسم</label><input class="input" id="mgName" value="' + esc(m.name) + '"></div>' +
        '<div class="row" style="gap:10px"><div class="field grow"><label>الموبايل</label><input class="input" id="mgPhone" value="' + esc(m.phone) + '"></div>' +
        '<div class="field grow"><label>الكود</label><input class="input" id="mgCode" value="' + esc(m.code) + '"></div></div>' +
        '<button class="btn btn-brand btn-block" id="mgSave">حفظ</button>', {
        after: function () {
          U.on(U.$('#mgSave'), 'click', function () {
            DB.patchSettings({ manager: { name: U.val('#mgName').trim(), phone: U.val('#mgPhone').trim(), code: U.val('#mgCode').trim(), role: 'المدير' } });
            U.closeModal(); U.toast('اتحفظ', 'ok'); U.render();
          });
        }
      });
    }
    if (a === 'toggleStaff') {
      var st = DB.get('staff', el.getAttribute('data-id'));
      DB.patch('staff', st.id, { active: !st.active });
      U.render();
    }
    if (a === 'reply') {
      var rid = el.getAttribute('data-id');
      var inp = document.querySelector('[data-reply="' + rid + '"]');
      var val = inp ? inp.value.trim() : '';
      if (!val) { U.toast('اكتب الرد الأول', 'bad'); return; }
      DB.patch('reviews', rid, { reply: val });
      U.toast('اتسجل الرد', 'ok'); U.render();
    }
    if (a === 'closeComplaint') { DB.patch('reviews', el.getAttribute('data-id'), { status: 'closed' }); U.render(); }
    if (a === 'addOffer') offerForm();
    if (a === 'delOffer') {
      var oid = el.getAttribute('data-id');
      U.confirm('تمسح العرض ده؟', 'امسح', function () { DB.remove('offers', oid); U.render(); }, true);
      return;
    }
    if (a === 'toggleOffer') {
      var of = DB.get('offers', el.getAttribute('data-id'));
      DB.patch('offers', of.id, { active: !of.active });
      U.render();
    }
    if (a === 'pauseUntil') {
      var f = U.dateValue('#pzFrom'), t = U.dateValue('#pzTo');
      var fromTs = f ? new Date(f).getTime() : Date.now();
      var toTs = t ? new Date(t).getTime() : 0;
      if (!toTs) { U.toast('حدد ميعاد الرجوع', 'bad'); return; }
      if (toTs <= fromTs) { U.toast('ميعاد الرجوع لازم يكون بعد البداية', 'bad'); return; }
      DB.setPause(fromTs, toTs);
      U.toast('الطلبات متوقفة لحد ' + U.when(toTs), 'ok');
      U.render();
    }
    if (a === 'pauseClear') { DB.clearPause(); U.toast('الطلبات رجعت', 'ok'); U.render(); }
    if (a === 'setOpen') {
      var rr3 = rest();
      var nextOpen = !rr3.open;
      DB.patch('restaurants', rr3.id, { open: nextOpen });
      DB.patchSettings({ open: nextOpen });   // نسخة للعرض في الهيدر
      U.render();
    }
    if (a === 'setAccepting') { DB.patchSettings({ accepting: !s.accepting }); U.render(); }
    if (a === 'setBusy') { DB.patchSettings({ busy: !s.busy }); U.render(); }
    if (a === 'setAutoPrint') { DB.patchSettings({ autoPrint: !s.autoPrint }); U.render(); }
    if (a === 'setWhatsapp') { DB.patchSettings({ whatsappCustomer: !s.whatsappCustomer }); U.render(); }
    if (a === 'saveHours') {
      DB.patchSettings({ openTime: U.val('#openT'), closeTime: U.val('#closeT') });
      U.toast('اتحفظ', 'ok');
    }
    if (a === 'togglePay') {
      var m = el.getAttribute('data-v');
      var r = rest();
      var methods = (r.paymentMethods || []).slice();
      if (methods.indexOf(m) >= 0) methods = methods.filter(function (x) { return x !== m; });
      else methods.push(m);
      DB.patch('restaurants', r.id, { paymentMethods: methods });
      U.render();
    }
    if (a === 'resetData') {
      U.confirm('هتمسح البيانات اللي على الجهاز وتتمسح أي تعديلات؟', 'امسح', function () { DB.reset(); U.toast('اتمسحت'); U.render(); }, true);
    }
  });

  /* ---------------- الراوتر ---------------- */

  /* ---------------- مساعد المطعم: أرقامه هو + سؤال وجواب ---------------- */
  function assistCtx() {
    var r = rest() || {};
    return {
      orders: DB.where('orders', function (o) { return o.restaurantId === r.id; }),
      menu: r.menu || [],
      inventory: DB.where('inventory', function (i) { return i.restaurantId === r.id; }),
      bookings: DB.where('bookings', function (b) { return b.restaurantId === r.id; })
    };
  }

  function insightCard(x) {
    var tone = { bad: 'var(--danger-soft)', warn: 'var(--warn-soft)', ok: 'var(--ok-soft)', info: 'var(--surface-2)', empty: 'var(--brand-soft)' }[x.kind] || 'var(--surface-2)';
    return '<div class="card card-pad" style="background:' + tone + ';border-color:transparent;margin-bottom:10px">' +
      '<div class="row-between"><b style="font-size:14.5px">' + esc(x.title) + '</b>' +
        '<span class="pill">' + esc(x.value) + '</span></div>' +
      '<p class="small" style="margin:6px 0 0">' + esc(x.why) + '</p>' +
      '<p class="small" style="margin:6px 0 0;color:var(--brand-ink);font-weight:700">اعمل إيه: ' + esc(x.action) + '</p>' +
    '</div>';
  }

  // إجابات بدون أي موديل: بتتبني من نفس الأرقام المحسوبة
  function answerFrom(q, insights) {
    var t = String(q || '').trim();
    if (!t) return null;
    var hit = function (words) { return words.some(function (w) { return t.indexOf(w) >= 0; }); };
    function pick(kinds, titles) {
      return insights.filter(function (x) {
        return (titles && titles.some(function (w) { return x.title.indexOf(w) >= 0; })) || (kinds && kinds.indexOf(x.kind) >= 0);
      });
    }
    var empty = insights.filter(function (x) { return x.kind === 'empty'; })[0];
    if (empty) return empty.why + '\n\n' + empty.action;
    var chosen = [];
    if (hit(['زود', 'أزود', 'اكتر طلبات', 'طلبات أكتر'])) chosen = pick(null, ['أصناف على المنيو ومحدش طلبها', 'أقوى يوم', 'أكتر ساعة', 'متوسط الفاتورة']);
    else if (hit(['ألغ', 'الغاء', 'إلغاء', 'بيرجع'])) chosen = pick(['bad'], null);
    else if (hit(['هادي', 'هدوء', 'واقف', 'مفيش طلبات'])) chosen = pick(null, ['أكتر ساعة', 'أقوى يوم']);
    else if (hit(['بيتباع', 'مش بيتباع', 'المنيو', 'صنف'])) chosen = pick(null, ['أصناف على المنيو ومحدش طلبها', 'أصناف بتتباع', 'أصناف على المنيو وخلصانة']);
    else if (hit(['مخزون', 'ناقص', 'خلص'])) chosen = pick(null, ['مخزون قرب يخلص', 'أصناف على المنيو وخلصانة']);
    else if (hit(['فاتورة', 'متوسط', 'فلوس', 'دخل'])) chosen = pick(null, ['متوسط الفاتورة', 'أصناف بتتباع']);
    else if (hit(['عميل', 'عملاء', 'مارجعوش'])) chosen = pick(null, ['عملاء طلبوا مرة']);
    else if (hit(['حجز', 'ترابيز', 'طاولات'])) chosen = pick(null, ['حجوزات الأسبوع']);
    if (!chosen.length) return null;
    return chosen.map(function (x) { return '• ' + x.title + ': ' + x.why + '\n  اعمل إيه: ' + x.action; }).join('\n\n');
  }

  var chatLog = [];
  function assist(p) {
    var ctx = assistCtx();
    var insights = ASSIST.build(ctx);
    var content =
      '<div class="pagehead"><div><h1>مساعد المطعم</h1><p>أرقامك إنت، مش أرقام عامة · بيتحدث كل ما تفتح الصفحة</p></div></div>' +
      '<div class="grid2" style="align-items:start">' +
        '<div class="card card-pad">' +
          '<div class="row-between" style="margin-bottom:10px"><b style="font-size:15px">اسأل مساعدك</b>' +
            '<span class="tiny muted">بيجاوب من بيانات مطعمك</span></div>' +
          '<div id="chatLog" style="max-height:300px;overflow:auto;display:grid;gap:8px;margin-bottom:10px">' +
            (chatLog.length ? chatLog.map(function (m) {
              return '<div style="padding:8px 10px;border-radius:12px;background:' + (m.who === 'me' ? 'var(--brand-soft)' : 'var(--surface-2)') + ';white-space:pre-wrap">' + esc(m.text) + '</div>';
            }).join('') : '<div class="small muted">جرّب تسأل: «أعمل إيه عشان أزود الطلبات؟» أو «إيه اللي مش بيتباع؟»</div>') +
          '</div>' +
          '<div class="row" style="gap:8px">' +
            '<input class="input grow" id="aiQ" placeholder="اكتب سؤالك…">' +
            '<button class="btn btn-brand" data-act="aiSend">اسأل</button>' +
          '</div>' +
          '<p class="tiny muted" style="margin:10px 0 0">المساعد بيرد من أرقام مطعمك بس. لو السؤال برّه البيانات المتاحة، بيقول كده.</p>' +
        '</div>' +
        '<div>' + insights.map(insightCard).join('') + '</div>' +
      '</div>';
    Staff.shell('r/assist', content);
    var inp = U.$('#aiQ');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = document.querySelector('[data-act="aiSend"]'); if (b) b.click(); } });
    U.delegate(U.$('#app'), 'click', function (el) {
      if (el.getAttribute('data-act') !== 'aiSend') return;
      var q = (U.val('#aiQ') || '').trim();
      if (!q) return;
      var ctx = assistCtx();
      var ins = ASSIST.build(ctx);
      var local = answerFrom(q, ins) || 'مفيش عندي بيانات تجاوب على السؤال ده لسه. أقدر أساعدك في: الأصناف اللي مش بتتباع، أحسن وأهدأ وقت، الطلبات الملغية، المخزون اللي قرب يخلص، متوسط الفاتورة، والعملاء اللي مارجعوش.';
      chatLog.push({ who: 'me', text: q });
      var idx = chatLog.push({ who: 'ai', text: 'بفكر…' }) - 1;
      U.render();
      function show(text) { chatLog[idx] = { who: 'ai', text: text }; U.render(); }
      var r = rest() || {};
      fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ question: q, summary: ASSIST.summary(ins, ctx), restaurantId: r.id || '' })
      }).then(function (res) { return res.json(); }).then(function (d) {
        if (d && d.ok && d.answer) return show(d.answer);
        var why = d && d.error === 'rate_limited' ? 'المساعد مشغول دلوقتي (حد الاستخدام). '
          : d && d.error === 'daily_cap' ? 'وصلنا حد أسئلة النهاردة. '
          : d && d.error === 'no_key' ? 'المساعد الذكي لسه مش متوصل. '
          : 'المساعد مش متاح دلوقتي. ';
        show(why + 'ده اللي عندي من أرقامك:\n\n' + local);
      }).catch(function () {
        show('مفيش نت للمساعد دلوقتي. ده اللي عندي من أرقامك:\n\n' + local);
      });
    });
  }

  U.route('r/assist', assist);
  U.route('r/overview', overview);
  U.route('r/board', Staff.board);
  U.route('r/menu', Staff.menu);
  U.route('r/tables', tables);
  U.route('r/invoices', invoices);
  U.route('r/inventory', function () { STOCK.hub(); });
  U.route('r/stocktake', function (p) {
    if (p && p.query && p.query.id) STOCK.takeScreen(p);
    else STOCK.takeHome();
  });
  U.route('r/po', function (p) { STOCK.poScreen(p); });
  U.route('r/staff', staffPage);
  U.route('r/owner', ownerPage);
  U.route('r/offers', offers);
  U.route('r/reviews', reviews);
  U.route('r/settings', settings);
})();
