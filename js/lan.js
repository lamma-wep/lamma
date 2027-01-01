/* ==========================================================================
   لمّة — ربط شبكة المطعم (سيرفر الترابيزة)
   لو البرنامج مفتوح من السيرفر المحلي (http) ومالقى /api/info، بيشتغل في وضع
   الشبكة: المنيو بيجي من السيرفر، والطلب بيتبعت للكاشير على الشبكة من غير إنترنت.
   لو مفيش سيرفر (فتح من الملف مباشرة) بيفضل شغال محلي عادي.
   ========================================================================== */
window.LAN = (function () {
  'use strict';
  var state = { active: false, info: null, menu: null, table: null };

  function probe() {
    // بنسأل سيرفر الشبكة بس لو إحنا فعلاً على بورت السيرفر المحلي أو اتطلب صراحة
    var onLanPort = location.port === '8787' || location.port === '8899' || /[?&]lan=1/.test(location.search);
    if (location.protocol === 'file:' || !onLanPort) return Promise.resolve(false);
    return fetch('/api/info', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (info) {
        if (!info || !info.restaurant) return false;
        state.active = true;
        state.info = info;
        return true;
      })
      .catch(function () { return false; });
  }

  function loadMenu() {
    if (!state.active) return Promise.resolve(null);
    return fetch('/api/menu', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (m) {
        state.menu = m && m.items ? { categories: m.categories || [], items: m.items } : null;
        return state.menu;
      })
      .catch(function () { return null; });
  }

  function postOrder(order) {
    if (!state.active) return Promise.resolve(null);
    var payload = {
      table: order.tableNo,
      name: order.customerName,
      note: order.notes || '',
      restaurant_id: order.restaurantId,
      items: order.items.map(function (i) { return { id: i.id, name: i.name, price: i.price, qty: i.qty }; })
    };
    return fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).catch(function () { return null; });
  }

  // رقم الترابيزة من اللينك (?t=4) أو من المسار (#/c/r/x?t=4)
  function tableFromUrl() {
    var q = new URLSearchParams(location.search);
    if (q.get('t')) return String(q.get('t'));
    var m = (location.hash || '').match(/[?&]t=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  return {
    state: state, probe: probe, loadMenu: loadMenu, postOrder: postOrder,
    tableFromUrl: tableFromUrl,
    get active() { return state.active; }
  };
})();
