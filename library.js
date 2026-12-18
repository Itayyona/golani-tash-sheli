/* הת"ש שלי – מאגר החידודים והעדכונים
   ספרייה של הפרסומים הגרפיים של מרכז פרט גולני (קובצי PDF מקוריים, ללא שינוי).
   - הנתונים: data.json → library.items (ראו LIBRARY.md להוספת פרסום חדש).
   - הצפייה: תמונות של עמודי ה-PDF (library/p), כדי שהצפייה תעבוד גם באייפון וגם באנדרואיד,
     גם בדפדפן וגם כשהאפליקציה מותקנת. ה-PDF המלא נטען רק בלחיצה על "הורדה".
   - לא נשמר שום מידע על המשתמש. הסינונים נשמרים בזיכרון בלבד, כדי שחזרה מצפייה תחזיר לאותו מקום. */
(function(){
  'use strict';
  var TRACK_LABEL = {'סדיר':'חובה', 'קבע':'קבע'};
  var ZOOMS = [1, 1.5, 2, 3];
  var st = {t:'', topic:'', q:''};
  var items = [], topics = [], ready = false;
  var libOpen = false, vOpen = null, vFromLib = false, vScroll = 0, zi = 0, viaUs = false;
  var el = function(id){ return document.getElementById(id); };

  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function isTouch(){ try{ return matchMedia('(pointer: coarse)').matches; }catch(e){ return false; } }
  function isStandalone(){ try{ return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }catch(e){ return false; } }
  function lang(){ return (window.__tashI18n && window.__tashI18n.lang) || window.__tashLang || 'he'; }
  function mb(n){ n = n/1048576; return (n < 10 ? n.toFixed(1) : Math.round(n)) + ' MB'; }
  /* חיפוש: בלי גרשיים, אותיות קטנות, ומילה גם בלי ו/ה/ב/ל/מ/ש/כ בתחילתה */
  function norm(s){ return String(s||'').toLowerCase().replace(/["'׳״`]/g,'').replace(/[-–־_,.:;!?()]/g,' ').replace(/\s+/g,' ').trim(); }
  var PREF = 'והבלמשכ';
  function hay(x){ return norm([x.title, x.topic, x.desc].concat(x.kw||[], (x.tracks||[]).map(function(t){ return TRACK_LABEL[t]; })).join(' ')); }
  function hit(x, q){
    q = norm(q); if(!q) return true;
    var h = x._hay || (x._hay = hay(x));
    if(h.indexOf(q) > -1) return true;
    var w = q.split(' ').filter(function(s){ return s.length > 1; });
    return w.length > 0 && w.every(function(s){ return h.indexOf(s) > -1 || (s.length > 3 && PREF.indexOf(s.charAt(0)) > -1 && h.indexOf(s.slice(1)) > -1); });
  }
  /* תאריך DD.MM.YYYY → מספר למיון; פרסום בלי תאריך נשאר לפי order */
  function dnum(d){ var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(d||''); return m ? (+m[3])*10000 + (+m[2])*100 + (+m[1]) : 0; }
  function sorted(list){
    return list.slice().sort(function(a, b){ var da = dnum(a.date), db = dnum(b.date); if(da !== db) return db - da; return (a.order||0) - (b.order||0); });
  }
  function inTrack(x, t){ return !t || (x.tracks||[]).indexOf(t) > -1; }
  function tracksLabel(x){ var t = x.tracks||[]; return (t.indexOf('סדיר') > -1 && t.indexOf('קבע') > -1) ? 'חובה וקבע' : (TRACK_LABEL[t[0]]||''); }
  function byId(id){ for(var i=0;i<items.length;i++) if(items[i].id === id) return items[i]; return null; }
  function pdfHref(x){ return 'library/' + encodeURIComponent(x.id) + '.pdf'; }

  /* ---------- כרטיס פרסום ---------- */
  function card(x){
    var cw = (x.cover&&x.cover[0])||320, ch = (x.cover&&x.cover[1])||453;
    var replaced = x.status === 'replaced', nx = replaced && x.replacedBy && byId(x.replacedBy);
    return '<article class="lib-card'+(replaced?' is-old':'')+'" id="lc-'+esc(x.id)+'">'+
      '<div class="lib-card-top">'+
        '<button type="button" class="lib-cover" data-lib-view="'+esc(x.id)+'" aria-label="לצפייה בפרסום: '+esc(x.title)+'">'+
          '<img src="library/c/'+esc(x.id)+'.webp" width="'+cw+'" height="'+ch+'" alt="" loading="lazy" decoding="async"></button>'+
        '<div class="lib-meta">'+
          '<p class="lib-tags"><span class="lib-tag lib-tag-t">'+esc(tracksLabel(x))+'</span><span class="lib-tag">'+esc(x.topic)+'</span></p>'+
          '<h3>'+esc(x.title)+'</h3>'+
          (x.date ? '<p class="lib-date">פורסם בתאריך: '+esc(x.date)+'</p>' : '')+
          (x.effective ? '<p class="lib-date">נכנס לתוקף: '+esc(x.effective)+'</p>' : '')+
          '<p class="lib-desc">'+esc(x.desc)+'</p>'+
          (x.pages > 1 ? '<p class="lib-pages">'+x.pages+' עמודים</p>' : '')+
        '</div>'+
      '</div>'+
      (replaced ? '<p class="lib-old" role="note">פרסום זה הוחלף בעדכון מדיניות חדש. יש להסתמך על העדכון העדכני.'+
        (nx ? ' <button type="button" class="lib-old-go" data-lib-go="'+esc(nx.id)+'">לפרסום החדש</button>' : '')+'</p>' : '')+
      (lang() !== 'he' ? '<p class="lib-he">הפרסום זמין בעברית בלבד.</p>' : '')+
      '<div class="lib-actions">'+
        '<button type="button" class="lib-view" data-lib-view="'+esc(x.id)+'">לצפייה בפרסום</button>'+
        '<a class="lib-dl" href="'+pdfHref(x)+'" download="'+esc(x.file||x.id+'.pdf')+'" data-lib-dl="'+esc(x.id)+'"><span>להורדת הפרסום</span>'+(x.size?'<small dir="ltr">'+mb(x.size)+'</small>':'')+'</a>'+
      '</div>'+
    '</article>';
  }

  /* ---------- עמוד המאגר ---------- */
  function availTopics(){
    var L = items.filter(function(x){ return inTrack(x, st.t); });
    return topics.filter(function(tp){ return L.some(function(x){ return x.topic === tp; }); });
  }
  function drawTopics(){
    var T = availTopics();
    if(st.topic && T.indexOf(st.topic) < 0) st.topic = '';
    el('libTopics').innerHTML = ['<button type="button" data-tp="" aria-pressed="'+(!st.topic)+'">כל הנושאים</button>'].concat(T.map(function(tp){
      return '<button type="button" data-tp="'+esc(tp)+'" aria-pressed="'+(st.topic===tp)+'">'+esc(tp)+'</button>';
    })).join('');
    el('libTopics').hidden = T.length < 2;
  }
  function draw(){
    if(!ready) return;
    [].forEach.call(el('libSeg').querySelectorAll('button'), function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-t') === st.t)); });
    drawTopics();
    var L = sorted(items.filter(function(x){ return inTrack(x, st.t) && (!st.topic || x.topic === st.topic) && hit(x, st.q); }));
    el('libClear').hidden = !st.q;
    el('libCount').textContent = !L.length ? '' : (L.length === 1 ? 'פרסום אחד' : L.length + ' פרסומים');
    el('libList').innerHTML = L.length ? L.map(card).join('') :
      '<div class="lib-empty"><p><b>לא נמצאו פרסומים מתאימים.</b></p><p>אפשר לנסות מילה אחרת או לבחור "הכול".</p>'+
      '<button type="button" class="lib-reset" data-lib-reset>הצגת כל הפרסומים</button></div>';
  }
  function openLib(){
    if(!ready) return;
    var w = el('welcome'), a = el('app');
    viaUs = true; w.hidden = true; if(a) a.hidden = true; viaUs = false;
    el('lib').hidden = false; libOpen = true; document.body.classList.add('lib-open');
    draw(); window.scrollTo(0, 0);
    try{ history.pushState({lib:1}, ''); }catch(e){}
    el('libT').focus({preventScroll:true});
  }
  /* חזרה למסך בחירת סוג השירות (חובה / קבע) */
  function closeLib(){
    if(!libOpen) return;
    libOpen = false; el('lib').hidden = true; document.body.classList.remove('lib-open');
    viaUs = true; el('welcome').hidden = false; viaUs = false;
    var b = el('libEntry');
    if(b){ b.scrollIntoView({block:'center'}); b.focus({preventScroll:true}); }
  }

  /* ---------- צפייה ---------- */
  function setZoom(i){
    var box = el('libvPages');
    var rtl = getComputedStyle(box).direction === 'rtl';
    var fx = (Math.abs(box.scrollLeft) + box.clientWidth/2) / Math.max(1, box.scrollWidth);
    var fy = (box.scrollTop + box.clientHeight/2) / Math.max(1, box.scrollHeight);
    zi = Math.max(0, Math.min(ZOOMS.length-1, i));
    var z = ZOOMS[zi];
    box.style.setProperty('--z', z); box.classList.toggle('zoomed', z > 1);
    el('libvZ').textContent = Math.round(z*100) + '%';
    box.scrollTop = Math.max(0, fy*box.scrollHeight - box.clientHeight/2);
    var x = Math.max(0, fx*box.scrollWidth - box.clientWidth/2);
    box.scrollLeft = rtl ? -x : x;
    [].forEach.call(el('libv').querySelectorAll('[data-z]'), function(b){ var d = +b.getAttribute('data-z'); b.disabled = (d < 0 && zi === 0) || (d > 0 && zi === ZOOMS.length-1); });
  }
  function openView(id, push){
    var x = byId(id); if(!x) return;
    if(!vOpen){ vScroll = window.scrollY; vFromLib = libOpen; }
    vOpen = id;
    el('libvT').textContent = x.title;
    el('libvBackT').textContent = vFromLib ? 'חזרה למאגר' : 'חזרה';
    var dl = el('libvDl'); dl.href = pdfHref(x); dl.setAttribute('download', x.file || x.id+'.pdf'); dl.setAttribute('data-lib-dl', x.id);
    var dims = x.dims || [], n = x.pages || dims.length || 1, h = '';
    var links = Array.isArray(x.links) ? x.links : [];
    for(var i=1;i<=n;i++){
      var d = dims[i-1] || [1600, 2263];
      /* הקישורים שבתוך ה-PDF (הגשת בקשה, שובר, חיוג) – באותו מקום על תמונת העמוד */
      var lk = links.filter(function(l){ return Array.isArray(l) && l[0] === i && /^(https:\/\/|tel:|mailto:)/.test(String(l[5])); }).map(function(l){
        var u = String(l[5]), tel = /^tel:/.test(u);
        return '<a class="libv-lnk" href="'+esc(u)+'"'+(tel?'':' target="_blank" rel="noopener noreferrer"')+' style="left:'+(+l[1])+'%;top:'+(+l[2])+'%;width:'+(+l[3])+'%;height:'+(+l[4])+'%" aria-label="'+(tel?'חיוג ל-'+esc(u.slice(4)):'קישור מתוך הפרסום (נפתח בחלון חדש)')+'"></a>';
      }).join('');
      h += '<div class="libv-pg"><img src="library/p/'+esc(x.id)+'-'+i+'.webp" width="'+d[0]+'" height="'+d[1]+'" alt="עמוד '+i+' מתוך '+n+'" loading="'+(i<3?'eager':'lazy')+'" decoding="async">'+lk+'</div>';
    }
    var box = el('libvPages'); box.innerHTML = h; zi = 0; box.style.setProperty('--z', 1); box.classList.remove('zoomed'); el('libvZ').textContent = '100%';
    [].forEach.call(el('libv').querySelectorAll('[data-z]'), function(b){ b.disabled = +b.getAttribute('data-z') < 0; });
    el('libv').hidden = false; document.documentElement.classList.add('libv-on');
    box.scrollTop = 0;
    if(push !== false){ try{ history.pushState({lib: libOpen?1:0, libv: id}, ''); }catch(e){} }
    el('libvBack').focus({preventScroll:true});
  }
  function closeView(){
    if(!vOpen) return;
    var id = vOpen; vOpen = null;
    el('libv').hidden = true; document.documentElement.classList.remove('libv-on'); el('libvPages').innerHTML = '';
    window.scrollTo(0, vScroll); requestAnimationFrame(function(){ window.scrollTo(0, vScroll); });
    var c = document.querySelector('#lc-'+(window.CSS&&CSS.escape?CSS.escape(id):id)+' .lib-view, [data-lib-view="'+id+'"]');
    if(c) c.focus({preventScroll:true});
  }

  /* ---------- הורדה: בטלפון ובאפליקציה המותקנת – שמירה/שיתוף של הקובץ; במחשב – הורדה רגילה ---------- */
  function saveBlob(b, name){
    var u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 8000);
  }
  function download(a){
    var x = byId(a.getAttribute('data-lib-dl')); if(!x) return;
    var href = a.getAttribute('href'), name = x.file || x.id+'.pdf', lab = a.querySelector('span');
    var old = lab ? lab.textContent : '';
    if(lab) lab.textContent = 'מכין את הקובץ…'; a.setAttribute('aria-busy','true');
    function done(){ if(lab) lab.textContent = old; a.removeAttribute('aria-busy'); }
    fetch(href).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){
      var f = null; try{ f = new File([b], name, {type:'application/pdf'}); }catch(e){}
      done();
      if(f && navigator.canShare && navigator.canShare({files:[f]})){
        return navigator.share({files:[f], title: x.title}).catch(function(err){ if(!(err && err.name === 'AbortError')) saveBlob(b, name); });
      }
      saveBlob(b, name);
    }).catch(function(){ done(); location.href = href; });
  }

  /* ---------- תוצאות בחיפוש הכללי (מוצג בנפרד מהבקשות והזכויות) ---------- */
  function searchHTML(q, track){
    if(!ready || !q || !norm(q)) return '';
    var L = sorted(items.filter(function(x){ return inTrack(x, track) && hit(x, q); }));
    if(!L.length) return '';
    return '<section class="lib-sres" aria-label="פרסומים ועדכוני מדיניות"><h3>פרסומים ועדכוני מדיניות</h3><p class="lib-sres-sub">מתוך מאגר החידודים והעדכונים</p>'+
      L.map(function(x){
        return '<div class="lib-srow"><img src="library/c/'+esc(x.id)+'.webp" alt="" width="'+((x.cover&&x.cover[0])||320)+'" height="'+((x.cover&&x.cover[1])||453)+'" loading="lazy">'+
          '<span><small>'+esc(x.topic)+'</small><b>'+esc(x.title)+'</b>'+(x.date?'<small>פורסם בתאריך: '+esc(x.date)+'</small>':'')+'</span>'+
          '<button type="button" class="lib-view" data-lib-view="'+esc(x.id)+'">לצפייה בפרסום</button></div>';
      }).join('')+'</section>';
  }

  /* ---------- חיבור ---------- */
  function wire(){
    el('libEntry').addEventListener('click', openLib);
    el('libBack').addEventListener('click', function(){ if(history.state && history.state.lib) history.back(); else closeLib(); });
    el('libvBack').addEventListener('click', function(){ if(history.state && history.state.libv) history.back(); else closeView(); });
    var qt = null;
    el('libQ').addEventListener('input', function(e){ st.q = e.target.value; clearTimeout(qt); qt = setTimeout(draw, 140); });
    el('libQ').addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); this.blur(); } });
    el('libClear').addEventListener('click', function(){ st.q = ''; el('libQ').value = ''; draw(); el('libQ').focus(); });
    el('libSeg').addEventListener('click', function(e){ var b = e.target.closest('button'); if(!b) return; st.t = b.getAttribute('data-t'); draw(); });
    el('libTopics').addEventListener('click', function(e){ var b = e.target.closest('button'); if(!b) return; st.topic = b.getAttribute('data-tp'); draw(); });
    el('libv').addEventListener('click', function(e){ var b = e.target.closest('[data-z]'); if(b) setZoom(zi + (+b.getAttribute('data-z'))); });
    /* הקשה כפולה על עמוד: הגדלה / חזרה לגודל רגיל */
    el('libvPages').addEventListener('dblclick', function(){ setZoom(zi === 0 ? 2 : 0); });
    document.addEventListener('click', function(e){
      if(!e.target.closest) return;
      var v = e.target.closest('[data-lib-view]'); if(v){ e.preventDefault(); openView(v.getAttribute('data-lib-view')); return; }
      var g = e.target.closest('[data-lib-go]');
      if(g){ e.preventDefault(); var id = g.getAttribute('data-lib-go'); st.topic = ''; st.q = ''; el('libQ').value = ''; draw(); var c = el('lc-'+id); if(c){ c.scrollIntoView({block:'start', behavior:'smooth'}); var b = c.querySelector('.lib-view'); if(b) b.focus({preventScroll:true}); } return; }
      if(e.target.closest('[data-lib-reset]')){ st = {t:'', topic:'', q:''}; el('libQ').value = ''; draw(); return; }
      var a = e.target.closest('a[data-lib-dl]');
      if(a && (isTouch() || isStandalone())){ e.preventDefault(); download(a); }
    });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && vOpen){ if(history.state && history.state.libv) history.back(); else closeView(); } });
    window.addEventListener('popstate', function(e){
      var s = e.state || {};
      if(vOpen && !s.libv) closeView();
      else if(!vOpen && s.libv && byId(s.libv) && (s.lib ? libOpen : true)){ openView(s.libv, false); return; }
      if(libOpen && !s.lib && !s.libv) closeLib();
      else if(!libOpen && s.lib && !el('welcome').hidden){ /* קדימה בדפדפן – חזרה למאגר */
        viaUs = true; el('welcome').hidden = true; viaUs = false; el('lib').hidden = false; libOpen = true; document.body.classList.add('lib-open'); draw();
      }
    });
    /* מעבר למסך אחר דרך האפליקציה (כותרת, בחירת מסלול וכו') סוגר את המאגר */
    var mo = new MutationObserver(function(){
      if(viaUs || !libOpen) return;
      if(!el('welcome').hidden || !el('app').hidden){ libOpen = false; el('lib').hidden = true; document.body.classList.remove('lib-open'); }
    });
    mo.observe(el('welcome'), {attributes:true, attributeFilter:['hidden']});
    mo.observe(el('app'), {attributes:true, attributeFilter:['hidden']});
  }
  function init(D){
    var lib = D && D.library;
    var raw = (lib && Array.isArray(lib.items)) ? lib.items : [];
    items = raw.filter(function(x){ return x && typeof x === 'object' && x.id && /^[a-z0-9-]+$/.test(String(x.id)) && x.title && x.status !== 'hidden'; })
      .map(function(x){ x.tracks = Array.isArray(x.tracks) ? x.tracks.filter(function(t){ return t === 'סדיר' || t === 'קבע'; }) : []; x.kw = Array.isArray(x.kw) ? x.kw.map(String) : []; return x; })
      .filter(function(x){ return x.tracks.length; });
    var T = (lib && Array.isArray(lib.topics)) ? lib.topics.map(String) : [];
    items.forEach(function(x){ if(x.topic && T.indexOf(x.topic) < 0) T.push(x.topic); });
    topics = T.filter(function(tp){ return items.some(function(x){ return x.topic === tp; }); });
    ready = true;
    var b = el('libEntry'); if(b) b.hidden = !items.length;
  }
  window.__tashLib = { searchHTML: searchHTML, open: openLib, view: function(id){ openView(id); }, has: function(id){ return !!byId(id); } };
  function start(){
    if(!el('lib') || !el('libEntry')) return;
    el('libEntry').hidden = true;
    wire();
    var n = 0;
    (function wait(){
      if(window.__tashData){ init(window.__tashData); return; }
      if(++n < 300) setTimeout(wait, 100);
    })();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
