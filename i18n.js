/* הת"ש שלי – שפות (עברית / English / Русский / Français).
   העברית היא המקור והגרסה המחייבת. התרגום נטען מקובץ נפרד לכל שפה (i18n/<lang>.json):
   - תוכן הבקשות מוחלף בנתונים לפני הציור (בקשה בלי תרגום נשארת בעברית ומסומנת).
   - טקסטים של הממשק מתורגמים במילון, גם כשהם נוצרים מחדש.
   בחירת השפה נשמרת במכשיר בלבד (tash-lang). לא נשלח שום מידע לשרת. */
(function(){
  'use strict';
  var LANGS = ['he','en','ru','fr'];
  var NAMES = {he:'עברית', en:'English', ru:'Русский', fr:'Français'};
  var L = 'he';
  try{
    var m = location.search.match(/[?&]lang=(he|en|ru|fr)(?:&|$)/);
    if(m){ L = m[1]; localStorage.setItem('tash-lang', L); }
    else { var s = localStorage.getItem('tash-lang'); if(LANGS.indexOf(s) > -1) L = s; }
  }catch(e){}
  window.__tashLang = L;
  var root = document.documentElement;
  if(L !== 'he'){ root.lang = L; root.dir = 'ltr'; root.classList.add('i18n', 'i18n-'+L); }

  var PACK = null;
  window.__tashI18nReady = (L === 'he') ? Promise.resolve() :
    fetch('i18n/'+L+'.json?v=30e9141e8b').then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ PACK = j; }).catch(function(){ PACK = null; });

  function setPath(obj, path, val){
    var ks = path.split('/'), o = obj;
    for(var i=0;i<ks.length-1;i++){ if(o == null) return; o = o[ks[i]]; }
    if(o != null && ks[ks.length-1] in o) o[ks[ks.length-1]] = val;
  }
  function choose(l){
    var saved = false;
    try{ localStorage.setItem('tash-lang', l); saved = localStorage.getItem('tash-lang') === l; }catch(e){}
    var q = location.search.replace(/([?&])lang=[a-z]+&?/,'$1').replace(/[?&]$/,'');
    /* אם אי אפשר לשמור בטלפון (מצב פרטי/חסום) – השפה עוברת בכתובת */
    if(!saved) q += (q ? '&' : '?') + 'lang=' + l;
    var target = location.pathname + q + location.hash;
    /* אותה כתובת (למשל כשיש #topic) – replace לא טוען מחדש, אז טוענים מחדש במפורש */
    if(target === location.pathname + location.search + location.hash) location.reload(); else location.replace(target);
  }

  /* ---------- בורר שפה (פינה ימנית עליונה, עם דגלים) ----------
     הדגלים הם ציורי SVG ב-styles.css (.lang-flag-xx), כי אימוג'י של דגלים לא מופיעים ב-Windows */
  function FLAG(l){ return '<i class="lang-flag lang-flag-'+l+'" aria-hidden="true"></i>'; }
  var pop = null, btnRef = null;
  function openPicker(anchor){
    if(pop){ closePicker(); return; }
    btnRef = anchor || document.getElementById('gLangBtn');
    pop = document.createElement('div');
    pop.className = 'lang-pop'; pop.setAttribute('data-i18n-skip',''); pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','Language / שפה');
    pop.innerHTML = '<ul>' + LANGS.map(function(l){
      return '<li><button type="button" data-lang="'+l+'" lang="'+l+'"'+(l===L?' aria-current="true"':'')+'>'+FLAG(l)+'<span>'+NAMES[l]+'</span>'+(l===L?'<span class="lang-ok" aria-hidden="true">✓</span>':'')+'</button></li>';
    }).join('') + '</ul>';
    document.body.appendChild(pop);
    if(btnRef && !btnRef.getClientRects().length) btnRef = null;
    if(!btnRef){ pop.classList.add('lang-sheet'); btnRef = document.getElementById('gMenuBtn'); }
    else { btnRef.setAttribute('aria-expanded','true');
      var r = btnRef.getBoundingClientRect();
      pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
      pop.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + 'px';
    }
    pop.addEventListener('click', function(e){ var b = e.target.closest('[data-lang]'); if(b){ if(b.dataset.lang === L) closePicker(); else choose(b.dataset.lang); } });
    var f = pop.querySelector('[aria-current]') || pop.querySelector('button'); if(f) f.focus();
    setTimeout(function(){ document.addEventListener('click', outside, true); }, 0);
  }
  function outside(e){ if(pop && !pop.contains(e.target) && !(btnRef && btnRef.id === 'gLangBtn' && btnRef.contains(e.target))) closePicker(); }
  function closePicker(){ if(!pop) return; pop.remove(); pop = null; document.removeEventListener('click', outside, true); if(btnRef){ if(btnRef.id === 'gLangBtn') btnRef.setAttribute('aria-expanded','false'); btnRef.focus(); } }
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && pop) closePicker(); });

  window.__tashI18n = {
    lang: L, names: NAMES, open: openPicker, set: choose, t: function(x){ return tr(x); },
    apply: function(data){
      if(L === 'he' || !data || !data.requests) return data;
      var req = (PACK && PACK.req) || {}, kw = (PACK && PACK.kw) || {}, intros = (PACK && PACK.intros) || {};
      data.requests.forEach(function(r){
        var t = req[r.id];
        if(t && t._short){ r._orig = JSON.parse(JSON.stringify(r)); r.title = t.title; r.summary = t.summary; r._short = L; r._shortNote = (PACK.meta && PACK.meta.shortNote) || ''; r._he = 1; }
        else if(t){ r._orig = JSON.parse(JSON.stringify(r)); Object.keys(t).forEach(function(p){ setPath(r, p, t[p]); }); r._tr = 1; }
        else r._he = 1;
        if(kw[r.id]) r.kw = (Array.isArray(r.kw) ? r.kw : []).concat(kw[r.id]);
      });
      var KP = data.knowPages || {};
      Object.keys(KP).forEach(function(id){ if(kw['know:'+id]) KP[id].kw = (KP[id].kw || []).concat(kw['know:'+id]); });
      if(data.errands && kw['know:errands']) data.errands.kw = (data.errands.kw || []).concat(kw['know:errands']);
      var fq = (PACK && PACK.faq) || {};
      (Array.isArray(data.faq) ? data.faq : []).forEach(function(f){ var t = f && fq[f.q]; if(t){ f.q = t.q; f.a = t.a; } });
      var ti = data.topicIntros || {};
      Object.keys(ti).forEach(function(k){ if(intros[k]) ti[k] = intros[k]; else if(ti[k]) ti[k]._he = 1; });
      return data;
    }
  };

  /* הודעות שנבנות בקוד (תזכורת, מחשבון, העתקת רשימה) – מקובץ השפה, עם העברית כגיבוי */
  var LOC = {en:'en-US', ru:'ru-RU', fr:'fr-FR'}[L];
  if(L !== 'he'){
    window.__tashLoc = LOC;
    window.__tashDate = function(d){ try{ return d.toLocaleDateString(LOC, {day:'numeric', month:'long', year:'numeric'}); }catch(e){ return d.toLocaleDateString(); } };
    window.__tashMsg = function(k, v, he){
      var t = (PACK && PACK.msg && PACK.msg[k]) || he;
      return String(t).replace(/\{(\w+)\}/g, function(_, n){ return v[n] != null ? v[n] : ''; });
    };
    window.__tashT = function(x){ var t = tr(x); return t == null ? x : t; };
  }

  /* ---------- תרגום הממשק ---------- */
  var HEB = /[֐-׿]/;
  var norm = function(s){ return String(s).replace(/\s+/g,' ').trim(); };
  var PAT = null;
  function tv(v){
    var u = PACK.ui || {};
    var t = (PACK.inner && PACK.inner[v]) || u[v] || tr(v);
    if(t != null) return t;
    if(v.indexOf(', ') > -1){ var ok = true, r = v.split(', ').map(function(x){ var y = (PACK.inner && PACK.inner[x]) || u[x] || tr(x); if(y == null){ ok = false; return x; } return y; }); if(ok) return r.join(', '); }
    return HEB.test(v) ? v : typo(v);
  }
  // a value that is already translated lost its non-breaking spaces in norm(): put them back
  function typo(v){
    v = v.replace(/(\d) ₪/g, '$1\u00a0₪');
    if(L === 'fr') v = v.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ :/g, '\u00a0:').replace(/ ([?!;])/g, '\u202f$1');
    return v;
  }
  function tr(text){
    if(!PACK) return null;
    var k = norm(text); if(!k || !HEB.test(k)) return null;
    var u = PACK.ui || {};
    if(u[k] != null) return u[k];
    if(k.indexOf(' · ') > -1){
      var more = PACK.inner && PACK.inner['ועוד'], tail = '';
      var kk = k.replace(/ ועוד$/, function(){ tail = ' ' + (more || u['ועוד'] || '…'); return ''; });
      return kk.split(' · ').map(function(x){ var t = u[x] != null ? u[x] : tr(x); return t == null ? x : t; }).join(' · ') + tail;
    }
    if(!PAT) PAT = (PACK.patterns || []).map(function(p){ return [new RegExp(p[0]), p[1]]; });
    for(var i=0;i<PAT.length;i++){
      var mm = k.match(PAT[i][0]);
      if(mm) return PAT[i][1].replace(/\{(\d)\}/g, function(x, n){ var v = mm[+n] || ''; return tv(v); });
    }
    if(k.indexOf(' – ') > -1){
      var parts = k.split(' – '), res = [];
      for(var j=0;j<parts.length;j++){ var pt = u[parts[j]] != null ? u[parts[j]] : null; if(pt == null) return null; res.push(pt); }
      return res.join(' – ');
    }
    return null;
  }
  function skip(el){
    if(!el) return true;
    var s = el.closest('script,style,textarea,[data-he],.lang-pop,[data-i18n-skip]');
    /* בכרטיס עם תרגום מקוצר מתרגמים רק את רכיבי הממשק הקבועים (סימון data-i18n-ok) */
    if(s && s.hasAttribute('data-short') && el.closest('[data-i18n-ok]')) return false;
    return s;
  }
  function doBlocks(scope){
    var B = PACK.blocks || {};
    var els = scope.querySelectorAll ? scope.querySelectorAll('*') : [];
    var list = [scope].concat(Array.prototype.slice.call(els));
    list.forEach(function(el){
      if(el.nodeType !== 1 || !el.children.length || skip(el)) return;
      var direct = false; el.childNodes.forEach(function(c){ if(c.nodeType === 3 && HEB.test(c.nodeValue)) direct = true; });
      if(!direct) return;
      var k = norm(el.textContent); if(B[k] != null) el.innerHTML = B[k];
    });
  }
  function doText(scope){
    var w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT), n, todo = [];
    while((n = w.nextNode())) if(HEB.test(n.nodeValue) && !skip(n.parentElement)) todo.push(n);
    var FL = {'→':'←','←':'→','‹':'›','›':'‹'}, w2 = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT), m2;
    while((m2 = w2.nextNode())){
      var v = m2.nodeValue.trim(), pe = m2.parentElement;
      if(FL[v] && pe && pe.getAttribute('aria-hidden') === 'true' && !pe.hasAttribute('data-fl')){ pe.setAttribute('data-fl',''); m2.nodeValue = m2.nodeValue.replace(v, FL[v]); }
    }
    todo.forEach(function(n){
      var t = tr(n.nodeValue); if(t == null) return;
      var lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = lead + t + trail;
    });
    var A = ['aria-label','placeholder','title','alt'];
    var els = scope.querySelectorAll ? scope.querySelectorAll('[aria-label],[placeholder],[title],[alt]') : [];
    Array.prototype.forEach.call(els, function(el){
      if(skip(el)) return;
      A.forEach(function(a){ var v = el.getAttribute(a); if(v && HEB.test(v)){ var t = tr(v); if(t != null) el.setAttribute(a, t); } });
    });
  }
  /* תוכן שעדיין לא תורגם (שאלות נפוצות, טיפים, מדריכים...) מוצג בעברית מימין לשמאל, עם הערה אחת לכל רשימה */
  var HE_BLOCKS = '.g-res > h4,.g-res > p:not(.g-why),.g-cond li,details.faq,article.g-tipc,article.kt-card,article.kt-center,li.g-rq,details.g-fcat > summary,details.g-ev > summary,.kt-grp > h3,dl.v2-faq';
  function heMark(scope){
    var els = scope.querySelectorAll ? scope.querySelectorAll(HE_BLOCKS) : [];
    Array.prototype.forEach.call(els, function(el){
      if(el.hasAttribute('data-he') || el.closest('[data-he]')) return;
      if(HEB.test(el.textContent)){ el.setAttribute('lang','he'); el.setAttribute('dir','rtl'); el.setAttribute('data-he','1'); }
    });
  }
  function heNotes(scope){
    var M = PACK.meta || {}, msg = (document.documentElement.getAttribute('data-track')==='keva' && M.kevaHebrew) || M.hebrewOnly; if(!msg) return;
    var els = scope.querySelectorAll ? scope.querySelectorAll('article.card[data-he]:not([data-short]),details.faq[data-he],article.g-tipc[data-he],article.kt-card[data-he],dl.v2-faq[data-he]') : [];
    Array.prototype.forEach.call(els, function(c){
      var par = c.parentNode; if(!par || par.querySelector(':scope > .he-only')) return;
      var first = par.querySelector(':scope > [data-he]') || c;
      var d = document.createElement('p'); d.className = 'he-only'; d.textContent = msg; par.insertBefore(d, first);
    });
  }
  /* שורה שמתפצלת לכותרת ופירוט: בעברית אין אותיות גדולות, בשפות האחרות הפירוט מתחיל באות גדולה */
  var UP = /^(\s*)([a-zà-ÿа-яё])/;
  function capNode(n){ if(n && n.nodeType === 3 && UP.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(UP, function(m, a, b){ return a + b.toUpperCase(); }); }
  function caps(scope){
    if(!scope.querySelectorAll) return;
    Array.prototype.forEach.call(scope.querySelectorAll('.crit .lead'), function(l){ if(!l.closest('[data-he]')) capNode(l.nextSibling); });
    Array.prototype.forEach.call(scope.querySelectorAll('.crit .sl'), function(e){
      if(e.closest('[data-he]')) return;
      var w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), n;
      while((n = w.nextNode())){ if(/\S/.test(n.nodeValue)){ capNode(n); break; } }
    });
    if(L === 'fr') Array.prototype.forEach.call(scope.querySelectorAll('.crit .sl-k'), function(b){
      var t = b.lastChild; if(t && t.nodeType === 3 && /[^\u00a0]:$/.test(t.nodeValue)) t.nodeValue = t.nodeValue.replace(/\s*:$/, '\u00a0:');
    });
  }
  function run(scope){
    if(!PACK) return;
    try{ doBlocks(scope); doText(scope); heMark(scope); heNotes(scope); caps(scope); if(HEB.test(document.title)){ var t = tr(document.title); if(t) document.title = t; } }catch(e){ console.warn('i18n', e); }
  }
  var queued = false;
  function schedule(){ if(queued) return; queued = true; requestAnimationFrame(function(){ queued = false; run(document.body); }); }

  function setupUI(){
    var top = document.querySelector('header .top');
    if(top && !document.getElementById('gLangBtn')){
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'gLangBtn'; b.className = 'lang-btn'; b.setAttribute('data-i18n-skip','');
      b.setAttribute('aria-haspopup','dialog'); b.setAttribute('aria-expanded','false');
      b.setAttribute('aria-label', 'Language / שפה: ' + NAMES[L]);
      b.innerHTML = FLAG(L) + '<span>' + L.toUpperCase() + '</span><svg class="lang-chev" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
      b.addEventListener('click', function(){ openPicker(b); });
      top.appendChild(b);
      /* במסך הפתיחה: כפתור השפה צמוד לכפתור הנגישות (באותו צד) */
      var place = function(){ var a = document.getElementById('a11yToggle'); if(a && a.offsetWidth) top.style.setProperty('--a11yw', a.offsetWidth + 'px'); };
      place(); window.addEventListener('resize', place);
      try{ var a0 = document.getElementById('a11yToggle'); if(a0 && window.ResizeObserver) new ResizeObserver(place).observe(a0); if(document.fonts && document.fonts.ready) document.fonts.ready.then(place); }catch(e){}
    }
    if(L !== 'he' && PACK && PACK.meta && !document.getElementById('i18nNote')){
      var main = document.getElementById('main');
      if(main){
        var d = document.createElement('div'); d.id = 'i18nNote'; d.className = 'i18n-note'; d.setAttribute('role','note'); d.setAttribute('data-i18n-skip','');
        d.innerHTML = '<span>'+PACK.meta.notice+'</span> <button type="button" lang="he">עברית</button>';
        d.querySelector('button').addEventListener('click', function(){ choose('he'); });
        main.insertBefore(d, main.firstChild);
      }
    }
  }
  function start(){
    setupUI();
    if(L === 'he') return;
    window.__tashI18nReady.then(function(){
      setupUI(); run(document.body);
      new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['aria-label','placeholder','title']});
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
