/* ==========================================================================
   لمّة — مساعد العميل
   بيقترح أكل حقيقي من منيوهات المطاعم المفتوحة، بأرقامها الحقيقية (سعر/جرامات/
   كالوري) من صفوف الأصناف نفسها. مفيش أي طبق أو سعر متخيل.
   من غير مفتاح موديل: الفلاتر (ميزانية، كالوري، بدون لحمة، نوع الأكل) شغالة.
   ========================================================================== */
(function () {
  'use strict';

  var log = [];

  function openRestaurants() {
    return DB.all('restaurants').filter(function (r) {
      return (!r.approval || r.approval === 'approved') && r.open !== false;
    });
  }
  function itemsOf(r) {
    var out = [];
    (r.menu || []).forEach(function (c) {
      (c.items || []).forEach(function (i) {
        if (i.available === false) return;
        out.push({ item: i, cat: c.name, r: r });
      });
    });
    return out;
  }
  function arNum(s) {
    var m = String(s || '').match(/\d{1,6}/);
    return m ? Number(m[0]) : null;
  }
  function parse(q) {
    var t = String(q || '');
    var f = { budget: null, people: 1, kcalMax: null, noMeat: false, words: [] };
    var b = t.match(/(?:عندي|معايا|ميزانية|بـ|ب)\s*(\d{2,6})/) || t.match(/(\d{2,6})\s*(?:جنيه|ج\.م|ج\b|EGP)/i);
    if (b) f.budget = Number(b[1]);
    var p = t.match(/(?:لـ|ل|لي)\s*(\d{1,2})\s*(?:أفراد|افراد|اشخاص|أشخاص|نفر|فرد)/) || t.match(/(\d{1,2})\s*(?:أفراد|افراد|اشخاص|أشخاص)/);
    if (p) f.people = Math.max(1, Number(p[1]));
    if (/قليل\s*الكالوري|خفيف|دايت|كالوري\s*قليل|صحي/.test(t)) f.kcalMax = 550;
    if (/بدون\s*لحم|من\s*غير\s*لحم|نباتي|لحمة\s*لأ|مش\s*لحمة/.test(t)) f.noMeat = true;
    ['كشري', 'بيتزا', 'شاورما', 'فراخ', 'دجاج', 'سمك', 'حلو', 'مشروب', 'عصير', 'فطار', 'طعمية', 'فول', 'مكرونة', 'أرز', 'رز', 'مشوي', 'كفتة', 'كباب', 'سلطة', 'قهوة', 'شاي'].forEach(function (w) {
      if (t.indexOf(w) >= 0) f.words.push(w);
    });
    return f;
  }
  var MEAT = /لحم|لحمة|كباب|كفتة|شاورما|فراخ|دجاج|سمك|كبدة|سجق|بسطرمة/;

  function suggest(f) {
    var perPerson = f.budget ? f.budget / f.people : null;
    var all = [];
    openRestaurants().forEach(function (r) { all = all.concat(itemsOf(r)); });
    var out = all.filter(function (x) {
      var i = x.item;
      if (perPerson && Number(i.price) > perPerson) return false;
      if (f.kcalMax && i.kcal && Number(i.kcal) > f.kcalMax) return false;
      if (f.noMeat && MEAT.test(i.name + ' ' + (i.desc || '') + ' ' + x.cat)) return false;
      if (f.words.length && !f.words.some(function (w) { return (i.name + ' ' + x.cat + ' ' + (i.desc || '')).indexOf(w) >= 0; })) return false;
      return true;
    });
    if (f.kcalMax) out.sort(function (a, b) { return (a.item.kcal || 9999) - (b.item.kcal || 9999); });
    else out.sort(function (a, b) { return Number(a.item.price) - Number(b.item.price); });
    return out.slice(0, 8);
  }

  function card(x) {
    var i = x.item;
    var grams = i.grams && Object.keys(i.grams).length
      ? Object.keys(i.grams).filter(function (k) { return i.grams[k]; }).map(function (k) {
          var lbl = { meat: 'لحمة', chicken: 'فراخ', rice: 'رز', carb: 'نشويات' }[k] || k;
          return lbl + ' ' + U.n(i.grams[k]) + ' جم';
        }).join(' · ')
      : '';
    return '<div class="card card-pad" style="margin-bottom:10px">' +
      '<div class="row" style="gap:10px">' +
        '<img src="' + U.esc(U.photo(i.img, i.name)) + '" style="width:64px;height:64px;border-radius:12px;object-fit:cover" onerror="this.style.display=\'none\'">' +
        '<div class="grow"><b style="font-size:14.5px">' + U.esc(i.name) + '</b>' +
          '<div class="tiny muted">' + U.esc(x.r.name) + ' · ' + U.esc(x.cat) + '</div>' +
          (grams || i.kcal ? '<div class="tiny muted">' + (grams || '') + (i.kcal ? (grams ? ' · ' : '') + U.n(i.kcal) + ' كالوري' : '') + '</div>' : '') +
        '</div>' +
        '<div style="text-align:center"><div class="price">' + U.money(i.price) + '</div>' +
          '<button class="btn btn-sm btn-brand" data-act="caAdd" data-r="' + U.esc(x.r.id) + '" data-i="' + U.esc(i.id) + '">أضف</button></div>' +
      '</div></div>';
  }

  function render() {
    var f = log.length ? log[log.length - 1].f : null;
    var list = f ? suggest(f) : [];
    var body = '';
    if (!log.length) {
      body = '<div class="card card-pad"><b style="font-size:14.5px">قول لي عايز إيه</b>' +
        '<p class="small muted" style="margin:6px 0 10px">مثلاً: «عايز حاجة خفيفة»، «عندي 200 جنيه لـ 3 أفراد»، «أكل قليل الكالوري»، «بدون لحمة».</p>' +
        '<div class="chips">' +
          ['عايز حاجة خفيفة', 'عندي 200 جنيه', 'أكل قليل الكالوري', 'بدون لحمة', 'كشري', 'شاورما'].map(function (s) {
            return '<button class="chip" data-act="caQuick" data-q="' + U.esc(s) + '">' + U.esc(s) + '</button>';
          }).join('') + '</div></div>';
    } else {
      body = log.slice(-3).map(function (m) {
        return '<div class="card card-pad" style="background:var(--brand-soft);border-color:transparent;margin-bottom:10px">' + U.esc(m.q) + '</div>' +
          (m.answer ? '<div class="card card-pad" style="margin-bottom:10px;white-space:pre-wrap">' + U.esc(m.answer) + '</div>' : '') +
          (m.note ? '<p class="tiny muted" style="margin:-4px 0 10px">' + U.esc(m.note) + '</p>' : '');
      }).join('');
      body += list.length ? list.map(card).join('')
        : '<div class="card card-pad"><b style="font-size:14px">مفيش حاجة مناسبة بالأرقام دي</b>' +
          '<p class="small muted" style="margin:6px 0 0">جرّب تزوّد الميزانية شوية، أو تشيل شرط الكالوري، أو تسيب نوع الأكل مفتوح.</p></div>';
    }

    U.mount('<div class="phone">' +
      '<header class="c-head" style="padding-bottom:14px"><div class="top">' +
        '<button class="iconbtn on-brand" data-act="back">' + U.icon('back', 19) + '</button>' +
        '<b style="font-size:17px">مساعد لمّة</b><div class="spacer"></div>' + U.theme.btn('on-brand') +
      '</div></header>' +
      '<div class="c-body" style="padding-bottom:120px;padding-top:12px">' + body +
        '<div class="card card-pad" style="position:fixed;inset-inline:0;bottom:0;background:var(--surface);border-top:1px solid var(--line);padding-bottom:calc(12px + env(safe-area-inset-bottom))">' +
          '<div class="row" style="gap:8px"><input class="input grow" id="caQ" placeholder="اكتب اللي عايزه…">' +
          '<button class="btn btn-brand" data-act="caSend">ابعت</button></div>' +
        '</div>' +
      '</div></div>');

    document.body.setAttribute('data-surface', 'assist');
    var inp = U.$('#caQ');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = document.querySelector('[data-act="caSend"]'); if (b) b.click(); } });
    U.delegate(U.$('#app'), 'click', function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'caQuick') { ask(el.getAttribute('data-q')); return; }
      if (act === 'caSend') { var q = (U.val('#caQ') || '').trim(); if (q) ask(q); return; }
      if (act === 'caAdd') {
        var rid = el.getAttribute('data-r'), iid = el.getAttribute('data-i');
        var r = DB.restaurant(rid); if (!r) return;
        var it = null;
        (r.menu || []).forEach(function (c) { (c.items || []).forEach(function (i) { if (i.id === iid) it = i; }); });
        if (!it) return;
        Cart.add({ id: it.id, name: it.name, price: it.price, qty: 1 }, rid);
        return;
      }
    });
  }

  function ask(q) {
    var f = parse(q);
    log.push({ q: q, f: f });
    U.render();
    // سؤال حر: بنبعت الملخص للمساعد لو فيه مفتاح، وبنعرض اقتراحاتنا في كل حال
    var cands = suggest(f).map(function (x) {
      return x.item.name + ' — ' + x.r.name + ' — ' + U.n(x.item.price) + ' ج' + (x.item.kcal ? ' — ' + U.n(x.item.kcal) + ' كالوري' : '');
    }).join('\n');
    fetch('/api/ask', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        question: q,
        summary: 'أصناف متاحة من مطاعم مفتوحة (اسم — مطعم — سعر — كالوري):\n' + (cands || 'مفيش أصناف مطابقة'),
        restaurantId: 'customer'
      })
    }).then(function (r) { return r.json(); }).then(function (d) {
      var m = log[log.length - 1];
      if (d && d.ok && d.answer) m.answer = d.answer;
      else if (d && d.error === 'rate_limited') m.note = 'المساعد مشغول دلوقتي — دي اقتراحات من المنيو على طول.';
      U.render();
    }).catch(function () {});
  }

  if (window.U && U.route) U.route('c/assist', render);
  window.CASSIST = { render: render, suggest: suggest, parse: parse };
})();
