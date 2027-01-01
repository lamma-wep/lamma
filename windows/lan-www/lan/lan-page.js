/* لمّة — صفحة طلب الترابيزة على شبكة المطعم (بتشتغل من غير إنترنت) */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var table = (location.pathname.match(/\/t\/(\d+)/) || [])[1] || '';
  var state = { menu: null, cart: {}, cat: 'all', rest: null, view: 'cart', sending: false };

  function money(n) { return (Math.round((n || 0) * 100) / 100) + ' ج.م'; }
  function key() { return 'lamma.lan.cart.' + table; }
  function loadCart() { try { state.cart = JSON.parse(sessionStorage.getItem(key()) || '{}'); } catch (e) { state.cart = {}; } }
  function saveCart() { try { sessionStorage.setItem(key(), JSON.stringify(state.cart)); } catch (e) {} }
  function items() { return (state.menu && state.menu.items) || []; }
  function byId(id) { return items().filter(function (i) { return String(i.id) === String(id); })[0]; }
  function count() { return Object.keys(state.cart).reduce(function (s, k) { return s + state.cart[k]; }, 0); }
  function total() { return Object.keys(state.cart).reduce(function (s, k) { var i = byId(k); return s + (i ? Number(i.price) * state.cart[k] : 0); }, 0); }

  function renderChips() {
    var cats = (state.menu && state.menu.categories) || [];
    var host = $('#chips');
    host.innerHTML = '<button data-c="all" class="on">الكل</button>' + cats.map(function (c) {
      return '<button data-c="' + c.id + '">' + c.name + '</button>';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        state.cat = b.getAttribute('data-c');
        Array.prototype.forEach.call(host.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
        renderMenu();
      });
    });
  }

  function renderMenu() {
    var list = items().filter(function (i) { return state.cat === 'all' || String(i.category_id || i.category) === String(state.cat); });
    var host = $('#menu');
    if (!list.length) { host.innerHTML = '<div class="empty">مفيش أصناف هنا</div>'; return; }
    host.innerHTML = '<section>' + list.map(function (i) {
      var q = state.cart[i.id] || 0;
      var img = i.img || i.image || i.image_url || '';
      return '<div class="item">' +
        (img ? '<img src="/assets/' + img + '" alt="" loading="lazy">' : '') +
        '<div class="t"><b>' + i.name + '</b>' + (i.description || i.desc ? '<span>' + (i.description || i.desc) + '</span>' : '') +
        '<i>' + money(i.price) + '</i></div>' +
        (q ? '<div class="qty"><button data-m="' + i.id + '">−</button><b>' + q + '</b><button data-p="' + i.id + '">+</button></div>'
           : '<button class="add" data-p="' + i.id + '">+</button>') +
        '</div>';
    }).join('') + '</section>';

    Array.prototype.forEach.call(host.querySelectorAll('[data-p]'), function (b) {
      b.addEventListener('click', function () { var id = b.getAttribute('data-p'); state.cart[id] = (state.cart[id] || 0) + 1; saveCart(); renderMenu(); renderBar(); });
    });
    Array.prototype.forEach.call(host.querySelectorAll('[data-m]'), function (b) {
      b.addEventListener('click', function () { var id = b.getAttribute('data-m'); state.cart[id] = (state.cart[id] || 0) - 1; if (state.cart[id] <= 0) delete state.cart[id]; saveCart(); renderMenu(); renderBar(); });
    });
  }

  function renderBar() {
    var c = count();
    $('#ccount').textContent = c ? c + ' صنف في السلة' : 'السلة فاضية';
    $('#ctotal').textContent = money(total());
    $('#open').disabled = !c;
  }

  function renderSheet() {
    var s = $('#sheet'), box = $('#sheetIn');
    if (state.view === 'cart') {
      var rows = Object.keys(state.cart).map(function (k) {
        var i = byId(k); if (!i) return '';
        return '<div class="line"><span>' + i.name + ' × ' + state.cart[k] + '</span><b>' + money(Number(i.price) * state.cart[k]) + '</b></div>';
      }).join('');
      box.innerHTML = '<h2>طلبك</h2><p class="sub">ترابيزة ' + (table || '—') + ' · ' + (state.rest ? state.rest.name : '') + '</p>' +
        rows + '<div class="total"><span>الإجمالي</span><b>' + money(total()) + '</b></div>' +
        '<label for="nm">الاسم (اختياري)</label><input id="nm" placeholder="اسمك" value="' + (state.name || '') + '">' +
        '<label for="nt">ملاحظات (اختياري)</label><textarea id="nt" placeholder="مثلاً: من غير بصل">' + (state.note || '') + '</textarea>' +
        '<div class="err" id="err"></div>' +
        '<button class="go" id="send">أرسل الطلب للكاشير</button>' +
        '<button class="back" data-x>رجوع للمنيو</button>';
      $('#send').addEventListener('click', send);
    } else if (state.view === 'done') {
      box.innerHTML = '<div class="done"><div class="tick"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4.5 4.5L19 7"/></svg></div>' +
        '<h2>الطلب وصل الكاشير</h2><div class="code">' + (state.code || '') + '</div>' +
        '<p>ترابيزة ' + (table || '—') + ' · ' + money(state.total || 0) + '</p>' +
        '<p>الطلب اتحول للمطبخ على شبكة المطعم، مش محتاج إنترنت.</p></div>' +
        '<button class="go" data-x>اطلب حاجة تانية</button>';
    }
    s.classList.add('on');
  }

  function closeSheet() { $('#sheet').classList.remove('on'); }

  function send() {
    if (state.sending) return;
    var btn = $('#send'), err = $('#err');
    state.name = ($('#nm') || {}).value || '';
    state.note = ($('#nt') || {}).value || '';
    var payload = {
      table: table,
      name: state.name,
      note: state.note,
      restaurant_id: state.rest ? state.rest.id : null,
      items: Object.keys(state.cart).map(function (k) {
        var i = byId(k);
        return { id: k, name: i ? i.name : k, price: i ? Number(i.price) : 0, qty: state.cart[k] };
      })
    };
    state.sending = true;
    btn.disabled = true; btn.textContent = 'بنرسل...';
    fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        state.sending = false;
        if (!res || !res.ok) throw new Error('الطلب مامشيش');
        state.code = res.code; state.total = res.total;
        state.cart = {}; saveCart();
        state.view = 'done'; renderBar(); renderMenu(); renderSheet();
      })
      .catch(function (e) {
        state.sending = false;
        btn.disabled = false; btn.textContent = 'أرسل الطلب للكاشير';
        if (err) { err.textContent = 'مش قادر أوصل للكاشير. اتأكد إنك على واي فاي المطعم وجرّب تاني.'; err.classList.add('on'); }
      });
  }

  function boot() {
    $('#tlabel').textContent = 'ترابيزة ' + (table || '—');
    loadCart();
    fetch('/api/info').then(function (r) { return r.json(); }).then(function (info) {
      if (info && info.restaurant) {
        state.rest = info.restaurant;
        $('#rname').textContent = info.restaurant.name || 'لمّة';
      }
    }).catch(function () {});
    fetch('/api/menu').then(function (r) { return r.json(); }).then(function (m) {
      state.menu = m && m.items ? {
        categories: m.categories || [],
        items: m.items.map(function (i) {
          return Object.assign({}, i, {
            name: String(i.name == null ? '' : i.name).replace(/[&<>"']/g, function (c) {
              return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            })
          });
        })
      } : m;
      renderChips(); renderMenu(); renderBar();
    }).catch(function () {
      $('#menu').innerHTML = '<div class="empty">المنيو مش جاهز لسه. نادي على الكاشير.</div>';
    });
    $('#open').addEventListener('click', function () { state.view = 'cart'; renderSheet(); });
    $('#sheet').addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-x')) { closeSheet(); if (state.view === 'done') { state.view = 'cart'; } }
      if (e.target === $('#sheet')) closeSheet();
    });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
