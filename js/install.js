/* ==========================================================================
   لمّة — احفظ التطبيق على الشاشة الرئيسية
   بيظهر مرة واحدة بعد التسجيل، وبيفضل محترم: لو اترفض مش بيرجع تاني.
   ========================================================================== */
window.INSTALL = (function () {
  'use strict';
  var KEY = 'lamma.install.dismissed';
  var deferred = null;
  var shown = false;

  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
             window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function dismissed() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function dismiss() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }

  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  // تسجيل الـservice worker: بيخلي المتصفح يعتبر التطبيق قابل للتثبيت
  function register() {
    if (!('serviceWorker' in navigator)) return;
    // التسجيل على تطبيق العملاء بس (sw.js موجود في جذر الموقع)
    if (window.U && U.entry && U.entry() !== 'customer') return;
    try {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    } catch (e) {}
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
  });

  function offerOnce() {
    if (shown || dismissed() || standalone()) return;
    shown = true;
    setTimeout(function () { offer(); }, 2500);
  }

  function offer() {
    if (dismissed() || standalone()) return;
    var ios = isIOS();
    var canPrompt = !!deferred;
    var html =
      '<h3 style="margin:0 0 6px;font-size:17px">احفظ لمّة على شاشتك الرئيسية</h3>' +
      '<p class="small muted" style="margin:0 0 14px">' +
        (canPrompt
          ? 'كده تفتح لمّة بضغطة واحدة، زي أي تطبيق على موبايلك.'
          : ios
            ? 'من سفاري: اضغط زرار المشاركة (المربع اللي فيه سهم لفوق)، وبعدين «إضافة إلى الشاشة الرئيسية».'
            : 'من قائمة المتصفح: اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».') +
      '</p>' +
      (canPrompt ? '<button class="btn btn-brand btn-block" data-act="instGo">احفظ التطبيق</button>' : '') +
      '<button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="instNo">مش دلوقتي</button>';
    U.modal(html, { after: function () {
      U.on(U.$('[data-act="instGo"]') || document.createElement('i'), 'click', function () {
        if (!deferred) return;
        var p = deferred;
        deferred = null;
        U.closeModal();
        p.prompt();
        p.userChoice.then(function (r) { if (r && r.outcome === 'accepted') dismiss(); }).catch(function () {});
      });
      U.on(U.$('[data-act="instNo"]'), 'click', function () { dismiss(); U.closeModal(); });
    } });
  }

  register();

  return { offerOnce: offerOnce, offer: offer, canInstall: function () { return !!deferred; }, isStandalone: standalone };
})();
