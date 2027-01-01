/* ==========================================================================
   لمّة — مساعد المطعم (المرحلة الأولى)
   كل رقم هنا محسوب من بيانات المطعم نفسه: طلباته، منيوه، مخزونه، حجوزاته.
   مفيش أي رقم متخيل، ولو البيانات قليلة بنقول كده بصراحة بدل ما نخترع.
   ========================================================================== */
window.ASSIST = (function () {
  'use strict';

  var MIN_ORDERS = 10;   // أقل عدد طلبات نقدر نحسب عليه

  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function hourOf(ts) { return new Date(ts).getHours(); }
  var DAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  function build(ctx) {
    var orders = (ctx.orders || []).filter(function (o) { return o && o.status !== 'canceled'; });
    var canceled = (ctx.orders || []).filter(function (o) { return o && o.status === 'canceled'; });
    var menu = ctx.menu || [];
    var inventory = ctx.inventory || [];
    var out = [];

    if (orders.length < MIN_ORDERS) {
      out.push({
        kind: 'empty',
        title: 'لسه مفيش بيانات كفاية',
        value: orders.length + ' طلب',
        why: 'المساعد بيحسب من طلباتك الحقيقية. محتاج ' + MIN_ORDERS + ' طلبات على الأقل عشان الأرقام تبقى معنى.',
        action: 'خلي أول ' + MIN_ORDERS + ' طلبات تدخل، وبعدها هتلاقي هنا اللي بيتباع واللي واقف وأحسن وقت للعرض.'
      });
      return out;
    }

    // 1) الأصناف اللي مش بتتباع
    var sold = {};
    orders.forEach(function (o) {
      (o.items || []).forEach(function (i) { sold[i.id] = (sold[i.id] || 0) + (Number(i.qty) || 0); });
    });
    var allItems = [];
    menu.forEach(function (c) { (c.items || []).forEach(function (i) { allItems.push({ id: i.id, name: i.name, price: Number(i.price) || 0, cat: c.name }); }); });
    var dead = allItems.filter(function (i) { return !sold[i.id]; });
    if (allItems.length && dead.length) {
      out.push({
        kind: 'warn',
        title: 'أصناف على المنيو ومحدش طلبها',
        value: dead.length + ' من ' + allItems.length,
        why: 'الأصناف دي موجودة في المنيو ومبيعتهاش ولا مرة: ' + dead.slice(0, 5).map(function (i) { return i.name; }).join('، ') + (dead.length > 5 ? ' وغيرها' : '') + '.',
        action: 'شيل اللي مش هتعمله تاني، وخلّي اللي عايز تبيعه في أول القسم أو حطله صورة وعرض.'
      });
    }

    // 2) بيتباع بس مش بيكسب (أقل دخل)
    var revenue = allItems.map(function (i) {
      return { name: i.name, qty: sold[i.id] || 0, total: (sold[i.id] || 0) * i.price };
    }).filter(function (x) { return x.qty > 0; }).sort(function (a, b) { return a.total - b.total; });
    if (revenue.length > 3) {
      var low = revenue.slice(0, 3);
      out.push({
        kind: 'info',
        title: 'أصناف بتتباع بس دخلها أقل حاجة',
        value: low.map(function (x) { return x.name; }).join('، '),
        why: 'أقل ٣ أصناف في الدخل: ' + low.map(function (x) { return x.name + ' (' + x.qty + ' طلب · ' + U.n(x.total) + ' ج)'; }).join(' · ') + '.',
        action: 'ارفع سعر واحد منهم شوية أو اعمله كومبو مع صنف بيتباع كتير.'
      });
    }

    // 3) أحسن وأهدأ ساعة ويوم
    var byHour = {}, byDay = {};
    orders.forEach(function (o) {
      var h = hourOf(o.createdAt);
      byHour[h] = (byHour[h] || 0) + 1;
      var d = new Date(o.createdAt).getDay();
      byDay[d] = (byDay[d] || 0) + 1;
    });
    var hours = Object.keys(byHour).map(Number);
    if (hours.length > 1) {
      var bestH = hours.sort(function (a, b) { return byHour[b] - byHour[a]; })[0];
      var worstH = hours.sort(function (a, b) { return byHour[a] - byHour[b]; })[0];
      out.push({
        kind: 'info',
        title: 'أكتر ساعة زحمة وأهدأ ساعة',
        value: U.hm(new Date().setHours(bestH, 0, 0, 0)) + ' · ' + U.hm(new Date().setHours(worstH, 0, 0, 0)),
        why: 'أكتر طلبات بتيجي الساعة ' + U.hm(new Date().setHours(bestH, 0, 0, 0)) + ' (' + byHour[bestH] + ' طلب)، وأهدأ ساعة ' + U.hm(new Date().setHours(worstH, 0, 0, 0)) + ' (' + byHour[worstH] + ' طلب).',
        action: 'في الساعة الهادية اعمل عرض صغير أو ابعته لعملائك القدام على واتساب.'
      });
    }
    var days = Object.keys(byDay).map(Number);
    if (days.length > 2) {
      var bestD = days.sort(function (a, b) { return byDay[b] - byDay[a]; })[0];
      out.push({
        kind: 'info',
        title: 'أقوى يوم في الأسبوع',
        value: DAYS[bestD],
        why: DAYS[bestD] + ' هو أكتر يوم فيه طلبات (' + byDay[bestD] + ' طلب).',
        action: 'خلّي العروض والموظفين الكتير في اليوم ده، ووفّر في الأيام الهادية.'
      });
    }

    // 4) طلبات ضاعت
    if (canceled.length) {
      out.push({
        kind: 'bad',
        title: 'طلبات اتلغت',
        value: canceled.length + ' طلب',
        why: 'فيه ' + canceled.length + ' طلب ملغي من إجمالي ' + (orders.length + canceled.length) + ' (' + Math.round(canceled.length * 100 / (orders.length + canceled.length)) + '%).',
        action: 'راجع سبب الإلغاء: لو الوقت طويل، قلّل مدة التحضير أو اقفل استقبال الطلبات وقت الزحمة بدل ما تلغي.'
      });
    }

    // 5) مخزون قرب يخلص وأصناف خلصت
    var low = inventory.filter(function (i) { return Number(i.qty) <= Number(i.lowAt || 0); });
    if (low.length) {
      out.push({
        kind: 'warn',
        title: 'مخزون قرب يخلص',
        value: low.length + ' صنف',
        why: low.slice(0, 4).map(function (i) { return i.name + ' (' + U.n(i.qty) + ' ' + (i.unit || '') + ')'; }).join(' · '),
        action: 'اطلب الكميات دي قبل يوم الزحمة.'
      });
    }
    var outOfStock = allItems.filter(function (i) {
      var src = null;
      menu.forEach(function (c) { (c.items || []).forEach(function (x) { if (x.id === i.id) src = x; }); });
      return src && src.available === false;
    });
    if (outOfStock.length) {
      out.push({
        kind: 'warn',
        title: 'أصناف على المنيو وخلصانة',
        value: outOfStock.length + ' صنف',
        why: outOfStock.slice(0, 4).map(function (i) { return i.name; }).join('، ') + ' معلّمين «خلص» ومازالوا في المنيو.',
        action: 'شيلهم من المنيو لحد ما ترجّعهم، عشان العميل ما يتفاجئش.'
      });
    }

    // 6) متوسط الفاتورة أسبوع بأسبوع
    var now = Date.now(), wk = 7 * 24 * 3600 * 1000;
    function avgIn(from, to) {
      var list = orders.filter(function (o) { return o.createdAt >= from && o.createdAt < to; });
      if (!list.length) return null;
      return { n: list.length, avg: list.reduce(function (a, o) { return a + (Number(o.total) || 0); }, 0) / list.length };
    }
    var thisW = avgIn(now - wk, now + 1), lastW = avgIn(now - 2 * wk, now - wk);
    if (thisW && lastW) {
      var diff = thisW.avg - lastW.avg;
      out.push({
        kind: diff >= 0 ? 'ok' : 'warn',
        title: 'متوسط الفاتورة',
        value: U.n(Math.round(thisW.avg)) + ' ج',
        why: 'الأسبوع ده ' + U.n(Math.round(thisW.avg)) + ' ج على ' + thisW.n + ' طلب، والأسبوع اللي فات ' + U.n(Math.round(lastW.avg)) + ' ج (' + (diff >= 0 ? 'زيادة ' : 'نقص ') + U.n(Math.abs(Math.round(diff))) + ' ج).',
        action: diff >= 0 ? 'كمّل على نفس الطريقة: ضيف صنف إضافي أو مشروب مع كل طلب.' : 'اقترح إضافة صغيرة (مشروب/حلو) مع الطلب عشان ترفع الفاتورة.'
      });
    }

    // 7) عملاء طلبوا مرة ومارجعوش
    var byCustomer = {};
    orders.forEach(function (o) {
      var k = o.customerId || o.phone;
      if (!k) return;
      byCustomer[k] = (byCustomer[k] || 0) + 1;
    });
    var once = Object.keys(byCustomer).filter(function (k) { return byCustomer[k] === 1; }).length;
    var total = Object.keys(byCustomer).length;
    if (total >= 3) {
      out.push({
        kind: 'info',
        title: 'عملاء طلبوا مرة وبس',
        value: once + ' من ' + total,
        why: 'من ' + total + ' عميل، ' + once + ' طلبوا مرة واحدة ومارجعوش.',
        action: 'ابعتلهم عرض رجوع بسيط على واتساب بعد أسبوع من طلبهم.'
      });
    }

    // 8) حجوزات
    var bookings = ctx.bookings || [];
    if (bookings.length) {
      out.push({
        kind: 'info',
        title: 'حجوزات الأسبوع',
        value: bookings.length + ' حجز',
        why: 'عندك ' + bookings.length + ' حجز مسجل.',
        action: 'خلّي الترابيزات الكبيرة محجوزة قبل وقت الزحمة، وسيب الصغيرة للطلبات السريعة.'
      });
    }

    return out;
  }

  // ملخص نصي للأرقام، بيتبعت للمساعد اللي على السيرفر
  function summary(insights, ctx) {
    var lines = [];
    (ctx.orders || []).length && lines.push('عدد الطلبات: ' + (ctx.orders || []).filter(function (o) { return o.status !== 'canceled'; }).length);
    (insights || []).forEach(function (x) {
      if (x.kind === 'empty') return;
      lines.push('- ' + x.title + ': ' + x.value + '. ' + x.why);
    });
    return lines.join('\n').slice(0, 8000);
  }

  return { build: build, summary: summary, MIN_ORDERS: MIN_ORDERS };
})();
