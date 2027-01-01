/* ==========================================================================
   لمّة — المخزون والجرد
   جلسة جرد، حركة صنف، موردين، أوامر شراء، وصفات وتكلفة، تحويل بين الفروع،
   هالك، وقيمة المخزون. كل الشاشات دي بتقرا وتكتب على السيرفر مباشرة عشان
   الأرقام تبقى هي الحقيقة، مش نسخة على الجهاز.
   ========================================================================== */
window.STOCK = (function () {
  'use strict';

  function R() { return (window.Session && Session.get('restaurant')) || {}; }
  function rid() { var s = R(); return s.restaurantId || (window.DB && DB.activeId) || ''; }
  function who() { var s = R(); return s.name || 'مدير المطعم'; }
  function branch() { return (window.DB && DB.settings() || {}).branch || ''; }
  function uid(p) { return (p || 's') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function n(v) { return Number(v) || 0; }
  function money(v) { return (window.U ? U.money(n(v)) : n(v) + ' ج.م'); }
  function esc(s) { return window.U ? U.esc(s) : String(s == null ? '' : s); }
  function api() { return window.SB && SB.configured(); }
  // مين يقدر يعدّل: المالك والمدير. الكاشير والويتر بيشوفوا بس.
  function canEdit() {
    var s = R();
    if (s.owner) return true;
    var role = String(s.roleName || s.title || '');
    return !/كاشير|ويتر|مندوب/.test(role);
  }

  /* ---------------- قراءة وكتابة ---------------- */
  function get(table, q) { return api() ? SB.get(table, q) : Promise.resolve([]); }
  function put(table, row) { return api() ? SB.insert(table, row) : Promise.reject(new Error('محتاج نت')); }
  function patch(table, id, changes) { return api() ? SB.patch(table, 'id=' + SB.eq(id), changes) : Promise.reject(new Error('محتاج نت')); }
  function del(table, id) { return patch(table, id, { deleted_at: new Date().toISOString() }); }

  function items() { return get('inventory_items', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=name.asc'); }

  function shell(name, body, opts) {
    if (window.Staff && Staff.shell) return Staff.shell(name, body, opts);
    U.mount('<div class="staff"><main class="s-main">' + body + '</main></div>');
  }
  function head(title, sub, right) {
    return '<div class="pagehead"><div><h1>' + esc(title) + '</h1><p>' + esc(sub || '') + '</p></div>' +
      (right || '') + '</div>';
  }
  function kpi(lbl, val, foot, tone) {
    return '<div class="kpi"><div class="lbl">' + esc(lbl) + '</div><div class="val">' + val + '</div>' +
      '<div class="foot ' + (tone || '') + '">' + esc(foot || '') + '</div></div>';
  }

  /* ==========================================================================
     ١) لوحة المخزون: القيمة، النواقص، اللي خلص، اللي قرب ينتهي
     ========================================================================== */
  function hub() {
    shell('r/inventory', '<div class="pagehead"><div><h1>المخزون</h1><p>بنجهّز الأرقام…</p></div></div>');
    items().then(function (list) {
      var value = list.reduce(function (s, i) { return s + n(i.qty) * n(i.avg_cost || i.purchase_price); }, 0);
      var low = list.filter(function (i) { return n(i.qty) > 0 && n(i.low_at) > 0 && n(i.qty) <= n(i.low_at); });
      var out = list.filter(function (i) { return n(i.qty) <= 0; });
      var soon = list.filter(function (i) {
        if (!i.expires) return false;
        var d = Math.ceil((new Date(i.expires).getTime() - Date.now()) / 864e5);
        return d <= 7;
      });
      var content = head('المخزون', list.length + ' صنف · ' + (branch() || 'الفرع الرئيسي'),
        '<div class="row" style="gap:8px">' +
          (canEdit() ? '<button class="btn btn-brand" data-act="stItemNew">صنف جديد</button>' +
          '<button class="btn btn-ghost" data-act="stScan">امسح باركود</button>' : '') +
        '</div>') +
        '<div class="kpis" style="grid-template-columns:repeat(4,1fr)">' +
          kpi('قيمة المخزون', money(value), 'بسعر التكلفة') +
          kpi('تحت الحد', U.n(low.length), low.length ? 'محتاج طلب' : 'كله تمام', low.length ? 'bad' : 'up') +
          kpi('خلص', U.n(out.length), out.length ? 'مش موجود' : 'مفيش', out.length ? 'bad' : 'up') +
          kpi('قرب ينتهي', U.n(soon.length), 'خلال ٧ أيام', soon.length ? 'bad' : 'up') +
        '</div>' +
        '<div class="chips" style="margin:14px 0">' +
          '<button class="chip on" data-act="stTab" data-t="items">الأصناف</button>' +
          '<button class="chip" data-act="stTab" data-t="moves">الحركة</button>' +
          '<button class="chip" data-act="stTab" data-t="suppliers">الموردين</button>' +
          '<button class="chip" data-act="stTab" data-t="po">الشراء</button>' +
          '<button class="chip" data-act="stTab" data-t="recipes">الوصفات والتكلفة</button>' +
          '<button class="chip" data-act="stTab" data-t="transfers">تحويل بين الفروع</button>' +
          '<button class="chip" data-act="stTab" data-t="waste">الهالك</button>' +
        '</div>' +
        '<div id="stBody">' + itemsTable(list) + '</div>';
      shell('r/inventory', content);
      CUR = 'stBody';
      bind();
    }).catch(function (e) {
      shell('r/inventory', head('المخزون', 'مش قادر أقرا المخزون') +
        '<div class="card card-pad"><b>النت قطع شوية</b><p class="small muted">جرّب تحديث الصفحة.</p></div>');
    });
  }

  function itemsTable(list) {
    if (!list.length) return '<div class="card card-pad">' + U.empty('مفيش أصناف في المخزون لسه', 'box') + '</div>';
    return '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr>' +
      '<th>الصنف</th><th>الرصيد</th><th>الحد</th><th>التكلفة</th><th>القيمة</th><th>ينتهي</th><th></th>' +
      '</tr></thead><tbody>' + list.map(function (i) {
        var low = n(i.low_at) > 0 && n(i.qty) <= n(i.low_at);
        var exp = i.expires ? Math.ceil((new Date(i.expires).getTime() - Date.now()) / 864e5) : null;
        return '<tr>' +
          '<td><b>' + esc(i.name) + '</b><div class="tiny muted">' + esc(i.section || i.unit || '') + (i.barcode ? ' · ' + esc(i.barcode) : '') + '</div></td>' +
          '<td class="' + (low ? 'bad' : '') + '"><b>' + U.n(i.qty) + '</b> ' + esc(i.unit || '') + '</td>' +
          '<td>' + (i.low_at ? U.n(i.low_at) : '—') + '</td>' +
          '<td>' + money(i.avg_cost || i.purchase_price) + '</td>' +
          '<td>' + money(n(i.qty) * n(i.avg_cost || i.purchase_price)) + '</td>' +
          '<td>' + (exp == null ? '—' : (exp < 0 ? '<span class="bad">انتهى</span>' : (exp <= 7 ? '<span class="bad">' + U.n(exp) + ' يوم</span>' : U.n(exp) + ' يوم'))) + '</td>' +
          '<td><button class="btn btn-sm btn-ghost" data-act="stMove" data-id="' + esc(i.id) + '">حركة</button></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  /* ==========================================================================
     ٢) جلسة جرد: تبدأ، تعدّ، تراجع، تعتمد
     ========================================================================== */
  function takesList() {
    return get('stocktakes', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=started_at.desc&limit=30');
  }

  function takeHome() {
    var content = head('الجرد', 'عدّ الأصناف واعتمد الفروق',
      '<div class="row" style="gap:8px">' +
        '<button class="btn btn-ghost" data-act="stCompare">قارن فترتين</button>' +
        (canEdit() ? '<button class="btn btn-brand" data-act="stNew">جرد جديد</button>' : '') +
      '</div>') +
      '<div id="stDue"></div>' +
      '<div id="stSched"></div>' +
      '<div id="stBody"><div class="card card-pad small muted">بنجهّز…</div></div>';
    shell('r/stocktake', content);
    CUR = 'stBody';
    takesView();
    scheduleCard();
    bind();
  }

  function takesView() {
    takesList().then(function (list) {
      var body = list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr>' +
        '<th>الجرد</th><th>الحالة</th><th>بدأ</th><th>اعتمد</th><th></th></tr></thead><tbody>' +
        list.map(function (t) {
          var st = { draft: 'شغال', review: 'مراجعة', approved: 'معتمد', canceled: 'ملغي' }[t.status] || t.status;
          var cd = t.count_date ? new Date(t.count_date + 'T12:00:00').getTime() : new Date(t.started_at).getTime();
          return '<tr><td><b>' + U.dmy(cd) + '</b><div class="tiny muted">' + esc(t.started_by || '') + '</div></td>' +
            '<td><span class="pill ' + (t.status === 'approved' ? 'ok' : t.status === 'draft' ? 'warn' : 'line') + '">' + esc(st) + '</span></td>' +
            '<td>' + U.hm(new Date(t.started_at).getTime()) + '</td>' +
            '<td>' + (t.approved_at ? U.hm(new Date(t.approved_at).getTime()) + ' · ' + esc(t.approved_by || '') : '—') + '</td>' +
            '<td><button class="btn btn-sm btn-ghost" data-act="stOpen" data-id="' + esc(t.id) + '">افتح</button></td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="card card-pad">' + U.empty('مفيش جرد لسه — ابدأ جرد جديد', 'box') + '</div>';
      document.getElementById(CUR).innerHTML = body;
    });
  }

  function newTake() {
    if (!api()) { U.toast('محتاج نت عشان تبدأ جرد', 'bad'); return; }
    var id = uid('st');
    var today = new Date();
    var dstr = today.getFullYear() + '-' + U.pad(today.getMonth() + 1) + '-' + U.pad(today.getDate());
    put('stocktakes', { id: id, restaurant_id: rid(), branch_id: branch() || null, status: 'draft', started_by: who(),
      started_at: new Date().toISOString(), count_date: dstr })
      .then(function () { return items(); })
      .then(function (list) {
        if (!list.length) { U.toast('مفيش أصناف تتحسب', 'bad'); return; }
        var rows = list.map(function (i) {
          return { id: uid('stl'), stocktake_id: id, restaurant_id: rid(), item_id: i.id, item_name: i.name, unit: i.unit,
            system_qty: n(i.qty), counted_qty: null, diff: 0, unit_cost: n(i.avg_cost || i.purchase_price) };
        });
        return put('stocktake_lines', rows);
      })
      .then(function () { U.toast('الجرد بدأ — احسب الأصناف', 'ok'); U.go('r/stocktake?id=' + id); })
      .catch(function (e) { U.toast('مش قادر أبدأ الجرد: ' + (e.message || ''), 'bad'); });
  }

  function takeScreen(p) {
    var id = (p && p.query && p.query.id) || '';
    if (!id) { U.go('r/inventory'); return; }
    shell('r/stocktake', head('جرد', 'بنجهّز…'));
    Promise.all([
      get('stocktakes', 'select=*&id=' + SB.eq(id)),
      get('stocktake_lines', 'select=*&stocktake_id=' + SB.eq(id) + '&order=item_name.asc')
    ]).then(function (res) {
      var t = (res[0] || [])[0]; var lines = res[1] || [];
      if (!t) { shell('r/stocktake', head('الجرد مش موجود', '')); return; }
      var counted = lines.filter(function (l) { return l.counted_qty != null; });
      var diffs = lines.filter(function (l) { return l.counted_qty != null && n(l.diff) !== 0; });
      var diffVal = diffs.reduce(function (s, l) { return s + n(l.diff) * n(l.unit_cost); }, 0);
      var locked = t.status === 'approved' || !canEdit();
      var cdMs = t.count_date ? new Date(t.count_date + 'T12:00:00').getTime() : new Date(t.started_at).getTime();
      var body = head('جرد ' + U.dmy(cdMs),
        counted.length + ' من ' + lines.length + ' محسوب · فرق ' + money(diffVal),
        '<div class="row" style="gap:8px">' +
          '<button class="btn btn-ghost" data-act="stPrint" data-id="' + esc(id) + '">اطبع</button>' +
          '<button class="btn btn-ghost" data-act="stExport" data-id="' + esc(id) + '">Excel</button>' +
          (locked ? '' : '<button class="btn btn-brand" data-act="stApprove" data-id="' + esc(id) + '">اعتمد الجرد</button>') +
        '</div>') +
        '<div class="card card-pad" style="margin-bottom:12px"><div class="row" style="gap:10px;align-items:flex-end">' +
          '<div class="field grow" style="margin:0"><label>تاريخ الجرد</label>' +
            (locked ? '<div class="input" style="background:var(--soft)">' + U.dmy(cdMs) + '</div>'
                    : U.dateField({ id: 'tkDate', value: (t.count_date || '') })) + '</div>' +
          '<div class="field grow" style="margin:0"><label>فلتر</label>' +
            '<input class="input" id="stFilter" placeholder="اسم الصنف أو القسم"></div>' +
        '</div></div>' +
        '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr>' +
          '<th>الصنف</th><th>في النظام</th><th>العدد</th><th>الفرق</th><th>القيمة</th></tr></thead><tbody id="stLines">' +
          lines.map(function (l) {
            var d = l.counted_qty == null ? null : n(l.counted_qty) - n(l.system_qty);
            return '<tr data-name="' + esc((l.item_name || '') + ' ' + (l.unit || '')) + '">' +
              '<td><b>' + esc(l.item_name) + '</b></td>' +
              '<td>' + U.n(l.system_qty) + ' ' + esc(l.unit || '') + '</td>' +
              '<td>' + (locked ? U.n(l.counted_qty) :
                '<input class="input" style="width:90px" inputmode="decimal" data-count="' + esc(l.id) + '" value="' + (l.counted_qty == null ? '' : l.counted_qty) + '" placeholder="—">') + '</td>' +
              '<td class="' + (d === null ? '' : (d === 0 ? 'muted' : (d > 0 ? 'up' : 'bad'))) + '">' + (d === null ? '—' : (d > 0 ? '+' : '') + U.n(d)) + '</td>' +
              '<td>' + money((d === null ? 0 : d) * n(l.unit_cost)) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      shell('r/stocktake', body);
      bind();
      var f = U.$('#stFilter');
      if (f) U.on(f, 'input', function () {
        var q = f.value.trim();
        Array.prototype.forEach.call(document.querySelectorAll('#stLines tr'), function (tr) {
          tr.style.display = (!q || (tr.getAttribute('data-name') || '').indexOf(q) >= 0) ? '' : 'none';
        });
      });
      var df = U.$('#tkDate');
      if (!locked && df) {
        // التقويم بتاعنا بيحفظ القيمة على العنصر نفسه، فبنراقبها ونحفظ على طول
        new MutationObserver(function () {
          var v = df.getAttribute('data-value') || '';
          var d = v ? new Date(v) : null;
          var ds = d ? (d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate())) : null;
          patch('stocktakes', id, { count_date: ds })
            .then(function () { U.toast('تاريخ الجرد اتحدد', 'ok'); })
            .catch(function (err) { U.toast('مش قادر أحفظ التاريخ: ' + (err.message || ''), 'bad'); });
        }).observe(df, { attributes: true, attributeFilter: ['data-value'] });
      }
      var grid = U.$('#stLines');
      if (grid) grid.addEventListener('change', function (ev) {
        var el = ev.target;
        var lid = el && el.getAttribute && el.getAttribute('data-count');
        if (!lid) return;
        var line = lines.filter(function (x) { return x.id === lid; })[0];
        var val = el.value === '' ? null : n(el.value);
        var d2 = val == null ? null : val - n(line.system_qty);
        patch('stocktake_lines', lid, { counted_qty: val, diff: d2 == null ? 0 : d2 })
          .then(function () {
            var tr = el.closest('tr');
            if (tr && tr.children[3]) {
              tr.children[3].textContent = d2 == null ? '—' : (d2 > 0 ? '+' : '') + U.n(d2);
              tr.children[3].className = d2 == null ? '' : (d2 === 0 ? 'muted' : (d2 > 0 ? 'up' : 'bad'));
            }
            if (tr && tr.children[4]) tr.children[4].textContent = money((d2 || 0) * n(line.unit_cost));
            U.toast('اتحسب', 'ok');
          })
          .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
      });
    });
  }

  function approveTake(id) {
    U.confirm('تعتمد الجرد؟ الأرصدة هتتظبط على الأعداد اللي عدّيتها، والفرق هيتسجل باسمك.', 'اعتمد', function () {
      SB.rpc('stocktake_approve', { p_take: id, p_by: who() }).then(function (n2) {
        U.toast('الجرد اتاعتمد — ' + U.n(n2) + ' صنف اتظبط', 'ok');
        U.render();
      }).catch(function (e) { U.toast('مش قادر أعتمد: ' + (e.message || ''), 'bad'); });
    });
  }

  function printTake(id) {
    Promise.all([
      get('stocktakes', 'select=*&id=' + SB.eq(id)),
      get('stocktake_lines', 'select=*&stocktake_id=' + SB.eq(id) + '&order=item_name.asc')
    ]).then(function (res) {
      var t = (res[0] || [])[0], lines = res[1] || [];
      var rows = lines.map(function (l) {
        var d = l.counted_qty == null ? null : n(l.counted_qty) - n(l.system_qty);
        return '<tr><td>' + esc(l.item_name) + '</td><td>' + U.n(l.system_qty) + '</td><td>' + (l.counted_qty == null ? '' : U.n(l.counted_qty)) + '</td><td>' + (d == null ? '' : (d > 0 ? '+' : '') + U.n(d)) + '</td><td></td></tr>';
      }).join('');
      var w = window.open('', '_blank');
      if (!w) { U.toast('المتصفح منع فتح نافذة الطباعة', 'bad'); return; }
      w.document.write('<html dir="rtl"><head><meta charset="utf-8"><title>ورقة جرد</title>' +
        '<style>body{font-family:Almarai,Arial;padding:18px}table{width:100%;border-collapse:collapse;font-size:13px}' +
        'th,td{border:1px solid #ccc;padding:6px;text-align:right}h1{font-size:18px}</style></head><body>' +
        '<h1>ورقة جرد — ' + U.dmy(t.count_date ? new Date(t.count_date + 'T12:00:00').getTime() : new Date(t.started_at).getTime()) + '</h1>' +
        '<p>' + esc(t.started_by || '') + '</p><table><thead><tr><th>الصنف</th><th>في النظام</th><th>العدد</th><th>الفرق</th><th>ملاحظة</th></tr></thead><tbody>' + rows + '</tbody></table></body></html>');
      w.document.close(); w.print();
    });
  }

  /* ==========================================================================
     ٣) حركة صنف
     ========================================================================== */
  function movesView(itemId) {
    var q = 'select=*&restaurant_id=' + SB.eq(rid()) + (itemId ? '&item_id=' + SB.eq(itemId) : '') + '&order=created_at.desc&limit=200';
    get('stock_moves', q).then(function (list) {
      var kindLbl = { in: 'دخول', out: 'خروج', adjust: 'تسوية جرد', waste: 'هالك', transfer_out: 'تحويل خارج', transfer_in: 'تحويل داخل', sale: 'بيع' };
      var body = '<div class="row" style="gap:8px;margin-bottom:12px">' +
        '<input class="input grow" id="mvItem" placeholder="فلتر بصنف (سيبه فاضي لكل الحركة)">' +
        '</div>' + (list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr>' +
        '<th>الصنف</th><th>النوع</th><th>الكمية</th><th>الرصيد</th><th>السبب</th><th>مين</th><th>الوقت</th></tr></thead><tbody>' +
        list.map(function (m) {
          return '<tr data-name="' + esc(m.item_id) + '"><td>' + esc(m.item_id) + '</td><td>' + esc(kindLbl[m.kind] || m.kind) + '</td>' +
            '<td class="' + (m.kind === 'in' || m.kind === 'transfer_in' ? 'up' : 'bad') + '">' + (m.kind === 'in' || m.kind === 'transfer_in' ? '+' : '−') + U.n(m.qty) + '</td>' +
            '<td>' + (m.balance_after == null ? '—' : U.n(m.balance_after)) + '</td>' +
            '<td>' + esc(m.reason || '') + '</td><td>' + esc(m.created_by || '') + '</td>' +
            '<td>' + U.when(new Date(m.created_at).getTime()) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
        : '<div class="card card-pad">' + U.empty('مفيش حركة على المخزون لسه', 'box') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  /* ==========================================================================
     ٤) الموردين
     ========================================================================== */
  function suppliersView() {
    get('suppliers', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=name.asc').then(function (list) {
      var body = '<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn btn-brand" data-act="supNew">مورد جديد</button></div>' +
        (list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>المورد</th><th>الموبايل</th><th>بيورد إيه</th><th>أيام التوريد</th><th></th></tr></thead><tbody>' +
          list.map(function (s) {
            return '<tr><td><b>' + esc(s.name) + '</b></td><td>' + esc(s.phone || '—') + '</td>' +
              '<td>' + esc(s.items_note || '—') + '</td><td>' + esc(s.delivery_days || '—') + '</td>' +
              '<td><button class="btn btn-sm btn-ghost" data-act="supEdit" data-id="' + esc(s.id) + '">تعديل</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش موردين لسه', 'users') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  function itemForm(row) {
    var i = row || {};
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">' + (row ? 'تعديل صنف' : 'صنف جديد') + '</h3>' +
      '<div class="field"><label>اسم الصنف</label><input class="input" id="itName" value="' + esc(i.name || '') + '" placeholder="لحمة مفرومة"></div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>الوحدة</label><input class="input" id="itUnit" value="' + esc(i.unit || 'كيلو') + '"></div>' +
        '<div class="field grow"><label>الرصيد</label><input class="input" id="itQty" inputmode="decimal" value="' + (i.qty == null ? '' : i.qty) + '"></div>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>سعر الشراء</label><input class="input" id="itCost" inputmode="decimal" value="' + (i.purchase_price == null ? '' : i.purchase_price) + '"></div>' +
        '<div class="field grow"><label>الحد الأدنى</label><input class="input" id="itLow" inputmode="decimal" value="' + (i.low_at == null ? '' : i.low_at) + '"></div>' +
      '</div>' +
      '<div class="row" style="gap:10px">' +
        '<div class="field grow"><label>القسم</label><input class="input" id="itSection" value="' + esc(i.section || '') + '" placeholder="لحوم / بقالة"></div>' +
        '<div class="field grow"><label>الباركود</label><input class="input" id="itBarcode" value="' + esc(i.barcode || '') + '"></div>' +
      '</div>' +
      '<div class="field"><label>تاريخ الانتهاء</label>' + U.dateField({ id: 'itExp', value: i.expires || '' }) + '</div>' +
      '<button class="btn btn-brand btn-block" id="itSave">حفظ الصنف</button>', {
      after: function () {
        U.on(U.$('#itSave'), 'click', function () {
          var body = {
            name: U.val('#itName').trim(), unit: U.val('#itUnit').trim() || 'كيلو',
            qty: n(U.val('#itQty')), purchase_price: n(U.val('#itCost')), avg_cost: n(U.val('#itCost')),
            low_at: n(U.val('#itLow')), section: U.val('#itSection').trim() || null,
            barcode: U.val('#itBarcode').trim() || null, expires: U.val('#itExp') || null
          };
          if (!body.name) { U.toast('اكتب اسم الصنف', 'bad'); return; }
          var p2 = row ? patch('inventory_items', row.id, body)
                       : put('inventory_items', Object.assign({ id: uid('inv'), restaurant_id: rid(), branch_id: branch() || null }, body));
          p2.then(function () { U.closeModal(); U.toast('اتحفظ', 'ok'); U.render(); })
            .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
        });
      }
    });
  }

  function supplierForm(row) {
    var s = row || { name: '', phone: '', items_note: '', delivery_days: '', note: '' };
    U.modal('<h3 style="margin:0 0 12px;font-size:17px">' + (row ? 'تعديل مورد' : 'مورد جديد') + '</h3>' +
      '<div class="field"><label>اسم المورد</label><input class="input" id="supName" value="' + esc(s.name) + '"></div>' +
      '<div class="field"><label>الموبايل</label><input class="input" id="supPhone" inputmode="tel" value="' + esc(s.phone || '') + '"></div>' +
      '<div class="field"><label>بيورد إيه</label><input class="input" id="supItems" value="' + esc(s.items_note || '') + '" placeholder="لحمة، فراخ، خضار"></div>' +
      '<div class="field"><label>أيام التوريد</label><input class="input" id="supDays" value="' + esc(s.delivery_days || '') + '" placeholder="السبت والثلاث"></div>' +
      '<button class="btn btn-brand btn-block" id="supSave">حفظ</button>', {
      after: function () {
        U.on(U.$('#supSave'), 'click', function () {
          var body = { name: U.val('#supName').trim(), phone: U.val('#supPhone').trim(),
            items_note: U.val('#supItems').trim(), delivery_days: U.val('#supDays').trim() };
          if (!body.name) { U.toast('اكتب اسم المورد', 'bad'); return; }
          var p = row ? patch('suppliers', row.id, body)
                      : put('suppliers', Object.assign({ id: uid('sup'), restaurant_id: rid() }, body));
          p.then(function () { U.closeModal(); U.toast('اتحفظ', 'ok'); U.render(); })
           .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
        });
      }
    });
  }

  /* ==========================================================================
     ٥) أوامر الشراء والاستلام
     ========================================================================== */
  function poView() {
    get('purchase_orders', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=ordered_at.desc&limit=40').then(function (list) {
      var body = '<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn btn-brand" data-act="poNew">أمر شراء جديد</button></div>' +
        (list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>المورد</th><th>الحالة</th><th>الإجمالي</th><th>الفاتورة</th><th>التاريخ</th><th></th></tr></thead><tbody>' +
          list.map(function (p) {
            var st = { draft: 'مسودة', sent: 'متبعت', received: 'اتستلم', canceled: 'ملغي' }[p.status] || p.status;
            return '<tr><td><b>' + esc(p.supplier_name || '—') + '</b></td>' +
              '<td><span class="pill ' + (p.status === 'received' ? 'ok' : 'line') + '">' + esc(st) + '</span></td>' +
              '<td>' + money(p.total) + '</td><td>' + esc(p.invoice_no || '—') + '</td>' +
              '<td>' + U.dmy(new Date(p.ordered_at).getTime()) + '</td>' +
              '<td><button class="btn btn-sm btn-ghost" data-act="poOpen" data-id="' + esc(p.id) + '">افتح</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش أوامر شراء لسه', 'box') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  function poNew() {
    Promise.all([
      get('suppliers', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=name.asc'),
      items()
    ]).then(function (res) {
      var sups = res[0] || [], list = res[1] || [];
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">أمر شراء جديد</h3>' +
        '<div class="field"><label>المورد</label><select class="select" id="poSup">' +
          sups.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('') +
          '</select></div>' +
        '<div class="field"><label>الأصناف والكميات</label>' +
          '<div id="poLines">' + list.slice(0, 40).map(function (i) {
            return '<div class="row" style="gap:8px;margin-bottom:6px"><span class="grow small">' + esc(i.name) + '</span>' +
              '<input class="input" style="width:90px" inputmode="decimal" data-qty="' + esc(i.id) + '" placeholder="كمية">' +
              '<input class="input" style="width:100px" inputmode="decimal" data-cost="' + esc(i.id) + '" placeholder="سعر"></div>';
          }).join('') + '</div></div>' +
        '<div class="field"><label>رقم الفاتورة</label><input class="input" id="poInv" placeholder="اختياري"></div>' +
        '<button class="btn btn-brand btn-block" id="poSave">حفظ الأمر</button>', {
        after: function () {
          U.on(U.$('#poSave'), 'click', function () {
            var supId = U.val('#poSup');
            var sup = sups.filter(function (s) { return s.id === supId; })[0] || {};
            var id = uid('po'), lines = [], total = 0;
            Array.prototype.forEach.call(document.querySelectorAll('[data-qty]'), function (el) {
              var iid = el.getAttribute('data-qty');
              var q = n(el.value);
              if (!q) return;
              var costEl = document.querySelector('[data-cost="' + iid + '"]');
              var c = n(costEl && costEl.value);
              var it = list.filter(function (x) { return x.id === iid; })[0] || {};
              total += q * c;
              lines.push({ id: uid('pol'), po_id: id, restaurant_id: rid(), item_id: iid, item_name: it.name, qty: q, unit_cost: c });
            });
            if (!lines.length) { U.toast('حدد صنف وكمية', 'bad'); return; }
            put('purchase_orders', { id: id, restaurant_id: rid(), branch_id: branch() || null, supplier_id: supId,
              supplier_name: sup.name || '', status: 'sent', invoice_no: U.val('#poInv').trim() || null,
              total: total, ordered_at: new Date().toISOString(), created_by: who() })
              .then(function () { return put('purchase_lines', lines); })
              .then(function () { U.closeModal(); U.toast('أمر الشراء اتحفظ', 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  function poScreen(p) {
    var id = (p && p.query && p.query.id) || '';
    Promise.all([
      get('purchase_orders', 'select=*&id=' + SB.eq(id)),
      get('purchase_lines', 'select=*&po_id=' + SB.eq(id) + '&order=item_name.asc')
    ]).then(function (res) {
      var po = (res[0] || [])[0], lines = res[1] || [];
      if (!po) { U.toast('الأمر مش موجود', 'bad'); U.go('r/inventory'); return; }
      var done = po.status === 'received';
      shell('r/inventory', head('أمر شراء · ' + (po.supplier_name || ''),
        U.dmy(new Date(po.ordered_at).getTime()) + ' · ' + money(po.total),
        done ? '' : '<button class="btn btn-brand" data-act="poReceive" data-id="' + esc(id) + '">استلم</button>') +
        '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>الصنف</th><th>مطلوب</th><th>مستلم</th><th>السعر</th></tr></thead><tbody>' +
        lines.map(function (l) {
          return '<tr><td>' + esc(l.item_name) + '</td><td>' + U.n(l.qty) + '</td>' +
            '<td>' + (done ? U.n(l.received_qty) : '<input class="input" style="width:90px" inputmode="decimal" data-recv="' + esc(l.id) + '" value="' + U.n(l.qty) + '">') + '</td>' +
            '<td>' + money(l.unit_cost) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        (done ? '<p class="small muted" style="margin-top:10px">اتستلم في ' + U.when(new Date(po.received_at).getTime()) + '</p>' : ''));
      bind();
    });
  }

  function receivePo(id) {
    get('purchase_lines', 'select=*&po_id=' + SB.eq(id)).then(function (lines) {
      var chain = Promise.resolve(), total = 0;
      lines.forEach(function (l) {
        var el = document.querySelector('[data-recv="' + l.id + '"]');
        var got = el ? n(el.value) : n(l.qty);
        if (!got) return;
        total += got * n(l.unit_cost);
        chain = chain.then(function () {
          return patch('purchase_lines', l.id, { received_qty: got }).then(function () {
            return SB.rpc('stock_move', { p_restaurant: rid(), p_item: l.item_id, p_kind: 'in', p_qty: got,
              p_reason: 'استلام من ' + (l.item_name || 'مورد'), p_ref: id, p_unit_cost: n(l.unit_cost), p_branch: branch() || null, p_by: who() });
          });
        });
      });
      chain.then(function () {
        return patch('purchase_orders', id, { status: 'received', received_at: new Date().toISOString(), total: total });
      }).then(function () { U.toast('اتستلم واتضاف للمخزون', 'ok'); U.render(); })
        .catch(function (e) { U.toast('مش قادر أستلم: ' + (e.message || ''), 'bad'); });
    });
  }

  /* ==========================================================================
     ٦) الوصفات وتكلفة الطبق
     ========================================================================== */
  function recipesView() {
    Promise.all([
      get('recipes', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=menu_item_name.asc'),
      get('recipe_lines', 'select=*&restaurant_id=' + SB.eq(rid())),
      items()
    ]).then(function (res) {
      var recs = res[0] || [], lines = res[1] || [], inv = res[2] || [];
      var byId = {}; inv.forEach(function (i) { byId[i.id] = i; });
      var menu = (window.DB ? DB.all('restaurants').filter(function (r) { return r.id === rid(); })[0] : null);
      var menuItems = [];
      if (menu && menu.menu) menu.menu.forEach(function (c) { c.items.forEach(function (i) { menuItems.push(i); }); });
      var body = '<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn btn-brand" data-act="recNew">وصفة جديدة</button></div>' +
        (recs.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>الصنف</th><th>سعر البيع</th><th>التكلفة</th><th>المكسب</th><th></th></tr></thead><tbody>' +
          recs.map(function (r) {
            var mi = menuItems.filter(function (m) { return m.id === r.menu_item_id || m.name === r.menu_item_name; })[0] || {};
            var cost = lines.filter(function (l) { return l.recipe_id === r.id; }).reduce(function (s, l) {
              var it = byId[l.item_id] || {};
              return s + n(l.qty) * n(it.avg_cost || it.purchase_price);
            }, 0);
            var price = n(mi.price);
            var margin = price - cost;
            return '<tr><td><b>' + esc(r.menu_item_name) + '</b><div class="tiny muted">' +
              lines.filter(function (l) { return l.recipe_id === r.id; }).length + ' مكوّن</div></td>' +
              '<td>' + money(price) + '</td><td>' + money(cost) + '</td>' +
              '<td class="' + (margin < 0 ? 'bad' : 'up') + '">' + money(margin) + (margin < 0 ? ' · تحت التكلفة' : '') + '</td>' +
              '<td><button class="btn btn-sm btn-ghost" data-act="recEdit" data-id="' + esc(r.id) + '">تعديل</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش وصفات لسه — اربط صنف بمكوّناته', 'book') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  function recipeForm(recipeId) {
    Promise.all([
      items(),
      recipeId ? get('recipe_lines', 'select=*&recipe_id=' + SB.eq(recipeId)) : Promise.resolve([])
    ]).then(function (res) {
      var inv = res[0] || [], lines = res[1] || [];
      var rest = window.DB ? DB.all('restaurants').filter(function (r) { return r.id === rid(); })[0] : null;
      var menuItems = [];
      if (rest && rest.menu) rest.menu.forEach(function (c) { c.items.forEach(function (i) { menuItems.push(i); }); });
      var cur = recipeId ? (window.__recCur || {}) : {};
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">' + (recipeId ? 'تعديل وصفة' : 'وصفة جديدة') + '</h3>' +
        '<div class="field"><label>صنف المنيو</label><select class="select" id="recItem">' +
          menuItems.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc(m.name) + ' · ' + money(m.price) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>المكوّنات</label><div id="recLines">' +
          inv.slice(0, 40).map(function (i) {
            var l = lines.filter(function (x) { return x.item_id === i.id; })[0];
            return '<div class="row" style="gap:8px;margin-bottom:6px"><span class="grow small">' + esc(i.name) + '</span>' +
              '<input class="input" style="width:100px" inputmode="decimal" data-ri="' + esc(i.id) + '" value="' + (l ? l.qty : '') + '" placeholder="الكمية">' +
              '<span class="tiny muted" style="width:40px">' + esc(i.unit || '') + '</span></div>';
          }).join('') + '</div></div>' +
        '<button class="btn btn-brand btn-block" id="recSave">حفظ الوصفة</button>', {
        after: function () {
          U.on(U.$('#recSave'), 'click', function () {
            var miId = U.val('#recItem');
            var mi = menuItems.filter(function (m) { return m.id === miId; })[0] || {};
            var id = recipeId || uid('rec');
            var rows = [];
            Array.prototype.forEach.call(document.querySelectorAll('[data-ri]'), function (el) {
              var q = n(el.value);
              if (!q) return;
              var it = inv.filter(function (x) { return x.id === el.getAttribute('data-ri'); })[0] || {};
              rows.push({ id: uid('rl'), recipe_id: id, restaurant_id: rid(), item_id: it.id, item_name: it.name, qty: q, unit: it.unit || '' });
            });
            if (!rows.length) { U.toast('حدد مكوّن وكميته', 'bad'); return; }
            var head2 = recipeId ? patch('recipes', id, { menu_item_id: miId, menu_item_name: mi.name })
              : put('recipes', { id: id, restaurant_id: rid(), menu_item_id: miId, menu_item_name: mi.name, yield_qty: 1 });
            head2.then(function () {
              if (recipeId) return get('recipe_lines', 'select=id&recipe_id=' + SB.eq(id)).then(function (old) {
                return Promise.all(old.map(function (o) { return patch('recipe_lines', o.id, { deleted_at: new Date().toISOString() }); }));
              });
            }).then(function () { return put('recipe_lines', rows); })
              .then(function () { U.closeModal(); U.toast('الوصفة اتحفظت', 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  /* ==========================================================================
     ٧) تحويل بين الفروع + الهالك
     ========================================================================== */
  function transfersView() {
    get('stock_transfers', 'select=*&restaurant_id=' + SB.eq(rid()) + '&order=created_at.desc&limit=30').then(function (list) {
      var body = '<div class="row" style="gap:8px;margin-bottom:12px"><button class="btn btn-brand" data-act="trNew">تحويل جديد</button></div>' +
        (list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>من</th><th>إلى</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>' +
          list.map(function (t) {
            return '<tr><td>' + esc(t.from_branch || '—') + '</td><td>' + esc(t.to_branch || '—') + '</td>' +
              '<td><span class="pill ' + (t.status === 'received' ? 'ok' : 'line') + '">' + (t.status === 'received' ? 'اتستلم' : 'في الطريق') + '</span>' +
                (t.status === 'received' ? '' : ' <button class="btn btn-sm btn-ghost" data-act="trRecv" data-id="' + esc(t.id) + '">استلم</button>') + '</td>' +
              '<td>' + U.dmy(new Date(t.created_at).getTime()) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش تحويلات بين الفروع', 'box') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  function wasteView() {
    Promise.all([
      get('waste_entries', 'select=*&restaurant_id=' + SB.eq(rid()) + '&deleted_at=is.null&order=recorded_at.desc&limit=60'),
      items()
    ]).then(function (res) {
      var list = res[0] || [], inv = res[1] || [];
      var nm = {}; inv.forEach(function (i) { nm[i.id] = i.name + (i.unit ? ' · ' + i.unit : ''); });
      var total = list.reduce(function (s, w) { return s + n(w.cost); }, 0);
      var body = '<div class="kpis" style="grid-template-columns:repeat(2,1fr)">' +
        kpi('هالك الفترة', money(total), list.length + ' تسجيل') +
        kpi('آخر تسجيل', list.length ? U.when(new Date(list[0].recorded_at).getTime()) : '—', '') + '</div>' +
        '<div class="row" style="gap:8px;margin:12px 0"><button class="btn btn-brand" data-act="wasteNew">سجّل هالك</button></div>' +
        (list.length ? '<div class="card" style="overflow:hidden"><table class="tbl"><thead><tr><th>الصنف</th><th>الكمية</th><th>السبب</th><th>التكلفة</th><th>الوقت</th></tr></thead><tbody>' +
          list.map(function (w) {
            return '<tr><td>' + esc(nm[w.inventory_item_id] || w.inventory_item_id) + '</td><td>' + U.n(w.qty) + '</td><td>' + esc(w.reason || '—') + '</td>' +
              '<td>' + money(w.cost) + '</td><td>' + U.when(new Date(w.recorded_at).getTime()) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش هالك مسجل', 'trash') + '</div>');
      document.getElementById(CUR).innerHTML = body;
    });
  }

  /* ---------------- ربط الأزرار ---------------- */
  var lastTab = 'items';
  var CUR = 'stBody';
  function bind() {
    U.delegate(U.$('#app'), 'click', function (el) {
      var a = el.getAttribute('data-act'), id = el.getAttribute('data-id');
      if (a === 'stTab') {
        lastTab = el.getAttribute('data-t');
        Array.prototype.forEach.call(document.querySelectorAll('[data-act="stTab"]'), function (b) {
          b.classList.toggle('on', b.getAttribute('data-t') === lastTab);
        });
        var box = document.getElementById(CUR);
        if (box) box.innerHTML = '<div class="card card-pad small muted">بنجهّز…</div>';
        // لو مفيش رد (نت مقطوع أو مش داخل بحساب المطعم) نقول له بوضوح بدل ما يفضل مستني
        setTimeout(function () {
          var b2 = document.getElementById(CUR);
          if (b2 && b2.innerText.indexOf('بنجهّز') >= 0) {
            b2.innerHTML = '<div class="card card-pad"><b style="font-size:14px">مش قادر أقرا البيانات</b>' +
              '<p class="small muted" style="margin:6px 0 0">اتأكد إنك داخل بحساب المطعم والنت شغال، وبعدها جرّب تاني.</p></div>';
          }
        }, 7000);
        if (lastTab === 'takes') takesView();
        else if (lastTab === 'moves') movesView('');
        else if (lastTab === 'suppliers') suppliersView();
        else if (lastTab === 'po') poView();
        else if (lastTab === 'recipes') recipesView();
        else if (lastTab === 'transfers') transfersView();
        else if (lastTab === 'waste') wasteView();
        else items().then(function (l) { if (box) box.innerHTML = itemsTable(l); });
        return;
      }
      if (a === 'stNew') { newTake(); return; }
      if (a === 'stOpen') { U.go('r/stocktake?id=' + id); return; }
      if (a === 'stApprove') { approveTake(id); return; }
      if (a === 'stPrint') { printTake(id); return; }
      if (a === 'stMove') { U.modal('<h3 style="margin:0 0 12px;font-size:17px">حركة الصنف</h3><div id="mvBox" class="small muted">بنجهّب…</div>', { after: function () {
        get('stock_moves', 'select=*&item_id=' + SB.eq(id) + '&order=created_at.desc&limit=50').then(function (list) {
          var box = U.$('#mvBox'); if (!box) return;
          box.innerHTML = list.length ? list.map(function (m) {
            return '<div class="row-between small" style="padding:5px 0;border-bottom:1px solid var(--line)"><span>' +
              esc({in:'دخول',out:'خروج',adjust:'تسوية',waste:'هالك',sale:'بيع',transfer_in:'تحويل داخل',transfer_out:'تحويل خارج'}[m.kind] || m.kind) +
              ' · ' + esc(m.reason || '') + '</span><b>' + (m.kind === 'in' || m.kind === 'transfer_in' ? '+' : '−') + U.n(m.qty) + '</b></div>';
          }).join('') : '<p class="small muted">مفيش حركة على الصنف ده.</p>';
        });
      } }); return; }
      if (a === 'stSuppliers') { U.go('r/inventory'); lastTab = 'suppliers'; setTimeout(function(){ var b=document.querySelector('[data-act="stTab"][data-t="suppliers"]'); if(b) b.click(); }, 60); suppliersView(); return; }
      if (a === 'stSchedEdit') { scheduleForm(); return; }
      if (a === 'stCompare') { compareScreen(); return; }
      if (a === 'stCompareGo') { runCompare(); return; }
      if (a === 'stItemNew') { itemForm(null); return; }
      if (a === 'supNew') { supplierForm(null); return; }
      if (a === 'supEdit') { get('suppliers', 'select=*&id=' + SB.eq(id)).then(function (r) { supplierForm((r || [])[0]); }); return; }
      if (a === 'poNew') { poNew(); return; }
      if (a === 'poOpen') { U.go('r/po?id=' + id); return; }
      if (a === 'poReceive') { receivePo(id); return; }
      if (a === 'recNew') { recipeForm(null); return; }
      if (a === 'recEdit') { recipeForm(id); return; }
      if (a === 'trNew') { transferForm(); return; }
      if (a === 'wasteNew') { wasteForm(); return; }
      if (a === 'trRecv') { receiveTransfer(id); return; }
      if (a === 'stExport') { exportSheet(id); return; }
      if (a === 'stScan') { scanBarcode(); return; }
    });
  }

  /* ---------------- الهالك ---------------- */
  function wasteForm() {
    items().then(function (list) {
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">تسجيل هالك</h3>' +
        '<div class="field"><label>الصنف</label><select class="select" id="wItem">' +
          list.map(function (i) { return '<option value="' + esc(i.id) + '" data-cost="' + n(i.avg_cost || i.purchase_price) + '">' + esc(i.name) + ' · ' + U.n(i.qty) + ' ' + esc(i.unit || '') + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field"><label>الكمية التالفة</label><input class="input" id="wQty" inputmode="decimal" placeholder="مثال: 2"></div>' +
        '<div class="field"><label>السبب</label><select class="select" id="wWhy">' +
          ['تلف', 'انتهاء صلاحية', 'كسر', 'خطأ في التحضير', 'رجوع من العميل'].map(function (r) { return '<option>' + r + '</option>'; }).join('') +
        '</select></div>' +
        '<button class="btn btn-brand btn-block" id="wSave">سجّل الهالك</button>', {
        after: function () {
          U.on(U.$('#wSave'), 'click', function () {
            var iid = U.val('#wItem');
            var opt = document.querySelector('#wItem option[value="' + iid + '"]');
            var cost = n(opt && opt.getAttribute('data-cost'));
            var q = n(U.val('#wQty'));
            if (!q) { U.toast('اكتب الكمية', 'bad'); return; }
            var it = list.filter(function (x) { return x.id === iid; })[0] || {};
            put('waste_entries', { id: uid('wst'), restaurant_id: rid(), inventory_item_id: iid, qty: q,
              reason: U.val('#wWhy'), cost: q * cost, branch_id: branch() || null, recorded_at: new Date().toISOString() })
              .then(function () {
                return SB.rpc('stock_move', { p_restaurant: rid(), p_item: iid, p_kind: 'waste', p_qty: q,
                  p_reason: 'هالك · ' + U.val('#wWhy'), p_ref: null, p_unit_cost: cost, p_branch: branch() || null, p_by: who() });
              })
              .then(function () { U.closeModal(); U.toast('الهالك اتسجل · ' + money(q * cost), 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أسجل: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  /* ---------------- التحويل بين الفروع ---------------- */
  function transferForm() {
    Promise.all([
      items(),
      get('branches', 'select=*&restaurant_id=' + SB.eq(rid()) + '&order=name.asc')
    ]).then(function (res) {
      var list = res[0] || [], brs = res[1] || [];
      if (brs.length < 2) {
        U.modal('<h3 style="margin:0 0 8px;font-size:16px">التحويل محتاج فرعين</h3>' +
          '<p class="small muted" style="margin:0 0 12px">ضيف فرع تاني للمطعم من «إدارة المطعم»، وبعدها تقدر تحوّل مخزون بينهم.</p>' +
          '<button class="btn btn-ghost btn-block" data-close>تمام</button>');
        return;
      }
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">تحويل بين الفروع</h3>' +
        '<div class="row" style="gap:10px"><div class="field grow"><label>من فرع</label><select class="select" id="trFrom">' +
          brs.map(function (b) { return '<option value="' + esc(b.name) + '">' + esc(b.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field grow"><label>إلى فرع</label><select class="select" id="trTo">' +
          brs.map(function (b) { return '<option value="' + esc(b.name) + '">' + esc(b.name) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="field"><label>الأصناف</label>' + list.slice(0, 40).map(function (i) {
          return '<div class="row" style="gap:8px;margin-bottom:6px"><span class="grow small">' + esc(i.name) + '</span>' +
            '<input class="input" style="width:90px" inputmode="decimal" data-trq="' + esc(i.id) + '" placeholder="كمية"></div>';
        }).join('') + '</div>' +
        '<button class="btn btn-brand btn-block" id="trSave">أرسل التحويل</button>', {
        after: function () {
          U.on(U.$('#trSave'), 'click', function () {
            var from = U.val('#trFrom'), to = U.val('#trTo');
            if (from === to) { U.toast('اختار فرعين مختلفين', 'bad'); return; }
            var id = uid('trf'), lines = [];
            Array.prototype.forEach.call(document.querySelectorAll('[data-trq]'), function (el) {
              var q = n(el.value); if (!q) return;
              var iid = el.getAttribute('data-trq');
              var it = list.filter(function (x) { return x.id === iid; })[0] || {};
              lines.push({ id: uid('trl'), transfer_id: id, restaurant_id: rid(), item_id: iid, item_name: it.name,
                qty_sent: q, unit_cost: n(it.avg_cost || it.purchase_price) });
            });
            if (!lines.length) { U.toast('حدد صنف وكمية', 'bad'); return; }
            put('stock_transfers', { id: id, restaurant_id: rid(), from_branch: from, to_branch: to, status: 'sent',
              created_by: who(), created_at: new Date().toISOString() })
              .then(function () { return put('stock_transfer_lines', lines); })
              .then(function () {
                var chain = Promise.resolve();
                lines.forEach(function (l) {
                  chain = chain.then(function () {
                    return SB.rpc('stock_move', { p_restaurant: rid(), p_item: l.item_id, p_kind: 'transfer_out', p_qty: l.qty_sent,
                      p_reason: 'تحويل إلى ' + to, p_ref: id, p_unit_cost: l.unit_cost, p_branch: from, p_by: who() });
                  });
                });
                return chain;
              })
              .then(function () { U.closeModal(); U.toast('التحويل اتبعت', 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أحوّل: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  function receiveTransfer(id) {
    get('stock_transfer_lines', 'select=*&transfer_id=' + SB.eq(id)).then(function (lines) {
      var chain = Promise.resolve();
      lines.forEach(function (l) {
        chain = chain.then(function () {
          return patch('stock_transfer_lines', l.id, { qty_received: l.qty_sent }).then(function () {
            return SB.rpc('stock_move', { p_restaurant: rid(), p_item: l.item_id, p_kind: 'transfer_in', p_qty: l.qty_sent,
              p_reason: 'استلام تحويل', p_ref: id, p_unit_cost: l.unit_cost, p_branch: null, p_by: who() });
          });
        });
      });
      chain.then(function () { return patch('stock_transfers', id, { status: 'received', received_at: new Date().toISOString() }); })
        .then(function () { U.toast('التحويل اتستلم', 'ok'); U.render(); })
        .catch(function (e) { U.toast('مش قادر أستلم: ' + (e.message || ''), 'bad'); });
    });
  }

  /* ---------------- تصدير ورقة الجرد (يفتح في Excel) ---------------- */
  function exportSheet(id) {
    get('stocktake_lines', 'select=*&stocktake_id=' + SB.eq(id) + '&order=item_name.asc').then(function (lines) {
      var rows = [['الصنف', 'في النظام', 'العدد', 'الفرق', 'القيمة']].concat(lines.map(function (l) {
        var d = l.counted_qty == null ? '' : n(l.counted_qty) - n(l.system_qty);
        return [l.item_name, l.system_qty, l.counted_qty == null ? '' : l.counted_qty, d, (d === '' ? '' : d * n(l.unit_cost))];
      }));
      var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'جرد-' + id + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      U.toast('الملف نزل — يفتح في Excel', 'ok');
    });
  }

  /* ---------------- مسح الباركود من الموبايل ---------------- */
  function scanBarcode() {
    U.modal('<h3 style="margin:0 0 4px;font-size:17px">امسح باركود الصنف</h3>' +
      '<p class="small muted" style="margin:0 0 10px">وجّه الكاميرا ناحية الباركود.</p>' +
      '<div style="position:relative;border-radius:16px;overflow:hidden;background:#000;aspect-ratio:4/3">' +
        '<video id="bcVideo" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover"></video></div>' +
      '<div class="field" style="margin-top:10px"><label>أو اكتب الباركود</label><input class="input" id="bcCode" inputmode="numeric"></div>' +
      '<div class="row" style="gap:8px;margin-top:10px"><button class="btn btn-brand grow" id="bcGo">تأكيد</button>' +
      '<button class="btn btn-ghost" data-close>إلغاء</button></div>', {
      after: function () {
        var stop = function () {};
        if (navigator.mediaDevices && window.jsQR) {
          navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } }).then(function (st) {
            var v = U.$('#bcVideo'); if (!v) return;
            v.srcObject = st; v.play();
            var canvas = document.createElement('canvas');
            var tick = function () {
              if (!document.body.contains(v)) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
              if (v.readyState === 4) {
                canvas.width = v.videoWidth; canvas.height = v.videoHeight;
                canvas.getContext('2d').drawImage(v, 0, 0);
                try {
                  var img = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
                  var code = window.jsQR(img.data, img.width, img.height);
                  if (code && code.data) { applyBarcode(code.data); st.getTracks().forEach(function (t) { t.stop(); }); return; }
                } catch (e) {}
              }
              requestAnimationFrame(tick);
            };
            tick();
          }).catch(function () {});
        }
        U.on(U.$('#bcGo'), 'click', function () { applyBarcode(U.val('#bcCode')); });
      }
    });
  }

  function applyBarcode(code) {
    var c = String(code || '').trim();
    if (!c) { U.toast('مفيش كود', 'bad'); return; }
    items().then(function (list) {
      var it = list.filter(function (i) { return String(i.barcode || '') === c; })[0];
      U.closeModal();
      if (!it) { U.toast('مفيش صنف بالباركود ده', 'bad'); return; }
      U.toast(it.name + ' · الرصيد ' + U.n(it.qty), 'ok');
      U.modal('<h3 style="margin:0 0 10px;font-size:16px">' + esc(it.name) + '</h3>' +
        '<p class="small muted" style="margin:0 0 10px">الرصيد الحالي ' + U.n(it.qty) + ' ' + esc(it.unit || '') + '</p>' +
        '<div class="field"><label>كمية تدخل المخزن</label><input class="input" id="bcQty" inputmode="decimal" placeholder="0"></div>' +
        '<button class="btn btn-brand btn-block" id="bcAdd">أضف للمخزون</button>', {
        after: function () {
          U.on(U.$('#bcAdd'), 'click', function () {
            var q = n(U.val('#bcQty'));
            if (!q) { U.toast('اكتب الكمية', 'bad'); return; }
            SB.rpc('stock_move', { p_restaurant: rid(), p_item: it.id, p_kind: 'in', p_qty: q,
              p_reason: 'استلام بالباركود', p_ref: null, p_unit_cost: n(it.avg_cost || it.purchase_price), p_branch: branch() || null, p_by: who() })
              .then(function () { U.closeModal(); U.toast('اتضاف ' + U.n(q) + ' ' + (it.unit || ''), 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أضيف: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  /* ---------------- الجرد المجدول ---------------- */
  function nextDate(from, cadence, everyDays) {
    var d = new Date(from.getTime());
    if (cadence === 'weekly') d.setDate(d.getDate() + 7);
    else if (cadence === 'monthly') d.setMonth(d.getMonth() + 1);
    else if (cadence === 'yearly') d.setFullYear(d.getFullYear() + 1);
    else d.setDate(d.getDate() + (Number(everyDays) || 30));
    return d;
  }
  function dstr(d) { return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); }

  function scheduleCard() {
    get('stocktake_schedules', 'select=*&restaurant_id=' + SB.eq(rid()) + '&order=created_at.desc&limit=1').then(function (rows) {
      var s = (rows || [])[0] || null;
      var box = U.$('#stSched');
      if (!box) return;
      var lbl = { weekly: 'كل أسبوع', monthly: 'كل شهر', yearly: 'كل سنة', custom: 'مخصص' };
      box.innerHTML = '<div class="card card-pad" style="margin-bottom:12px">' +
        '<div class="row-between"><div><b style="font-size:14px">جرد مجدول</b>' +
          '<div class="tiny muted">' + (s ? esc(lbl[s.cadence] || s.cadence) + ' · الجرد الجاي ' + U.dmy(new Date(s.next_date + 'T12:00:00').getTime()) : 'مفيش جدول — الجرد بيتفتح لوحده في الميعاد') + '</div></div>' +
          (canEdit() ? '<button class="btn btn-sm btn-ghost" data-act="stSchedEdit">' + (s ? 'تعديل' : 'ظبّط') + '</button>' : '') +
        '</div></div>';
      // تنبيه الاستحقاق
      var due = U.$('#stDue');
      if (due && s && s.active) {
        var today = dstr(new Date());
        if (String(s.next_date) <= today) {
          due.innerHTML = '<div class="card card-pad" style="margin-bottom:12px;background:var(--warn-soft);border-color:transparent">' +
            '<b style="font-size:14px">الجرد مستحق</b>' +
            '<p class="small" style="margin:4px 0 10px">ميعاد الجرد المجدول كان ' + U.dmy(new Date(s.next_date + 'T12:00:00').getTime()) + '. ابدأه عشان الأرصدة تفضل مظبوطة.</p>' +
            '<button class="btn btn-brand btn-sm" data-act="stNew">ابدأ الجرد دلوقتي</button></div>';
        }
      }
    });
  }

  function scheduleForm() {
    get('stocktake_schedules', 'select=*&restaurant_id=' + SB.eq(rid()) + '&order=created_at.desc&limit=1').then(function (rows) {
      var s = (rows || [])[0] || { cadence: 'monthly', every_days: 30, active: true, next_date: dstr(new Date()) };
      U.modal('<h3 style="margin:0 0 12px;font-size:17px">جرد مجدول</h3>' +
        '<div class="field"><label>كل قد إيه</label><select class="select" id="scCad">' +
          ['weekly:كل أسبوع', 'monthly:كل شهر', 'yearly:كل سنة', 'custom:مخصص'].map(function (o) {
            var p2 = o.split(':');
            return '<option value="' + p2[0] + '" ' + (s.cadence === p2[0] ? 'selected' : '') + '>' + p2[1] + '</option>';
          }).join('') + '</select></div>' +
        '<div class="field" id="scDaysBox" style="display:' + (s.cadence === 'custom' ? 'block' : 'none') + '">' +
          '<label>كل كام يوم</label><input class="input" id="scDays" inputmode="numeric" value="' + (s.every_days || 30) + '"></div>' +
        '<div class="field"><label>أول جرد (أو الجاي)</label>' + U.dateField({ id: 'scDate', value: s.next_date || dstr(new Date()) }) + '</div>' +
        '<button class="btn btn-brand btn-block" id="scSave">حفظ</button>', {
        after: function () {
          U.on(U.$('#scCad'), 'change', function (e) {
            var b2 = U.$('#scDaysBox'); if (b2) b2.style.display = e.target.value === 'custom' ? 'block' : 'none';
          });
          U.on(U.$('#scSave'), 'click', function () {
            var cad = U.val('#scCad');
            var df2 = U.$('#scDate');
            var picked = df2 && df2.getAttribute('data-value') ? new Date(df2.getAttribute('data-value')) : new Date();
            var body = { cadence: cad, every_days: cad === 'custom' ? (n(U.val('#scDays')) || 30) : null,
              next_date: dstr(picked), active: true };
            var pr = s.id ? patch('stocktake_schedules', s.id, body)
                          : put('stocktake_schedules', Object.assign({ id: uid('sch'), restaurant_id: rid(), created_by: who() }, body));
            pr.then(function () { U.closeModal(); U.toast('الجدول اتحفظ', 'ok'); U.render(); })
              .catch(function (e) { U.toast('مش قادر أحفظ: ' + (e.message || ''), 'bad'); });
          });
        }
      });
    });
  }

  /* ---------------- مقارنة فترتين ---------------- */
  function compareScreen() {
    shell('r/stocktake', head('قارن فترتين', 'اختار أي فترتين وشوف الفرق لكل صنف') +
      '<div class="card card-pad" style="margin-bottom:12px"><div class="row" style="gap:12px;align-items:flex-end;flex-wrap:wrap">' +
        '<div class="field" style="margin:0"><label>الفترة الأولى من</label>' + U.dateField({ id: 'cmpA1' }) + '</div>' +
        '<div class="field" style="margin:0"><label>إلى</label>' + U.dateField({ id: 'cmpA2' }) + '</div>' +
        '<div class="field" style="margin:0"><label>الفترة التانية من</label>' + U.dateField({ id: 'cmpB1' }) + '</div>' +
        '<div class="field" style="margin:0"><label>إلى</label>' + U.dateField({ id: 'cmpB2' }) + '</div>' +
        '<button class="btn btn-brand" data-act="stCompareGo">قارن</button>' +
      '</div></div><div id="stBody"><div class="card card-pad small muted">اختار الفترتين واضغط قارن.</div></div>');
    CUR = 'stBody';
    bind();
  }

  function runCompare() {
    function dv(id) { var e = U.$(id); var v = e && e.getAttribute('data-value'); return v ? dstr(new Date(v)) : ''; }
    var a1 = dv('#cmpA1'), a2 = dv('#cmpA2'), b1 = dv('#cmpB1'), b2 = dv('#cmpB2');
    if (!a1 || !a2 || !b1 || !b2) { U.toast('حدد الفترتين كاملين', 'bad'); return; }
    Promise.all([
      SB.rpc('stocktake_period', { p_restaurant: rid(), p_from: a1, p_to: a2 }),
      SB.rpc('stocktake_period', { p_restaurant: rid(), p_from: b1, p_to: b2 })
    ]).then(function (res) {
      var A = res[0] || [], B = res[1] || [];
      var ids = {};
      A.forEach(function (x) { ids[x.item_id] = x; });
      B.forEach(function (x) { ids[x.item_id] = ids[x.item_id] || x; });
      var rows = Object.keys(ids).map(function (k) {
        var a = A.filter(function (x) { return x.item_id === k; })[0] || { diff_qty: 0, diff_value: 0 };
        var b = B.filter(function (x) { return x.item_id === k; })[0] || { diff_qty: 0, diff_value: 0 };
        return { name: (a.item_name || b.item_name || k), a: n(a.diff_qty), av: n(a.diff_value), b: n(b.diff_qty), bv: n(b.diff_value) };
      }).sort(function (x, y) { return Math.abs(y.b) - Math.abs(x.b); });
      var totA = rows.reduce(function (s2, r) { return s2 + r.av; }, 0);
      var totB = rows.reduce(function (s2, r) { return s2 + r.bv; }, 0);
      U.$(CUR).innerHTML = '<div class="kpis" style="grid-template-columns:repeat(3,1fr)">' +
        kpi('فرق الفترة الأولى', money(totA), a1 + ' → ' + a2, totA < 0 ? 'bad' : 'up') +
        kpi('فرق الفترة التانية', money(totB), b1 + ' → ' + b2, totB < 0 ? 'bad' : 'up') +
        kpi('التغيير', money(totB - totA), totB < totA ? 'اتحسن' : 'زاد النقص', totB < totA ? 'up' : 'bad') + '</div>' +
        (rows.length ? '<div class="card" style="overflow:hidden;margin-top:12px"><table class="tbl"><thead><tr>' +
          '<th>الصنف</th><th>الأولى (كمية)</th><th>الأولى (قيمة)</th><th>التانية (كمية)</th><th>التانية (قيمة)</th><th>التغيير</th></tr></thead><tbody>' +
          rows.map(function (r) {
            var d = r.b - r.a;
            return '<tr><td><b>' + esc(r.name) + '</b></td><td>' + (r.a > 0 ? '+' : '') + U.n(r.a) + '</td><td>' + money(r.av) + '</td>' +
              '<td>' + (r.b > 0 ? '+' : '') + U.n(r.b) + '</td><td>' + money(r.bv) + '</td>' +
              '<td class="' + (d < 0 ? 'up' : (d > 0 ? 'bad' : 'muted')) + '">' + (d > 0 ? '+' : '') + U.n(d) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
          : '<div class="card card-pad">' + U.empty('مفيش فروق مسجلة في الفترتين', 'box') + '</div>');
    }).catch(function (e) { U.toast('مش قادر أقارن: ' + (e.message || ''), 'bad'); });
  }

  return {
    hub: hub, bind: bind, takeHome: takeHome, takesView: takesView, newTake: newTake, takeScreen: takeScreen, approveTake: approveTake, printTake: printTake,
    movesView: movesView, suppliersView: suppliersView, supplierForm: supplierForm,
    poView: poView, poNew: poNew, poScreen: poScreen, receivePo: receivePo,
    recipesView: recipesView, recipeForm: recipeForm,
    transfersView: transfersView, wasteView: wasteView,
    items: items, put: put, patch: patch, get: get, uid: uid, rid: rid, who: who, branch: branch
  };
})();
