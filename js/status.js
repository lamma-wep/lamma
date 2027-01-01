/* ==========================================================================
   لمّة — شريط الحالة: الاتصال بالسيرفر + آخر مزامنة + النسخة الاحتياطية
   --------------------------------------------------------------------------
   بيظهر في كل الشاشات ما عدا شاشة الدخول، وبيعرض بصراحة لو النت قطع.
   ========================================================================== */
window.STATUS = (function () {
  'use strict';

  var el = null;
  var timer = null;

  function fmtTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
  }
  function fmtAgo(ts) {
    if (!ts) return 'لسه';
    var m = Math.round((Date.now() - ts) / 60000);
    if (m < 1) return 'دلوقتي';
    if (m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.round(m / 60);
    if (h < 24) return 'من ' + h + ' ساعة';
    return 'من ' + Math.round(h / 24) + ' يوم';
  }
  function sizeTxt(b) {
    if (!b) return '';
    if (b > 1048576) return (Math.round(b / 1048576 * 10) / 10) + ' ميجا';
    return Math.round(b / 1024) + ' كيلو';
  }

  function ensure() {
    if (el && document.body.contains(el)) return el;
    el = document.createElement('div');
    el.id = 'syncBar';
    el.className = 'syncbar';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-sb]')) return;
      openPanel();
    });
    return el;
  }

  function paint() {
    if (!window.DB || DB.mode !== 'cloud') { if (el) el.style.display = 'none'; return; }
    var s = SYNC.status;
    var local = LOCAL.info();
    var online = s.online && !s.error;
    var bits = [];
    bits.push('<span class="dot ' + (online ? 'ok' : 'bad') + '"></span>');
    bits.push('<b>' + (s.syncing ? 'بيزامن…' : online ? 'متصل' : 'مش متصل') + '</b>');
    bits.push('<span class="sb-sep">·</span>');
    bits.push('آخر مزامنة ' + (s.lastSync ? fmtAgo(s.lastSync) : '—'));
    if (s.pending) { bits.push('<span class="sb-sep">·</span>'); bits.push('<span class="sb-pending">' + s.pending + ' تغيير مستني</span>'); }
    if (local && local.lastBackupAt) { bits.push('<span class="sb-sep">·</span>'); bits.push('نسخة ' + fmtAgo(local.lastBackupAt)); }
    var bar = ensure();
    bar.style.display = '';
    bar.innerHTML = bits.join(' ');
    bar.setAttribute('title', online ? 'متصل بسوبابيز' : (s.error || 'مش متصل'));
  }

  function openPanel() {
    var s = SYNC.status;
    var local = LOCAL.info();
    var rows = local ? (LOCAL.backups() || []) : [];
    var html =
      '<h3 style="margin:0 0 4px;font-size:17px">حالة البرنامج والنسخ الاحتياطي</h3>' +
      '<p class="small muted" style="margin:0 0 14px">البيانات محفوظة على الجهاز، والمزامنة مع السيرفر بتشتغل في الخلفية.</p>' +
      '<div class="card card-pad" style="margin-bottom:12px">' +
        '<div class="row-between"><span class="small">الاتصال بالسيرفر</span><b class="small">' + (s.online && !s.error ? 'متصل' : 'مش متصل') + '</b></div>' +
        '<div class="row-between" style="margin-top:6px"><span class="small">آخر مزامنة ناجحة</span><b class="small">' + (s.lastSync ? fmtTime(s.lastSync) + ' (' + fmtAgo(s.lastSync) + ')' : '—') + '</b></div>' +
        '<div class="row-between" style="margin-top:6px"><span class="small">تغييرات مستنية تتبعت</span><b class="small">' + (s.pending || 0) + '</b></div>' +
        (s.error ? '<div class="note" style="margin-top:10px;border-color:var(--bad)">' + U.esc(s.error) + '</div>' : '') +
        '<button class="btn btn-ghost btn-block" style="margin-top:10px" data-act="sbRetry">جرّب المزامنة دلوقتي</button>' +
      '</div>' +
      '<div class="card card-pad">' +
        '<div class="row-between"><b class="small">النسخة الاحتياطية على الجهاز</b><span class="tiny muted">' + (local ? 'شغالة' : 'في نسخة الويندوز بس') + '</span></div>' +
        (local
          ? '<div class="tiny muted" style="margin:8px 0">' + U.esc(local.dataPath || '') + '</div>' +
            '<div class="row-between"><span class="small">آخر نسخة</span><b class="small">' + (local.lastBackupAt ? fmtTime(local.lastBackupAt) + ' (' + fmtAgo(local.lastBackupAt) + ')' : '—') + '</b></div>' +
            '<div class="row" style="gap:8px;margin-top:10px">' +
              '<button class="btn btn-ghost grow" data-act="sbBackup">اعمل نسخة دلوقتي</button>' +
              '<button class="btn btn-ghost grow" data-act="sbFolder">افتح الفولدر</button>' +
            '</div>' +
            (rows.length
              ? '<div style="margin-top:14px"><div class="small" style="margin-bottom:6px">النسخ المتاحة</div>' +
                rows.map(function (b) {
                  return '<div class="row-between" style="padding:8px 0;border-top:1px solid var(--line)">' +
                    '<div><div class="small">' + U.esc(b.name) + '</div><div class="tiny muted">' + fmtTime(b.at) + ' · ' + sizeTxt(b.size) + '</div></div>' +
                    '<button class="btn btn-ghost" data-act="sbRestore" data-name="' + U.esc(b.name) + '">استرجاع</button>' +
                    '</div>';
                }).join('') + '</div>'
              : '<div class="tiny muted" style="margin-top:10px">لسه مفيش نسخ محفوظة.</div>')
          : '<p class="small muted" style="margin:8px 0 0">النسخ التلقائي بيتفعّل لما تشغل البرنامج كبرنامج ويندوز. في المتصفح البيانات محفوظة في المتصفح نفسه.</p>') +
      '</div>';
    U.modal(html, {
      after: function () {
        var box = U.$('#modal');
        U.delegate(box, 'click', function (target) {
          var act = target.getAttribute('data-act');
          if (act === 'sbRetry') {
            SYNC.tick().then(function () { U.toast('اتزامن', 'good'); U.closeModal(); }).catch(function (e) { U.toast(e.message, 'bad'); });
          }
          if (act === 'sbBackup') {
            LOCAL.backupNow();
            U.toast('اتعملت نسخة', 'good');
            U.closeModal();
          }
          if (act === 'sbFolder' && LOCAL.bridge() && LOCAL.bridge().openFolder) LOCAL.bridge().openFolder();
          if (act === 'sbRestore') {
            var name = target.getAttribute('data-name');
            U.confirm('استرجاع النسخة ' + name + '؟ البيانات الحالية هتتبدل بالنسخة دي.', 'استرجاع', function () {
              try {
                var r = LOCAL.restore(name);
                U.toast(r && r.ok === false ? 'الاسترجاع فشل' : 'تم الاسترجاع', r && r.ok === false ? 'bad' : 'good');
                setTimeout(function () { location.reload(); }, 700);
              } catch (e) { U.toast('الاسترجاع فشل', 'bad'); }
            }, true);
          }
        });
      }
    });
  }

  function mount() {
    if (!window.DB || DB.mode !== 'cloud') return;
    paint();
    SYNC.onStatus(function () { paint(); });
    LOCAL.onSave(function () { paint(); });
    if (!timer) timer = setInterval(paint, 30000);
  }

  return { mount: mount, paint: paint, panel: openPanel };
})();
