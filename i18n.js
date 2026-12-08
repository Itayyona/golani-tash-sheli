/* הת"ש שלי – שפות (עברית / English / Français / Русский)
   עברית היא ברירת המחדל: בעברית הקובץ הזה לא נוגע בכלום.
   בשפה אחרת: מחליפים כל טקסט בעברית שמופיע במסך בתרגום מהמילון (i18n/<lang>.js).
   טקסט שאין לו תרגום (למשל תוכן חדש שנוסף ל-data.json) נשאר בעברית – לא נשבר כלום.
   השפה נשמרת בטלפון בלבד (localStorage, מפתח tash-lang) ולא נשלחת לענן. */
(function(){
  var LANGS = {
    he: { dir: 'rtl', name: 'עברית', tts: 'he-IL' },
    en: { dir: 'ltr', name: 'English', tts: 'en-US' },
    fr: { dir: 'ltr', name: 'Français', tts: 'fr-FR' },
    ru: { dir: 'ltr', name: 'Русский', tts: 'ru-RU' }
  };
  var ORDER = ['he', 'en', 'fr', 'ru'];
  var VER = '54d3b3f582';
  var lang = 'he';
  try { var s = JSON.parse(localStorage.getItem('tash-lang')); if (LANGS[s]) lang = s; } catch (e) {}
  try { var m = /[?&]lang=(he|en|fr|ru)\b/.exec(location.search); if (m) { lang = m[1]; try { localStorage.setItem('tash-lang', JSON.stringify(lang)); } catch (e) {} } } catch (e) {}

  var root = document.documentElement;
  var HEB = /[֐-׿]/;
  var NUM = /\d+(?:[.,:\/]\d+)*/g;
  var dict = null, missing = {}, cache = {};

  function key(s) {
    var nums = [], i = 0;
    var k = String(s).replace(/\s+/g, ' ').trim().replace(NUM, function (x) { nums.push(x); return '{' + (i++) + '}'; });
    return { k: k, nums: nums };
  }
  function lookup(s) {
    if (!dict || !s || !HEB.test(s)) return null;
    if (Object.prototype.hasOwnProperty.call(cache, s)) return cache[s];
    var o = key(s), v = Object.prototype.hasOwnProperty.call(dict, o.k) ? dict[o.k] : null;
    if (v == null) {
      var k2 = o.k.replace(/[״“”]/g, '"').replace(/[׳‘’]/g, "'");
      if (k2 !== o.k && Object.prototype.hasOwnProperty.call(dict, k2)) v = dict[k2];
    }
    if (v == null) v = compose(o.k);
    if (v == null) { missing[o.k] = 1; cache[s] = null; return null; }
    v = String(v).replace(/\{(\d+)\}/g, function (x, n) { return o.nums[+n] != null ? o.nums[+n] : ''; });
    var lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0];
    return (cache[s] = lead + v + trail);
  }
  /* צירופים קבועים: "לבקשה: X", "שמירה במועדפים: X", "למימוש: X (אתר חיצוני, נדרשת הזדהות)" וכו' */
  var PREFIXES = ['לבקשה:', 'שמירה במועדפים:', 'למימוש:', 'קשור ל:', 'הסרה מהמועדפים:', 'ממלא/ת:', 'להגשה דרך'];
  var TAILS = [' (אתר חיצוני, נדרשת הזדהות)', ' (אתר חיצוני)'];
  var HEB = /[\u0590-\u05FF]/;
  function dget(k) { return Object.prototype.hasOwnProperty.call(dict, k) ? dict[k] : null; }
  function part(k) { if (!HEB.test(k)) return k; var v = dget(k); return v != null ? v : compose(k, 1); }
  function compose(k, depth) {
    if ((depth || 0) > 3) return null;
    if (k.indexOf(' · ') > 0) {
      var ps = k.split(' · '), out = [];
      for (var j = 0; j < ps.length; j++) { var x = ps[j] ? part(ps[j]) : ''; if (x == null) return null; out.push(x); }
      return out.join(' · ');
    }
    for (var t = 0; t < TAILS.length; t++) {
      var tl = TAILS[t];
      if (k.length > tl.length && k.slice(-tl.length) === tl) {
        var body = part(k.slice(0, -tl.length)), tv = dget(tl.trim());
        return (body == null || tv == null) ? null : body + ' ' + tv;
      }
    }
    for (var i = 0; i < PREFIXES.length; i++) {
      var p = PREFIXES[i];
      if (k.indexOf(p + ' ') !== 0) continue;
      var pre = dget(p), mid = part(k.slice(p.length + 1));
      return (pre == null || mid == null) ? null : pre + ' ' + mid;
    }
    return null;
  }
  /* תרגום מחרוזת שלמה (לחיפוש, הקראה, העתקה). מחזיר את המקור אם אין תרגום. */
  function T(s) {
    if (lang === 'he' || s == null) return s;
    s = String(s);
    var v = lookup(s); if (v != null) return v;
    if (s.indexOf('**') > -1) {
      v = lookup(s.replace(/\*\*/g, '')); if (v != null) return v;
      return s.split('**').map(function (p) { var x = lookup(p); return x != null ? x : p; }).join('**');
    }
    if (/\n/.test(s)) return s.split('\n').map(function (p) { var x = lookup(p); return x != null ? x : p; }).join('\n');
    return s;
  }

  /* ---------- החלפת טקסט במסך ---------- */
  var orig = typeof WeakMap === 'function' ? new WeakMap() : null;
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, TEMPLATE: 1 };
  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.tagName] || e.getAttribute('translate') === 'no' || (e.classList && e.classList.contains('notranslate'))) return true;
      if (e === document.body) break;
    }
    return false;
  }
  function doText(n) {
    var d = n.data; if (!d || !HEB.test(d)) return;
    var p = n.parentNode; if (!p || skipEl(p)) return;
    var v = lookup(d); if (v == null || v === d) return;
    if (orig) orig.set(n, { o: d, t: v });
    n.data = v;
  }
  function doAttrs(el) {
    if (skipEl(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], val = el.getAttribute(a);
      if (!val || !HEB.test(val)) continue;
      var v = lookup(val); if (v == null || v === val) continue;
      el.setAttribute(a, v);
    }
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && HEB.test(el.value || '')) { var w = lookup(el.value); if (w != null) el.value = w; }
  }
  function walk(rootNode) {
    if (!rootNode) return;
    if (rootNode.nodeType === 3) { doText(rootNode); return; }
    if (rootNode.nodeType !== 1 && rootNode.nodeType !== 9 && rootNode.nodeType !== 11) return;
    if (rootNode.nodeType === 1) { if (SKIP[rootNode.tagName]) return; doAttrs(rootNode); }
    var tw = document.createTreeWalker(rootNode, 5 /* SHOW_ELEMENT|SHOW_TEXT */, null, false), n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  /* הטקסט המקורי (בעברית) של אלמנט – כדי שהלוגיקה באפליקציה תמשיך לעבוד גם כשהמסך מתורגם */
  function origText(el) {
    if (!el) return '';
    if (lang === 'he' || !orig) return el.textContent || '';
    if (el.nodeType === 3) { var r = orig.get(el); return r && r.t === el.data ? r.o : el.data; }
    var out = '', tw = document.createTreeWalker(el, 4 /* SHOW_TEXT */, null, false), n;
    while ((n = tw.nextNode())) { var x = orig.get(n); out += (x && x.t === n.data) ? x.o : n.data; }
    return out;
  }

  window.__tashLang = lang;
  window.__tashLangs = LANGS;
  window.__tashT = T;
  window.__tashOrig = origText;
  window.__tashTTSLang = LANGS[lang].tts;
  window.__tashI18nMissing = function () { return Object.keys(missing); };
  window.__tashSetLang = function (l) {
    if (!LANGS[l]) return;
    var saved = false;
    try { localStorage.setItem('tash-lang', JSON.stringify(l)); saved = JSON.parse(localStorage.getItem('tash-lang')) === l; } catch (e) {}
    if (l === lang) return;
    try {
      var base = location.href.split('#')[0].replace(/([?&])lang=[a-z]+&?/, '$1').replace(/[?&]$/, ''), hash = location.hash || '';
      /* אם אי אפשר לשמור בטלפון (מצב פרטי/חסום) – השפה עוברת בכתובת */
      if (!saved) { location.replace(base + (base.indexOf('?') > -1 ? '&' : '?') + 'lang=' + l + hash); return; }
      if (base + hash !== location.href) { location.replace(base + hash); return; }
    } catch (e) {}
    location.reload();
  };

  /* ---------- בורר השפה (מוצב ע"י app – ראו buildPicker) ---------- */
  window.__tashLangPicker = function (cls) {
    return '<div class="lang-pick notranslate ' + (cls || '') + '" role="group" aria-label="Language" translate="no" lang="">' + ORDER.map(function (l) {
      return '<button type="button" data-lang="' + l + '" lang="' + l + '" aria-pressed="' + (l === lang) + '">' + LANGS[l].name + '</button>';
    }).join('') + '</div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-lang]');
    if (!b) return;
    e.preventDefault();
    window.__tashSetLang(b.getAttribute('data-lang'));
  });

  function markPickers() { try { document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markPickers); else markPickers();

  if (lang === 'he') return;

  /* ---------- שפה אחרת ---------- */
  root.setAttribute('lang', lang);
  root.setAttribute('dir', LANGS[lang].dir);
  root.classList.add('i18n-wait', 'lang-' + lang);
  var released = false;
  function release() { if (released) return; released = true; root.classList.remove('i18n-wait'); }
  setTimeout(release, 3500); // בכל מקרה לא משאירים מסך ריק

  function start() {
    var titleT = lookup(document.title); if (titleT) document.title = titleT;
    if (document.body) walk(document.body);
    release();
    try {
      new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          var r = recs[i];
          if (r.type === 'characterData') doText(r.target);
          else if (r.type === 'attributes') { if (r.target.nodeType === 1) doAttrs(r.target); }
          else for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
        }
      }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    } catch (e) {}
  }
  function onDict() {
    dict = window['__tashDict_' + lang] || null;
    if (!dict) { release(); return; }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  }
  var sc = document.createElement('script');
  sc.src = 'i18n/' + lang + '.js?v=' + VER;
  sc.onload = onDict;
  sc.onerror = function () { release(); };
  (document.head || root).appendChild(sc);
})();
