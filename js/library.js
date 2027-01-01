/* ==========================================================================
   لمّة — مكتبة الصور الجاهزة
   صور الأصناف وأغلفة المطاعم كلها من هنا (ملفات ثابتة على الموقع، مفيش تخزين
   في قاعدة البيانات). كل صنف ليه صورة افتراضية حسب نوعه، ولو المطعم رفع صورته
   بنفسه بتبقى هي الأولى.
   ========================================================================== */
window.IMG_LIB = (function () {
  'use strict';

  // المجموعات: كل مجموعة ليها صورة افتراضية ومجموعة صور
  var GROUPS = [
    { k: 'koshary', t: 'كشري وأرز ومكرونة', items: [
      { s: 'koshary', t: 'كشري', w: ['كشري', 'كشاري', 'koshary', 'koshari'] },
      { s: 'rice', t: 'أرز', w: ['أرز', 'رز', 'rice'] },
      { s: 'pasta-bechamel', t: 'مكرونة بشاميل', w: ['بشاميل', 'مكرونة', 'bechamel', 'macaroni'] },
      { s: 'pasta-red', t: 'مكرونة بالصلصة', w: ['مكرونة', 'صلصة', 'pasta', 'penne'] }
    ]},
    { k: 'grills', t: 'مشويات وكفتة', items: [
      { s: 'kebab', t: 'كباب', w: ['كباب', 'kebab'] },
      { s: 'kofta', t: 'كفتة', w: ['كفتة', 'kofta'] },
      { s: 'shish-tawook', t: 'شيش طاووق', w: ['شيش', 'طاووق', 'tawook', 'shish'] },
      { s: 'grilled-chicken', t: 'فراخ مشوية', w: ['فراخ', 'دجاج', 'chicken'] }
    ]},
    { k: 'fish', t: 'أسماك', items: [
      { s: 'grilled-fish', t: 'سمك مشوي', w: ['سمك', 'fish', 'grilled'] },
      { s: 'fried-fish', t: 'سمك مقلي', w: ['سمك مقلي', 'fried fish'] }
    ]},
    { k: 'sandwiches', t: 'ساندوتشات وشاورما', items: [
      { s: 'shawarma-chicken', t: 'شاورما فراخ', w: ['شاورما', 'shawarma', 'chicken'] },
      { s: 'shawarma-beef', t: 'شاورما لحمة', w: ['شاورما لحمة', 'beef shawarma'] },
      { s: 'hawawshi', t: 'حواوشي', w: ['حواوشي', 'hawawshi'] },
      { s: 'chicken-sandwich', t: 'ساندوتش فراخ', w: ['ساندوتش', 'sandwich'] }
    ]},
    { k: 'breakfast', t: 'فطار وطعمية', items: [
      { s: 'falafel', t: 'طعمية', w: ['طعمية', 'فلافل', 'falafel'] },
      { s: 'ful', t: 'فول', w: ['فول', 'ful', 'beans'] }
    ]},
    { k: 'pizza', t: 'بيتزا', items: [
      { s: 'pizza-margherita', t: 'بيتزا مارجريتا', w: ['بيتزا', 'pizza', 'margherita'] },
      { s: 'pizza-chicken', t: 'بيتزا فراخ', w: ['بيتزا فراخ', 'chicken pizza'] }
    ]},
    { k: 'stews', t: 'طواجن وملوخية', items: [
      { s: 'molokhia', t: 'ملوخية', w: ['ملوخية', 'molokhia'] },
      { s: 'stew', t: 'طاجن', w: ['طاجن', 'stew'] }
    ]},
    { k: 'sides', t: 'سلطات ومقبلات', items: [
      { s: 'salad', t: 'سلطة', w: ['سلطة', 'salad'] },
      { s: 'tahini', t: 'طحينة', w: ['طحينة', 'tahini'] }
    ]},
    { k: 'desserts', t: 'حلويات', items: [
      { s: 'kunafa', t: 'كنافة', w: ['كنافة', 'kunafa', 'knafeh'] },
      { s: 'basbousa', t: 'بسبوسة', w: ['بسبوسة', 'basbousa'] },
      { s: 'rice-pudding', t: 'أرز بلبن', w: ['أرز بلبن', 'rice pudding'] },
      { s: 'cheesecake', t: 'تشيز كيك', w: ['تشيز', 'cheesecake'] },
      { s: 'carrot-cake', t: 'كيك جزر', w: ['كيك', 'cake', 'carrot'] }
    ]},
    { k: 'hot', t: 'مشروبات سخنة', items: [
      { s: 'tea', t: 'شاي', w: ['شاي', 'tea'] },
      { s: 'turkish-coffee', t: 'قهوة تركي', w: ['قهوة', 'تركي', 'coffee'] },
      { s: 'espresso', t: 'إسبريسو', w: ['إسبريسو', 'espresso'] },
      { s: 'latte', t: 'لاتيه', w: ['لاتيه', 'latte'] }
    ]},
    { k: 'cold', t: 'مشروبات باردة وعصير', items: [
      { s: 'juice-lemon', t: 'ليمون', w: ['ليمون', 'lemon'] },
      { s: 'juice-mango', t: 'عصير مانجو', w: ['مانجو', 'mango', 'juice'] },
      { s: 'juice-orange', t: 'عصير برتقان', w: ['برتقان', 'orange'] },
      { s: 'karkade', t: 'كركديه', w: ['كركديه', 'hibiscus'] }
    ]},
    { k: 'soft', t: 'مياه ومشروبات غازية', items: [
      { s: 'soft-drink', t: 'مشروب غازي', w: ['كولا', 'غازي', 'cola', 'soda'] },
      { s: 'water', t: 'مياه', w: ['مياه', 'ميه', 'water'] }
    ]}
  ];

  // أغلفة المطاعم حسب نوعه
  var KIND_COVER = {
    'كشري': 'koshary', 'مشويات': 'kebab', 'كافيه': 'turkish-coffee', 'قهوة': 'espresso',
    'حلويات': 'kunafa', 'سمك': 'grilled-fish', 'بيتزا': 'pizza-margherita',
    'فراخ': 'grilled-chicken', 'ساندوتش': 'shawarma-chicken', 'فطار': 'falafel',
    'مشروبات': 'juice-mango', 'عصائر': 'juice-orange'
  };

  function path(slug) { return 'assets/lib/' + slug + '.jpg'; }
  function all() {
    var out = [];
    GROUPS.forEach(function (g) { g.items.forEach(function (i) { out.push({ slug: i.s, label: i.t, group: g.k, groupLabel: g.t, words: i.w }); }); });
    return out;
  }
  function find(slug) {
    return all().filter(function (x) { return x.slug === slug; })[0] || null;
  }
  // أقرب صورة لاسم الصنف أو نوع المطعم
  function guess(text, fallback) {
    var q = String(text || '').toLowerCase();
    var hit = null;
    all().some(function (x) {
      var words = (x.words || []).concat([x.label]);
      if (words.some(function (w) { return w && q.indexOf(String(w).toLowerCase()) >= 0; })) { hit = x.slug; return true; }
      return false;
    });
    return hit || fallback || 'koshary';
  }
  function coverFor(kind) {
    var k = String(kind || '');
    var slug = null;
    Object.keys(KIND_COVER).some(function (word) { if (k.indexOf(word) >= 0) { slug = KIND_COVER[word]; return true; } return false; });
    return path(slug || guess(k, 'kebab'));
  }
  function search(term) {
    var q = String(term || '').trim().toLowerCase();
    if (!q) return all();
    return all().filter(function (x) {
      return (x.label + ' ' + x.groupLabel + ' ' + (x.words || []).join(' ')).toLowerCase().indexOf(q) >= 0;
    });
  }
  return { GROUPS: GROUPS, all: all, find: find, path: path, guess: guess, coverFor: coverFor, search: search };
})();
