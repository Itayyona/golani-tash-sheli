window.__tashBoot = function(data){
  data = sanitizeData(data);
  window.__tashData = data;
  var requests = data.requests;
  var LABEL = { 'סדיר':'חובה', 'קבע':'קבע' };
  var state = { track: null, cat: null, sec: null, q: '' };

  function load(k, d){ try{ var v = localStorage.getItem(k); return v===null?d:JSON.parse(v);}catch(e){return d;} }
  function save(k, v, quiet){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} if(!quiet) notifySync(k, v); }
  function isObj(v){ return !!v && typeof v==='object' && !Array.isArray(v); }
  var checks = load('tash-checks', {});
  if(!isObj(checks)) checks = {};
  // גישה למצב השמירה עבור הסנכרון בענן (cloud.js)
  window.__tashStore = {
    get: function(){ return { track: load('tash-track', null), checks: checks, scale: String(load('tash-scale','1')), hc: load('tash-hc', false)===true }; },
    apply: function(remote){
      try{
        if(!isObj(remote)) return;
        if(isObj(remote.checks)){ checks = remote.checks; try{ localStorage.setItem('tash-checks', JSON.stringify(checks)); }catch(e){} }
        if(remote.scale) setScale(remote.scale, true);
        if(typeof remote.hc==='boolean') setHC(remote.hc, true);
        refreshChecks();
      }catch(e){ console.error(e); }
    }
  };
  // עדכון הסימונים במקום, בלי לסגור כרטיסים פתוחים
  function refreshChecks(){
    var seen = {};
    document.querySelectorAll('#list .docs input[data-r]').forEach(function(cb){
      var c = isObj(checks[cb.dataset.r]) ? checks[cb.dataset.r] : {};
      cb.checked = !!c[cb.dataset.i]; seen[cb.dataset.r] = 1;
    });
    Object.keys(seen).forEach(function(id){
      var p = docProgress(byId(id)), pt = document.getElementById('pt-'+id), pb = document.getElementById('pb-'+id);
      if(pt && p.n) pt.textContent = p.done+' מתוך '+p.n+' מוכנים';
      if(pb && p.n) pb.style.width = Math.round(p.done/p.n*100)+'%';
    });
  }
  function notifySync(k, v){ try{ if(window.__tashCloud) window.__tashCloud.changed(k, v); }catch(e){} }

  // נגישות
  var root = document.documentElement, a11yBtn = document.getElementById('a11yToggle'), a11yPanel = document.getElementById('a11yPanel');
  a11yBtn.addEventListener('click', function(){ var o = a11yPanel.classList.toggle('open'); a11yBtn.setAttribute('aria-expanded', o); });
  var SCALES = ['1','1.15','1.3'];
  function setScale(s, quiet){ s = String(s); if(SCALES.indexOf(s)===-1) s = '1'; root.style.setProperty('--scale', s); root.classList.toggle('big-text', s!=='1'); document.querySelectorAll('[data-scale]').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.scale===s); }); save('tash-scale', s, quiet); }
  document.querySelectorAll('[data-scale]').forEach(function(b){ b.addEventListener('click', function(){ setScale(b.dataset.scale); }); });
  var hcBtn = document.getElementById('hcBtn');
  function setHC(on, quiet){ on = on===true; root.classList.toggle('hc', on); hcBtn.setAttribute('aria-pressed', on); save('tash-hc', on, quiet); }
  hcBtn.addEventListener('click', function(){ setHC(!root.classList.contains('hc')); });
  setScale(load('tash-scale','1'), true); setHC(load('tash-hc', false), true);
  /* הקראה בקול – מופעלת מתפריט הנגישות; כשהיא כבויה כפתור ההקראה לא מופיע בבקשות */
  var ttsBtn = document.getElementById('ttsBtn');
  function setTTS(on, quiet){ on = on===true; root.classList.toggle('tts-on', on); if(ttsBtn) ttsBtn.setAttribute('aria-pressed', on); if(!on){ try{ window.speechSynthesis && window.speechSynthesis.cancel(); }catch(e){} } save('tash-tts', on, quiet); }
  if(ttsBtn){ if(!('speechSynthesis' in window)){ var tr=document.getElementById('ttsRow'); if(tr) tr.hidden=true; } ttsBtn.addEventListener('click', function(){ setTTS(!root.classList.contains('tts-on')); }); }
  setTTS(load('tash-tts', false), true);

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function safeUrl(u){ return /^https?:\/\//i.test(u||'') ? u : ''; }
  function inTrack(r){ return r.track===state.track || r.track==='שניהם'; }
  function byId(id){ for(var i=0;i<requests.length;i++) if(requests[i].id===id) return requests[i]; return null; }
  /* חיפוש ברוסית: גם הכותרת והתקציר המקוריים בעברית נכללים בחיפוש, כדי שאפשר יהיה לחפש בעברית גם כשהממשק ברוסית */
  function heOrig(r){ var o = r._orig; return (o && (window.__tashI18n||{}).lang==='ru') ? [o.title, o.summary, o.category] : []; }
  function matches(r){
    if(!state.q) return true;
    var dq = function(x){ return norm(x).replace(/["']/g,''); };
    var q = dq(state.q); if(!q) return true;
    var hay = dq([r.title,r.summary,r.category,r.submitTo,r.notes,r.processingTime,r.validity].concat(r.eligibility||[], r.steps||[], r.kw||[], entText(r), heOrig(r), (r.guide||[]).map(function(g){return g.q+' '+g.a;}), ((r.more&&r.more.items)||[]), (r.documents||[]).map(function(d){return d.name+' '+(d.note||'');})).join(' '));
    if(hay.indexOf(q)!==-1) return true;
    /* כמה מילים – כל מילה מופיעה (גם בלי ו/ה/ב/ל/מ/ש/כ בתחילתה) */
    var words = q.split(' ').filter(function(w){ return w.length>1; });
    if(words.length>1 && words.every(function(w){ return hay.indexOf(w)>-1 || (w.length>3 && PREF.indexOf(w.charAt(0))>-1 && hay.indexOf(w.slice(1))>-1); })) return true;
    /* משפט חופשי – לפי מנוע "לא בטוח/ה מה לבקש?" */
    try{ var hits = matchNeeds(state.q); for(var i=0;i<hits.length;i++){ var ids = state.track==='קבע' ? hits[i].keva : hits[i].sadir; if((ids||[]).indexOf(r.id)>-1) return true; } }catch(e){}
    return false;
  }

  // מסך פתיחה / החלפה
  var welcome = document.getElementById('welcome'), app = document.getElementById('app');
  var step1 = document.getElementById('step1'), step2 = document.getElementById('step2');
  function showWelcome(toChoice, fromSwitch){
    welcome.hidden = false; app.hidden = true;
    step1.hidden = !!toChoice; step2.hidden = !toChoice;
    document.body.classList.toggle('at-start', !toChoice);
    document.getElementById('hello').hidden = !!fromSwitch;
    try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
    if(toChoice) document.getElementById(fromSwitch?'pickTitle':'wTitle').focus(); else document.getElementById('main').focus();
  }
  document.getElementById('joinBtn').addEventListener('click', function(){ showWelcome(true); });
  function pick(t){
    try{ var q=document.getElementById('quick'); var ql=((t==='קבע'?data.kevaQuick:data.tashQuick)||[]).filter(function(l){return safeUrl(l.url);});
      q.innerHTML = ql.map(function(l){ return '<a href="'+esc(l.url)+'" data-lab="'+esc(l.label)+'" target="_blank" rel="noopener">'+esc(l.label)+'</a>'; }).join('');
      q.hidden = !ql.length; }catch(e){}
    document.body.classList.remove('at-start');
    state.track = t; state.cat = null; state.sec = null; state.faq = false; depth = 0; state.q = ''; document.getElementById('q').value = '';
    save('tash-track', t);
    document.documentElement.setAttribute('data-track', t==='קבע' ? 'keva' : 'hova');
    // לא שומרים את הבחירה בכתובת – כל פתיחה מתחילה במסך הראשון
    welcome.hidden = true; app.hidden = false;
    document.getElementById('whoLabel').textContent = LABEL[t]; document.getElementById('whoLabel').setAttribute('data-track', t);
    state.needIds = null; document.getElementById('needsRes').hidden = true; document.getElementById('needsText').value=''; setNeedsOpen(false); renderChips();
    render(); document.getElementById('main').focus();
  }
  document.querySelectorAll('[data-pick]').forEach(function(b){ b.addEventListener('click', function(){ pick(b.dataset.pick); }); });
  window.__tashPick = pick;
  window.__tashStart = function(){ showWelcome(false); };
  document.getElementById('switchBtn').addEventListener('click', function(){ save('tash-track', null); showWelcome(true, true); });
  var qTimer = null;
  document.getElementById('q').addEventListener('input', function(e){ state.q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(render, 160); });

  // ---- מנוע "מה את/ה צריך/ה?" ----
  var NEEDS = data.needs || [];
  state.needIds = null; state.needWhy = {};
  var PREF = 'והבלמשכ';
  function norm(t){
    return String(t||'').replace(/[֑-ׇ]/g,'').replace(/[״“”]/g,'"').replace(/[׳‘’`]/g,"'")
      .replace(/[.,!?;:()\[\]{}\-–—\/\\|*+=_~<>]/g,' ').replace(/\s+/g,' ').trim().toLowerCase().replace(/ё/g,'е');
  }
  function tokenHas(tokens, kw){
    for(var i=0;i<tokens.length;i++){
      var t = tokens[i];
      for(var p=0;p<=2 && t.length>=kw.length;p++){
        if(t===kw) return true;
        if(PREF.indexOf(t.charAt(0))===-1) break;
        t = t.slice(1);
      }
    }
    return false;
  }
  function matchNeeds(text){
    var n = ' '+norm(text)+' ', tokens = n.trim().split(' '), hits = [];
    NEEDS.forEach(function(nd){
      var ids = state.track==='קבע' ? nd.keva : nd.sadir;
      if(!ids || !ids.length) return;
      for(var i=0;i<(nd.kw||[]).length;i++){
        var k = norm(nd.kw[i]); if(!k) continue;
        var ok = (k.indexOf(' ')>-1 || k.length>=4) ? n.indexOf(k)>-1 : tokenHas(tokens,k);
        if(ok){ hits.push(nd); break; }
      }
    });
    return hits;
  }
  function runNeeds(text, forced){
    var hits = forced ? [forced] : matchNeeds(text);
    state.needErr = hits.some(function(h){ return h.errands; });
    state.needKnow = [];
    hits.forEach(function(h){ if(h.errands && state.needKnow.indexOf('errands')<0) state.needKnow.push('errands'); (h.know||[]).forEach(function(k){ if(state.needKnow.indexOf(k)<0) state.needKnow.push(k); }); });
    var scores = {}, why = {};
    hits.forEach(function(nd){
      var ids = state.track==='קבע' ? nd.keva : nd.sadir;
      (ids||[]).forEach(function(id, i){
        scores[id] = (scores[id]||0) + (nd.p||1) * (10 - Math.min(i,9));
        (why[id] = why[id]||[]).push(nd.label);
      });
    });
    var ids = Object.keys(scores).sort(function(a,b){ return scores[b]-scores[a]; });
    var res = document.getElementById('needsRes');
    if(!ids.length && !forced){
      // אין התאמה לצרכים – חיפוש רגיל בטקסט
      var STOP = ['אני','שלי','שלו','שלה','צריך','צריכה','רוצה','יש','לי','אין','עם','על','של','את','זה','גם','לא','כן','מה','איך','שלום','היי','תודה','בבקשה','עזרה','בקשה'];
      var q = norm(text).split(' ').filter(function(w){ return w.length>2 && STOP.indexOf(w)===-1; });
      requests.filter(inTrack).forEach(function(r){
        var toks = norm([r.title,r.category].join(' ')).split(' ');
        var sc = q.filter(function(w){ return tokenHas(toks, w); }).length;
        if(sc){ scores[r.id]=sc; }
      });
      ids = Object.keys(scores).sort(function(a,b){ return scores[b]-scores[a]; }).slice(0,8);
    }
    res.hidden = false;
    if(!ids.length){
      state.needIds = [];
      res.innerHTML = '<b>לא מצאנו בקשה שמתאימה בדיוק.</b><p>אפשר לנסות לנסח אחרת, לבחור אחד הצרכים למטה, או לפנות למרכז פרט גולני או לסגל הת"ש ביחידה – הפרטים בתחתית העמוד.</p><button class="small-btn" id="needsClear">חזרה לנושאים</button>';
    } else {
      state.needIds = ids; state.needWhy = why;
      res.innerHTML = '<b>'+(ids.length===1?'מצאנו בקשה אחת שיכולה לעזור':'מצאנו '+ids.length+' בקשות שיכולות לעזור')+'</b>'+
        (hits.length?'<div class="tags">'+hits.map(function(h){return '<span class="tag">'+esc(h.label)+'</span>';}).join('')+'</div>':'')+
        '<button class="small-btn" id="needsClear">חזרה לנושאים</button>';
    }
    document.getElementById('needsClear').addEventListener('click', clearNeeds);
    render();
    res.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function clearNeeds(){
    state.needIds = null; state.needWhy = {};
    document.getElementById('needsRes').hidden = true;
    document.getElementById('needsText').value = '';
    render();
  }
  document.getElementById('needsForm').addEventListener('submit', function(e){
    e.preventDefault();
    var t = document.getElementById('needsText').value;
    if(t.trim()) runNeeds(t); else document.getElementById('needsText').focus();
  });
  function renderChips(){
    var el = document.getElementById('needsChips');
    var list = NEEDS.filter(function(nd){ return nd.chip && ((state.track==='קבע'?nd.keva:nd.sadir)||[]).length; });
    el.innerHTML = list.map(function(nd){ return '<button type="button" data-need="'+esc(nd.id)+'">'+esc(nd.label)+'</button>'; }).join('');
    el.querySelectorAll('[data-need]').forEach(function(b){
      b.addEventListener('click', function(){
        var nd = NEEDS.filter(function(x){ return x.id===b.dataset.need; })[0];
        document.getElementById('needsText').value = '';
        runNeeds('', nd);
      });
    });
  }

  // ---- נושאים: מסך נושאים -> בקשות בנושא ----
  var ICONS = {'איך מגישים בקשה':'📝','סיוע כלכלי':'💰','חופשות מיוחדות':'🗓️','הקלות בתנאי שירות':'🏡','היתר עבודה פרטית':'💼',
    'חייל/ת בודד/ה וזכאי סיוע':'🤝','הלנה ודיור':'🛏️','חייל/ת נשוי/ה והורות':'💍','היריון, לידה והורות':'👶','החזרים ופיצויים':'🧾',
    'קיצור שירות':'⏳','בן/בת יחיד/ה':'⭐','אוכלוסיות ייחודיות':'🌐','זכויות והטבות ייעודיות':'🌐','חופשות':'🗓️','דיור והלנות':'🏠','נסיעות ורכב':'🚗','נופש':'🌴',
    'משפחה והורות':'👨‍👩‍👧','קרן הקבע והחזרים':'💰','מס ושכר':'🧾','נקודות וציוד':'🎒','עבודה ושונות':'💼','שירותים למשפחה':'🛠️','אתרים שימושיים':'🔗'};
  function setNeedsOpen(o){
    var b=document.getElementById('needsToggle'); b.setAttribute('aria-expanded', o);
    document.getElementById('needsBody').hidden = !o;
  }
  document.getElementById('needsToggle').addEventListener('click', function(){
    var o = this.getAttribute('aria-expanded')!=='true'; setNeedsOpen(o);
    if(o) document.getElementById('needsText').focus();
  });
  var depth = 0;  // כמה שלבים נכנסנו (חלק / נושא) – לכפתור החזור של הטלפון
  var SEC_ICON = {tash:'🤝', more:'🧩', pop:'👥', lone:'🎖️'};
  function secName(s){ return (data.sections||{})[s] || ''; }
  function tIcon(c){ return (data.topicIcons||{})[c] || ICONS[c] || '📂'; }
  function goDeeper(){ try{ history.pushState({lvl:depth+1}, '', '#topic'); depth++; }catch(e){} }
  function focusHead(){ var th=document.getElementById('topicHead'); th.scrollIntoView({block:'start'}); window.scrollBy(0,-8); document.getElementById('topicTitle').focus({preventScroll:true}); }
  function openSection(s){
    state.sec = s; state.cat = null; state.q = ''; document.getElementById('q').value = '';
    goDeeper(); render(); focusHead();
  }
  function openTopic(c){
    state.cat = c; state.q = ''; document.getElementById('q').value = '';
    goDeeper(); render(); focusHead();
    var inT = topicReqs(state.sec, c);
    if(inT.length===1){ var h=document.getElementById('h-'+inT[0].id); if(h && h.getAttribute('aria-expanded')!=='true') h.click(); }
  }
  function stepBack(){
    if(state.faq){ state.faq = false; render(); window.scrollTo(0,0); return; }
    var back;
    if(state.cat){ back = {cat: state.cat}; state.cat = null; }
    else if(state.sec){ back = {sec: state.sec}; state.sec = null; }
    render();
    var sel = back && (back.cat ? '.topic[data-cat="'+(window.CSS&&CSS.escape?CSS.escape(back.cat):back.cat)+'"]' : '.topic[data-sec="'+back.sec+'"]');
    var b = sel && document.querySelector(sel);
    if(b){ b.scrollIntoView({block:'center'}); b.focus(); } else window.scrollTo(0,0);
  }
  function closeTopic(){ stepBack(); }
  document.getElementById('backBtn').addEventListener('click', function(){
    if(depth>0){ try{ history.back(); return; }catch(e){} }
    stepBack();
  });
  window.addEventListener('popstate', function(){
    if(!app.hidden && (state.cat || state.sec || state.faq)){ if(depth>0) depth--; stepBack(); }
  });
  function extraTopics(sec){ return (((data.navExtra||{})[state.track]||{})[sec]) || []; }
  function topicReqs(sec, c){
    var inT = requests.filter(inTrack);
    var ex = extraTopics(sec).filter(function(t){ return t.name===c; })[0];
    if(ex) return (ex.ids||[]).map(byId).filter(function(r){ return r && inTrack(r); });
    return inT.filter(function(r){ return (r.section||'tash')===sec && (r.category===c || (r.alsoIn||[]).indexOf(c)>-1); });
  }
  function renderTopics(){
    var inT = requests.filter(inTrack);
    var el = document.getElementById('topics');
    var order = (data.categoryOrder||{})[state.track] || [];
    function catsOf(list){
      var cats = [];
      list.forEach(function(r){ if(r.category && cats.indexOf(r.category)===-1) cats.push(r.category); });
      cats.sort(function(a,b){ var ia=order.indexOf(a), ib=order.indexOf(b); return (ia<0?99:ia)-(ib<0?99:ib); });
      return cats;
    }
    if(!state.sec){
      document.getElementById('topicsTitle').textContent = 'מה מחפשים?';
      el.innerHTML = ((data.secOrder||{})[state.track] || ['tash','more']).map(function(s){
        var list = inT.filter(function(r){ return (r.section||'tash')===s; });
        var ex = extraTopics(s), exIds = {};
        ex.forEach(function(tp){ (tp.ids||[]).forEach(function(i){ exIds[i]=1; }); });
        list.forEach(function(r){ exIds[r.id]=1; }); var n = Object.keys(exIds).length;
        var cats = ex.length ? ex.map(function(tp){ return tp.name; }) : catsOf(list).filter(function(c){ return c!=='איך מגישים בקשה'; });
        var sub = cats.length ? cats.slice(0,4).join(' · ') + (cats.length>4?' ועוד':'') : 'המידע יתווסף בקרוב';
        return '<button type="button" role="listitem" class="topic sec sec-'+s+'" data-sec="'+s+'"><span class="ti" aria-hidden="true">'+(SEC_ICON[s]||'📂')+'</span><span class="tx"><span class="tn">'+esc(secName(s))+'</span><span class="ts">'+esc(sub)+'</span></span><span class="tc">'+(n?n+' בקשות':'בקרוב')+'</span></button>';
      }).join('');
      el.querySelectorAll('.topic').forEach(function(b){ b.addEventListener('click', function(){ openSection(b.dataset.sec); }); });
      return;
    }
    document.getElementById('topicsTitle').textContent = 'בחר/י נושא';
    var list = inT.filter(function(r){ return (r.section||'tash')===state.sec; });
    var ph = (((data.placeholders||{})[state.track]||{})[state.sec]) || [];
    var cl = extraTopics(state.sec).length ? [] : catsOf(list);
    ph.forEach(function(c){ if(cl.indexOf(c)===-1) cl.push(c); });
    cl.sort(function(a,b){ var ia=order.indexOf(a), ib=order.indexOf(b); return (ia<0?99:ia)-(ib<0?99:ib); });
    var tiles = extraTopics(state.sec).map(function(tp){ return {c: tp.name, n: topicReqs(state.sec, tp.name).length, icon: tp.icon}; })
      .concat(cl.map(function(c){ return {c: c, n: list.filter(function(r){ return r.category===c || (r.alsoIn||[]).indexOf(c)>-1; }).length}; }));
    el.innerHTML = tiles.length ? tiles.map(function(x){
      var wide = (x.c==='איך מגישים בקשה');
      return '<button type="button" role="listitem" class="topic'+(wide?' wide':'')+'" data-cat="'+esc(x.c)+'"><span class="ti" aria-hidden="true">'+(x.icon||tIcon(x.c))+'</span><span class="tn">'+esc(x.c)+'</span><span class="tc">'+(x.n===0?'בקרוב':x.n===1?'בקשה אחת':x.n+' בקשות')+'</span></button>';
    }).join('') : '<div class="empty" style="grid-column:1 / -1">המידע בחלק הזה יתווסף בקרוב.</div>';
    el.querySelectorAll('.topic').forEach(function(b){ b.addEventListener('click', function(){ openTopic(b.dataset.cat); }); });
  }

  function hasDocs(r){ return (r.documents||[]).some(function(d){ return !d.staff; }); }
  function docProgress(r){ if(!r) return {n:0,done:0}; var c = (isObj(checks[r.id]) && checks[r.id])||{}, n=0, d=0; (r.documents||[]).forEach(function(x,i){ if(x.staff || x.cond) return; n++; if(c[i]) d++; }); return {n:n,done:d}; }


  // הדגשה: מספרים, סכומים, תקופות ותאריכים
  var NUM_RE = /((?:₪\s?)?\d[\d,.]*(?:\s?\/\s?\d[\d,.]*)*(?:\s?(?:-|–|עד)\s?\d[\d,.]*)?\s?(?:₪|%|ימי עבודה|ימי עסקים|ימים|יום|חודשים|חודש|שבועות|שבוע|שעות|שנים|שנה|ק&quot;מ|נקודות)|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{1,2}\.\d{1,2}\.\d{4})/g;
  function hl(s){ return esc(s).replace(NUM_RE, '<span class="num">$1</span>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
  // פיצול לכותרת משנה: "כותרת – טקסט" או "כותרת: טקסט"
  function splitLead(s){
    s = String(s||'');
    var best = -1, sep = '';
    [' – ', ': '].forEach(function(x){
      var i = s.indexOf(x);
      if(i>2 && i<=48 && (best<0 || i<best)){
        var before = s.slice(0,i);
        var open = (before.match(/\(/g)||[]).length, close=(before.match(/\)/g)||[]).length;
        if(open===close && !(x===': ' && /\d$/.test(before))){ best=i; sep=x; }
      }
    });
    if(best<0 || s.length-best-sep.length < 8) return null;
    if(/(,|\sאו|ובנוסף|למשל|כגון|נחשבים)$/.test(s.slice(0,best))) return null;
    return [s.slice(0,best), s.slice(best+sep.length)];
  }
  // תת-כותרות בתוך פריט: "כותרת – טקסט" / "כותרת: טקסט" בכל משפט הופכים ל"כותרת:" מודגשת בשורה משלה
  function subSplit(s){
    var best=-1, sep='';
    [' – ', ': '].forEach(function(x){
      var i=s.indexOf(x);
      if(i>1 && i<=34 && (best<0||i<best)){
        var before=s.slice(0,i);
        var open=(before.match(/\(/g)||[]).length, close=(before.match(/\)/g)||[]).length;
        if(open===close && !(x===': ' && /\d$/.test(before))){ best=i; sep=x; }
      }
    });
    if(best<0) return null;
    var lab=s.slice(0,best), rest=s.slice(best+sep.length);
    if(!rest.replace(/[\s.;]/g,'')) return null;
    if(/(,|\sאו|\sו|ובנוסף|למשל|כגון|נחשבים|כולל|של|עם|על|את|גם|רק)$/.test(lab)) return null;
    if(sep===' – ' && /^(מי ש|כל מי|אם |כאשר|כש|אפשר|ניתן|יש |אין |הבקשה|ההטבה|הזכאות)/.test(lab)) return null;
    return [lab, rest];
  }
  function subSegs(s){
    var out=[], last=0, depth=0;
    for(var i=0;i<s.length;i++){
      var ch=s.charAt(i);
      if(ch==='(') depth++; else if(ch===')') depth=Math.max(0,depth-1);
      else if((ch==='.'||ch===';') && depth===0 && s.charAt(i+1)===' '){ out.push(s.slice(last,i+1)); last=i+2; }
    }
    if(last<s.length) out.push(s.slice(last));
    return out.map(function(x){ return x.trim(); }).filter(Boolean).map(function(seg){
      var labels=[], t=seg, m;
      while(labels.length<2 && (m=subSplit(t))){ labels.push(m[0]); t=m[1]; }
      return {labels:labels, text:t};
    });
  }
  function subFmt(s){
    var segs=subSegs(String(s||''));
    if(!segs.some(function(x){ return x.labels.length; })) return hl(s);
    var out='', plainOpen=false, lastSemi=false;
    segs.forEach(function(x){
      var semi=/;\s*$/.test(x.text), t=x.text.replace(/;\s*$/,'');
      if(x.labels.length){
        if(plainOpen){ out+='</span>'; plainOpen=false; }
        if(x.labels.length>1) out+='<span class="sl sl-h">'+hl(x.labels[0])+'</span>';
        out+='<span class="sl"><b class="sl-k">'+hl(x.labels[x.labels.length-1])+':</b> '+hl(t)+'</span>';
      } else {
        if(plainOpen && !lastSemi) out+=' '+hl(t); else { if(plainOpen) out+='</span>'; out+='<span class="sl">'+hl(t); plainOpen=true; }
      }
      lastSemi=semi;
    });
    if(plainOpen) out+='</span>';
    return out;
  }
  function critItem(x){
    var sp = splitLead(x);
    var cs = /^\*\*מתי בן\/בת הזוג לא חייב\/ת לעבוד:\*\*\s*(.+)$/.exec(String(x)); /* פיצול פרטני: חמישה מצבים נפרדים, אותו נוסח */
    if(cs){ var parts = cs[1].split(/\.\s+(?=אשת חייל)/); if(parts.length>=4) return '<li><span class="lead">מתי בן/בת הזוג לא חייב/ת לעבוד</span><ul class="sub-cases">'+parts.map(function(p,i){ return '<li>'+hl(i<parts.length-1 && !/\.$/.test(p) ? p+'.' : p)+'</li>'; }).join('')+'</ul></li>'; }
    return '<li>'+(sp ? '<span class="lead">'+hl(sp[0])+'</span>'+subFmt(sp[1]) : subFmt(x))+'</li>';
  }
  // "פותחים בקשה בת"ש בטאץ'" / "לא פותחים..." – מודגש
  function boldOpen(h){
    return h.replace(/((?:לא )?פותחים(?: את)?(?: ה?בקשה)? בת&quot;ש בטאץ&#39;(?: בלבד)?)/g, '<b class="openb">$1</b>');
  }
  function secH(n, title){ return '<h3 class="plain-h">'+esc(title)+'</h3>'; }

  var ROUTE = {
    self: '💻 <b>כל הבקשה מתבצעת באתר ת"ש בטאץ\'</b> – מגישים בעצמך, כולל העלאת האישורים.',
    open: '📝 <b>באתר ת"ש בטאץ\' ממלאים רק הצהרה לפתיחת הבקשה.</b> אחרי שחתמת על ההצהרה – פונים למש"קית הת"ש, וכל המשך הטיפול מולה.',
    staff: '🤝 <b>הבקשה מתבצעת מול מש"קית הת"ש וסגל הת"ש בלבד.</b> מכינים את האישורים ופונים למש"קית.',
    auto: '✅ <b>לא צריך להגיש</b> – ההטבה ניתנת אוטומטית.',
    kself: '💻 <b>כל הבקשה מתבצעת באתר</b> – מגישים בעצמך דרך הקישור שבסוף הבקשה.',
    info: 'ℹ️ <b>את הבקשה הזו לא מגישים דרך האתר.</b> לפרטים ולעזרה – מרכז פרט גולני או סגל הת"ש ביחידה.'
  };
  /* ההנחיה הסגולה במבנה של כותרת ושורות – אותו נוסח בדיוק, מחולק לשורות */
  var ROUTE_BOX = {
    open: ['פתיחת הבקשה והמשך טיפול', 'באתר ת"ש בטאץ\' ממלאים רק הצהרה לפתיחת הבקשה.', 'אחרי שחתמת על ההצהרה – פונים למש"קית הת"ש, וכל המשך הטיפול מולה.'],
    staff: ['הגשה מול סגל הת"ש', 'הבקשה מתבצעת מול מש"קית הת"ש וסגל הת"ש בלבד.', 'מכינים את האישורים ופונים למש"קית.']
  };
  function routeHTML(r, cls){
    if(!r.route) return '';
    var txt = r.route==='other' ? '📍 <b>'+esc(r.routeTo||'')+'</b>' : ROUTE[r.route];
    return txt ? '<span class="route r-'+esc(r.route)+(cls?' '+cls:'')+'"'+(r._short && r.route!=='other'?' data-i18n-ok':'')+'>'+txt+'</span>' : '';
  }
  function submitBtn(r){
    if(!(r.links||[]).length && (r.route==='staff' || r.route==='other' || r.route==='auto' || r.route==='info')) return '<p class="route-again">'+routeHTML(r)+'</p>';
    var links = (r.links||[]).filter(function(l){ return safeUrl(l.url); });
    if(links.length && state.track!=='קבע' && !((r._orig && r._orig.links) || links).some(function(l){ return String(l.label||'').indexOf('להגשת')===0; }) && safeUrl(data.tashTouchUrl)){
      links = [{label:'להגשת הבקשה בת"ש בטאץ\'', url:data.tashTouchUrl}].concat(links);
    }
    if(links.length){
      var forNote = r.id==='k-lone-rent' ? '<p class="cta-for">משנת הקבע השנייה ואילך</p>' : '';
      return forNote + links.map(function(l,i){ var lb = String(l.label||''); if(r.route==='open' && lb.indexOf('להגשת הבקשה בת"ש בטאץ')===0) lb = lb.replace('להגשת הבקשה','לפתיחת הבקשה'); if(r.id==='s-hatash-builtin' && lb.indexOf('להגשת הבקשה בת"ש בטאץ')===0) lb = 'להעלאת האישורים בת"ש בטאץ\''; return '<a class="cta'+(i?' sec':'')+'" href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(lb)+'</a>'; }).join('')
        + (state.track==='קבע' ? '<p class="login-note'+'">'+eic('lock')+'הקישור נפתח באתר הרשמי של צה"ל ויבקש קודם הזדהות עם המשתמש האישי שלך.</p>' : '<p class="login-note">'+eic('lock')+'הקישור יבקש קודם להתחבר לת"ש בטאץ\' עם המשתמש האישי שלך.</p>');
    }
    var keva = state.track==='קבע';
    var url = safeUrl(r.submitUrl) || safeUrl(keva ? data.kevaUrl : data.tashTouchUrl);
    if(!url) return keva ? '<p class="nosubmit">ℹ️ את הבקשה הזו לא מגישים דרך ת"ש בטאץ\'. לפרטים ולעזרה אפשר לפנות למרכז פרט גולני או לסגל הת"ש ביחידה.</p>' : '';
    var label = keva ? 'להגשת הבקשה בקבע בטאץ\'' : (r.id==='s-hatash-builtin' ? 'להעלאת האישורים בת"ש בטאץ\'' : 'להגשת הבקשה בת"ש בטאץ\'');
    return '<a class="cta" href="'+esc(url)+'" target="_blank" rel="noopener">'+label+'</a><p class="login-note">'+eic('lock')+'הקישור יבקש קודם להתחבר '+(keva?'לקבע בטאץ\'':'לת"ש בטאץ\'')+' עם המשתמש האישי שלך.</p>';
  }

  /* ---------- כרטיס זכאות (חופשה שמממשים מול המפקד/ת – לא בקשת ת"ש) ---------- */
  var EI = {
    clip:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    warn:'<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
    lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    dl:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    spk:'<path d="M11 5 6 9H2v6h4l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14"/>',
    stop:'<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
    note:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    next:'<path d="m5 4 10 8-10 8Z"/><path d="M19 5v14"/>',
    upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    baby:'<path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
    wallet:'<path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14.5A1.5 1.5 0 0 1 21 9.5V12h-3.5a2 2 0 0 0 0 4H21v2.5a1.5 1.5 0 0 1-1.5 1.5H5a2 2 0 0 1-2-2V6"/>',
    handcoin:'<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
    banknote:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6 12h.01M18 12h.01"/>',
    sofa:'<path d="M20 9V6.5A2.5 2.5 0 0 0 17.5 4h-11A2.5 2.5 0 0 0 4 6.5V9"/><path d="M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z"/><path d="M5 18v2M19 18v2"/>',
    bed:'<path d="M3 5v15"/><path d="M3 9h15a3 3 0 0 1 3 3v8"/><path d="M3 16h18"/><path d="M7 9v7"/>',
    key:'<circle cx="8" cy="15" r="4"/><path d="m10.85 12.15 9.65-9.65"/><path d="m18 5 2.5 2.5"/><path d="m15 8 2 2"/>',
    homecoin:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h6.5"/><circle cx="17.5" cy="16.5" r="3.8"/><path d="M17.5 14.8v3.4"/>',
    truck:'<path d="M14 17V6.5A1.5 1.5 0 0 0 12.5 5h-9A1.5 1.5 0 0 0 2 6.5V17h2"/><path d="M14 9h3.5l3.5 4.2V17h-2"/><path d="M9.5 17h5"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
    box:'<path d="M21 8.2v7.6a1.5 1.5 0 0 1-.8 1.3l-7.4 4.1a1.6 1.6 0 0 1-1.6 0l-7.4-4.1a1.5 1.5 0 0 1-.8-1.3V8.2a1.5 1.5 0 0 1 .8-1.3l7.4-4.1a1.6 1.6 0 0 1 1.6 0l7.4 4.1a1.5 1.5 0 0 1 .8 1.3z"/><path d="M3.3 7.4 12 12.2l8.7-4.8M12 22V12.2M7.5 4.9l9 5"/>',
    car:'<path d="M5 17H3.5a1 1 0 0 1-1-1v-3.3a2 2 0 0 1 .3-1L4.6 8a2 2 0 0 1 1.7-1h8.9a2 2 0 0 1 1.5.7l2.6 3.1 2.1.6a1.5 1.5 0 0 1 1.1 1.4V16a1 1 0 0 1-1 1H19"/><path d="M9 17h6"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M3 11h16"/>',
    bus:'<rect x="4" y="3" width="16" height="15" rx="2.5"/><path d="M4 11h16M8 3v8M16 3v8"/><path d="M7 18v2.5M17 18v2.5"/><path d="M7.5 14.5h.01M16.5 14.5h.01"/>',
    luggage:'<rect x="5" y="7" width="14" height="12" rx="2"/><path d="M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/><path d="M9 11v4M15 11v4"/><path d="M8 19v2M16 19v2"/>',
    briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2"/><path d="M3 12.5h18"/>',
    calc:'<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 6.5h7"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01"/>',
    receipt:'<path d="M5 2.5v19l2.3-1.4 2.4 1.4 2.3-1.4 2.3 1.4 2.4-1.4 2.3 1.4v-19l-2.3 1.4-2.4-1.4L12 3.9 9.7 2.5 7.3 3.9z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',
    shirt:'<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z"/>',
    chat:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.3 9.6 9.6 0 0 1-3.6-.7L3 20.5l1.5-4.2A7.9 7.9 0 0 1 3 11.5a8.4 8.4 0 0 1 9-8.3 8.4 8.4 0 0 1 9 8.3z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/>',
    book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    tooth:'<path d="M7.5 3C5 3 3.5 4.8 3.5 7.2c0 2.8 1.4 4.2 1.9 6.6.4 2 .9 7.2 2.6 7.2 1.5 0 1.6-3.9 2.6-5.4.6-.8 2.2-.8 2.8 0 1 1.5 1.1 5.4 2.6 5.4 1.7 0 2.2-5.2 2.6-7.2.5-2.4 1.9-3.8 1.9-6.6C20.5 4.8 19 3 16.5 3c-1.8 0-2.7 1-4.5 1s-2.7-1-4.5-1z"/>',
    wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    shield:'<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
    star:'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
    mountain:'<path d="M8 4 2.5 19h19L15.5 9l-3.2 4.6z"/>',
    thermo:'<path d="M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z"/><path d="M12 15v-4"/>',
    blocks:'<rect x="3.5" y="12.5" width="7.5" height="7.5" rx="1.2"/><rect x="13" y="12.5" width="7.5" height="7.5" rx="1.2"/><rect x="8.2" y="3.5" width="7.5" height="7.5" rx="1.2"/>',
    handheart:'<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.9l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.7 2.7 0 0 0 16 4a2.8 2.8 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12z"/>',
    parent:'<circle cx="9" cy="6" r="2.7"/><path d="M4.5 21v-5.5a4.5 4.5 0 0 1 9 0"/><circle cx="17" cy="12" r="2"/><path d="M14.2 21v-2.6a2.8 2.8 0 0 1 5.6 0V21"/>',
    idcard:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.5a3.4 3.4 0 0 1 6.4 0M14.5 9.5h3.5M14.5 13h3.5"/>',
    building:'<rect x="4.5" y="2.5" width="15" height="19" rx="1.5"/><path d="M10 21.5v-4h4v4"/><path d="M8.5 6.5h.01M12 6.5h.01M15.5 6.5h.01M8.5 10h.01M12 10h.01M15.5 10h.01M8.5 13.5h.01M12 13.5h.01M15.5 13.5h.01"/>',
    sprout:'<path d="M12 21v-9"/><path d="M12 12C12 8 9.5 5.5 5 5.5c0 4.5 2.5 6.5 7 6.5z"/><path d="M12 14.5c0-3.3 2.2-5.5 6-5.5 0 3.8-2.2 5.5-6 5.5z"/><path d="M8 21h8"/>',
    bolt:'<path d="M13 2.5 4.5 13.5h6.5l-1 8 8.5-11H12z"/>',
    store:'<path d="M3.5 9 5 4h14l1.5 5"/><path d="M3.5 9h17v1.5a2.8 2.8 0 0 1-5.6 0 2.8 2.8 0 0 1-5.6 0 2.8 2.8 0 0 1-5.8 0z"/><path d="M5 13.2V20h14v-6.8"/><path d="M10 20v-4h4v4"/>',
    hourglass:'<path d="M6 2.5h12M6 21.5h12"/><path d="M7.5 2.5v3.6a4 4 0 0 0 1.2 2.8L12 12l3.3-3.1a4 4 0 0 0 1.2-2.8V2.5M7.5 21.5v-3.6a4 4 0 0 1 1.2-2.8L12 12l3.3 3.1a4 4 0 0 1 1.2 2.8v3.6"/>',
    steer:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M12 14.2V21M9.8 12H3M14.2 12H21"/>',
    backpack:'<path d="M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20z"/><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6"/><path d="M8.5 21.5v-5a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v5M9 10.5h6"/>',
    give:'<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-3-6-3-6 0M12 7c2-3 6-3 6 0"/>',
    who:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M3.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5M14.5 14.3c.8-.5 1.7-.8 2.6-.8 2.4 0 4.4 1.9 4.4 5"/>',
    when:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    docs:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15.5h6"/>',
    know:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    rel:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="16" cy="16" r="3.2"/><path d="M16 14.6V16l1 .8"/>',
    coins:'<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5"/><path d="M5.5 6.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 10.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 14.5v3c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-3"/>',
    person:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>',
    cap:'<path d="M2.5 9.5L12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5V16c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-4.5M21.5 9.5v5"/>',
    plane:'<path d="M10.5 13.5L4 11l1.2-1.6 7 .6 4-4.4a2 2 0 0 1 2.9 2.8l-4.3 4 .6 7L13.8 20l-2.5-6.5-3.6 3.3.3 2.4-1.3 1-1.6-3-3-1.6 1-1.3 2.4.3z"/>',
    home:'<path d="M4 11l8-6.5 8 6.5"/><path d="M6 9.5V20h12V9.5M10 20v-5h4v5"/>',
    family:'<circle cx="8" cy="7.5" r="2.7"/><circle cx="16" cy="7.5" r="2.7"/><circle cx="12" cy="13" r="2.1"/><path d="M3 19c0-3 2.2-5.5 5-5.5 1 0 1.9.3 2.6.8M21 19c0-3-2.2-5.5-5-5.5-1 0-1.9.3-2.6.8M8.5 20.5c0-2 1.6-3.6 3.5-3.6s3.5 1.6 3.5 3.6"/>',
    candle:'<path d="M9 10h6v10.5H9z"/><path d="M12 10V8"/><path d="M12 7.6c-1.4-1-1.6-2.6 0-4.6 1.6 2 1.4 3.6 0 4.6z"/><path d="M6.5 20.5h11"/>',
    cheers:'<path d="M5 4h5l-.4 4.6a2.2 2.2 0 0 1-4.2 0zM14 4h5l-.5 4.6a2.2 2.2 0 0 1-4.1 0z"/><path d="M7.5 11v6.5M16.5 11v6.5M5.5 20h4M14.5 20h4"/>',
    rings:'<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M7.5 6.5L9 4.5l1.5 2"/>',
    stroller:'<path d="M3.5 5h2.2l1.8 9h10.3l1.7-6H7"/><path d="M13 5.5A5.5 5.5 0 0 1 19 8"/><circle cx="9" cy="18.5" r="1.8"/><circle cx="16.5" cy="18.5" r="1.8"/>',
    heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/><path d="M7 12.5h3l1.2-2 1.8 4 1.2-2H17"/>',
    bottle:'<path d="M10 2.8h4M10.5 2.8v2.6M13.5 2.8v2.6"/><path d="M9 7.5c0-1.2 1-2.1 3-2.1s3 .9 3 2.1V19a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/><path d="M9 11h2.5M9 14.5h2.5"/>',
    aid:'<rect x="3.5" y="7" width="17" height="13" rx="2"/><path d="M9 7V5h6v2M12 10.5v6M9 13.5h6"/>',
    up:'<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4.5 14.5v4a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-4"/>',
    check:'<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.7 2.7L16 9.6"/>',
    route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
    bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    moon:'<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    meal:'<path d="M3 13.5h18"/><path d="M4.5 13.5a7.5 7.5 0 0 1 15 0"/><path d="M12 6V4.5M2.5 17h19M7 20h10"/>',
    phone:'<rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pin:'<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'
  };
  function esvg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(EI[k]||'')+'</svg>'; }
  function eic(k){ return '<span class="eic" aria-hidden="true">'+esvg(k)+'</span>'; }
  window.__tashEsvg = esvg; window.__tashEic = eic;
  [['fsIc1','upload'],['fsIc2','eye'],['fsIc3','upload']].forEach(function(p){ var e=document.getElementById(p[0]); if(e){ e.setAttribute('aria-hidden','true'); e.innerHTML=esvg(p[1]); } });
  function entH(k, t){ return '<h3 class="plain-h ent-h" data-ic="'+k+'">'+esc(t)+'</h3>'; }
  function entHTML(r){
    var e = r.ent; if(!e) return '';
    var h = '';
    if(e.give && e.give.length) h += '<section class="sec ent-s">'+entH('give','מה הזכאות נותנת?')+'<ul class="ent-give">'+e.give.map(function(g){ return '<li><span class="eg-t">'+hl(g.t)+'</span><b class="eg-v">'+esc(g.v)+'</b></li>'; }).join('')+'</ul>'+(e.giveNote?'<p class="ent-p ent-note">'+hl(e.giveNote)+'</p>':'')+'</section>';
    if(e.who) h += '<section class="sec ent-s">'+entH('who','למי הזכאות מתאימה?')+'<p class="ent-p">'+hl(e.who)+'</p></section>';
    if(e.when) h += '<section class="sec ent-s">'+entH('when','מתי ניתן לממש?')+'<p class="ent-p">'+hl(e.when)+'</p></section>';
    if(e.docs) h += '<section class="sec ent-s">'+entH('docs','אילו אישורים צריך?')+'<p class="ent-p">'+hl(e.docs)+'</p></section>';
    if(e.know && e.know.length) h += '<section class="sec ent-s">'+entH('know','חשוב לדעת')+'<ul class="crit ent-know">'+e.know.map(function(x){ return '<li>'+hl(x)+'</li>'; }).join('')+'</ul></section>';
    return h;
  }
  function relatedHTML(r){
    var L = (r.related||[]).filter(function(x){ var o = byId(x.id); return o && inTrack(o); });
    if(!L.length) return '';
    return '<section class="sec ent-s">'+entH('rel','זכאויות נוספות שכדאי להכיר')+'<div class="ent-rel">'+L.map(function(x){
      return '<button type="button" class="ent-go" data-faq-open="'+esc(x.id)+'"><span class="ent-l">'+esc(x.label||byId(x.id).title)+'</span><span aria-hidden="true">‹</span></button>';
    }).join('')+'</div></section>';
  }
  function infoLinksHTML(r){
    return (r.infoLinks||[]).filter(function(x){ return x.page==='errands' && data.errands; }).map(function(x){
      return '<p class="ent-more"><button type="button" class="ent-go" data-errands><span class="err-il sm" aria-hidden="true"></span><span class="ent-l">'+esc(x.label)+'</span><span aria-hidden="true">‹</span></button></p>';
    }).join('');
  }
  function entText(r){
    var e = r.ent; if(!e) return [];
    return (e.give||[]).map(function(g){ return g.t+' '+g.v; }).concat([e.giveNote||'', e.who||'', e.when||'', e.docs||''], e.know||[]);
  }
  /* ימי סידורים – מקור אחד (data.errands) לעמוד המלא ולהפניות */
  function errandsCard(text){
    var E = data.errands; if(!E) return '';
    var t = (E.briefs||{})[text] || text || E.sub;
    return '<aside class="err-card" aria-label="'+esc(E.title)+'"><span class="err-il" aria-hidden="true"></span><span class="err-c"><b class="err-ct">'+esc(E.title)+'</b><span class="err-cs">'+esc(t)+'</span>'+
      '<button type="button" class="err-more" data-errands>למידע נוסף <span aria-hidden="true" dir="ltr">‹</span></button></span></aside>';
  }
  function errandsPtr(){ return errandsCard(''); }
  function knowTile(id){ return ((data.know||{}).tiles||[]).filter(function(t){ return t.id===id; })[0]; }
  function knowCard(id){
    if(id==='errands') return errandsCard('');
    var t = knowTile(id); if(!t) return '';
    return '<aside class="err-card" aria-label="'+esc(t.title)+'"><span class="err-il kp-il" aria-hidden="true"><img src="'+esc(t.il)+'" alt="" width="480" height="360"></span><span class="err-c"><b class="err-ct">'+esc(t.title)+'</b><span class="err-cs">'+esc(t.sub)+'</span>'+
      '<button type="button" class="err-more" data-know-open="'+esc(id)+'">למידע נוסף <span aria-hidden="true" dir="ltr">‹</span></button></span></aside>';
  }
  function kwHit(n, list){ return (list||[]).some(function(k){ k = norm(k); return k && (n.indexOf(k)>-1 || (n.length>=4 && k.indexOf(n)>-1)); }); }
  function knowMatches(q){
    if(state.track!=='סדיר') return [];
    var n = norm(q).replace(/["']/g,''); if(n.length<3) return [];
    var out = errandsMatch(q) ? ['errands'] : [];
    var KP = data.knowPages||{};
    Object.keys(KP).forEach(function(id){ if(kwHit(n, KP[id].kw)) out.push(id); });
    return out;
  }
  function errandsMatch(q){
    var E = data.errands; if(!E || state.track!=='סדיר') return false;
    var n = norm(q).replace(/["']/g,''); if(n.length<3) return false;
    return (E.kw||[]).some(function(k){ k = norm(k); return n.indexOf(k)>-1 || (n.length>=4 && k.indexOf(n)>-1); });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-errands]'); if(!b) return;
    e.preventDefault(); if(window.__tashErrands) window.__tashErrands();
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-know-open]'); if(!b) return;
    e.preventDefault(); if(window.__tashKnowOpen) window.__tashKnowOpen(b.getAttribute('data-know-open'));
  });

  /* חלקי כרטיס משותפים – אותו HTML לכרטיס הרגיל ולתבנית החדשה (v2) */
  function docsInner(r){
    var p = docProgress(r), c = (isObj(checks[r.id]) && checks[r.id])||{}, id = esc(r.id);
    var staffDocs = (r.documents||[]).filter(function(d){ return d.staff; });
    var docLi = function(d,i){ return '<li><label><input type="checkbox" data-r="'+id+'" data-i="'+i+'"'+(c[i]?' checked':'')+'><span><span class="dn">'+esc(d.name)+'</span>'+(d.note?'<span class="dnote">'+hl(d.note)+'</span>':'')+'</span></label></li>'; };
    var genHtml = '', condHtml = '';
    var lastG = null, openUl = false;
    (r.documents||[]).forEach(function(d,i){
      if(d.staff) return;
      if(!d.cond){ genHtml += docLi(d,i); return; }
      var g = d.cgrp || '';
      if(g !== lastG || !openUl){
        if(openUl) condHtml += '</ul>';
        if(g) condHtml += '<h5 class="cond-sub">'+esc(g)+'</h5>';
        condHtml += '<ul class="docs">'; openUl = true; lastG = g;
      }
      condHtml += docLi(d,i);
    });
    if(openUl) condHtml += '</ul>';
    return (p.n?'<div class="prog"><span id="pt-'+id+'">'+p.done+' מתוך '+p.n+' מוכנים</span><span class="bar" aria-hidden="true"><i id="pb-'+id+'" style="width:'+Math.round(p.done/p.n*100)+'%"></i></span></div>':'')+
      (genHtml?'<ul class="docs">'+genHtml+'</ul>':'')+
      (condHtml?'<div class="condbox"><h4 class="cond-h">'+(genHtml?'אישורים נוספים (רק אם רלוונטי למצב שלך)':'האישורים תלויים במצב שלך – מביאים רק את מה שרלוונטי')+'</h4>'+condHtml+'</div>':'')+
      (hasDocs(r)?'<button class="small-btn" data-copy="'+id+'">'+eic('clip')+'העתקת רשימת האישורים</button><span class="sr" aria-live="polite" id="cp-'+id+'"></span>':'')+
      ((r.later||[]).length?'<div class="laterbox"><b class="k">'+eic('next')+'אחרי האישור</b><ul>'+r.later.map(function(x){ return '<li>'+hl(x)+'</li>'; }).join('')+'</ul></div>':'')+
      (staffDocs.length?'<div class="staffbox"><b class="k">'+eic('note')+'באחריות סגל הת"ש – לא צריך להביא בעצמך</b><ul>'+staffDocs.map(function(d){ return '<li><b>'+esc(d.name)+'</b>'+(d.note?' – '+hl(d.note):'')+'</li>'; }).join('')+'</ul></div>':'');
  }
  function formsInner(r){
    var anyCmd = r.forms.some(function(f){ return f.cmd; });
    return (r.formsNote?'<p class="formwarn">'+eic('warn')+'<b>'+esc(r.formsNote)+'</b></p>':'<p>'+(r.forms.length===1?'זה הטופס שצריך למלא לבקשה הזו:':'אלה הטפסים שצריך למלא לבקשה הזו:')+'</p>')+
      '<ul class="forms">'+r.forms.map(function(f){
        return '<li><a class="formdl" href="'+esc(f.url)+'" data-name="'+esc(f.dl)+'" target="_blank" rel="noopener">'+
          '<span class="ic" aria-hidden="true">'+esvg('docs')+'</span><span><span class="fn">'+esc(f.name)+'</span>'+
          (f.note?'<span class="fnote">'+hl(f.note)+'</span>':'')+
          '<small>'+(f.who?'ממלא/ת: '+esc(f.who):'ממלא/ת: את/ה')+' · PDF</small></span>'+
          '<span class="dl">פתיחה '+eic('dl')+'</span></a></li>';
      }).join('')+'</ul>'+
      '<p class="formnote">לחיצה על טופס מאפשרת לשמור אותו בטלפון, להדפיס, לשלוח או לצפות בו.</p><p class="formnote"><b>'+eic('pen')+'אחרי שממלאים וחותמים</b> – מעבירים את הטופס למש"קית הת"ש / לסגל הת"ש ביחידה.</p>'+
      (anyCmd?'<div class="staffbox"><b class="k">'+eic('note')+'חתימת מפקד בטופס – באחריות סגל הת"ש</b>בחלק מהטפסים יש מקום לחתימה או להמלצה של מפקד. את החלק הזה סגל הת"ש משלים – את/ה ממלא/ת וחותם/ת רק על החלק שלך.</div>':'');
  }
  function howInner(r, extra){
    var id = esc(r.id), h = '';
    if(r.submitTo) h += '<p class="howto">'+boldOpen(hl(r.submitTo))+'</p>';
    if(extra) h += extra;
    if(/30 ימים (להביא|להעלות)/.test((r._orig && r._orig.processingTime) || r.processingTime || '')) h += '<div class="icsrow"><b class="ics-h">'+eic('cal')+'תזכורת ביומן להעלאת האישורים</b>'+
      '<p class="ics-t">יש 30 ימים להעלות את האישורים, <b>מהיום שחתמת על הצהרת פתיחת הבקשה</b>. התזכורת תקפוץ 3 ימים לפני שהזמן נגמר.</p>'+
      '<label for="icsd-'+id+'">מתי חתמת על הצהרת פתיחת הבקשה?</label><input type="date" id="icsd-'+id+'" value="'+todayISO()+'">'+
      '<button type="button" class="small-btn" data-ics="'+id+'">הוספת תזכורת ליומן</button><span class="ics-n" id="ics-'+id+'" aria-live="polite"></span></div>';
    if(r.steps && r.steps.length) h += '<ol class="crit">'+r.steps.map(critItem).join('')+'</ol>';
    if(r.processingTime || r.validity){
      h += '<div class="facts">'+
        (r.processingTime?'<div class="fact"><small>'+eic('clock')+'זמן טיפול</small>'+hl(r.processingTime)+'</div>':'')+
        (r.validity?'<div class="fact"><small>'+eic('cal')+'תוקף</small>'+hl(r.validity)+'</div>':'')+'</div>';
    }
    return h;
  }
  function richBlock(bk, noTitle){
    var h = '';
    if(bk.title && !noTitle) h += '<h4 class="rich-h">'+esc(bk.title).replace(/\n/g,'<br>')+'</h4>';
    if(bk.lead) h += '<p class="rich-lead">'+esc(bk.lead)+'</p>';
    if(bk.type==='prices'){
      h += '<div class="pr-list">'+(bk.rows||[]).map(function(row){
        return '<div class="pr-card pr-'+esc(row.tone)+'"><div class="pr-who">'+esc(row.who)+'</div>'+
          '<div class="pr-grid">'+
            '<div class="pr-hd"></div><div class="pr-hd">קיץ וחגים</div><div class="pr-hd">שאר השנה</div>'+
            '<div class="pr-rowh">מלון מבוקש</div><div class="pr-v">'+esc((row.v||[])[0])+'</div><div class="pr-v">'+esc((row.v||[])[1])+'</div>'+
            '<div class="pr-rowh">מלון רגיל</div><div class="pr-v">'+esc((row.v||[])[2])+'</div><div class="pr-v">'+esc((row.v||[])[3])+'</div>'+
          '</div>'+(row.note?'<p class="pr-note">'+esc(row.note)+'</p>':'')+'</div>';
      }).join('')+'</div>';
    } else if(bk.type==='lines'){
      h += '<ul class="rich-lines">'+(bk.lines||[]).map(function(ln){
        var body = esc(ln.text).replace(/\*\*(.+?)\*\*/g, '<b class="rl-b">$1</b>');
        return '<li class="rl'+(ln.tone?' pr-'+esc(ln.tone):'')+'"><b class="rl-lab">'+esc(ln.label)+':</b> '+body+'</li>';
      }).join('')+'</ul>';
    } else if(bk.type==='table'){
      var cell = function(t){ return esc(t).replace(/\*\*(.+?)\*\*/g, '<b class="rl-b">$1</b>'); };
      h += '<div class="rt-wrap"><table class="rich-table"><thead><tr>'+(bk.head||[]).map(function(c){ return '<th scope="col">'+esc(c)+'</th>'; }).join('')+'</tr></thead><tbody>'+
        (bk.rows||[]).map(function(row){ return '<tr>'+row.map(function(c,i){ return i===0 ? '<th scope="row">'+cell(c)+'</th>' : '<td>'+cell(c)+'</td>'; }).join('')+'</tr>'; }).join('')+
        '</tbody></table></div>'+(bk.note?'<p class="pr-note">'+cell(bk.note)+'</p>':'');
    } else if(bk.type==='items'){
      h += '<ul class="rich-items">'+(bk.items||[]).map(function(it){
        return '<li><span class="ri-when">'+esc(it.when)+'</span><span class="ri-what">'+(it.amount?'<b class="ri-amt">'+esc(it.amount)+'</b> ':'')+esc(it.text||'')+'</span></li>';
      }).join('')+'</ul>';
    }
    return h;
  }

  /* ================================================================
     תבנית כרטיס v2 – חשיפה הדרגתית (פיילוט)
     רובד 1: מה זה נותן, למי, נתונים מרכזיים, בדיקת התאמה.
     רובד 2: אזורים נפתחים ("כל מה שצריך לדעת"), ואז כפתור ההגשה.
     התוכן נלקח מהשדות הקיימים של הבקשה (שום טקסט מקצועי לא מועתק).
     התוכנית לכל כרטיס: data.cardV2.plans[id]; בלי תוכנית – תוכנית אוטומטית.
     ================================================================ */
  var V2NUM = /^(?:יש\s+)?((?:עד|לפחות|תוך|מעל)?\s*\d[\d,.]*(?:-\d[\d,.]*)?\s*(?:₪|%|ימי עבודה|ימים|יום|שעות|שעה|חודשים|חודש|שנים|שנה|לילות|בחינות|פעמים)(?![\u0590-\u05FF]))(.*)$/;
  var V2STATT = {'היקף הזכאות':'משך החופשה','זמן טיפול':'זמן טיפול','תקופת ההחזר':'תקופת ההחזר'};
  var V2OPEN = {};   // אזורים פתוחים לכל כרטיס – בזיכרון בלבד, כדי שחזרה לכרטיס תשמור את המצב
  function v2On(r){ var C = data.cardV2; return !!(C && (C.all || (Array.isArray(C.ids) && C.ids.indexOf(r.id) > -1))); }
  /* נתיב לשדה: "guide/0/a", "rich/blocks/0/lines/1/text", "notes#מילים מתוך משפט" */
  function v2Get(r, path){
    if(!path) return null;
    var m = String(path).split('#'), v = r;
    m[0].split('/').forEach(function(k){ if(v != null) v = v[/^\d+$/.test(k) ? +k : k]; });
    if(m[1] != null){ var s = v2Sentences(v).filter(function(x){ return x.indexOf(m[1]) > -1; })[0]; return s || null; }
    return (typeof v === 'string' && v) ? v : null;
  }
  /* פיצול טקסט ארוך לרשימת משפטים – רק בגבול משפט ברור (נקודה ורווח לפני אות) */
  function v2Get2(r, path){ var v = r; String(path||'').split('/').forEach(function(k){ if(v != null) v = v[/^\d+$/.test(k) ? +k : k]; }); return v; }
  function v2Sentences(t){
    if(typeof t !== 'string' || !t) return [];
    var out = [], last = 0, re = /\.\s+(?=[\u0590-\u05FFA-Za-z(])/g, m;
    while((m = re.exec(t))){
      var pre = t.slice(Math.max(0, m.index-2), m.index);   /* לא מפצלים אחרי קיצור כמו מ"ב. או אות בודדת */
      if(pre.length < 2 || /["'׳״.\s]/.test(pre)) continue;
      out.push(t.slice(last, m.index+1).trim()); last = m.index + m[0].length;
    }
    out.push(t.slice(last).trim());
    return out.filter(Boolean);
  }
  function v2Plan(r){
    var P = ((data.cardV2||{}).plans||{})[r.id];
    if(P) return P;
    /* תוכנית אוטומטית – לשימוש עתידי בשאר הכרטיסים */
    var g = [];
    if((r.eligibility||[]).length) g.push({k:'elig'});
    if((r.documents||[]).length || (r.forms||[]).length) g.push({k:'docs'});
    if(r.submitTo || (r.steps||[]).length || r.processingTime || r.validity) g.push({k:'how'});
    if(r.tables) g.push({k:'tables'});
    if(r.rich) (r.rich.blocks||[]).forEach(function(b,i){ if(b.title) g.push({k:'rich', blocks:[i]}); });
    else if(r.notes) g.push({k:'notes'});
    g.push({k:'faq'});
    return {give:{from:'summary'}, groups:g};
  }
  var V2T = {
    elig:   ['תנאי הזכאות', '', 'check'],
    guide:  ['מה כוללת הזכאות?', '', 'give'],
    docs:   ['מסמכים נדרשים', '', 'docs'],
    how:    ['איך מגישים את הבקשה?', '', 'route'],
    notes:  ['חשוב לדעת', '', 'know'],
    tables: ['סכומים והיקף הסיוע', 'התקרות החודשיות', 'coins'],
    rich:   ['', '', 'info'],
    faq:    ['שאלות נפוצות', '', 'q']
  };
  var V2IC = {
    check:'<circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.7 2.7L16 9.6"/>',
    give:'<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-3-6-3-6 0M12 7c2-3 6-3 6 0"/>',
    docs:'<path d="M9 4h6v3H9z"/><path d="M8 5H6v16h12V5h-2"/><path d="M9 11h6M9 14.5h6M9 18h4"/>',
    route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
    know:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    info:'<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5"/>',
    coins:'<ellipse cx="12" cy="6.5" rx="6.5" ry="2.5"/><path d="M5.5 6.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 10.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4"/>',
    table:'<path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/>',
    when:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    who:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M3.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5M14.5 14.3c.8-.5 1.7-.8 2.6-.8 2.4 0 4.4 1.9 4.4 5"/>',
    cancel:'<circle cx="12" cy="12" r="8.5"/><path d="m9 9 6 6M15 9l-6 6"/>',
    star:'<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>',
    new:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
    q:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17v.4"/>'
  };
  function v2Svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(V2IC[k]||V2IC.info)+'</svg>'; }
  function v2Body(r){
    var P = v2Plan(r), id = esc(r.id), h = '';
    if(r.subtitle) h += '<p class="v2-subt">'+esc(r.subtitle)+'</p>';
    /* ---- רובד 1: המידע המרכזי – בלוקים עם כותרת אזור (רמה 2) ---- */
    var key = '', nBlk = 0;
    function blk(t, body, cls){ nBlk++; return '<section class="v2-blk'+(cls?' '+cls:'')+'">'+(t?'<h4 class="v2-bh">'+esc(t)+'</h4>':'')+'<div class="v2-bb">'+body+'</div></section>'; }
    var give = P.give && v2Get(r, P.give.from);
    /* תרגום מקוצר: הכרטיס בעברית, והתקציר בשפה שנבחרה – באותו כיוון כמו בכרטיס הרגיל */
    var SLg = (r._short && P.give && P.give.from==='summary') ? ' lang="'+esc(r._short)+'" dir="ltr"' : '';
    var facts = (P.facts||[]).map(function(f){ var t = v2Get(r, f.from); return t ? {l:f.label, t:t, ns:!!f.noStat} : null; }).filter(Boolean);
    var hasEnt = !!(P.entGive && r.ent && (r.ent.give||[]).length);
    var STAT = [], REST = [];
    facts.forEach(function(f){ var tx = String(f.t).replace(/\*\*/g,''), k = tx.indexOf(';'); if(f.l && !f.ns && V2NUM.test(tx.trim())){ f.v = k > -1 ? String(f.t).slice(0, String(f.t).indexOf(';')) : f.t; f.n = k > -1 ? String(f.t).slice(String(f.t).indexOf(';')+1).trim() : ''; STAT.push(f); } else REST.push(f); });
    var whoT = P.who ? v2Get(r, P.who.from) : '', leads = [];
    if(P.who && P.who.leadsOf) (P.who.pick||[]).forEach(function(i){ var x = ((r[P.who.leadsOf]||[])[i]); var sp = x && splitLead(x); if(sp) leads.push(sp[0]); });
    if(P.who && Array.isArray(P.who.chips)) leads = leads.concat(P.who.chips.map(String));
    var onlyGive = give && !(whoT || leads.length) && !facts.length && !hasEnt;
    if(onlyGive) key += '<p class="v2-plain"'+SLg+'>'+hl(give)+'</p>';
    else if(give) key += blk(P.give.title||'מה הבקשה נותנת?', '<p class="v2-kp"'+SLg+'>'+hl(give)+'</p>');
    if(whoT || leads.length) key += blk(P.who.title||'למי הבקשה מתאימה?',
        (whoT?'<p class="v2-kp">'+hl(whoT)+'</p>':'')+
        (leads.length?'<ul class="v2-rows'+(leads.length>=4 && leads.every(function(l){ return String(l).length<=26; })?' cols':'')+'">'+leads.map(function(l){ return '<li>'+hl(l)+'</li>'; }).join('')+'</ul>':'')+
        (P.who.note?'<p class="v2-kn">'+esc(P.who.note)+'</p>':''));
    if(hasEnt) key += blk(P.entGive.title||'מה הזכאות נותנת?', '<ul class="v2-eg">'+r.ent.give.map(function(g){ return '<li><span class="v2-el">'+hl(g.t)+'</span><b class="v2-ev">'+esc(g.v)+'</b></li>'; }).join('')+'</ul>'+(r.ent.giveNote?'<p class="v2-kn">'+hl(r.ent.giveNote)+'</p>':''));
    if(STAT.length){
      var one = STAT.length === 1;
      var sT = P.factsTitle || (one ? (V2STATT[STAT[0].l] || STAT[0].l) : (STAT.every(function(f){ return /זמן|תוקף|לוחות/.test(f.l); }) ? 'זמני טיפול ותוקף' : 'נתונים מרכזיים'));
      var longN = [];
      var cells = STAT.map(function(f){
        var raw = String(f.v||f.t).replace(/\*\*/g,'').trim(), mm = raw.match(V2NUM);
        var val = mm ? mm[1].trim() : raw, rest = mm ? mm[2].replace(/^[\s,–-]+/,'').trim() : '';
        var note = [rest, f.n].filter(Boolean).join('; ');
        if(note.length > 34){ longN.push([f.l, note]); note = ''; }
        return '<li>'+(one && sT === f.l ? '' : '<span class="v2-sl">'+esc(f.l)+'</span>')+'<span class="v2-sv">'+esc(val)+'</span>'+(note?'<span class="v2-sn">'+hl(note)+'</span>':'')+'</li>';
      }).join('');
      key += blk(sT, '<ul class="v2-stats'+(one?' one':'')+'">'+cells+'</ul>'+longN.map(function(x){ return '<p class="v2-sx">'+(one?'':'<b>'+esc(x[0])+':</b> ')+hl(x[1])+'</p>'; }).join(''), 'stats');
    }
    REST.forEach(function(f){
      if(f.l && f.l.length > 30){ key += blk('', '<p class="v2-kp"><b>'+esc(f.l)+':</b> '+hl(f.t)+'</p>', 'note'); return; }
      if(f.l){ key += blk(f.l, '<p class="v2-kp">'+hl(f.t)+'</p>', 'note'); return; }
      var sp = splitLead(f.t);
      key += sp ? blk(sp[0], '<div class="v2-kp">'+subFmt(sp[1])+'</div>', 'note') : blk('', '<p class="v2-kp">'+hl(f.t)+'</p>', 'note');
    });
    facts = REST;
    if(key) h += '<section class="v2-key'+(onlyGive?' plain':'')+'" aria-label="המידע המרכזי">'+key+'</section>';
    h += infoLinksHTML(r);
    h += howBoxV2(r);
    /* בדיקת ההתאמה – מיד אחרי המידע המרכזי */
    if((r.questions||[]).length) h += '<div class="v2-quiz"><button class="cta" data-quiz="'+id+'">בדיקת התאמה לקריטריונים</button><p class="v2-qn">הבדיקה עוזרת להתמצא, והיא לא אישור זכאות.</p><div id="qz-'+id+'" aria-live="polite"></div></div>';
    /* ---- רובד 2: אזורים נפתחים ---- */
    var used = {}, secs = [];
    (P.groups||[]).forEach(function(g, gi){
      var T = V2T[g.k] || V2T.notes, title = g.title || T[0], sub = g.sub != null ? g.sub : T[1], ic = g.ic || T[2], body = '';
      if(g.k==='elig'){
        if(g.lead && v2Get(r, g.lead)) body += '<p class="v2-lead">'+esc(v2Get(r, g.lead))+'</p>';
        body += '<ul class="crit">'+(r.eligibility||[]).map(critItem).join('')+'</ul>';
        if(g.withMore && r.more && (r.more.items||[]).length) body += '<h5 class="v2-sh">'+esc(r.more.title||'פירוט נוסף')+'</h5><ul class="crit">'+r.more.items.map(critItem).join('')+'</ul>';
        if(!(r.eligibility||[]).length) body = '';
      } else if(g.k==='more'){
        if(r.more && (r.more.items||[]).length) body = '<ul class="crit">'+r.more.items.map(critItem).join('')+'</ul>';
        if(!g.title && r.more) title = r.more.title;
      } else if(g.k==='guide'){
        var G = (r.guide||[]).filter(function(x,i){ return !g.idx || g.idx.indexOf(i) > -1; });
        if(G.length) body = '<dl class="v2-qa">'+G.map(function(x){ return '<div><dt>'+esc(x.q)+'</dt><dd>'+hl(x.a)+'</dd></div>'; }).join('')+'</dl>';
      } else if(g.k==='docs'){
        if(!g.title && (r.forms||[]).length) title = 'מסמכים וטפסים';
        if(hasDocs(r) || (r.documents||[]).some(function(d){ return d.staff; })) body += docsInner(r);
        if((r.forms||[]).length) body += '<h5 class="v2-sh">טפסים למילוי – להורדה</h5>'+formsInner(r);
      } else if(g.k==='how'){
        var extra = '';
        if(g.fromNotes){ var S = v2Sentences(r.notes).filter(function(x){ return g.fromNotes.some(function(m){ return x.indexOf(m) > -1; }); }); S.forEach(function(x){ used[x] = 1; }); if(S.length) extra = '<ul class="crit">'+S.map(critItem).join('')+'</ul>'; }
        if(r.submitTo || extra || (r.steps||[]).length || r.processingTime || r.validity) body = howInner(r, extra);
        if(g.notesAll && r.notes){ body += '<p class="warnbox"><b class="k">'+eic('warn')+'חשוב לדעת</b>'+hl(r.notes)+'</p>'; used.__all = 1; }
      } else if(g.k==='notes'){
        if(r.notes && !used.__all){
          var L = v2Sentences(r.notes).filter(function(x){ return !used[x]; });
          if(L.length > 1) body = '<ul class="crit">'+L.map(critItem).join('')+'</ul>';
          else if(L.length) body = '<p class="v2-p">'+hl(L[0])+'</p>';
        }
        if(g.withValidity && r.validity) body = '<div class="facts"><div class="fact"><small>'+eic('cal')+'תוקף</small>'+hl(r.validity)+'</div></div>' + body;
      } else if(g.k==='tables'){
        var TB = r.tables;
        if(TB && TB.groups){
          if(!g.title && TB.title) title = TB.title;
          body = (TB.note?'<p class="tbl-note">'+hl(TB.note)+'</p>':'')+TB.groups.map(function(x){ return '<h5 class="tbl-h">'+esc(x.title)+'</h5><img class="tbl-img" src="'+esc(x.img)+'" alt="'+esc(x.alt||x.title)+'" loading="lazy">'; }).join('');
        }
      } else if(g.k==='rich'){
        var B = (r.rich && r.rich.blocks) || [];
        (g.blocks||[]).forEach(function(bi, n){ var bk = B[bi]; if(!bk) return; if(n===0 && !g.title && bk.title){ var tl = String(bk.title).split('\n'); title = tl[0]; if(g.sub == null) sub = tl[1] || ''; body += richBlock(bk, true); } else body += richBlock(bk); });
      } else if(g.k==='text'){
        var tx = v2Get(r, g.from); if(tx) body = '<p class="v2-p">'+hl(tx)+'</p>';
      } else if(g.k==='list'){
        var LL = v2Get2(r, g.from); if(Array.isArray(LL) && LL.length) body = '<ul class="crit">'+LL.map(critItem).join('')+'</ul>';
      } else if(g.k==='related'){
        var RL = (r.related||[]).filter(function(x){ var o = byId(x.id); return o && inTrack(o); });
        if(RL.length) body = '<div class="ent-rel">'+RL.map(function(x){ return '<button type="button" class="ent-go" data-faq-open="'+esc(x.id)+'"><span class="ent-l">'+esc(x.label||byId(x.id).title)+'</span><span aria-hidden="true">‹</span></button>'; }).join('')+'</div>';
      } else if(g.k==='calc'){
        body = calcHTML(r).replace(/<h3 class="plain-h"[^>]*>[\s\S]*?<\/h3>/,'');
        if(!g.title && r.calc) title = r.calc.title || 'מחשבון';
      } else if(g.k==='faq'){
        var F = (Array.isArray(data.faq)?data.faq:[]).filter(function(f){ return f && f.q && f.a && Array.isArray(f.ids) && f.ids.indexOf(r.id) > -1; });
        if(F.length) body = '<dl class="v2-qa v2-faq">'+F.map(function(f){
          var lines = String(f.a).split('\n');
          if(f.split && lines.length>1 && lines.every(function(l){ return /^\*\*[^*]+\*\*/.test(l); })){
            return '<div><dt>'+esc(f.q)+'</dt><dd class="fa-split">'+lines.map(function(l){
              var m = l.match(/^\*\*([^*]+?)\*\*\s*(.*)$/); var h = m[1].replace(/[:：]\s*$/,'');
              return '<span class="fa-sec"><b class="fa-h">'+hl(h)+'</b><span class="fa-b">'+hl(m[2])+'</span></span>';
            }).join('')+'</dd></div>';
          }
          return '<div><dt>'+esc(f.q)+'</dt><dd>'+lines.map(function(l){ return '<span class="fa-l">'+hl(l).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</span>'; }).join('')+'</dd></div>';
        }).join('')+'</dl>';
      }
      if(body) secs.push({key: g.k+(g.blocks?g.blocks.join('-'):'')+'-'+gi, title:title, sub:sub, ic:ic, body:body});
    });
    if(secs.length){
      var open = Object.assign({}, V2OPEN[r.id] || {}), q = state.q && state.q.trim() ? norm(state.q).replace(/["'׳״]/g,'').split(/\s+/).filter(function(w){ return w.length > 1; }) : [];
      /* מגיעים מחיפוש: נפתחים האזורים שבהם נמצאו מילות החיפוש */
      if(q.length) secs.forEach(function(s){ var t = norm(String(s.body+' '+s.title).replace(/<[^>]+>/g,' ')).replace(/["'׳״]/g,''); if(q.some(function(w){ return t.indexOf(w) > -1; })) open[s.key] = 1; });
      var all = secs.every(function(s){ return open[s.key]; });
      var one = secs.length === 1;
      if(one){
        h += '<section class="v2-one" aria-labelledby="v2o-'+id+'"><h4 class="v2-ot" id="v2o-'+id+'"><span class="v2-ai" aria-hidden="true">'+v2Svg(secs[0].ic)+'</span>'+esc(secs[0].title)+'</h4><div class="v2-in">'+secs[0].body+'</div></section>';
      } else {
      h += '<section class="v2-more'+(one?' one':'')+'" aria-label="'+esc(one ? secs[0].title : 'כל מה שצריך לדעת')+'">'+(one ? '' : '<div class="v2-mh"><h4 class="v2-mt" id="v2h-'+id+'">כל מה שצריך לדעת</h4>'+
        '<button type="button" class="v2-all" data-v2-all="'+id+'" aria-expanded="'+all+'">'+(all?'סגירת כל המידע':'הצגת כל המידע')+'</button></div>')+'<div class="v2-list">'+
        secs.map(function(s){
          var o = !!open[s.key], sid = 'v2-'+id+'-'+esc(s.key);
          return '<div class="v2-acc'+(o?' is-open':'')+'" data-v2-key="'+esc(s.key)+'">'+
            '<h5 class="v2-ah"><button type="button" class="v2-ab" aria-expanded="'+o+'" aria-controls="'+sid+'" data-v2-acc="'+id+'">'+
              '<span class="v2-ai">'+v2Svg(s.ic)+'</span><span class="v2-at"><span class="v2-att">'+esc(s.title)+'</span>'+(s.sub?'<span class="v2-as">'+esc(s.sub)+'</span>':'')+'</span>'+
              '<svg class="v2-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'+
            '</button></h5><div class="v2-ab-b" id="'+sid+'" role="region" aria-label="'+esc(s.title)+'"'+(o?'':' hidden')+'><div class="v2-in">'+s.body+'</div></div></div>';
        }).join('')+'</div></section>';
      }
    }
    /* ---- כפתור ההגשה / המימוש – מחוץ לאזורים ---- */
    var sb = (r.ent || P.noAct) ? '' : submitBtn(r);
    if(sb && sb.indexOf('class="route-again"') > -1) sb = '';   /* ההנחיה הסגולה כבר מופיעה בראש הכרטיס */
    if(sb) h += '<div class="v2-act">'+sb+'</div>';
    if(r.updated) h += '<p class="count" style="margin-top:.8rem">עודכן: '+esc(r.updated)+'</p>';
    h += '<button type="button" class="v2-close" data-v2-close="'+id+'"><span>סגירת הבקשה</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg></button>';
    return h;
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-v2-close]'); if(!b) return;
    var hd = document.getElementById('h-'+b.getAttribute('data-v2-close')); if(!hd) return;
    if(hd.getAttribute('aria-expanded')==='true') hd.click();
    var rm = false; try{ rm = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(_){}
    var art = hd.closest('article') || hd, top = art.getBoundingClientRect().top;
    if(top < 70 || top > innerHeight - 120) art.scrollIntoView({behavior: rm?'auto':'smooth', block:'start'});
    try{ hd.focus({preventScroll:true}); }catch(_){ hd.focus(); }
  });
  /* פתיחה וסגירה – בתנועה עדינה, כמה אזורים במקביל */
  function v2Toggle(acc, open, animate){
    var btn = acc.querySelector('.v2-ab'), body = acc.querySelector('.v2-ab-b'), rid = btn.getAttribute('data-v2-acc'), key = acc.getAttribute('data-v2-key');
    var O = V2OPEN[rid] || (V2OPEN[rid] = {}); if(open) O[key] = 1; else delete O[key];
    btn.setAttribute('aria-expanded', String(open)); acc.classList.toggle('is-open', open);
    var reduce = false; try{ reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
    if(!animate || reduce || !body.animate){ body.hidden = !open; return; }
    if(open){ body.hidden = false; var hh = body.scrollHeight; body.animate([{height:'0px', opacity:0},{height:hh+'px', opacity:1}],{duration:200, easing:'ease-out'}); }
    else { var h0 = body.scrollHeight; var an = body.animate([{height:h0+'px', opacity:1},{height:'0px', opacity:0}],{duration:160, easing:'ease-in'}); an.onfinish = function(){ if(acc.getAttribute('aria-busy')!=='x' && btn.getAttribute('aria-expanded')==='false') body.hidden = true; }; }
  }
  function v2SyncAll(card){
    var b = card.querySelector('[data-v2-all]'); if(!b) return;
    var all = [].every.call(card.querySelectorAll('.v2-ab'), function(x){ return x.getAttribute('aria-expanded')==='true'; });
    b.setAttribute('aria-expanded', String(all)); b.textContent = all ? 'סגירת כל המידע' : 'הצגת כל המידע';
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-v2-acc],[data-v2-all]'); if(!t) return;
    var card = t.closest('.card'); if(!card) return;
    if(t.hasAttribute('data-v2-all')){
      var openAll = t.getAttribute('aria-expanded')!=='true';
      card.querySelectorAll('.v2-acc').forEach(function(a){ if((a.querySelector('.v2-ab').getAttribute('aria-expanded')==='true') !== openAll) v2Toggle(a, openAll, false); });
    } else {
      var acc = t.closest('.v2-acc'); v2Toggle(acc, t.getAttribute('aria-expanded')!=='true', true);
    }
    v2SyncAll(card);
  });

  var grouped = false, compactNow = false;
  // כרטיס אחד עם נתונים שבורים לא מפיל את כל הרשימה
  function cardHTML(r){
    try{ return cardHTMLRaw(r); }
    catch(e){
      console.error('card', r && r.id, e);
      return '<article class="card"><div class="card-h" style="cursor:default"><span class="t"><h3>'+esc(r && r.title)+'</h3><span class="lede">לא הצלחנו להציג את הבקשה הזו כרגע. לפרטים אפשר לפנות למרכז פרט גולני או לסגל הת"ש ביחידה.</span></span></div></article>';
    }
  }
  /* ההנחיה הסגולה כבלוק: כותרת קצרה ואותו נוסח בדיוק */
  var ROUTE_T = {self:'הגשה עצמאית בת"ש בטאץ\'', kself:'הגשה עצמאית באתר', other:'למי פונים?', info:'למי פונים?', auto:'אין צורך להגיש בקשה'};
  /* כותרת סגולה מדויקת לפי דרך ההגשה בפועל (הנוסח עצמו לא משתנה) */
  var ROUTE_ID_T = {'s-econ-teeth':'למי פונים?','s-driving':'דרך הטיפול בבקשה','s-transport':'למי פונים?','s-leave-lone-home':'פנייה ישירה למפקד/ת','s-lone-emergency':'למי פונים?','k-loans':'למי פונים?','k-lone-interview':'אין צורך להגיש בקשה','k-lone-kenes':'אין צורך להגיש בקשה','k-lone-rent':'דרך ההגשה לפי שנת השירות בקבע','k-lone-leave':'מי מאשר את החופשה?','k-lone-flight':'הגשה דרך מרכז הבודדים','k-lone-econ':'הגשה עצמאית בצ360','k-lone-holidays':'למי פונים?'};
  function routeTitle(r){
    if(ROUTE_ID_T[r.id]) return ROUTE_ID_T[r.id];
    if(/^s-mash-/.test(r.id)) return 'פנייה ישירה למפקד/ת';
    if(r.route==='kself'){
      var u = String(((r.links||[])[0]||{}).url||'');
      if(/mofet/.test(u)) return 'הגשה עצמאית במופת';
      if(/nofesh/.test(u)) return 'הזמנה עצמאית באתר הנופש';
      if(/tash\.digital/.test(u)) return 'הגשה עצמאית בת"ש בטאץ\'';
      return 'מימוש עצמאי באתר';
    }
    return ROUTE_T[r.route] || '';
  }
  function routeBlock(r){
    var t = '', body = '';
    if(r.id==='s-hatash-builtin'){ t = 'פתיחת הבקשה והמשך טיפול'; body = '<p>פונים למש"קית הת"ש לצורך פתיחת הבקשה ומעלים את האישורים הנדרשים בת"ש בטאץ\'. המשך הטיפול מתבצע מול סגל הת"ש.</p>'; }
    else if(ROUTE_BOX[r.route]){ t = ROUTE_BOX[r.route][0]; body = ROUTE_BOX[r.route].slice(1).map(function(l){ return '<p>'+l+'</p>'; }).join(''); }
    else if(r.route==='other'){ t = routeTitle(r); body = '<p>'+esc(r.routeTo||'')+'</p>'; }
    else { t = routeTitle(r); body = '<p>'+String(ROUTE[r.route]||'').replace(/^[^\u0590-\u05FF<]+/,'')+'</p>'; }
    return '<section class="v2-blk purple route-blk r-'+esc(r.route)+'"><h4 class="v2-bh">'+esc(t)+'</h4><div class="v2-bb">'+body+'</div></section>';
  }
  /* שתי דרכי מימוש חלופיות – מעטפת סגולה אחת, בלי מספור */
  function howBoxV2(r){
    var hb = r.howBox; if(!hb) return ''; var d = hb.direct || {};
    return '<section class="v2-blk purple v2-ways"><h4 class="v2-bh">איך מממשים את ההטבה?</h4><div class="v2-bb"><p>יש שתי דרכים – בוחרים אחת:</p>'+
      '<h5 class="v2-ph">פנייה ישירה למרכז פרט גולני</h5><p>'+esc(d.text)+'</p>'+(safeUrl(d.url)?'<a class="hb-wa" href="'+esc(d.url)+'" target="_blank" rel="noopener">'+eic('chat')+esc(d.label)+'</a>':'')+
      '<p class="v2-or"><span>או</span></p>'+
      '<h5 class="v2-ph">הגשה עצמאית במופת – דרך המרכז שמתאים לך</h5><ul class="v2-ctrs">'+(hb.centers||[]).map(function(c){
        return '<li><h6 class="v2-ch">'+esc(c.name)+'</h6><p>'+(c.whoLead?'<b>'+esc(c.whoLead)+'</b> ':'')+esc(c.who)+'</p>'+(safeUrl(c.url)?'<a class="cta" href="'+esc(c.url)+'" target="_blank" rel="noopener" aria-label="להגשה דרך '+esc(c.name)+'">להגשה ↗</a>':'')+'</li>';
      }).join('')+'</ul></div></section>';
  }
  function howBoxHTML(r){
    var id = esc(r.id), h = '';
    if(r.howBox){
      var hb = r.howBox; hb.direct = hb.direct || {};
      h += '<section class="howbox" aria-labelledby="hb-'+id+'"><h3 class="howbox-h" id="hb-'+id+'">איך מגישים ומקבלים את ההטבה?</h3>'+
        '<p class="howbox-lead">יש שתי דרכים – בוחרים אחת:</p>'+
        '<div class="hb-opt"><h4 class="hb-t"><span class="hb-n" aria-hidden="true">1</span>פנייה ישירה למרכז פרט גולני</h4>'+
          '<p>'+esc(hb.direct.text)+'</p>'+
          (safeUrl(hb.direct.url)?'<a class="hb-wa" href="'+esc(hb.direct.url)+'" target="_blank" rel="noopener">'+eic('chat')+esc(hb.direct.label)+'</a>':'')+'</div>'+
        '<div class="hb-opt"><h4 class="hb-t"><span class="hb-n" aria-hidden="true">2</span>הגשה עצמאית במופת – דרך המרכז שמתאים לך</h4>'+
          '<ul class="hb-centers">'+(hb.centers||[]).map(function(c){
            return '<li><b>'+esc(c.name)+'</b><span>'+(c.whoLead?'<strong class="hb-lead">'+esc(c.whoLead)+'</strong> ':'')+esc(c.who)+'</span>'+(safeUrl(c.url)?'<a href="'+esc(c.url)+'" target="_blank" rel="noopener" aria-label="להגשה דרך '+esc(c.name)+'">להגשה ↗</a>':'')+'</li>';
          }).join('')+'</ul></div></section>';
    }
    return h;
  }
  function cardHTMLRaw(r){
    var p = docProgress(r), c = (isObj(checks[r.id]) && checks[r.id])||{}, id = esc(r.id);
    /* תרגום מקוצר: הכרטיס בעברית, והכותרת והתקציר בשפה שנבחרה */
    var SL = r._short ? ' lang="'+esc(r._short)+'" dir="ltr"' : '';
    var CP = compactNow, RI = CP ? ((data.rowIcons||{})[r.id]||'') : '', ONE = CP, LEDE = CP ? (((data.cardV2||{}).ledes||{})[r.id] || '') : '';
    var LEDE_T = LEDE && window.__tashT ? window.__tashT(LEDE) : LEDE, LEDE_A = (LEDE_T !== LEDE && window.__tashI18n) ? ' lang="'+esc(window.__tashI18n.lang)+'" dir="ltr" data-i18n-ok' : '';
    var h = '<article class="card'+(r.ent?' ent':'')+(CP?' crow':'')+(ONE?' one':'')+(v2On(r)?' v2':'')+'"'+(r._he?' lang="he" dir="rtl" data-he="1"':'')+(r._short?' data-short="1"':'')+'>'+
      '<button class="card-h" aria-expanded="false" aria-controls="b-'+id+'" id="h-'+id+'"'+(CP && r._short ? ' dir="ltr"' : '')+'>'+
        (RI?'<span class="row-i" aria-hidden="true">'+esvg(RI)+'</span>':'')+
        '<span class="t"><h3'+SL+'>'+esc(r.title)+'</h3>'+(r.subtitle?'<span class="subt">'+esc(r.subtitle)+'</span>':'')+routeHTML(r)+'<span class="meta"'+(r._short?' data-i18n-ok':'')+'>'+
          (r.category && !grouped && !state.cat?'<span class="tag">'+esc(r.category)+'</span>':'')+
          (p.n?'<span class="tag">'+(p.n===1?'מסמך אחד':p.n+' מסמכים')+'</span>':(hasDocs(r)?'<span class="tag">מסמכים לפי מצב</span>':''))+(r.selfSubmit?'<span class="tag self">אפשר להגיש בעצמך</span>':'')+
          (r.example?'<span class="tag ex">דוגמה</span>':'')+
        '</span>'+(LEDE?'<span class="lede"'+LEDE_A+'>'+esc(LEDE_T)+'</span>':'')+(!LEDE && r.summary?'<span class="lede"'+SL+'>'+esc(String(ONE?String(r.summary).replace(/^\*\*[^*]*\?\*\*\s*/,''):r.summary).replace(/\*\*/g,''))+'</span>':'')+(state.needIds && state.needWhy[r.id] ? '<span class="why" style="display:block">קשור ל: '+esc(state.needWhy[r.id].join(', '))+'</span>' : '')+'<span>'+
        '</span></span>'+
        '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'+
      '</button>'+
      '<div class="card-b" id="b-'+id+'" role="region" aria-labelledby="h-'+id+'" hidden>';
    if(CP && r.route && v2On(r)){ if(!r.howBox) h += routeBlock(r); }
    else if(CP && r.route) h += '<div class="crow-route">'+(ROUTE_BOX[r.route] ? '<span class="route r-'+esc(r.route)+' rbox">'+'<b class="rb-t">'+ROUTE_BOX[r.route][0]+'</b>'+ROUTE_BOX[r.route].slice(1).map(function(l){ return '<span class="rb-l">'+l+'</span>'; }).join('')+'</span>' : routeHTML(r))+'</div>';
    if(r._short && r._shortNote) h += '<p class="he-only short-note"'+SL+'>'+esc(r._shortNote)+'</p>';
    var sn = 0;
    if(!v2On(r)) h += howBoxHTML(r);
    if(TTS) h += '<div class="ttsbar"><button type="button" class="small-btn tts" data-tts="'+id+'" aria-pressed="false">'+eic('spk')+'הקראה</button></div>';
    if(v2On(r)){ h += v2Body(r); return h + '</div></article>'; }
    if(r.ent && r.summary) h += '<p class="callout"><b class="k">הסבר על הזכאות</b>'+hl(r.summary)+'</p>';
    h += entHTML(r);
    if(r.summary && !r.ent) h += '<p class="callout"><b class="k">הסבר על הבקשה</b>'+(r._short ? '<span'+SL+' style="display:block">'+hl(r.summary)+'</span>' : hl(r.summary))+'</p>';
    if(r.guide && r.guide.length) h += '<section class="sec guide"><dl class="guide-l">'+r.guide.map(function(g){ return '<div class="guide-i"><dt>'+esc(g.q)+'</dt><dd>'+hl(g.a)+'</dd></div>'; }).join('')+'</dl></section>';
    if(hasDocs(r)) h += '<div class="copybar"><button class="copy-top" data-copy="'+id+'">'+eic('clip')+'העתקת רשימת האישורים להודעה</button></div>';
    if(r.eligibility && r.eligibility.length) h += '<section class="sec">'+(r.eligTitle ? '<h3 class="plain-h">'+esc(r.eligTitle)+'</h3>' : secH(++sn,'מה צריך כדי לעמוד בבקשה ולהגיש אותה'))+'<ul class="crit">'+r.eligibility.map(critItem).join('')+'</ul></section>';
    h += infoLinksHTML(r);
    if(r.more && r.more.items && r.more.items.length) h += '<details class="more-d"><summary>'+esc(r.more.title||'פירוט נוסף')+'</summary><ul class="crit">'+r.more.items.map(critItem).join('')+'</ul></details>';
    h += calcHTML(r);
    if(r.tables && r.tables.groups){
      h += '<section class="sec"><h3 class="plain-h">'+esc(r.tables.title)+'</h3>'+(r.tables.note?'<p class="tbl-note">'+hl(r.tables.note)+'</p>':'')+
        r.tables.groups.map(function(g){ return '<h4 class="tbl-h">'+esc(g.title)+'</h4><img class="tbl-img" src="'+esc(g.img)+'" alt="'+esc(g.alt||g.title)+'" loading="lazy">'; }).join('')+'</section>';
    }
    if(hasDocs(r) || (r.documents||[]).some(function(d){ return d.staff; })) h += '<section class="sec">'+secH(++sn,'אישורים ומסמכים שצריך לצרף')+docsInner(r)+'</section>';
    if(r.forms && r.forms.length) h += '<section class="sec">'+secH(++sn,'טפסים למילוי – להורדה')+formsInner(r)+'</section>';
    if(r.submitTo || (r.steps && r.steps.length) || r.processingTime || r.validity) h += '<section class="sec">'+secH(++sn,'למי מגישים ואיך')+howInner(r)+'</section>';
    if(r.rich){
      var R2 = r.rich;
      h += '<section class="sec rich"><div class="warnbox rich-box"><b class="k">'+eic('warn')+'חשוב לדעת</b>';
      (R2.blocks||[]).forEach(function(bk){ h += richBlock(bk); });
      h += '</div></section>';
    } else if(r.notes) h += '<section class="sec"><p class="warnbox"><b class="k">'+eic('warn')+'חשוב לדעת</b>'+hl(r.notes)+'</p></section>';
    h += '<div id="qz-'+id+'" aria-live="polite"></div>';
    if(r.ent){ h += relatedHTML(r); return h + '</div></article>'; }
    h += (r.questions && r.questions.length)
      ? '<button class="cta" data-quiz="'+id+'">בדיקה אם אני עומד/ת בקריטריונים</button>'
      : submitBtn(r);
    if(r.updated) h += '<p class="count" style="margin-top:.8rem">עודכן: '+esc(r.updated)+'</p>';
    return h + '</div></article>';
  }

  // שאלות מנחות
  function runQuiz(r, btn){
    if(!r || !(r.questions||[]).length) return;
    var box = document.getElementById('qz-'+r.id), i = 0;
    if(!box) return;
    btn.hidden = true;
    function ask(){
      var q = r.questions[i];
      box.innerHTML = '<div class="quiz" role="group" aria-labelledby="qq-'+esc(r.id)+'">'+
        '<div class="step">שאלה '+(i+1)+' מתוך '+r.questions.length+'</div>'+
        '<p class="qq" id="qq-'+esc(r.id)+'" tabindex="-1">'+esc(q.q)+'</p>'+
        '<div class="yn"><button data-a="כן">כן</button><button data-a="לא">לא</button></div></div>';
      var qe = document.getElementById('qq-'+r.id); if(qe) qe.focus();
      box.querySelectorAll('[data-a]').forEach(function(b){
        b.addEventListener('click', function(){
          if(b.dataset.a !== (q.pass||'כן')) return fail(q);
          i++; if(i < r.questions.length) ask(); else pass();
        });
      });
    }
    function pass(){
      box.innerHTML = '<div class="quiz"><div class="result ok" tabindex="-1" id="res-'+esc(r.id)+'"><b>נראה שאת/ה עומד/ת בקריטריונים ✓</b>'+
        ((r.documents||[]).length?(v2On(r)?'<p>לפני ההגשה, ודא/י שכל המסמכים ברשימת האישורים מוכנים.</p>':'<p>לפני ההגשה, ודא/י שכל המסמכים מהרשימה למעלה מוכנים.</p>'):'')+'</div>'+(submitBtn(r) || (r.submitTo?'<p><b>איך מגישים:</b> '+esc(r.submitTo)+'</p>':''))+
        '<button class="small-btn" data-again>לענות שוב על השאלות</button></div>';
      finish();
    }
    function fail(q){
      box.innerHTML = '<div class="quiz"><div class="result no" tabindex="-1" id="res-'+esc(r.id)+'"><b>לפי התשובות, נראה שאינך עומד/ת בקריטריונים לבקשה הזו</b>'+
        '<p>'+esc(q.failText || 'אם יש לך שאלה או שהמצב שלך מיוחד, כדאי לפנות לגורם הת"ש ביחידה.')+'</p></div>'+
        '<button class="small-btn" data-again>לענות שוב על השאלות</button></div>';
      finish();
    }
    function finish(){
      var re = document.getElementById('res-'+r.id); if(re) re.focus();
      var again = box.querySelector('[data-again]'); if(again) again.addEventListener('click', function(){ i = 0; ask(); });
    }
    ask();
  }

  // ---- הקראה בקול ----
  var TTS = ('speechSynthesis' in window) && typeof SpeechSynthesisUtterance!=='undefined';
  function ttsText(r){
    var parts = [r.title, r.summary].concat((r.guide||[]).map(function(g){ return g.q+' '+g.a; })).concat(r.eligibility||[]).concat(r.submitTo?['למי מגישים ואיך: '+r.submitTo]:[]);
    return parts.filter(Boolean).join('. ').replace(/\*\*/g,'').replace(/\//g,' ');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-tts]'); if(!b || !TTS) return;
    var speaking = b.getAttribute('aria-pressed')==='true';
    window.speechSynthesis.cancel();
    document.querySelectorAll('[data-tts][aria-pressed="true"]').forEach(function(x){ x.setAttribute('aria-pressed','false'); x.innerHTML=eic('spk')+'הקראה'; });
    if(speaking) return;
    var u = new SpeechSynthesisUtterance(ttsText(byId(b.getAttribute('data-tts'))||{}));
    u.lang = ({en:'en-US',ru:'ru-RU',fr:'fr-FR'})[window.__tashLang] || 'he-IL'; u.rate = 0.95;
    u.onend = u.onerror = function(){ b.setAttribute('aria-pressed','false'); b.innerHTML=eic('spk')+'הקראה'; };
    b.setAttribute('aria-pressed','true'); b.innerHTML=eic('stop')+'עצירה';
    window.speechSynthesis.speak(u);
  });

  // ---- תזכורת ביומן (קובץ ics – נשמר רק ביומן בטלפון) ----
  function todayISO(){ var d=new Date(); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  function icsDate(d){ return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2); }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-ics]'); if(!b) return;
    var r = byId(b.getAttribute('data-ics')); if(!r) return;
    var inp = document.getElementById('icsd-'+r.id), base = inp && inp.value ? new Date(inp.value+'T12:00:00') : new Date();
    if(isNaN(base)) base = new Date();
    var d = new Date(base); d.setDate(d.getDate()+27); var d2 = new Date(d); d2.setDate(d2.getDate()+1);
    var end30 = new Date(base); end30.setDate(end30.getDate()+30);
    var icsEsc = function(t){ return String(t).replace(/([\\,;])/g,'\\$1').replace(/\n/g,'\\n'); };
    var FD = window.__tashDate || function(x){ return x.toLocaleDateString('he-IL'); };
    var title = icsEsc((window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('icsTitle',{t:r.title},'להעלות אישורים – {t}'));
    var desc = icsEsc((window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('icsDesc',{d:FD(end30),t:r.title},'ב-{d} נגמרים 30 הימים (מיום החתימה על הצהרת פתיחת הבקשה) להעלאת האישורים לבקשה "{t}". (תזכורת מהת"ש שלי)'));
    var ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//hatash-sheli//he','BEGIN:VEVENT',
      'UID:'+Date.now()+'-'+r.id+'@hatash-sheli','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
      'DTSTART;VALUE=DATE:'+icsDate(d),'DTEND;VALUE=DATE:'+icsDate(d2),'SUMMARY:'+title,'DESCRIPTION:'+desc,
      'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title,'TRIGGER:PT9H','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
    var url = URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
    var a = document.createElement('a'); a.href = url; a.download = (window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('icsFile',{},'תזכורת-אישורים.ics'); document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 1500);
    var n = document.getElementById('ics-'+r.id); if(n) n.textContent = (window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('icsDone',{d:FD(d),e:FD(end30)},'נוצרה תזכורת ל-{d} (30 הימים נגמרים ב-{e}). פותחים את הקובץ ומוסיפים ליומן.');
  });

  // ---- מחשבון ----
  function calcHTML(r){
    var c = r.calc; if(!c || !Array.isArray(c.caps) || !c.caps.length) return '';
    var id = esc(r.id);
    return '<section class="sec calc" aria-labelledby="cl-'+id+'"><h3 class="plain-h" id="cl-'+id+'">'+eic('calc')+esc(c.title||'מחשבון')+'</h3>'+
      '<div class="calc-f"><label for="cs-'+id+'">'+esc(c.capLabel||'סוג')+'</label><select id="cs-'+id+'" data-calc="'+id+'">'+
        c.caps.map(function(x,i){ return '<option value="'+i+'">'+esc(x.label)+' '+(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('calcCap',{n:Number(x.cap).toLocaleString(window.__tashLoc||'he-IL')},'(תקרה {n} ₪)')+'</option>'; }).join('')+'</select></div>'+
      '<div class="calc-f"><label for="ca-'+id+'">'+esc(c.amountLabel||'סכום חודשי')+'</label><input id="ca-'+id+'" data-calc="'+id+'" type="number" inputmode="numeric" min="0" placeholder="למשל 1,200"></div>'+
      '<p class="calc-r" id="cr-'+id+'" aria-live="polite">מזינים סכום ורואים כמה ההחזר המשוער.</p>'+
      (c.note?'<p class="calc-n">'+esc(c.note)+'</p>':'')+'</section>';
  }
  document.addEventListener('input', function(e){
    var t = e.target; if(!t.getAttribute || !t.getAttribute('data-calc')) return;
    var id = t.getAttribute('data-calc'), r = byId(id); if(!r || !r.calc) return;
    var amt = parseFloat((document.getElementById('ca-'+id)||{}).value), cap = r.calc.caps[+(document.getElementById('cs-'+id)||{}).value||0];
    var out = document.getElementById('cr-'+id);
    if(!(amt>0)){ out.textContent = 'מזינים סכום ורואים כמה ההחזר המשוער.'; return; }
    var v = Math.min(amt*(r.calc.pct||100)/100, cap.cap);
    out.innerHTML = (window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('calcOut',{n:Math.round(v).toLocaleString(window.__tashLoc||'he-IL')},'החזר משוער: <b>{n} ₪ לחודש</b>')+(v>=cap.cap?(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('calcCapHit',{},' (הגעת לתקרה)'):'');
  });
  document.addEventListener('change', function(e){ if(e.target.tagName==='SELECT' && e.target.getAttribute('data-calc')){ var ev=new Event('input',{bubbles:true}); document.getElementById('ca-'+e.target.getAttribute('data-calc')).dispatchEvent(ev); } });

  // ---- שאלות נפוצות ----
  function faqList(){ return (Array.isArray(data.faq)?data.faq:[]).filter(function(f){ return f && f.q && f.a && (f.track===state.track || f.track==='שניהם'); }); }
  function faqItem(f){
    var links = (Array.isArray(f.ids)?f.ids:[]).map(byId).filter(function(r){ return r && inTrack(r); });
    var ans = String(f.a).split('\n').map(function(l){ return '<span class="fa-l">'+hl(l).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</span>'; }).join('');
    return '<details class="faq"><summary>'+esc(f.q)+'</summary><div class="faq-a"><p>'+ans+'</p>'+
      (links.length?'<div class="faq-links">'+links.map(function(r){ return '<button type="button" class="faq-go" data-faq-open="'+esc(r.id)+'">לבקשה: '+esc(r.title)+' <span aria-hidden="true">‹</span></button>'; }).join('')+'</div>':'')+
      '</div></details>';
  }
  function faqPage(){
    var all = faqList(), out = '', topics = [];
    all.forEach(function(f){ if(topics.indexOf(f.topic)<0) topics.push(f.topic); });
    out += '<div class="faq-tabs" role="group" aria-label="שאלות נפוצות לפי מסלול">'+[['סדיר','חובה'],['קבע','קבע']].map(function(x){
      return '<button type="button" class="faq-tab" data-faq-track="'+x[0]+'" aria-pressed="'+(state.track===x[0])+'">'+x[1]+'</button>'; }).join('')+'</div>';
    out += '<div class="faq-intro"><p><b>לא בטוחים במשהו? משהו לא ברור?</b> ריכזנו כאן את השאלות שהכי חוזרות, עם תשובות קצרות וקישור ישיר לבקשה המלאה.</p>'+
      '<p>רוצים לברר עוד משהו? סגל הת"ש ביחידה ומרכז פרט גולני כאן בשבילכם '+eic('heart')+'</p>'+
      '<a class="faq-wa" href="https://wa.me/972529411561" target="_blank" rel="noopener">'+eic('chat')+'פנייה למרכז הפרט בוואטסאפ</a></div>';
    if(!all.length) return out+'<div class="empty">עדיין אין שאלות נפוצות כאן.</div>';
    out += '<p class="faq-hint">לוחצים על נושא ונפתחות כל השאלות שלו:</p>';
    topics.forEach(function(t){
      var items = all.filter(function(f){ return f.topic===t; });
      var c0 = (items[0].cats||[])[0], TI = data.topicIcons||{};
      var ic = ICONS[t] || TI[t] || TI[c0] || ICONS[c0] || '📌';
      out += '<details class="faq-t"><summary><span class="faq-t-n"><span aria-hidden="true">'+ic+'</span> '+esc(t)+'</span><span class="faq-t-c">'+items.length+'</span></summary><div class="faq-g">'+items.map(faqItem).join('')+'</div></details>';
    });
    return out;
  }
  function faqForTopic(c){
    var items = faqList().filter(function(f){ return Array.isArray(f.cats) && f.cats.indexOf(c)>-1; });
    return items.length ? '<section class="faq-topic" aria-label="שאלות נפוצות בנושא"><h2 class="grp">שאלות נפוצות <span>'+items.length+'</span></h2><div class="faq-g">'+items.map(faqItem).join('')+'</div></section>' : '';
  }
  function openFaq(){
    state.faq = true; state.cat = null; state.sec = null; state.needIds = null; state.q = ''; document.getElementById('q').value = '';
    goDeeper(); render(); focusHead();
  }
  window.__tashFaq = openFaq;
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-faq-track]'); if(!b) return;
    var t = b.getAttribute('data-faq-track'); if(t===state.track) return;
    if(window.__tashPick) window.__tashPick(t);
    openFaq();
  });
  function openReq(id){
    var r = byId(id); if(!r) return;
    state.faq = false; state.needIds = null; state.q = ''; document.getElementById('q').value = '';
    state.sec = r.section || 'tash'; state.cat = r.category;
    render();
    var h = document.getElementById('h-'+id);
    if(h){ if(h.getAttribute('aria-expanded')!=='true') h.click(); h.scrollIntoView({block:'start'}); window.scrollBy(0,-70); h.focus({preventScroll:true}); }
    else focusHead();
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-faq-open]');
    if(b){ e.preventDefault(); openReq(b.getAttribute('data-faq-open')); }
  });

  function render(){
    var mode = state.needIds ? 'needs' : (state.faq ? 'faq' : (state.q && state.q.trim() ? 'search' : (state.cat ? 'topic' : (state.sec ? 'section' : 'home'))));
    document.body.setAttribute('data-mode', mode);
    renderTopics();
    var showTopics = mode==='home' || mode==='section';
    document.getElementById('topics').hidden = !showTopics;
    document.getElementById('topicsTitle').hidden = mode!=='home';
    document.getElementById('topicHead').hidden = !(mode==='topic' || mode==='section' || mode==='faq');
    document.getElementById('needsBox').hidden = mode==='topic' || mode==='section' || mode==='faq';
    document.querySelector('.search').hidden = mode==='needs' || mode==='topic' || mode==='section' || mode==='faq';
    var bb = document.getElementById('backBtn');
    bb.innerHTML = '<span aria-hidden="true">→</span> ' + (mode==='topic' && state.sec ? esc(secName(state.sec)) : 'חזרה');
    if(mode==='section') document.getElementById('topicTitle').innerHTML = '<span aria-hidden="true">'+(SEC_ICON[state.sec]||'📂')+'</span> '+esc(secName(state.sec));
    if(mode==='faq') document.getElementById('topicTitle').innerHTML = 'שאלות נפוצות <span aria-hidden="true">❓</span>';
    document.getElementById('updatesBox').hidden = mode!=='home';
    var q = document.getElementById('quick'); if(q && q.innerHTML) q.hidden = (state.track!=='סדיר') || mode==='topic' || mode==='section' || mode==='faq';
    var inT = requests.filter(inTrack), list = [];
    if(mode==='needs') list = state.needIds.map(byId).filter(function(r){ return r && inTrack(r); });
    else if(mode==='search') list = inT.filter(matches);
    else if(mode==='topic') list = topicReqs(state.sec, state.cat);
    var ord = (data.categoryOrder||{})[state.track] || [];
    if(mode==='search') list.sort(function(a,b){ var ia=ord.indexOf(a.category), ib=ord.indexOf(b.category); ia=ia<0?99:ia; ib=ib<0?99:ib; return ia-ib; });
    if(mode==='topic'){
      var exT = extraTopics(state.sec).filter(function(tp){ return tp.name===state.cat; })[0]; document.getElementById('topicTitle').innerHTML = '<span aria-hidden="true">'+((exT&&exT.icon)||tIcon(state.cat))+'</span> '+esc(state.cat);
    }
    var el = document.getElementById('list');
    if(!inT.length) el.innerHTML = '<div class="empty">עדיין אין בקשות עבור '+esc(LABEL[state.track])+'.</div>';
    else if(mode==='faq') el.innerHTML = faqPage();
    else if(mode==='home' || mode==='section') el.innerHTML = '';
    else if(!list.length) el.innerHTML = mode==='needs' ? '' : mode==='topic' ? '<div class="empty">המידע בנושא הזה יתווסף בקרוב.</div>' : '<div class="empty">לא נמצאו בקשות שמתאימות לחיפוש.</div>';
    else {
      grouped = mode==='search';
      var last = null, out = '';
      var exG = mode==='topic' ? extraTopics(state.sec).filter(function(tp){ return tp.name===state.cat; })[0] : null;
      var tIntro = mode==='topic' ? (data.topicIntros||{})[state.cat] : null;
      if(tIntro){
        out += '<section class="topic-intro"'+(tIntro._he?' lang="he" dir="rtl" data-he="1"':'')+' aria-label="'+esc(tIntro.title)+'"><h3>'+esc(tIntro.title)+'</h3>'
          + (tIntro.lines||[]).map(function(t){ return '<p>'+esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')+'</p>'; }).join('')
          + '</section>';
        if(tIntro.listTitle) out += '<h2 class="grp">'+esc(tIntro.listTitle)+' <span>'+list.length+'</span></h2>';
      }
      if(exG && exG.groups){
        compactNow = true;
        exG.groups.forEach(function(g){
          var gl = (g.ids||[]).map(byId).filter(function(r){ return r && inTrack(r); });
          if(!gl.length) return;
          out += '<h2 class="grp">'+esc(g.title)+' <span>'+gl.length+'</span></h2>';
          gl.forEach(function(r){ out += cardHTML(r); });
          if(exG.errands && exG.errands.after===g.title) out += errandsCard(exG.errands.brief);
        });
        compactNow = false;

      } else {
        compactNow = mode==='topic';
        var subOf = function(x){ return x.subgroup || (compactNow && list.some(function(y){ return y.subgroup; }) ? ((data.subgroupDefault||{})[state.cat]||'') : ''); };
        list.forEach(function(r){
        var key = grouped ? r.category : (mode==='topic' ? subOf(r) : null);
        if((grouped || mode==='topic') && key!==last){
          last = key;
          if(key){
            var n = list.filter(function(x){ return (grouped ? x.category : subOf(x))===key; }).length;
            out += '<h2 class="grp">'+esc(key)+' <span>'+n+'</span></h2>';
            if(mode==='topic' && (data.subgroupIntros||{})[key]) out += '<p class="grp-intro">'+esc(data.subgroupIntros[key])+'</p>';
          }
        }
        out += cardHTML(r);
        });
        compactNow = false;
      }
      if(mode==='topic') out += faqForTopic(state.cat);
      el.innerHTML = out;
      grouped = false;
    }
    /* ימי סידורים הם עמוד מידע ולא בקשה – בחיפוש ובהכוונה מציגים הפניה אליו */
    var KM = state.track==='סדיר' ? (mode==='search' ? knowMatches(state.q) : (mode==='needs' ? (state.needKnow||[]) : [])) : [];
    if(KM.length){
      if(!list.length) el.innerHTML = '';
      el.insertAdjacentHTML('afterbegin', KM.map(knowCard).join(''));
    }
    /* פרסומים ממאגר החידודים והעדכונים – בקבוצה נפרדת מתחת לבקשות והזכויות */
    if(mode==='search' && window.__tashLib){ try{ var LH = window.__tashLib.searchHTML(state.q, state.track); if(LH) el.insertAdjacentHTML('beforeend', LH); }catch(e){} }
    document.getElementById('count').textContent = (mode==='home' || mode==='section' || mode==='faq' || !list.length) ? '' : (list.length===1?'בקשה אחת':list.length+' בקשות וזכויות');
    wire(el); renderUpdates();
  }

  function wire(){ /* המאזינים מחוברים פעם אחת לרשימה – ראו listWire */ }
  (function listWire(){
    var el = document.getElementById('list');
    function copyDocs(b){
      if(!b.dataset.label) b.dataset.label = b.innerHTML;
      var label = b.dataset.label;
      var r = byId(b.dataset.copy); if(!r) return;
      var live = document.getElementById('cp-'+r.id);
      /* רק האישורים שהחייל/ת מביא/ה – בלי פתיחת בקשה, חתימות מפקדים, ביקור בית והצהרות שחותמים בת"ש בטאץ' */
      var PROC = /^(אישור|אישורי|החתמת|המלצת|חוות דעת) מפקד|חתום ע"י מפקד|בפני מפקד|ביקור בית|הצהרה לפתיחת|הצהרת מהימנות|דו"חות שיחה|דוחות שיחה|תחקיר|סגל הת"ש/;
      var PROC_NOTE = /חותמים בת"ש|מופיעה ברגע שפותחים|מבצעת מש"קית|עושה המש"קית/;
      var mine = function(d){ return !d.staff && !PROC.test(d.name) && !PROC_NOTE.test(d.note||''); };
      var shortNote = function(t){ t = String(t||'').replace(/\*\*/g,'').replace(/\s*\([^)]*\)/g,'').split(/[;.]/)[0].trim(); return t.length>60 ? '' : t; };
      var line = function(d){ var n = shortNote(d.note); return d.name+(n?' – '+n:''); };
      var HD = (r._orig && r._orig.documents) || r.documents || [], gen = [], cnd = [];
      (r.documents||[]).forEach(function(d,i){ if(mine(HD[i]||d)) (d.cond ? cnd : gen).push(d); });
      var txt = (window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('copyHead',{t:r.title},'אישורים לבקשה: {t}')+'\n\n'+gen.map(function(d,i){return (i+1)+'. '+line(d);}).join('\n');
      if(cnd.length){
        txt += (gen.length?'\n\n'+(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('copyMore',{},'אישורים נוספים (רק אם רלוונטי למצב שלך):'):(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('copyOnly',{},'רק מה שרלוונטי למצב שלך:'));
        var lg = null;
        cnd.forEach(function(d){ if((d.cgrp||'') !== lg){ lg = d.cgrp||''; if(lg) txt += '\n\n'+lg; } txt += '\n• '+line(d); });
      }
      txt += '\n\n'+(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('copyFoot',{},'(מתוך "הת"ש שלי")');
      function ok(){ b.textContent='הועתק ✓ – אפשר להדביק בהודעה'; if(live) live.textContent='הרשימה הועתקה'; setTimeout(function(){ b.innerHTML=label; },2500); }
      function fallback(){
        var ta=document.createElement('textarea'); ta.value=txt; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select();
        var done=false; try{ done=document.execCommand('copy'); }catch(e){} ta.remove(); if(done) ok(); else b.textContent='לא ניתן להעתיק';
      }
      var touch=false; try{ touch=matchMedia('(pointer: coarse)').matches; }catch(e){}
      if(touch && navigator.share){ navigator.share({text: txt}).then(function(){}, function(err){ if(!(err && err.name==='AbortError')) fallback(); }); return; }
      try{ if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fallback); else fallback(); }catch(e){ fallback(); }
    }
    el.addEventListener('click', function(e){ try{
      var t = e.target.closest ? e.target : null; if(!t) return;
      var h = t.closest('.card-h');
      if(h && el.contains(h)){
        var o = h.getAttribute('aria-expanded')!=='true';
        var row = h.closest('article.crow'), top0 = row ? h.getBoundingClientRect().top : 0;
        if(o && row){
          el.querySelectorAll('article.crow .card-h[aria-expanded="true"]').forEach(function(x){
            if(x===h) return; x.setAttribute('aria-expanded','false');
            var b = document.getElementById(x.getAttribute('aria-controls')); if(b) b.hidden = true;
          });
        }
        h.setAttribute('aria-expanded', o);
        var body = document.getElementById(h.getAttribute('aria-controls')); if(body) body.hidden = !o;
        if(row){
          /* השורה שנלחצה נשארת במקום גם כשנסגרת חופשה שמעליה */
          var dy = h.getBoundingClientRect().top - top0; if(dy) window.scrollBy(0, dy);
          if(o){ var tp = h.getBoundingClientRect().top; if(tp < 70 || tp > window.innerHeight*0.55){ var rm = false; try{ rm = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e2){} window.scrollBy({top: tp-80, behavior: rm?'auto':'smooth'}); } }
        }
        return;
      }
      var c = t.closest('[data-copy]'); if(c && el.contains(c)){ copyDocs(c); return; }
      var q = t.closest('[data-quiz]'); if(q && el.contains(q)){ runQuiz(byId(q.dataset.quiz), q); }
    }catch(err){ console.error(err); } });
    el.addEventListener('change', function(e){
      var cb = e.target; if(!cb.matches || !cb.matches('.docs input')) return;
      var id = cb.dataset.r; if(!isObj(checks[id])) checks[id] = {}; checks[id][cb.dataset.i] = cb.checked; save('tash-checks', checks);
      var p = docProgress(byId(id));
      var pt = document.getElementById('pt-'+id), pb = document.getElementById('pb-'+id);
      if(!pt || !p.n) return;
      pt.textContent = p.done+' מתוך '+p.n+' מוכנים';
      if(pb) pb.style.width = Math.round(p.done/p.n*100)+'%';
    });
  })();

  function renderUpdates(){
    var ups = (data.updates||[]).filter(function(u){ return !u.track || u.track===state.track || u.track==='שניהם'; });
    var box = document.getElementById('updatesBox');
    if(!ups.length || document.body.getAttribute('data-mode')!=='home'){ box.hidden = true; return; }
    box.hidden = false;
    document.getElementById('updates').innerHTML = ups.map(function(u){
      var pub = (u.pub && window.__tashLib && window.__tashLib.has(String(u.pub))) ? '<button type="button" class="upd-pub" data-lib-view="'+esc(String(u.pub))+'">לצפייה בפרסום המלא</button>' : '';
      return '<div class="upd"><b>'+esc(u.title)+'</b>'+(u.date?'<small>'+esc(u.date)+'</small>':'')+'<p>'+esc(u.text)+'</p>'+pub+'</div>';
    }).join('');
  }

  document.getElementById('lastUpd').textContent = data.lastUpdated ? 'עודכן לאחרונה: '+data.lastUpdated : '';

  var start = location.hash==='#keva' ? 'קבע' : location.hash==='#sadir' ? 'סדיר' : null; // תמיד פותחים במסך "גם אני בגולני"
  if(start==='סדיר' || start==='קבע') pick(start); else showWelcome();
  // הוספה למסך הבית בטלפון / סימניה במחשב (לא התקנה כאפליקציה)
  (function(){
    var box=document.getElementById('installBox'); if(!box) return;
    // הדפדפן לא יציע "התקנת אפליקציה"
    window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); });
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone===true;
    if(standalone || load('tash-bm-x', false)) return;
    // שתי ההוראות מוצגות תמיד; המכשיר הנוכחי (אנדרואיד) מוצג ראשון
    var android=/android/i.test(navigator.userAgent||'');
    if(android){ var oi=document.getElementById('osIOS'), oa=document.getElementById('osAndroid'); if(oi&&oa) oi.parentNode.insertBefore(oa, oi); }
    box.hidden=false;
    document.getElementById('installX').addEventListener('click', function(){ box.hidden=true; save('tash-bm-x', true, true); });
  })();
  if('serviceWorker' in navigator && (/^https:/.test(location.protocol) || location.hostname==='localhost')){
    var regSW = function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); };
    if(document.readyState==='complete') regSW(); else window.addEventListener('load', regSW);
  }
  // ---- טפסים בטלפון: חלון עם סגירה, שמירה/שיתוף וצפייה (באפליקציה המותקנת אין כפתור "חזור") ----
  var fsCur = null;
  function isStandalone(){ try{ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true || /[?&]standalone=1/.test(location.search); }catch(e){ return false; } }
  function isTouch(){ try{ return matchMedia('(pointer: coarse)').matches; }catch(e){ return false; } }
  function fsOpen(a){
    fsCur = {href: a.getAttribute('href'), name: a.getAttribute('data-name') || 'טופס.pdf', title: (a.querySelector('.fn')||a).textContent};
    document.getElementById('fsTitle').textContent = fsCur.title;
    document.getElementById('fsheet').hidden = false;
    document.getElementById('fsShare').focus();
  }
  function fsCloseAll(){ document.getElementById('fsheet').hidden = true; var v=document.getElementById('fview'); if(!v.hidden){ v.hidden = true; document.getElementById('fvFrame').src='about:blank'; } }
  function download(b){
    var u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = fsCur ? fsCur.name : 'טופס.pdf'; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 4000);
  }
  function fsShare(){
    if(!fsCur) return;
    var name = fsCur.name, href = fsCur.href;
    fetch(href).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){
      var file = null; try{ file = new File([b], name, {type:'application/pdf'}); }catch(e){}
      if(file && navigator.canShare && navigator.canShare({files:[file]})){
        return navigator.share({files:[file], title: fsCur.title}).catch(function(err){ if(!(err && err.name==='AbortError')) download(b); });
      }
      download(b);
    }).catch(function(){ location.href = href; });
  }
  function fsView(){
    if(!fsCur) return;
    document.getElementById('fsheet').hidden = true;
    document.getElementById('fvTitle').textContent = fsCur.title;
    document.getElementById('fvFrame').src = fsCur.href;
    document.getElementById('fview').hidden = false;
    document.getElementById('fvClose').focus();
  }
  document.getElementById('fsShare').addEventListener('click', fsShare);
  document.getElementById('fvShare').addEventListener('click', fsShare);
  document.getElementById('fsView').addEventListener('click', fsView);
  document.getElementById('fsClose').addEventListener('click', fsCloseAll);
  document.getElementById('fvClose').addEventListener('click', fsCloseAll);
  document.getElementById('fsheet').addEventListener('click', function(e){ if(e.target===this) fsCloseAll(); });
  document.addEventListener('keydown', function(e){ if(e.key==='Escape') fsCloseAll(); });
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a.formdl');
    if(!a) return;
    if(!(isStandalone() || isTouch())) return;   // במחשב – נפתח כרגיל בלשונית חדשה
    e.preventDefault(); fsOpen(a);
  });


};

window.__tashBootExtra = (window.__tashBootExtra||[]).concat(function(){
  var app=document.getElementById('app'), who=document.getElementById('whoLabel'), seg=document.getElementById('segTrack');
  if(!app||!seg) return;
  function sync(){
    var inApp=!app.hidden; document.body.classList.toggle('in-app', inApp);
    var lab=(who&&who.textContent)||'', tk=who&&who.getAttribute('data-track');
    seg.querySelectorAll('[data-seg]').forEach(function(b){ b.setAttribute('aria-pressed', String(tk ? b.dataset.seg===tk : lab===b.textContent)); });
  }
  seg.querySelectorAll('[data-seg]').forEach(function(b){ b.addEventListener('click', function(){
    if(b.getAttribute('aria-pressed')==='true') return;
    if(window.__tashPick){ window.__tashPick(b.dataset.seg); }
  }); });
  new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden']});
  if(who) new MutationObserver(sync).observe(who,{childList:true,characterData:true,subtree:true});

  /* ---------- פעולות בגישה מהירה (בהשראת אתר המילואים) ---------- */
  var IC = {
    q:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.7.35-1.2 1-1.2 1.8v.5"/><path d="M12 16.9h.01"/>',
    gift:'<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-3-6-3-6 0M12 7c2-3 6-3 6 0"/>',
    inbox:'<path d="M4 4h16v12h-5l-1 3h-4l-1-3H4zM8 9h8M8 12h5"/>',
    chat:'<path d="M5 5h14v10H9l-4 4z"/><path d="M9 9.5h6M9 12h4"/>',
    phone:'<path d="M6 3h4l1.5 5-2.5 1.5a11 11 0 0 0 5.5 5.5L16 12.5l5 1.5v4a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
    check:'<path d="M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="m8.5 12 2.3 2.3 4.7-4.6"/>',
    clip:'<path d="M9 4h6v3H9z"/><path d="M8 5H6v16h12V5h-2"/><path d="M9 11h6M9 14.5h6M9 18h4"/>',
    file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M12 10v7M9 14l3 3 3-3"/>',
    route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
    table:'<path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    give:'<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-3-6-3-6 0M12 7c2-3 6-3 6 0"/>',
    who:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M3.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5M14.5 14.3c.8-.5 1.7-.8 2.6-.8 2.4 0 4.4 1.9 4.4 5"/>',
    when:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    docs:'<path d="M9 4h6v3H9z"/><path d="M8 5H6v16h12V5h-2"/><path d="M9 11h6M9 14.5h6M9 18h4"/>',
    know:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    rel:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
  };
  function escA(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function svg(k){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>'; }
  var search=document.querySelector('#app > .search');
  var qa=document.createElement('nav'); qa.className='qa'; qa.setAttribute('aria-label','פעולות מהירות');
  function buildQA(){
    var items=[];
    var ql=document.querySelectorAll('#quick a');
    ql.forEach(function(a,i){ var t=a.getAttribute('data-lab')||a.textContent, ic=t.indexOf('ההטבות')>-1?'gift':(t.indexOf('הבקשות')>-1?'inbox':'route'); items.push('<a class="qa-i" href="'+escA(a.getAttribute('href'))+'" target="_blank" rel="noopener"><span class="qa-c">'+svg(ic)+'</span><span class="qa-t">'+escA(t)+'</span></a>'); });
    items.push('<button type="button" class="qa-i" data-qa="needs"><span class="qa-c">'+svg('chat')+'</span><span class="qa-t">לא בטוח/ה מה לבקש?</span></button>');
    items.push('<button type="button" class="qa-i" data-qa="faq"><span class="qa-c">'+svg('q')+'</span><span class="qa-t">שאלות נפוצות</span></button>');
    items.push('<button type="button" class="qa-i" data-qa="help"><span class="qa-c">'+svg('phone')+'</span><span class="qa-t">צריכים עזרה?</span></button>');
    qa.innerHTML='<h2 class="qa-h">פעולות בגישה מהירה</h2><div class="qa-row">'+items.join('')+'</div>';
    qa.querySelectorAll('[data-qa]').forEach(function(b){ b.addEventListener('click', function(){
      if(b.dataset.qa==='faq'){ if(window.__tashFaq) window.__tashFaq(); }
      else if(b.dataset.qa==='needs'){ var t=document.getElementById('needsToggle'); if(!t) return; if(t.getAttribute('aria-expanded')!=='true') t.click(); document.getElementById('needsBox').scrollIntoView({block:'start',behavior:'smooth'}); setTimeout(function(){ var x=document.getElementById('needsText'); if(x) x.focus({preventScroll:true}); },350); }
      else { var c=document.getElementById('contactTitle'); if(c) c.scrollIntoView({block:'center',behavior:'smooth'}); }
    }); });
  }
  if(search){ search.parentNode.insertBefore(qa, search.nextSibling); }
  function syncQA(){ buildQA(); var m=document.body.getAttribute('data-mode'); qa.hidden = m!=='home'; }
  new MutationObserver(syncQA).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
  new MutationObserver(syncQA).observe(document.getElementById('quick'),{childList:true});
  if(who) new MutationObserver(syncQA).observe(who,{childList:true,characterData:true,subtree:true});
  syncQA();

  /* ---------- בתוך בקשה: חלקים נפתחים (בהשראת ת"ש בטאץ') ---------- */
  function iconFor(t){
    if(t.indexOf('לעמוד')>-1 || t.indexOf('מגיע לי')>-1) return 'check';
    if(t.indexOf('אישורים')>-1) return 'clip';
    if(t.indexOf('טפסים')>-1) return 'file';
    if(t.indexOf('מגישים')>-1) return 'route';
    if(t.indexOf('תקרות')>-1) return 'table';
    return 'info';
  }
  function prep(root){
    root.querySelectorAll('.card-b > .sec').forEach(function(sec){
      if(sec.dataset.acc) return;
      var h=sec.querySelector(':scope > .plain-h'); if(!h) return;
      sec.dataset.acc='1'; sec.classList.add('acc');
      var title=h.textContent;
      var id='acc'+Math.random().toString(36).slice(2,8);
      var body=document.createElement('div'); body.className='acc-b'; body.id=id;
      while(h.nextSibling) body.appendChild(h.nextSibling);
      sec.appendChild(body);
      var ik = h.getAttribute('data-ic') || iconFor(title);
      var open = ik==='check' || !!sec.closest('.card.ent');
      h.innerHTML='<button type="button" class="acc-h" aria-expanded="'+open+'" aria-controls="'+id+'"><span class="acc-i">'+svg(ik)+'</span><span class="acc-t"></span><svg class="acc-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
      h.querySelector('.acc-t').textContent=title;
      body.hidden=!open;
      h.querySelector('.acc-h').addEventListener('click', function(){ var o=this.getAttribute('aria-expanded')==='true'; this.setAttribute('aria-expanded', String(!o)); body.hidden=o; });
    });
  }
  var list=document.getElementById('list');
  new MutationObserver(function(){ prep(list); }).observe(list,{childList:true});
  prep(list);

  /* ---------- ניווט מהיר: פירורי לחם, לחיצה על השם, וכפתורים צפים ---------- */
  function curTrack(){ var tk=who&&who.getAttribute('data-track'); if(tk) return tk==='קבע' ? 'קבע' : 'סדיר'; return ((who&&who.textContent)||'')==='קבע' ? 'קבע' : 'סדיר'; }
  function goHome(){ if(window.__tashPick){ window.__tashPick(curTrack()); window.scrollTo(0,0); } }
  function goBack(){
    var m=document.body.getAttribute('data-mode');
    if(m==='topic'||m==='section'||m==='faq'){ document.getElementById('backBtn').click(); }
    else goHome();
  }
  var barName=document.querySelector('.bar-name'), logo=document.querySelector('header .brand');
  [barName, logo].forEach(function(el){ if(!el) return; el.setAttribute('role','link'); el.setAttribute('tabindex','0'); el.setAttribute('aria-label','לעמוד הראשי'); el.style.cursor='pointer';
    el.addEventListener('click', function(){ if(document.body.classList.contains('in-app')) goHome(); });
    el.addEventListener('keydown', function(e){ if((e.key==='Enter'||e.key===' ') && document.body.classList.contains('in-app')){ e.preventDefault(); goHome(); } });
  });
  if(barName) barName.removeAttribute('aria-hidden');
  var th=document.getElementById('topicHead'), bb=document.getElementById('backBtn');
  if(!th || !bb) return;
  var crumbs=document.createElement('nav'); crumbs.className='crumbs'; crumbs.setAttribute('aria-label','איפה אני');
  th.insertBefore(crumbs, th.firstChild);
  function syncCrumbs(){
    var m=document.body.getAttribute('data-mode');
    var secName=(bb.textContent||'').replace('→','').trim();
    var h='<button type="button" data-cr="home">ראשי</button>';
    if(m==='topic' && secName && secName!=='חזרה') h+='<span aria-hidden="true">‹</span><button type="button" data-cr="back">'+secName.replace(/</g,'&lt;')+'</button>';
    crumbs.innerHTML=h;
    crumbs.querySelectorAll('[data-cr]').forEach(function(b){ b.addEventListener('click', b.dataset.cr==='home'?goHome:goBack); });
  }
  var fab=document.createElement('div'); fab.className='fab'; fab.setAttribute('role','group'); fab.setAttribute('aria-label','ניווט מהיר');
  fab.innerHTML='<button type="button" data-f="back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>חזרה</button><span class="fab-sep" aria-hidden="true"></span><button type="button" data-f="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11 12 4l8 7"/><path d="M6 10v10h12V10"/></svg>ראשי</button>';
  document.body.appendChild(fab);
  fab.querySelector('[data-f="back"]').addEventListener('click', goBack);
  fab.querySelector('[data-f="home"]').addEventListener('click', goHome);
  function syncNav(){
    var m=document.body.getAttribute('data-mode');
    var show=!app.hidden && m && m!=='home';
    document.body.classList.toggle('has-fab', !!show);
    syncCrumbs();
  }
  new MutationObserver(syncNav).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
  new MutationObserver(syncNav).observe(app,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(syncNav).observe(bb,{childList:true,characterData:true,subtree:true});
  syncNav();

  /* ---------- מסך פתיחה: מה יש כאן + פס נושאים נע ---------- */
  (function(){
    var join=document.getElementById('joinBtn'); if(!join) return;
    var D=window.__tashData||{};
    var names=[];
    ['סדיר','קבע'].forEach(function(t){
      ((D.categoryOrder||{})[t]||[]).forEach(function(c){ if(names.indexOf(c)===-1 && c.indexOf('איך מגישים')===-1) names.push(c); });
      (((D.navExtra||{})[t]||{}).pop||[]).forEach(function(tp){ if(names.indexOf(tp.name)===-1) names.push(tp.name); });
    });
    names=names.slice(0,18);
    var feats=[['gift','מה כל בקשה נותנת','ומי זכאי/ת לה'],['check','בדיקה מהירה','בכמה שאלות – אם זה מתאים לך'],['clip','רשימת אישורים','שאפשר לסמן תוך כדי'],['route','קישור ישיר להגשה','כשהכל מוכן']];
    var wrap=document.createElement('div'); wrap.className='start-more';
    var half=names.map(function(n){ return '<span class="mq-i">'+escA(n)+'</span>'; }).join('');
    wrap.innerHTML=
      (names.length?'<div class="mq" aria-hidden="true"><div class="mq-track">'+half+half+'</div></div>':'')+
      '<section class="feats" aria-labelledby="featsTitle"><h2 id="featsTitle" class="feats-h">מה יש כאן בשבילך?</h2><ul class="feats-l">'+
      feats.map(function(f){ return '<li><span class="fe-i">'+svg(f[0])+'</span><span class="fe-t"><b>'+f[1]+'</b><span>'+f[2]+'</span></span></li>'; }).join('')+
      '</ul></section>'+
      '<section class="start-faq" aria-label="שאלות נפוצות"><h2 class="feats-h">יש לך שאלה?</h2>'+
      '<div class="sf-row"><button type="button" class="sf-b" data-start-faq="סדיר"><span class="fe-i">'+svg('q')+'</span><span class="sf-t">שאלות נפוצות – חובה</span></button>'+
      '<button type="button" class="sf-b" data-start-faq="קבע"><span class="fe-i">'+svg('q')+'</span><span class="sf-t">שאלות נפוצות – קבע</span></button></div></section>';
    wrap.querySelectorAll('[data-start-faq]').forEach(function(b){ b.addEventListener('click', function(){
      if(window.__tashPick) window.__tashPick(b.getAttribute('data-start-faq'));
      if(window.__tashFaq) window.__tashFaq();
    }); });
    join.parentNode.insertBefore(wrap, join.nextSibling);
    join.innerHTML='<span>גם אני בגולני</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6 9 12l6 6"/></svg>';
  })();
  sync();
});

/* ---------- ניקוי הנתונים: ערכים חסרים או שבורים ב-data.json לא מפילים את האפליקציה ---------- */
function sanitizeData(d){
  function obj(v){ return !!v && typeof v==='object' && !Array.isArray(v); }
  function arr(v){ return Array.isArray(v) ? v : []; }
  function objs(v){ return arr(v).filter(obj); }
  function strs(v){ return arr(v).filter(function(x){ return x!=null && typeof x!=='object'; }).map(String); }
  d = obj(d) ? d : {};
  d.requests = objs(d.requests).filter(function(r){ return r.id!=null && r.id!==''; }).map(function(r){
    r.id = String(r.id);
    r.title = r.title==null ? '' : String(r.title);
    r.eligibility = strs(r.eligibility);
    if(r.guide && !Array.isArray(r.guide)) delete r.guide; if(r.guide) r.guide = r.guide.filter(function(g){ return g && typeof g.q==='string' && typeof g.a==='string'; });
    if(r.more && !(r.more.items && Array.isArray(r.more.items))) delete r.more; if(r.more) r.more.items = strs(r.more.items);
    r.steps = strs(r.steps);
    r.later = strs(r.later);
    r.alsoIn = strs(r.alsoIn);
    r.documents = objs(r.documents).map(function(x){ x.name = x.name==null?'':String(x.name); return x; });
    r.questions = objs(r.questions).filter(function(q){ return q.q; });
    r.links = objs(r.links).filter(function(l){ return l.url; });
    r.forms = objs(r.forms).filter(function(f){ return f.url; });
    if(r.tables && !obj(r.tables)) delete r.tables;
    if(r.tables && r.tables.groups) r.tables.groups = objs(r.tables.groups);
    if(r.rich && !obj(r.rich)) delete r.rich;
    if(r.rich) r.rich.blocks = objs(r.rich.blocks);
    if(r.howBox && !obj(r.howBox)) delete r.howBox;
    if(r.howBox) r.howBox.centers = objs(r.howBox.centers);
    return r;
  });
  d.needs = objs(d.needs).map(function(n){ n.kw = strs(n.kw); n.sadir = strs(n.sadir); n.keva = strs(n.keva); n.label = n.label==null?'':String(n.label); return n; });
  d.updates = objs(d.updates);
  d.tashQuick = objs(d.tashQuick); d.kevaQuick = objs(d.kevaQuick);
  ['sections','topicIcons','secOrder','navExtra','placeholders','topicIntros','categoryOrder'].forEach(function(k){ if(!obj(d[k])) d[k] = {}; });
  return d;
}

/* ---------- רשת ביטחון: שגיאה לא צפויה לא משאירה מסך לבן ---------- */
(function(){
  var shown = false;
  function screenVisible(){
    var w = document.getElementById('welcome'), a = document.getElementById('app');
    return (w && !w.hidden) || (a && !a.hidden) || document.querySelector('.load-err');
  }
  window.__tashFail = function(msg){
    if(shown) return; shown = true;
    var ld = document.getElementById('bootLoading'); if(ld) ld.remove();
    var m = document.querySelector('main') || document.body, d = document.createElement('div');
    d.className = 'load-err'; d.setAttribute('role','alert');
    d.innerHTML = '<p>'+(msg || 'לא הצלחנו לטעון את התוכן. בדקו שיש חיבור לאינטרנט ונסו שוב.')+'</p><button type="button">לנסות שוב</button>'+
      '<p class="load-err-sub">עדיין לא עובד? <button type="button" class="linkbtn" id="hardReset">ניקוי זיכרון האתר וטעינה מחדש</button><br><small>הסימונים שלך נשמרים.</small></p>';
    d.querySelector('button').addEventListener('click', function(){ location.reload(); });
    var hr = d.querySelector('#hardReset'); if(hr) hr.addEventListener('click', function(){ window.__tashHardReset(); });
    m.insertBefore(d, m.firstChild);
  };
  // "ניקוי וטעינה מחדש": מוחק עותקים שמורים ישנים של האתר (שאולי נתקעו), בלי למחוק את הסימונים
  window.__tashHardReset = function(){
    var jobs = [];
    try{ localStorage.removeItem('tash-data-backup'); }catch(e){}
    try{ if('caches' in window) jobs.push(caches.keys().then(function(ks){ return Promise.all(ks.map(function(k){ return caches.delete(k); })); })); }catch(e){}
    try{ if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function(rs){ return Promise.all(rs.map(function(r){ return r.unregister(); })); })); }catch(e){}
    var go = function(){ location.replace(location.pathname + '?r=' + Date.now()); };
    setTimeout(go, 2500); // גם אם משהו נתקע – טוענים מחדש
    Promise.all(jobs).then(go, go);
  };
  function onErr(e){
    try{
      console.error(e && (e.error || e.reason || e.message) || e);
      // רק אם אין שום מסך גלוי מציגים הודעה – שגיאה בכפתור אחד לא מסתירה את האפליקציה
      if(window.__tashBooted && !screenVisible()) window.__tashFail('משהו השתבש בטעינה. נסו לטעון מחדש.');
    }catch(_){}
  }
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onErr);
})();

(function(){
  var done = false;
  var BK = 'tash-data-backup';
  function valid(d){ return !!d && Array.isArray(d.requests) && d.requests.length > 0; }
  function boot(data, fromBackup){
    try{ if(window.__tashI18n) data = window.__tashI18n.apply(data); }catch(e){ console.warn('i18n', e); }
    try{ window.__tashBoot(data); }
    catch(e){ console.error(e); return false; }
    done = true; window.__tashBooted = true; window.__tashFromBackup = !!fromBackup;
    var ld = document.getElementById('bootLoading'); if(ld) ld.remove();
    (window.__tashBootExtra||[]).forEach(function(f){ try{ f(); }catch(e){ console.error(e); } });
    try{ document.dispatchEvent(new Event('tash:ready')); }catch(e){}
    return true;
  }
  // רשת ביטחון: עותק אחרון של התוכן שנטען בהצלחה, שמור בטלפון.
  // אם התוכן מהשרת לא מגיע, שבור או ריק – עולים מהעותק הזה במקום להציג שגיאה.
  function fromBackup(){
    var d = null;
    try{ var t = localStorage.getItem(BK); if(t) d = JSON.parse(t); }catch(e){ d = null; }
    if(!valid(d)) return false;
    console.warn('data.json: using saved backup copy');
    return boot(d, true);
  }
  function fail(msg){ if(done) return; if(fromBackup()) return; done = true; window.__tashFail(msg); }
  // בקליטה חלשה מאוד הבקשה יכולה להיתקע – אחרי 15 שניות עוברים לעותק השמור, ואם אין – הודעה עם "לנסות שוב"
  var timer = setTimeout(function(){ fail(); }, 15000);
  function get(url){ return fetch(url).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.text(); }); }
  get('data.json?v=067d5b2408')
    .catch(function(e){ console.warn('data.json retry', e); return new Promise(function(res){ setTimeout(res, 1500); }).then(function(){ return get('data.json?v=067d5b2408&t=' + Date.now()); }); })
    .then(function(text){ return (window.__tashI18nReady||Promise.resolve()).then(function(){ return text; }, function(){ return text; }); })
    .then(function(text){
      if(done) return;
      clearTimeout(timer);
      var data = null; try{ data = JSON.parse(text); }catch(e){ console.error('data.json: bad JSON', e); }
      if(!valid(data)){ console.error('data.json: no requests'); fail(); return; }
      // אם האתחול עצמו נכשל לא מנסים שוב מהעותק (כדי לא לאתחל פעמיים) – מציגים הודעה עם "לנסות שוב"
      if(!boot(data, false)){ done = true; window.__tashFail('משהו השתבש בטעינה. נסו לטעון מחדש.'); return; }
      // שומרים עותק לפעם הבאה (ברקע, כדי לא לעכב את הפתיחה)
      setTimeout(function(){ try{ if(localStorage.getItem(BK) !== text) localStorage.setItem(BK, text); }catch(e){} }, 3000);
    }).catch(function(e){ console.error(e); clearTimeout(timer); fail(); });
})();

/* ---------- עיצוב גולני: באנר פתיחה, אייקונים קוויים לנושאים וסרגל ניווט תחתון ---------- */
(function(){
  var S='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var G={
    doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h5M9.5 16h5"/>',
    coins:'<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6"/><path d="M5 10v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4"/><path d="M5 14v4c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-4"/>',
    card:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M15.5 15h2.5"/>',
    calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    people:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.6 14.2c2.6-.3 4.5 1.3 4.9 4.3"/>',
    home:'<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    homeheart:'<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M12 17.6s-3-1.8-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.9-3 3.7-3 3.7z"/>',
    bed:'<path d="M3 18V7M3 13h18v5M21 13v-1a3 3 0 0 0-3-3h-7v4"/><circle cx="7" cy="10.5" r="1.8"/>',
    briefcase:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12h18"/>',
    grid:'<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
    heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.1 4.1 0 0 1 12 7.6 4.1 4.1 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    car:'<path d="M5 15.5v-4L7 7h10l2 4.5v4"/><rect x="3.5" y="11.5" width="17" height="5" rx="1.5"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/>',
    receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    bag:'<path d="M6.5 8.5a5.5 5.5 0 0 1 11 0V20h-11z"/><path d="M9.5 8V6.5a2.5 2.5 0 0 1 5 0V8M6.5 13h11"/>',
    link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    shield:'<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    medal:'<circle cx="12" cy="15" r="5"/><path d="M8.6 11.2 6 3h4l2 5 2-5h4l-2.6 8.2"/>',
    hourglass:'<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    cap:'<path d="m3 9 9-4 9 4-9 4z"/><path d="M7 11v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4"/>',
    back:'<path d="m9 6 6 6-6 6"/>',
    q:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.7.35-1.2 1-1.2 1.8v.5"/><path d="M12 16.9h.01"/>',
    a11y:'<circle cx="12" cy="4.6" r="1.8"/><path d="M5 8.6l7 1.4 7-1.4M12 10v4.4M12 14.4 9 21M12 14.4l3 6.6"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    check:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
    info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    pin:'<path d="M12 21s-6-5.5-6-10.5a6 6 0 0 1 12 0C18 15.5 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.2"/>',
    monitor:'<rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M9 20h6M12 16v4"/>',
    sign:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="m9.5 16.5 1.5-1 4-4-1.2-1.2-4 4z"/>',
    truck:'<path d="M3 6.5h11v9H3zM14 9.5h3.5l3 3.2v2.8H14z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h4"/>',
    star:'<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
    ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10"/>',
    lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    phone:'<path d="M5 4h4l1.5 4.5-2.3 1.4a11 11 0 0 0 5.9 5.9l1.4-2.3L20 15v4a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>'
  };
  function ic(k){ return S+(G[k]||G.grid)+'</svg>'; }
  var MAP=[['זכאויות והטבות בקבע','doc'],['מעטפת הפרט','homeheart'],['מטפל','heart'],['איך מגישים','doc'],['בקשות ת"ש וסיוע','doc'],['אוכלוסיות מיוחדות','shield'],['ייעודיות','shield'],['בודד/ה הנכנס','medal'],['תשלומי','card'],['סיוע','coins'],['כלכלי','coins'],['חופש','calendar'],['בודד','people'],
    ['הלנה','bed'],['דיור','home'],['הקלות','homeheart'],['עבודה','briefcase'],['תחומים','grid'],['היריון','heart'],['נשוי','heart'],['הורות','people'],
    ['משפחה','people'],['נופש','sun'],['רכב','car'],['נסיע','car'],['בייביסיטר','heart'],['החזר','receipt'],['קרן','receipt'],['מס ושכר','receipt'],
    ['נקודות','bag'],['אתרים','link'],['אוכלוסיות','shield'],['קיצור','hourglass'],['לימוד','cap'],['שיניים','heart'],['ציוד','bag']];
  var SEC={tash:'doc',pop:'shield',more:'grid'};
  /* איור קטן לכל נושא ברשימת הנושאים */
  var THUMB=[[/זכאויות והטבות בקבע/,'kben'],[/מעטפת הפרט/,'kfam'],[/ייעודיות/,'kspec'],[/מטפל/,'zakai'],[/שאלות נפוצות/,'tip'],[/איך מגישים/,'docs'],[/בייביסיטר|רגשי/,'parenting'],[/היריון|לידה/,'parenting'],[/החזר הוצאות/,'docs'],
             [/מס ושכר/,'tax'],[/נקודות|ציוד/,'benefits'],[/נופש/,'vacation'],[/רכב/,'car'],[/אתרים/,'kevatouch'],[/היתר עבודה|עבודה ושונות/,'work'],
             [/בודד/,'lone'],[/זכאי\/ת סיוע/,'zakai'],[/אוכלוסיות|ייעודיות/,'pop'],[/תשלומי משפחה|תשמ"ש/,'familypay'],
             [/מצב משפחתי|נשוי|משפחה|הורות/,'golanifamily'],[/סיוע כלכלי/,'finance'],[/הלנה/,'housing'],[/דיור/,'rent'],[/הקלות/,'zakai'],
             [/חופש/,'leave'],[/בקשות ת"ש וסיוע/,'tash'],[/תחומים/,'search']];
  function thumbs(){
    document.querySelectorAll('#topics .topic').forEach(function(b){
      if(b.dataset.scene) return;
      var n=((b.querySelector('.tn')||b).textContent||''), k='docs';
      for(var i=0;i<THUMB.length;i++){ if(THUMB[i][0].test(n)){ k=THUMB[i][1]; break; } }
      b.dataset.scene=k;
      if(b.dataset.sec==='kben') b.classList.add('sec-tash'); if(b.dataset.sec==='kfam') b.classList.add('sec-pop');
    });
  }
  /* הערות על אופן ההגשה: אייקון קווי לפי סוג ההנחיה במקום האימוג'י (הנוסח נשאר כמו שהוא) */
  var RI={'r-self':'monitor','r-kself':'monitor','r-open':'sign','r-staff':'people','r-auto':'check','r-info':'info','r-other':'pin'};
  function routeIcons(){
    document.querySelectorAll('.route:not([data-gi])').forEach(function(el){
      el.dataset.gi='1'; var k='info';
      for(var c in RI){ if(el.classList.contains(c)){ k=RI[c]; break; } }
      var f=el.firstChild;
      if(f && f.nodeType===3){ f.nodeValue=f.nodeValue.replace(/^[^\u0590-\u05FFA-Za-z0-9<]+/,''); if(!f.nodeValue) el.removeChild(f); }
      var tx=document.createElement('span'); tx.className='g-rt';
      while(el.firstChild) tx.appendChild(el.firstChild);
      var ic=document.createElement('span'); ic.className='g-ri'; ic.setAttribute('aria-hidden','true'); ic.innerHTML=S+G[k]+'</svg>';
      el.appendChild(ic); el.appendChild(tx);
    });
  }
  function iconize(){
    thumbs(); routeIcons();
    document.querySelectorAll('#topics .topic').forEach(function(b){
      var ti=b.querySelector('.ti'); if(!ti || ti.dataset.g) return;
      var k=null;
      if(b.classList.contains('sec')) k=SEC[b.dataset.sec];
      if(!k){ var n=(b.querySelector('.tn')||b).textContent; for(var i=0;i<MAP.length;i++){ if(n.indexOf(MAP[i][0])>-1){ k=MAP[i][1]; break; } } }
      ti.innerHTML=ic(k||'grid'); ti.dataset.g='1';
    });
    /* גם בכותרת הנושא ובנושאי השאלות הנפוצות – אותם אייקונים קוויים במקום אימוג'י */
    var spans=[].slice.call(document.querySelectorAll('#topicTitle > span[aria-hidden], .faq-t-n > span[aria-hidden]'));
    spans.forEach(function(sp){
      if(sp.dataset.g) return;
      if(sp.textContent.indexOf('❓')>-1) return;
      var n=(sp.parentNode.textContent||''), k=null;
      for(var i=0;i<MAP.length;i++){ if(n.indexOf(MAP[i][0])>-1){ k=MAP[i][1]; break; } }
      if(!k && /בקשות ת"ש וסיוע/.test(n)) k='doc';
      sp.innerHTML=ic(k||'grid'); sp.dataset.g='1'; sp.classList.add('g-hi');
    });
  }
  function init(){
    var app=document.getElementById('app'), topics=document.getElementById('topics'), search=document.querySelector('#app .search');
    var fab=document.querySelector('.fab');
    if(!app || !topics || !search || !fab || !window.__tashPick){ return setTimeout(init, 120); }
    /* בלי באנר תמונה במסך הראשי – כותרת "מה מחפשים?" ושורת החיפוש, כמו בגרסה הקודמת */
    var hero=search;
    /* אייקונים קוויים */
    iconize(); new MutationObserver(iconize).observe(topics,{childList:true,subtree:false});
    var tt=document.getElementById('topicTitle'); if(tt) new MutationObserver(iconize).observe(tt,{childList:true,subtree:true,characterData:true});
    var ls=document.getElementById('list'); if(ls) new MutationObserver(iconize).observe(ls,{childList:true,subtree:true});
    var nr=document.getElementById('needsRes'); if(nr) new MutationObserver(iconize).observe(nr,{childList:true,subtree:true});
    /* סרגל ניווט תחתון */
    var tabs=document.createElement('nav'); tabs.className='g-tabs'; tabs.setAttribute('aria-label','ניווט ראשי');
    var T=[['home','בית','home'],['rights','זכויות','doc'],['search','חיפוש','search'],['updates','עדכונים','bell'],['contact','יצירת קשר','phone']];
    tabs.innerHTML=T.map(function(t){ return '<button type="button" data-g="'+t[0]+'"><span class="g-ic">'+ic(t[2])+'</span><span class="g-lb">'+t[1]+'</span></button>'; }).join('');
    document.body.appendChild(tabs);
    tabs.addEventListener('click', function(e){
      var b=e.target.closest('[data-g]'); if(!b) return; var g=b.dataset.g;
      function goHome(){ var h=fab.querySelector('[data-f="home"]'); if(h && document.body.getAttribute('data-mode')!=='home') h.click(); }
      if(g==='home'){ goHome(); window.scrollTo(0,0); }
      else if(g==='rights'){ goHome(); var sc=document.querySelector('#topics .topic.sec'); if(sc) sc.click(); window.scrollTo(0,0); }
      else if(g==='search'){ goHome(); window.scrollTo(0,0); var inp=hero.querySelector('input'); if(inp) setTimeout(function(){ inp.focus(); },60); }
      else if(g==='updates'){ goHome(); setTimeout(function(){ var bn=document.querySelector('.g-ban'); if(bn){ bn.scrollIntoView({block:'center',behavior:'smooth'}); var t=bn.querySelector('.g-slide'); if(t) t.focus({preventScroll:true}); } },80); }
      else if(g==='contact'){ var c=document.getElementById('contactTitle'); if(c){ c.scrollIntoView({block:'center',behavior:'smooth'}); } }
    });
    /* באנרים מתחלפים: עדכונים (אם יש) ועוד דברים שימושיים באפליקציה */
    var ban=document.createElement('section'); ban.className='g-ban'; ban.setAttribute('aria-label','עדכונים ומידע');
    function buildBan(){
      var sl=[];
      document.querySelectorAll('#updates .upd').forEach(function(u){
        var b=u.querySelector('b'), p=u.querySelector('p');
        sl.push({c:'s-dark',t:b?b.textContent:'עדכון',x:p?p.textContent:'',img:'updates',act:'none'});
      });
      sl.push({c:'s-dark',t:'שאלות נפוצות',x:'תשובות קצרות לשאלות שחוזרות על עצמן – לחובה ולקבע.',img:'tip',act:'faq'});
      sl.push({c:'s-beige',t:'לא בטוח/ה מה לבקש?',x:'כתבו במילים שלכם מה קורה, ונמצא את הבקשות שמתאימות.',img:'whatdue',act:'needs'});
      sl.push({c:'s-khaki',t:'צריכים עזרה?',x:'מרכז פרט גולני וסגל הת"ש ביחידה כאן בשבילכם.',img:'contact',act:'help'});
      ban.innerHTML='<div class="g-ban-track">'+sl.map(function(o,i){
        return '<button type="button" class="g-slide '+o.c+'" data-act="'+o.act+'" aria-label="'+(i+1)+' מתוך '+sl.length+': '+o.t.replace(/"/g,'&quot;')+'">'+
          '<span class="g-sl-tx"><b>'+o.t+'</b><span>'+o.x+'</span></span><span class="g-sl-img" style="background-image:url(img/il-'+o.img+'.webp)" aria-hidden="true"></span></button>';
      }).join('')+'</div><div class="g-dots">'+sl.map(function(o,i){ return '<button type="button" data-i="'+i+'" aria-label="באנר '+(i+1)+'"></button>'; }).join('')+'</div>';
      var tr=ban.querySelector('.g-ban-track'), dots=[].slice.call(ban.querySelectorAll('.g-dots button')), idx=0;
      function mark(){ dots.forEach(function(d,i){ d.setAttribute('aria-current', i===idx?'true':'false'); }); }
      function go(i){ idx=(i+sl.length)%sl.length; var el=tr.children[idx]; tr.scrollTo({left:el.offsetLeft-tr.offsetLeft - (tr.clientWidth-el.clientWidth)/2, behavior:'smooth'}); mark(); }
      dots.forEach(function(d){ d.addEventListener('click', function(){ go(+d.dataset.i); }); });
      tr.addEventListener('scroll', function(){ var w=tr.children[0].clientWidth+12; var i=Math.round(Math.abs(tr.scrollLeft)/w); if(i!==idx){ idx=Math.min(i,sl.length-1); mark(); } }, {passive:true});
      tr.querySelectorAll('.g-slide').forEach(function(b){ b.addEventListener('click', function(){
        var a=b.dataset.act, q=document.querySelector('.qa [data-qa="'+a+'"]');
        if(a==='faq' && window.__tashFaq) window.__tashFaq(); else if(q) q.click();
      }); });
      mark();
      var paused=false; ['pointerdown','focusin','mouseenter'].forEach(function(ev){ ban.addEventListener(ev, function(){ paused=true; }); });
      var still=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(ban._t) clearInterval(ban._t);
      if(!still) ban._t=setInterval(function(){ if(!paused && !document.hidden && document.body.getAttribute('data-mode')==='home' && ban.getBoundingClientRect().top<innerHeight) go(idx+1); }, 6000);
    }
    topics.parentNode.insertBefore(ban, topics.nextSibling);
    buildBan();
    var upd=document.getElementById('updates'); if(upd) new MutationObserver(buildBan).observe(upd,{childList:true});
    /* ===== קבע בטאץ' – מרכז פעולות (רק בממשק הקבע) ===== */
    var KTD=(window.__tashData||{}).kevaTouch;
    if(KTD && KTD.items){
      var FAVK='tash-kt-fav', fav={};
      try{ fav=JSON.parse(localStorage.getItem(FAVK)||'{}')||{}; }catch(e){ fav={}; }
      function saveFav(){ try{ localStorage.setItem(FAVK, JSON.stringify(fav)); }catch(e){} }
      function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
      var reqs={}; ((window.__tashData||{}).requests||[]).forEach(function(r){ reqs[r.id]=r; });
      var firstOf={}; KTD.items.forEach(function(it){ if(!firstOf[it.req]) firstOf[it.req]=it.id; });
      var kt=document.createElement('section'); kt.id='gKT'; kt.hidden=true; kt.setAttribute('aria-labelledby','gKTTitle');
      kt.innerHTML='<div class="kt-head"><nav class="crumbs kt-crumbs" aria-label="איפה אני"><button type="button" data-kt-close>ראשי</button> › <span>קבע בטאץ\'</span></nav>'+
        '<h2 id="gKTTitle" tabindex="-1">קבע בטאץ\' <span class="g-hi" aria-hidden="true">'+ic('link')+'</span></h2>'+
        '<p class="kt-lead">קיצורי דרך לבקשות ולשירותים של משרתי הקבע. המידע נמצא כאן באפליקציה, והבקשה עצמה מוגשת באתר הרשמי.</p></div>'+
        '<p class="kt-lock"><span aria-hidden="true">'+ic('lock')+'</span>כל הפעולות נפתחות באתרים הרשמיים של צה"ל ודורשות הזדהות שם. האפליקציה לא מבקשת פרטי התחברות.</p>'+
        '<label class="kt-search"><span class="sr">חיפוש פעולה בקבע בטאץ\'</span><span aria-hidden="true">'+ic('search')+'</span><input type="search" id="ktQ" placeholder="חיפוש: משכורת, מעבר דירה, גן…" autocomplete="off"></label>'+
        '<div class="kt-chips" role="group" aria-label="סינון לפי נושא"></div><p class="kt-count" aria-live="polite"></p><div class="kt-list"></div>'+
        '';
      var chips=kt.querySelector('.kt-chips'), list=kt.querySelector('.kt-list'), q=kt.querySelector('#ktQ'), cnt=kt.querySelector('.kt-count');
      var CAT='הכל', ALLC=['הכל'].concat(KTD.cats).concat(['מרכזי סיוע למשפחות']);
      chips.innerHTML=ALLC.map(function(c){ return '<button type="button" aria-pressed="'+(c==='הכל')+'" data-c="'+esc(c)+'">'+esc(c)+'</button>'; }).join('');
      function norm(t){ return String(t||'').replace(/["'״׳]/g,'').toLowerCase(); }
      function card(it){
        var r=reqs[it.req], sum=r&&r.summary&&firstOf[it.req]===it.id?'<p class="kt-sum">'+esc(r.summary).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')+'</p>':'', on=!!fav[it.id];
        return '<article class="kt-card"><div class="kt-top"><span class="kt-ic" aria-hidden="true">'+ic(it.icon)+'</span><h4>'+esc(it.name)+'</h4>'+
          '<button type="button" class="kt-fav" data-fav="'+esc(it.id)+'" aria-pressed="'+on+'" aria-label="'+(on?'הסרה מהמועדפים':'שמירה במועדפים')+': '+esc(it.name)+'">'+ic('star')+'</button></div>'+sum+
          '<div class="kt-act">'+(r?'<button type="button" class="kt-info" data-faq-open="'+esc(it.req)+'">למידע</button>':'')+
          '<a class="kt-go" href="'+esc(it.url)+'" target="_blank" rel="noopener" aria-label="למימוש: '+esc(it.name)+' (אתר חיצוני, נדרשת הזדהות)">למימוש <span aria-hidden="true">'+ic('ext')+'</span></a></div></article>';
      }
      function centersHTML(qq){
        var out='';
        KTD.centers.forEach(function(c){
          var sv=c.services.filter(function(s){ return !qq || norm(c.name+' '+s.name).indexOf(qq)>-1; });
          if(!sv.length) return;
          out+='<article class="kt-center"><h4>'+esc(c.name)+'</h4><ul>'+sv.map(function(s){
            return '<li><span>'+esc(s.name)+'</span><span class="kt-act">'+(reqs[s.req]?'<button type="button" class="kt-info" data-faq-open="'+esc(s.req)+'">למידע</button>':'')+
              '<a class="kt-go" href="'+esc(s.url)+'" target="_blank" rel="noopener" aria-label="למימוש: '+esc(s.name)+' – '+esc(c.name)+' (אתר חיצוני, נדרשת הזדהות)">למימוש <span aria-hidden="true">'+ic('ext')+'</span></a></span></li>';
          }).join('')+'</ul></article>';
        });
        return out;
      }
      function draw(){
        var qq=norm(q.value.trim()), n=0, h='';
        var items=KTD.items.filter(function(it){ return !qq || norm(it.name+' '+it.cat+' '+(it.alt||[]).join(' ')).indexOf(qq)>-1; });
        var favs=items.filter(function(it){ return fav[it.id]; });
        if(favs.length && CAT==='הכל' && !qq){ h+='<section class="kt-grp kt-favs"><h3>המועדפים שלי</h3><div class="kt-grid">'+favs.map(card).join('')+'</div></section>'; }
        KTD.cats.forEach(function(c){
          if(CAT!=='הכל' && CAT!==c) return;
          var g=items.filter(function(it){ return it.cat===c; }); if(!g.length) return; n+=g.length;
          h+='<section class="kt-grp"><h3>'+esc(c)+'</h3><div class="kt-grid">'+g.map(card).join('')+'</div></section>';
        });
        if(CAT==='הכל' || CAT==='מרכזי סיוע למשפחות'){
          var ch=centersHTML(qq); if(ch){ h+='<section class="kt-grp"><h3>מרכזי סיוע למשפחות</h3><p class="kt-note">שלושה מרכזים מציעים שירותים דומים. כל מרכז מיועד לאוכלוסייה אחרת – כדאי לקרוא את המידע לפני ההגשה.</p>'+ch+'</section>'; n+=1; }
        }
        list.innerHTML=h || '<p class="kt-empty">לא מצאנו פעולה בשם הזה. נסו מילה אחרת, או חפשו בכל האפליקציה בשורת החיפוש בעמוד הבית.</p>';
        cnt.textContent = qq ? (n? 'נמצאו תוצאות לחיפוש':'') : '';
      }
      chips.addEventListener('click', function(e){ var b=e.target.closest('[data-c]'); if(!b) return; CAT=b.dataset.c; chips.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed', String(x===b)); }); draw(); });
      q.addEventListener('input', draw);
      list.addEventListener('click', function(e){
        var f=e.target.closest('[data-fav]'); if(f){ var id=f.dataset.fav; if(fav[id]) delete fav[id]; else fav[id]=1; saveFav(); draw(); var nb=list.querySelector('[data-fav="'+id+'"]'); if(nb) nb.focus(); return; }
        if(e.target.closest('[data-faq-open]')) closeKT(true);
      });
      app.insertBefore(kt, app.firstChild);
      function openKT(){
        draw(); kt.hidden=false; document.body.classList.add('kt-open'); document.body.classList.add('has-fab'); window.scrollTo(0,0);
        try{ history.pushState({kt:1},''); }catch(e){}
        var t=document.getElementById('gKTTitle'); if(t) t.focus({preventScroll:true});
      }
      function closeKT(silent){ if(kt.hidden) return; kt.hidden=true; document.body.classList.remove('kt-open'); if(document.body.getAttribute('data-mode')==='home') document.body.classList.remove('has-fab'); }
      fab.addEventListener('click', function(){ if(!kt.hidden){ closeKT(); window.scrollTo(0,0); } }, true);
      window.__tashKT=openKT;
      kt.addEventListener('click', function(e){ if(e.target.closest('[data-kt-close]')){ closeKT(); goHomeKT(); } });
      function goHomeKT(){ var h=fab.querySelector('[data-f="home"]'); if(h && document.body.getAttribute('data-mode')!=='home') h.click(); window.scrollTo(0,0); }
      window.addEventListener('popstate', function(){ if(!kt.hidden) closeKT(); });
      tabs.addEventListener('click', function(){ closeKT(); }, true);
      /* כפתור "קבע בטאץ'" בפעולות המהירות פותח את המרכז (במקום לצאת מהאפליקציה) */
      document.addEventListener('click', function(e){
        var a=e.target.closest && e.target.closest('.qa a.qa-i'); if(!a) return;
        if(a.textContent.indexOf("קבע בטאץ")>-1 || /^https:\/\/keva\.digital\.idf\.il\/?$/.test(a.getAttribute('href')||'')){ e.preventDefault(); openKT(); }
      });
      new MutationObserver(function(){ closeKT(); }).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
      document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('.seg')) closeKT(); });
    }
    /* ===================== מתחמים חדשים (הדמייה – טיוטה לאישור) ===================== */
    (function(){
      var D=window.__tashData||{}; if(!D.requests) return;
      var REQ={}; D.requests.forEach(function(r){ REQ[r.id]=r; });
      function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
      function track(){ var b=document.querySelector('.seg button[aria-pressed="true"]'); return b?b.dataset.seg:'סדיר'; }
      function ilImg(k,cls){ return '<span class="'+(cls||'g-il')+'" aria-hidden="true" style="background-image:url(img/il-'+k+'.webp)"></span>'; }
      var DRAFT=(D.tips&&D.tips.status==='draft')?'<span class="g-draft">טיוטה – ממתין לאישור צוות מרכז הפרט</span>':'';
      function tipBtn(x){ return x.page==='errands' ? (D.errands?'<button type="button" class="kt-info" data-errands>למידע המלא</button>':'') : reqBtn(x.req,'למידע המלא'); }
      function reqBtn(id,label){ return REQ[id]?'<button type="button" class="kt-info" data-faq-open="'+esc(id)+'">'+(label||'למידע')+'</button>':''; }
      function reqRow(id){ var r=REQ[id]; if(!r) return ''; return '<li class="g-rq"><span><b>'+esc(r.title)+'</b>'+(r.summary?'<small>'+esc(r.summary).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')+'</small>':'')+'</span>'+reqBtn(id,'למידע')+'</li>'; }
      /* ---- מנהל עמודים ---- */
      var pages={}, openName=null, gpStack=[], gpEp=0, gpSeq=0, shownAt=0, scrollMem={}, viaLink=false;
      var KNOW_SUB={errands:1,holidays:1,submitted:1,times:1};
      var BACKI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
      function page(name,title,lead,il){
        var s=document.createElement('section'); s.className='gpage'+(KNOW_SUB[name]?' kd-page':''); s.id='gp-'+name; s.hidden=true; s.setAttribute('aria-labelledby','gpT-'+name);
        s.innerHTML=(KNOW_SUB[name]?'<button type="button" class="kd-back" data-know-back>'+BACKI+'<span>חזרה לחשוב לדעת</span></button>':'')+
          '<div class="kt-head gp-head">'+(il?ilImg(il,'gp-il'):'')+'<nav class="crumbs kt-crumbs" aria-label="איפה אני"><button type="button" data-gp-close>ראשי</button> › <span>'+esc(title)+'</span></nav>'+
          '<h2 id="gpT-'+name+'" tabindex="-1">'+esc(title)+'</h2><p class="kt-lead">'+lead+'</p></div>'+DRAFT+'<div class="gp-body"></div>';
        app.insertBefore(s, app.firstChild); pages[name]=s; return s.querySelector('.gp-body');
      }
      function show(name){
        Object.keys(pages).forEach(function(n){ pages[n].hidden = n!==name; });
        openName=name; gpSeq++; shownAt=Date.now(); document.body.classList.add('gp-open'); document.body.classList.add('has-fab');
      }
      function openPage(name){
        if(openName) scrollMem[openName]=window.scrollY;
        show(name); window.scrollTo(0,0);
        try{ history.pushState({gp:name, ep:gpEp, i:gpStack.length},''); gpStack.push(name); }catch(e){}
        var t=document.getElementById('gpT-'+name); if(t) t.focus({preventScroll:true});
      }
      /* חזרה לעמוד שכבר היה פתוח: אותו מיקום גלילה, והפוקוס על האריח שממנו יצאנו */
      function restore(name, from){
        show(name);
        var y=scrollMem[name]||0; window.scrollTo(0,y);
        requestAnimationFrame(function(){ window.scrollTo(0,y); });
        var f=(name==='know' && from) ? pages.know.querySelector('[data-know="'+from+'"]') : null;
        if(!f) f=document.getElementById('gpT-'+name);
        if(f) f.focus({preventScroll:true});
      }
      function closePages(keep){
        if(!openName) return;
        Object.keys(pages).forEach(function(n){ pages[n].hidden=true; }); openName=null; document.body.classList.remove('gp-open');
        if(document.body.getAttribute('data-mode')==='home') document.body.classList.remove('has-fab');
        if(!keep){ gpEp++; gpStack=[]; scrollMem={}; }
      }
      /* כפתור "חזרה לחשוב לדעת": אם התפריט נמצא בהיסטוריה חוזרים אליו (כמו כפתור החזרה של הדפדפן), ואחרת מחליפים את העמוד בתפריט */
      function backToKnow(){
        var top=gpStack.length-1, j=-1;
        for(var k=top-1;k>=0;k--){ if(gpStack[k]==='know'){ j=k; break; } }
        if(j>-1){ history.go(j-top); return; }
        var from=openName; if(openName) scrollMem[openName]=window.scrollY;
        if(top<0){ openPage('know'); return; }
        try{ history.replaceState({gp:'know', ep:gpEp, i:top},''); }catch(e){}
        gpStack[top]='know'; scrollMem.know=0; restore('know', from);
      }
      window.addEventListener('popstate', function(e){
        var st=e.state;
        if(st && st.gp && st.ep===gpEp && pages[st.gp]){
          var from=openName; if(openName) scrollMem[openName]=window.scrollY;
          gpStack=gpStack.slice(0, st.i); gpStack[st.i]=st.gp;
          restore(st.gp, from); return;
        }
        if(openName) closePages();
      });
      document.addEventListener('click', function(e){
        if(!e.target.closest) return;
        if(e.target.closest('[data-know-back]')){ backToKnow(); return; }
        if(e.target.closest('[data-gp-close]')){ closePages(); var h=fab.querySelector('[data-f="home"]'); if(h && document.body.getAttribute('data-mode')!=='home') h.click(); window.scrollTo(0,0); }
        if(e.target.closest('.seg')) closePages();
      });
      /* מעבר מעמוד לכרטיס בקשה: שומרים את מיקום העמוד, כדי שכפתור החזרה של הדפדפן יחזיר אליו */
      document.addEventListener('click', function(e){
        if(openName && e.target.closest && e.target.closest('.gpage [data-faq-open]')){
          scrollMem[openName]=window.scrollY; viaLink=true;
          var fromKnow=KNOW_SUB[openName];
          setTimeout(function(){ viaLink=false; if(fromKnow){ try{ history.pushState({gpcard:1},''); }catch(e){} } },0);
        }
      }, true);
      fab.addEventListener('click', function(e){
        if(!openName) return;
        if(KNOW_SUB[openName] && e.target.closest && e.target.closest('[data-f="back"]')){
          e.stopImmediatePropagation(); e.preventDefault();
          if(gpStack.length>1) history.back(); else backToKnow();
          return;
        }
        closePages(); window.scrollTo(0,0);
      }, true);
      /* כשעמוד פתוח, סרגל החזרה/ראשי נשאר גלוי גם אם רכיב אחר מסתיר אותו */
      new MutationObserver(function(){ if(openName && !document.body.classList.contains('has-fab')) document.body.classList.add('has-fab'); }).observe(document.body,{attributes:true,attributeFilter:['class']});
      /* שינוי מצב המסך הראשי סוגר את העמודים – רגע אחרי, כדי שחזרה לעמוד (כפתור החזרה) או פתיחה מיידית של עמוד לא ייסגרו בטעות */
      new MutationObserver(function(){ var keep=viaLink, s0=gpSeq; viaLink=false; setTimeout(function(){ if(gpSeq===s0 && Date.now()-shownAt>60) closePages(keep); },0); }).observe(document.body,{attributes:true,attributeFilter:['data-mode']});

      /* ===================== חשוב שתדע ===================== */
      var TP=D.tips; 
      if(TP && TP.items){
        var today=new Date().toISOString().slice(0,10);
        function activeTips(){ var t=track(); return TP.items.filter(function(x){ return x.track===t && x.status!=='hidden' && (!x.start||x.start<=today) && (!x.end||x.end>=today); }).sort(function(a,b){ return a.priority-b.priority; }); }
        var tipCard=document.createElement('section'); tipCard.className='g-tip'; tipCard.setAttribute('aria-labelledby','gTipH');
        var ti=Math.floor(Date.now()/86400000);
        function drawTip(){
          var L=activeTips(); if(!L.length){ tipCard.hidden=true; return; } tipCard.hidden=false;
          var x=L[((ti%L.length)+L.length)%L.length];
          tipCard.innerHTML='<div class="g-tip-top"><h2 id="gTipH">חשוב שתדע</h2><span class="g-tip-type">'+esc(TP.types[x.type]||'')+'</span></div>'+
            '<div class="g-tip-body">'+ilImg('tip','g-tip-il')+'<div><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p></div></div>'+
            '<div class="g-tip-act">'+tipBtn(x)+'<span class="g-tip-nav"><button type="button" data-tip="-1" aria-label="הטיפ הקודם">‹</button><span aria-live="polite">'+(L.indexOf(x)+1)+' / '+L.length+'</span><button type="button" data-tip="1" aria-label="הטיפ הבא">›</button></span></div>'+
            '<button type="button" class="g-linkbtn" data-tips-all>לכל הטיפים</button>';
        }
        tipCard.addEventListener('click', function(e){ var b=e.target.closest('[data-tip]'); if(b){ ti+= +b.dataset.tip; drawTip(); var nb=tipCard.querySelector('[data-tip="'+b.dataset.tip+'"]'); if(nb) nb.focus(); } if(e.target.closest('[data-tips-all]')) openTips(); });
        var banEl=document.querySelector('#app .g-ban'); if(banEl) banEl.parentNode.insertBefore(tipCard, banEl); else topics.parentNode.insertBefore(tipCard, topics.nextSibling);
        drawTip();
        /* עמוד כל הטיפים */
        var tb=page('tips','כל הטיפים','זכויות, הטבות ודגשים שכדאי להכיר – כל טיפ מוביל לעמוד המידע המלא.','tip');
        var tq='', tcat='הכל', ttype='הכל';
        function drawTips(hl){
          var L=activeTips(), cats=['הכל']; L.forEach(function(x){ if(cats.indexOf(x.cat)<0) cats.push(x.cat); });
          var types=['הכל'].concat(Object.keys(TP.types));
          var f=L.filter(function(x){ var s=(x.title+' '+x.text+' '+x.cat).replace(/["'״׳]/g,''); return (tcat==='הכל'||x.cat===tcat)&&(ttype==='הכל'||x.type===ttype)&&(!tq||s.indexOf(tq)>-1); });
          tb.innerHTML='<label class="kt-search"><span class="sr">חיפוש טיפ</span><span aria-hidden="true">'+ic('search')+'</span><input type="search" id="tipsQ" value="'+esc(tq)+'" placeholder="חיפוש בטיפים…"></label>'+
            '<div class="kt-chips" role="group" aria-label="סוג הטיפ">'+types.map(function(t){ return '<button type="button" data-tt="'+t+'" aria-pressed="'+(t===ttype)+'">'+esc(t==='הכל'?'כל הסוגים':TP.types[t])+'</button>'; }).join('')+'</div>'+
            '<div class="kt-chips" role="group" aria-label="סינון לפי נושא">'+cats.map(function(c){ return '<button type="button" data-tc="'+esc(c)+'" aria-pressed="'+(c===tcat)+'">'+esc(c)+'</button>'; }).join('')+'</div>'+
            '<p class="kt-count" aria-live="polite">'+f.length+' טיפים</p>'+
            f.map(function(x){ return '<article class="g-tipc'+(x.id===hl?' hl':'')+'" id="tip-'+x.id+'"><span class="g-tip-type">'+esc(TP.types[x.type])+'</span><h3>'+esc(x.title)+'</h3><p>'+esc(x.text)+'</p>'+
              '<div class="kt-act">'+tipBtn(x)+'<button type="button" class="kt-info" data-share="'+x.id+'">שיתוף</button></div></article>'; }).join('');
          var inp=tb.querySelector('#tipsQ'); inp.addEventListener('input', function(){ tq=inp.value.trim().replace(/["'״׳]/g,''); var p=inp.selectionStart; drawTips(); var n=tb.querySelector('#tipsQ'); n.focus(); try{ n.setSelectionRange(p,p); }catch(e){} });
        }
        tb.addEventListener('click', function(e){
          var b=e.target.closest('[data-tt]'); if(b){ ttype=b.dataset.tt; drawTips(); return; }
          b=e.target.closest('[data-tc]'); if(b){ tcat=b.dataset.tc; drawTips(); return; }
          b=e.target.closest('[data-share]'); if(b){ var url=location.origin+location.pathname+'#tip='+b.dataset.share, x=TP.items.filter(function(t){ return t.id===b.dataset.share; })[0];
            if(navigator.share){ navigator.share({title:x?x.title:'הת"ש שלי',url:url}).catch(function(){}); }
            else if(navigator.clipboard){ navigator.clipboard.writeText(url).then(function(){ b.textContent='הקישור הועתק'; }); } }
        });
        function openTips(hl){ drawTips(hl); openPage('tips'); if(hl){ var el=document.getElementById('tip-'+hl); if(el) el.scrollIntoView({block:'center'}); } }
        window.__tashTips=openTips;
        /* קישור ישיר לטיפ: #tip=t05 */
        var pend=(location.hash.match(/^#tip=(t\d+)$/)||[])[1];
        function tryPend(){ if(!pend || app.hidden) return; var x=TP.items.filter(function(t){ return t.id===pend; })[0]; var id=pend; pend=null; if(x && track()!==x.track && window.__tashPick) window.__tashPick(x.track); setTimeout(function(){ openTips(id); },300); }
        new MutationObserver(tryPend).observe(app,{attributes:true,attributeFilter:['hidden']}); tryPend();
        document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('.seg')) setTimeout(drawTip,50); });
        new MutationObserver(function(){ if(document.body.getAttribute('data-mode')==='home') drawTip(); }).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
      }

      /* ===================== חשוב לדעת · ימי סידורים ===================== */
      var KN=D.know, ER=D.errands;
      if(KN && ER){
        var knb=page('know',KN.title,esc(KN.lead),'tip');
        /* אריח באותו סגנון של אריחי הנושאים באפליקציה */
        knb.innerHTML='<div class="g-know">'+(KN.tiles||[]).map(function(t){
          return '<button type="button" class="g-know-t" data-know="'+esc(t.id)+'"><span class="g-know-il" aria-hidden="true"><img src="'+esc(/^img\/il-[a-z-]+\.webp$/.test(t.il||'') ? t.il : 'img/il-errands-page.webp')+'" alt="" width="480" height="360" decoding="async" onerror="this.onerror=null;this.src=\'img/il-errands-page.webp\'"></span><span class="g-know-n">'+esc(t.title)+'</span><span class="g-know-s">'+esc(t.sub)+'</span></button>';
        }).join('')+'</div>';
        knb.addEventListener('click', function(e){ var b=e.target.closest('[data-know]'); if(!b) return; if(b.dataset.know==='errands') openErr(); else openInfo(b.dataset.know); });
        var KP=D.knowPages||{}, EV=window.__tashEsvg||function(){ return ''; }, eic=window.__tashEic||function(){ return ''; };
        var CHEV='<svg class="kp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        var ARR=' <span aria-hidden="true" dir="ltr">‹</span>';
        /* **מילה** = מודגש, ==נתון== = הדגשה ברקע בז' */
        function rt(t){ return esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/==([^=]+)==/g,'<mark class="kd-hl">$1</mark>'); }
        function ico(k){ return '<span class="kd-ic" aria-hidden="true">'+EV(k)+'</span>'; }
        function reqLink(b){ return (b.req && REQ[b.req]) ? '<button type="button" class="kp-req" data-faq-open="'+esc(b.req)+'">'+esc(b.reqLabel||REQ[b.req].title)+ARR+'</button>' : ''; }
        function lines(items,icon){ return '<ul class="kd-lines'+(icon?' kd-l-'+icon:'')+'">'+(items||[]).map(function(x){ return '<li>'+(icon?ico(icon):'<span class="kd-dot" aria-hidden="true"></span>')+'<span>'+rt(x)+'</span></li>'; }).join('')+'</ul>'; }
        function acc(title,desc,body,cls){ return '<details class="kd-acc kd-anim'+(cls?' '+cls:'')+'"><summary><span class="kd-at"><b class="kd-an">'+esc(title)+'</b>'+(desc?'<span class="kd-ad">'+esc(desc)+'</span>':'')+'</span>'+CHEV+'</summary><div class="kd-ab">'+body+'</div></details>'; }
        function noteCard(title,text){ return '<aside class="kd-note"><span class="kd-ni" aria-hidden="true">'+EV('pin')+'</span><div>'+(title?'<h3>'+esc(title)+'</h3>':'')+'<p>'+rt(text)+'</p></div></aside>'; }
        function topic(o,inner,pid){ return '<section class="kd-topic"'+(o.id?' id="kd-'+pid+'-'+o.id+'"':'')+'><div class="kd-th">'+'<span class="kd-ti" aria-hidden="true">'+EV(o.icon)+'</span><span class="kd-tt"><h3>'+esc(o.title)+'</h3>'+(o.sub?'<span class="kd-ts">'+esc(o.sub)+'</span>':'')+'</span></div>'+inner+'</section>'; }
        function timeRow(t){ return '<div class="kd-tr">'+(t.stage?'<span class="kd-stage">'+esc(t.stage)+'</span>':'')+'<div class="kd-trr"><b class="kd-num">'+esc(t.num)+'</b><span class="kd-tw"><b class="kd-what">'+esc(t.what)+'</b><span class="kd-from">'+ico('clock')+'<span>'+esc(t.from)+'</span></span></span></div></div>'; }
        function blk(b,pid){
          switch(b.type){
            case 'topic': return topic(b,(b.blocks||[]).map(function(x){ return blk(x,pid); }).join(''),pid);
            case 'acc': return acc(b.title,b.desc,(b.blocks||[]).map(function(x){ return blk(x,pid); }).join(''));
            case 'sub': return '<h4 class="kd-sub">'+esc(b.title)+'</h4>';
            case 'p': return '<p class="kd-p">'+rt(b.text)+'</p>';
            case 'small': return '<p class="kd-small">'+rt(b.text)+'</p>';
            case 'lines': return lines(b.items,b.icon);
            case 'chips': return '<ul class="kd-chips">'+(b.items||[]).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>';
            case 'callout': return '<div class="kd-call">'+(b.icon?'<span class="kd-ci" aria-hidden="true">'+EV(b.icon)+'</span>':'')+'<div>'+(b.title?'<b class="kd-ct">'+esc(b.title)+'</b>':'')+'<p>'+rt(b.text)+'</p></div></div>';
            case 'note': return noteCard(b.title,b.text);
            case 'req': return reqLink(b);
            case 'pops': return '<div class="kd-pops">'+(b.items||[]).map(function(p){ return '<div class="kd-pop"><b class="kd-who">'+esc(p.who)+'</b><p>'+rt(p.text)+'</p>'+reqLink(p)+'</div>'; }).join('')+'</div>';
            case 'timecards': return '<div class="kd-tcs">'+(b.items||[]).map(function(t){
                return '<article class="kd-tc"><div class="kd-tcb"><b>'+esc(t.big)+'</b><span>'+esc(t.small)+'</span></div><div class="kd-tcc"><span class="kd-tag">'+esc(t.tag)+'</span><h4>'+esc(t.who)+'</h4><p>'+rt(t.text)+'</p>'+(t.extra?'<p class="kd-x">'+esc(t.extra)+'</p>':'')+reqLink(t)+'</div></article>';
              }).join('')+'</div>';
            case 'legend': return '<div class="kd-legend"><span class="kd-tag you">'+esc(b.you)+'</span><span class="kd-tag">'+esc(b.staff)+'</span></div><p class="kd-small kd-disc">'+esc(b.text)+'</p>';
            case 'steps': return '<ol class="kd-steps">'+(b.items||[]).map(function(st,i){
                return '<li class="kd-step'+(st.actor==='you'?' you':'')+'"><span class="kd-n" aria-hidden="true">'+(i+1)+'</span><div class="kd-sc">'+
                  '<div class="kd-sh"><span class="kd-si" aria-hidden="true">'+EV(st.icon)+'</span><h4><span class="sr">שלב '+(i+1)+': </span>'+esc(st.title)+'</h4></div>'+
                  '<span class="kd-tag'+(st.actor==='you'?' you':'')+'">'+esc(st.tag)+'</span>'+
                  (st.paras||[]).map(function(x){ return '<p>'+rt(x)+'</p>'; }).join('')+(st.list?lines(st.list):'')+
                  (st.do?'<p class="kd-do">'+rt(st.do)+'</p>':'')+
                  (st.key?'<div class="kd-call kd-key"><span class="kd-ci" aria-hidden="true">'+EV('know')+'</span><p>'+rt(st.key)+'</p></div>':'')+
                  (st.more?'<details class="kd-more kd-anim"><summary><span>מידע נוסף</span>'+CHEV+'</summary><div class="kd-ab">'+st.more.map(function(x){ return '<p>'+rt(x)+'</p>'; }).join('')+'</div></details>':'')+
                  '</div></li>';
              }).join('')+'</ol>';
            case 'flow': return '<div class="kd-flow"><ol>'+(b.items||[]).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('<li class="kd-fa" aria-hidden="true">‹</li>')+'</ol><p>'+rt(b.text)+'</p></div>';
            case 'tash': return /^https:\/\//.test(D.tashTouchUrl||'') ? '<a class="cta kp-tash" href="'+esc(D.tashTouchUrl)+'" target="_blank" rel="noopener">'+esc(b.label)+'</a><p class="login-note">'+eic('lock')+'הקישור יבקש קודם להתחבר לת"ש בטאץ\' עם המשתמש האישי שלך.</p>' : '';
            case 'faq': return '<div class="kd-faq">'+(b.items||[]).map(function(f){ return '<details class="kd-fq kd-anim"><summary><span>'+esc(f.q)+'</span>'+CHEV+'</summary><div class="kd-ab"><p>'+rt(f.a)+'</p></div></details>'; }).join('')+'</div>';
            case 'ptr': return '<aside class="kd-ptr">'+(b.il?ilImg(b.il,'kd-ptr-il'):'')+'<div><b class="kd-pt">'+esc(b.title)+'</b><p>'+esc(b.text)+'</p><button type="button" class="err-more" data-know-open="'+esc(b.page)+'">'+esc(b.btn)+ARR+'</button></div></aside>';
            case 'big': return '<div class="kd-big"><b class="kd-bn">'+esc(b.num)+'</b><span class="kd-bw">'+esc(b.what)+'</span><span class="kd-bf">'+ico('clock')+'<span>'+esc(b.from)+'</span></span>'+(b.note?'<p class="kd-bnote">'+rt(b.note)+'</p>':'')+'</div>';
            case 'times': return '<div class="kd-times'+(b.stages?' kd-stages':'')+'">'+(b.items||[]).map(timeRow).join('')+'</div>';
          }
          return '';
        }
        /* עמוד ימי סידורים */
        var erb=page('errands',ER.title,esc(ER.intro),ER.il||'errands-page');
        var KL=ER.knowLone;
        erb.innerHTML=
          topic({icon:'who',title:ER.whoTitle},
            '<div class="kd-epops">'+(ER.pops||[]).map(function(p){
              return '<article class="kd-epop"><h4>'+esc(p.who)+'</h4>'+(p.note?'<p class="kd-small">'+esc(p.note)+'</p>':'')+
                '<ul>'+p.rows.map(function(x){ return '<li><span class="kd-ew">'+esc(x[0])+'</span><mark class="kd-hl kd-freq">'+esc(x[1])+'</mark></li>'; }).join('')+'</ul></article>';
            }).join('')+'</div>','errands')+
          topic({icon:'know',title:ER.knowTitle},
            (KL?'<article class="kd-lone"><h4>'+esc(KL.who)+'</h4><p class="kd-p">'+rt(KL.text)+'</p><p class="kd-small">'+esc(KL.cap)+'</p>'+
              '<ol class="kd-mini">'+KL.steps.map(function(x){ return '<li><span class="kd-mi" aria-hidden="true">'+EV(x.icon)+'</span><b>'+esc(x.when)+'</b><span>'+esc(x.what)+'</span></li>'; }).join('')+'</ol>'+
              '<p class="kd-small kd-only">'+esc(KL.only)+'</p></article>':'')+
            '<div class="kd-rows">'+(ER.knowRows||[]).map(function(r){ return '<div class="kd-row"><b>'+esc(r.who)+'</b><p>'+rt(r.text)+'</p></div>'; }).join('')+'</div>','errands')+
          noteCard(ER.howTitle, ER.noteHtml||ER.note);
        function openErr(){ if(track()!=='סדיר' && window.__tashPick) window.__tashPick('סדיר'); openPage('errands'); }
        window.__tashErrands=openErr;
        window.__tashKnow=function(){ openPage('know'); };
        /* עמודי המידע ב"חשוב לדעת" – נבנים מ-data.knowPages (מקור תוכן אחד) */
        Object.keys(KP).forEach(function(id){
          var P=KP[id]; var body=page(id, P.title, esc(P.intro||''), id);
          var tops=(P.blocks||[]).filter(function(x){ return x.type==='topic' && x.id; });
          var jump=P.jump && tops.length ? '<nav class="kd-jump" aria-label="קפיצה לנושא">'+tops.map(function(x){ return '<button type="button" data-kd-jump="kd-'+id+'-'+x.id+'"><span class="kd-ji" aria-hidden="true">'+EV(x.icon)+'</span><span>'+esc(x.title)+'</span></button>'; }).join('')+'</nav>' : '';
          body.innerHTML=jump+(P.blocks||[]).map(function(x){ return blk(x,id); }).join('');
        });
        function openInfo(id){ if(!KP[id]) return; if(track()!=='סדיר' && window.__tashPick) window.__tashPick('סדיר'); openPage(id); }
          window.__tashKnowOpen=function(id){ if(id==='errands') openErr(); else openInfo(id); };
        /* קפיצה לנושא בתוך העמוד */
        document.addEventListener('click', function(e){
          var j=e.target.closest && e.target.closest('[data-kd-jump]'); if(!j) return;
          var t=document.getElementById(j.getAttribute('data-kd-jump')); if(!t) return;
          var y=t.getBoundingClientRect().top+window.scrollY-12, rm=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
          window.scrollTo({top:y, behavior: rm?'auto':'smooth'});
          var h=t.querySelector('h3'); if(h){ h.setAttribute('tabindex','-1'); h.focus({preventScroll:true}); }
        });
        /* פתיחה וסגירה רכה של כרטיסים נפתחים (כל שורת הכותרת לחיצה) */
        document.addEventListener('click', function(e){
          var sm=e.target.closest && e.target.closest('.kd-page details.kd-anim > summary'); if(!sm) return;
          var det=sm.parentNode, body=det.querySelector(':scope > .kd-ab'); if(!body || !body.animate) return;
          if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          e.preventDefault(); if(det._anim) det._anim.cancel();
          body.style.overflow='hidden';
          if(!det.open){
            det.open=true; var h=body.scrollHeight;
            det._anim=body.animate([{height:'0px',opacity:0},{height:h+'px',opacity:1}],{duration:230,easing:'cubic-bezier(.2,.7,.3,1)'});
            det._anim.onfinish=det._anim.oncancel=function(){ body.style.overflow=''; det._anim=null; };
          } else {
            var h2=body.scrollHeight;
            det._anim=body.animate([{height:h2+'px',opacity:1},{height:'0px',opacity:0}],{duration:180,easing:'ease-in'});
            det._anim.onfinish=function(){ det.open=false; body.style.overflow=''; det._anim=null; };
            det._anim.oncancel=function(){ body.style.overflow=''; det._anim=null; };
          }
        });
      }

      /* ===================== משפחת גולני ===================== */
      var FM=D.family, KTD=D.kevaTouch;
      if(FM){
        var fb=page('family','משפחת גולני','גם המשפחה שלך היא חלק ממשפחת גולני. כל הזכויות והמענים למשפחה במקום אחד.','golanifamily');
        var need=null;
        function drawFam(){
          var t=track(), h='';
          var needs=FM.need.filter(function(n){ return (n[t]||[]).length || (t==='קבע' && n.svc); });
          h+='<section class="g-finder" aria-labelledby="gfF"><h3 id="gfF">איזה מענה מתאים למשפחה שלנו?</h3><p class="kt-note">בוחרים את סוג העזרה, ומקבלים את המענים הקיימים.</p>'+
            '<div class="kt-chips g-wrap" role="group" aria-label="סוג הסיוע">'+needs.map(function(n){ return '<button type="button" data-need="'+n.id+'" aria-pressed="'+(need===n.id)+'">'+esc(n.label)+'</button>'; }).join('')+'</div><div class="g-need-res" aria-live="polite">';
          if(need){
            var n=FM.need.filter(function(x){ return x.id===need; })[0];
            if(t==='קבע' && n.svc && KTD){
              h+='<p class="kt-note"><b>מרכזי הסיוע שמציעים '+esc(n.label)+':</b> כל מרכז מיועד לאוכלוסייה אחרת – כדאי לקרוא את המידע לפני ההגשה, ובמקרה של ספק לברר עם סגל הת"ש.</p><ul class="g-rqs">';
              KTD.centers.forEach(function(c){ c.services.forEach(function(s){ if(s.id!==n.svc) return;
                h+='<li class="g-rq"><span><b>'+esc(c.name)+'</b><small>'+esc(s.name)+' · הבקשה מוגשת באתר הרשמי ודורשת הזדהות</small></span><span class="kt-act">'+reqBtn(s.req,'למידע')+'<a class="kt-go" href="'+esc(s.url)+'" target="_blank" rel="noopener" aria-label="לבקשה: '+esc(s.name)+' – '+esc(c.name)+' (אתר חיצוני)">לבקשה <span aria-hidden="true">'+ic('ext')+'</span></a></span></li>'; }); });
              h+='</ul>';
            }
            var ids=(n[t]||[]); if(ids.length) h+='<ul class="g-rqs">'+ids.map(reqRow).join('')+'</ul>';
          }
          h+='</div></section>';
          var ev=FM.events.filter(function(e){ return (e[t]||[]).length; });
          if(ev.length){ h+='<section aria-labelledby="gfE"><h3 class="g-h3" id="gfE">לפי מה שקורה במשפחה</h3>'+ev.map(function(e){ return '<details class="g-ev"><summary>'+esc(e.label)+'</summary><ul class="g-rqs">'+e[t].map(reqRow).join('')+'</ul></details>'; }).join('')+'</section>'; }
          var cats=FM.cats.filter(function(c){ return (c[t]||[]).length; });
          h+='<section aria-labelledby="gfC"><h3 class="g-h3" id="gfC">כל התחומים</h3><div class="g-fgrid">'+cats.map(function(c){ return '<details class="g-fcat"><summary>'+ilImg(c.il,'g-fil')+'<b>'+esc(c.name)+'</b><small>'+c[t].length+(c[t].length===1?' בקשה':' בקשות')+'</small></summary><ul class="g-rqs">'+c[t].map(reqRow).join('')+'</ul></details>'; }).join('')+'</div></section>';
          if(t==='קבע' && KTD){ h+='<section aria-labelledby="gfM"><h3 class="g-h3" id="gfM">מרכזי הסיוע למשפחות</h3><p class="kt-note">השירותים והקישורים לפי קובץ "קבע בטאץ\'". האוכלוסייה שכל מרכז מיועד לה תתווסף אחרי אימות מול צוות מרכז הפרט.</p>'+
            KTD.centers.map(function(c){ return '<article class="kt-center"><h4>'+esc(c.name)+'</h4><ul>'+c.services.map(function(s){ return '<li><span>'+esc(s.name)+'</span><span class="kt-act">'+reqBtn(s.req,'למידע')+'<a class="kt-go" href="'+esc(s.url)+'" target="_blank" rel="noopener" aria-label="לבקשה: '+esc(s.name)+' – '+esc(c.name)+' (אתר חיצוני)">לבקשה <span aria-hidden="true">'+ic('ext')+'</span></a></span></li>'; }).join('')+'</ul></article>'; }).join('')+'</section>'; }
          h+='<p class="g-src">המידע במתחם הזה מבוסס על הבקשות שכבר באפליקציה. כל בקשה מוגשת בדרך הרשמית שלה.</p>';
          fb.innerHTML=h;
        }
        fb.addEventListener('click', function(e){ var b=e.target.closest('[data-need]'); if(b){ need = need===b.dataset.need?null:b.dataset.need; drawFam(); var nb=fb.querySelector('[data-need="'+b.dataset.need+'"]'); if(nb) nb.focus(); } });
        window.__tashFamily=function(){ need=null; drawFam(); openPage('family'); };
        /* כניסה: כפתור בפעולות המהירות */
        function addQA(){
          var row=document.querySelector('.qa .qa-row'); if(!row || row.querySelector('[data-gfam]')) return;
          var b=document.createElement('button'); b.type='button'; b.className='qa-i'; b.setAttribute('data-gfam','1');
          b.innerHTML='<span class="qa-c">'+ic('people')+'</span><span class="qa-t">משפחת גולני</span>';
          b.addEventListener('click', window.__tashFamily); row.appendChild(b);
        }
        var qaEl=document.querySelector('#app .qa'); if(qaEl){ new MutationObserver(addQA).observe(qaEl,{childList:true,subtree:true}); } addQA();
      }

      /* ===================== מה מגיע לי? ===================== */
      var WD=D.whatdue;
      if(WD){
        var wb=page('whatdue','מה מגיע לי?','כמה שאלות קצרות, ונעזור לך לגלות אילו זכויות והטבות כדאי לך להכיר.','whatdue');
        var st={step:0,t:null,a:{},topics:[],done:{},filter:'הכל'};   /* נשמר רק בזיכרון של הדף – לא בטלפון ולא בשרת */
        var NAMES={single:'רווק/ה'};
        function topicsFor(t){ return WD.topics[t]||[]; }
        function qs(t){ return WD.q[t]||[]; }
        function follows(t){ var out=[]; st.topics.forEach(function(tp){ ((WD.follow[tp]||{})[t]||[]).forEach(function(q){ if(!out.some(function(o){ return o.k===q.k; })) out.push(q); }); }); return out; }
        function steps(){ return follows(st.t).length ? 5 : 4; }
        function progress(){ var n=steps(), s=st.step+1; if(st.step===4 && n===4) s=4; if(st.step===3 && n===4) s=4; return '<div class="g-prog" role="progressbar" aria-valuemin="1" aria-valuemax="'+n+'" aria-valuenow="'+s+'" aria-label="התקדמות בשאלון"><span style="width:'+(s/n*100)+'%"></span></div><p class="g-step">שלב '+s+' מתוך '+n+'</p>'; }
        function radios(q){
          var v=st.a[q.k];
          return '<fieldset class="g-q"><legend>'+esc(q.q)+'</legend><div class="g-opts">'+q.o.concat([{v:'unknown',l:'לא יודע/ת או מעדיף/ה לדלג'}]).map(function(o){
            return '<label class="g-opt"><input type="radio" name="wd-'+q.k+'" value="'+o.v+'"'+(v===o.v?' checked':'')+'><span>'+esc(o.l)+'</span></label>'; }).join('')+'</div></fieldset>';
        }
        function nav(back,nextLabel,dis){ return '<div class="g-wnav">'+(back?'<button type="button" class="kt-info" data-wd="back">הקודם</button>':'')+'<button type="button" class="kt-go" data-wd="next"'+(dis?' disabled':'')+'>'+(nextLabel||'המשך')+'</button></div>'; }
        function evalCond(c){
          if(c.any){ var r=c.any.map(evalCond); if(r.indexOf('met')>-1) return 'met'; if(r.indexOf('unknown')>-1) return 'unknown'; return 'unmet'; }
          var v=st.a[c.k]; if(v==null || v==='unknown') return 'unknown'; return c.v.indexOf(v)>-1 ? 'met' : 'unmet';
        }
        function labelOf(k,v){ var all=qs(st.t).concat(follows(st.t)); for(var i=0;i<all.length;i++){ if(all[i].k===k){ for(var j=0;j<all[i].o.length;j++) if(all[i].o[j].v===v) return all[i].q+' – '+all[i].o[j].l; } } return ''; }
        function results(){
          var tps=st.topics.indexOf('all')>-1 ? topicsFor(st.t).map(function(x){ return x.id; }) : st.topics.slice();
          var seen={}, out={fit:[],check:[],general:[]}, nomatch=0;
          WD.rules.forEach(function(r){
            if(tps.indexOf(r.topic)<0 || !REQ[r.req] || REQ[r.req].track!==st.t) return;
            var ev=r.conds.map(evalCond), g;
            if(!r.conds.length) g='general'; else if(ev.indexOf('unmet')>-1) g='nomatch'; else if(ev.indexOf('unknown')>-1) g='check'; else g='fit';
            if(seen[r.req]){ var rank={fit:3,check:2,general:1,nomatch:0}; if(rank[g]<=rank[seen[r.req].g]) return; ['fit','check','general'].forEach(function(k){ out[k]=out[k].filter(function(x){ return x.req!==r.req; }); }); if(seen[r.req].g==='nomatch') nomatch--; }
            var why=[], topicName=(topicsFor(st.t).filter(function(x){ return x.id===r.topic; })[0]||{}).name;
            if(topicName) why.push('בחרת לבדוק: '+topicName);
            r.conds.forEach(function(c,i){ if(ev[i]==='met'){ var cc=c.any?c.any.filter(function(x){ return evalCond(x)==='met'; })[0]:c; var l=labelOf(cc.k, st.a[cc.k]); if(l) why.push(l); } });
            seen[r.req]={g:g};
            if(g==='nomatch'){ nomatch++; return; }
            out[g].push({req:r.req,topic:r.topic,why:why,unknown:ev.indexOf('unknown')>-1});
          });
          return {out:out,nomatch:nomatch};
        }
        function md(t){ return esc(t).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
        function resCard(x){
          var r=REQ[x.req], el=(r.eligibility||[]).slice(0,3), done=!!st.done[x.req];
          return '<article class="g-res'+(done?' done':'')+'"><h4>'+esc(r.title)+'</h4>'+(r.summary?'<p>'+md(r.summary)+'</p>':'')+
            '<p class="g-why"><b>למה זה מוצג:</b> '+esc(x.why.join(' · '))+'</p>'+
            (el.length?'<details class="g-cond-d"><summary><span>'+(x.unknown?'נדרשת בדיקה נוספת – תנאים לבדוק':'תנאים שנשארו לבדוק')+'</span><span class="g-cond-n">'+el.length+'</span></summary><div class="g-cond"><ul>'+el.map(function(e){ return '<li>'+md(e)+'</li>'; }).join('')+'</ul><small>את כל התנאים בודקים בעמוד הבקשה.</small></div></details>':'')+
            '<div class="kt-act">'+reqBtn(x.req,'לעמוד הבקשה')+((r.questions||[]).length?reqBtn(x.req,'לבדיקת ההתאמה המפורטת'):'')+'</div>'+
            '<label class="g-done"><input type="checkbox" data-done="'+esc(x.req)+'"'+(done?' checked':'')+'> סימנתי שבדקתי</label></article>';
        }
        function drawWD(){
          var h='';
          if(st.step===0){
            h+=progress()+'<p>נכיר קצת את מאפייני השירות שלך ונרכז עבורך את הזכויות שכדאי לבדוק. <b>אין צורך להזין שם, מספר אישי או פרטים מזהים</b>, והתשובות לא נשמרות.</p>'+
              '<fieldset class="g-q"><legend>סוג השירות</legend><div class="g-opts">'+['סדיר','קבע'].map(function(t){ return '<label class="g-opt"><input type="radio" name="wd-track" value="'+t+'"'+(st.t===t?' checked':'')+'><span>'+(t==='סדיר'?'חובה':'קבע')+'</span></label>'; }).join('')+'</div></fieldset>'+nav(false,'בואו נתחיל');
          } else if(st.step===1){
            h+=progress()+'<h3 class="g-h3">מאפייני השירות</h3>'+qs(st.t).map(radios).join('')+nav(true);
          } else if(st.step===2){
            h+=progress()+'<h3 class="g-h3">על מה תרצה/י לבדוק?</h3><p class="kt-note">אפשר לבחור כמה נושאים.</p><div class="g-tpgrid">'+
              topicsFor(st.t).concat([{id:'all',name:'הצגת כלל הזכויות',il:'whatdue'}]).map(function(x){ var on=st.topics.indexOf(x.id)>-1;
                return '<label class="g-tp'+(on?' on':'')+'"><input type="checkbox" value="'+x.id+'"'+(on?' checked':'')+'>'+ilImg(x.il,'g-tpil')+'<span>'+esc(x.name)+'</span><i aria-hidden="true">'+(on?'✓':'')+'</i></label>'; }).join('')+'</div>'+nav(true,'המשך',!st.topics.length);
          } else if(st.step===3){
            h+=progress()+'<h3 class="g-h3">עוד כמה שאלות קצרות</h3>'+follows(st.t).map(radios).join('')+nav(true,'לתוצאות');
          } else {
            var R=results(), o=R.out, total=o.fit.length+o.check.length+o.general.length;
            var tps=topicsFor(st.t).filter(function(x){ return ['fit','check','general'].some(function(g){ return o[g].some(function(y){ return y.topic===x.id; }); }); });
            function grp(key,title,open){ var L=o[key].filter(function(x){ return st.filter==='הכל'||x.topic===st.filter; }); if(!L.length) return '';
              return '<details class="g-rg"'+(open?' open':'')+'><summary>'+esc(title)+' <span>('+L.length+')</span></summary>'+L.map(resCard).join('')+'</details>'; }
            h+=progress()+'<h3 class="g-h3">ריכזנו עבורך את הזכויות שכדאי לך להכיר</h3><p class="g-total">'+total+' נושאים לבדיקה</p>'+
              '<p class="g-disc">זה כלי מידע והכוונה, ולא אישור זכאות. ההחלטה מתקבלת רק אחרי הגשת הבקשה ובדיקתה.</p>'+
              '<div class="kt-chips" role="group" aria-label="סינון לפי נושא">'+['הכל'].concat(tps.map(function(x){ return x.id; })).map(function(id){ var nm=id==='הכל'?'הכל':tps.filter(function(x){ return x.id===id; })[0].name; return '<button type="button" data-wf="'+id+'" aria-pressed="'+(st.filter===id)+'">'+esc(nm)+'</button>'; }).join('')+'</div>'+
              grp('fit','זכויות שעשויות להתאים למאפיינים שבחרת',true)+grp('check','זכויות שמחייבות בדיקה נוספת',true)+grp('general','זכויות כלליות שכדאי להכיר',false)+
              (R.nomatch?'<p class="kt-note">'+R.nomatch+' מסלולים לא הוצגו כי לפי התשובות הם לא תואמים. ייתכנו מסלולים חלופיים או חריגים – אפשר לברר עם סגל הת"ש.</p>':'')+
              '<div class="g-wnav g-wnav-end"><button type="button" class="kt-info" data-wd="edit">שינוי תשובות</button><button type="button" class="kt-info" data-wd="new">בדיקה חדשה</button><button type="button" class="kt-info" data-wd="share">שיתוף או הדפסה של רשימת השמות</button></div>';
          }
          wb.innerHTML=h;
          var sec=wb.closest('.gpage'); if(sec) sec.classList.toggle('wd-started', st.step>0);
          var f=wb.querySelector('legend, h3'); if(f && st.step>0){ f.setAttribute('tabindex','-1'); f.focus({preventScroll:true}); }
        }
        wb.addEventListener('change', function(e){
          var i=e.target; if(i.name==='wd-track'){ if(st.t!==i.value){ st.t=i.value; st.a={}; st.topics=[]; } }
          else if(i.name && i.name.indexOf('wd-')===0){ st.a[i.name.slice(3)]=i.value; }
          else if(i.closest('.g-tp')){ var v=i.value, k=st.topics.indexOf(v); if(i.checked&&k<0) st.topics.push(v); if(!i.checked&&k>-1) st.topics.splice(k,1); var lb=i.closest('.g-tp'); lb.classList.toggle('on',i.checked); lb.querySelector('i').textContent=i.checked?'✓':''; var nx=wb.querySelector('[data-wd="next"]'); if(nx) nx.disabled=!st.topics.length; }
          else if(i.dataset.done){ st.done[i.dataset.done]=i.checked; i.closest('.g-res').classList.toggle('done',i.checked); }
        });
        wb.addEventListener('click', function(e){
          var b=e.target.closest('[data-wd]'), w=e.target.closest('[data-wf]');
          if(w){ st.filter=w.dataset.wf; drawWD(); return; }
          if(!b) return; var a=b.dataset.wd;
          if(a==='next'){ if(st.step===0 && !st.t) st.t=track(); st.step = st.step===2 && !follows(st.t).length ? 4 : st.step+1; }
          else if(a==='back'){ st.step = st.step===4 && !follows(st.t).length ? 2 : Math.max(0,st.step-1); }
          else if(a==='edit'){ st.step=1; }
          else if(a==='new'){ st={step:0,t:track(),a:{},topics:[],done:{},filter:'הכל'}; }
          else if(a==='share'){ var R=results(), names=[]; ['fit','check','general'].forEach(function(g){ R.out[g].forEach(function(x){ names.push('• '+REQ[x.req].title); }); });
            var txt=(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('wdShare',{},'זכויות שכדאי לבדוק (הת"ש שלי):')+'\n'+names.join('\n'); if(navigator.share) navigator.share({title:(window.__tashMsg||function(k,v,he){ return he.replace(/\{(\w+)\}/g,function(_,n){ return v[n]; }); })('wdTitle',{},'מה מגיע לי?'),text:txt}).catch(function(){}); else window.print(); return; }
          window.scrollTo(0,0); drawWD();
        });
        window.__tashWhatDue=function(){ if(!st.t) st.t=track(); if(st.t!==track()){ st={step:0,t:track(),a:{},topics:[],done:st.done||{},filter:'הכל'}; } drawWD(); openPage('whatdue'); };
        /* כניסה: כפתור קומפקטי מתחת לשורת החיפוש */
        var wde=document.createElement('button'); wde.type='button'; wde.className='g-wd-entry';
        wde.innerHTML=ilImg('whatdue','g-wd-il')+'<span><b>מה מגיע לי?</b><small>כמה שאלות קצרות, ונעזור לך לגלות אילו זכויות והטבות כדאי לך להכיר.</small></span><span class="g-wd-go">בואו נבדוק</span>';
        wde.addEventListener('click', window.__tashWhatDue);
        hero.parentNode.insertBefore(wde, hero.nextSibling);
      }
    })();
    /* לחיצה על "הת"ש שלי" בסרגל העליון – חזרה למסך הפתיחה ("גם אני בגולני") */
    (function(){
      var nm=document.querySelector('header .bar-name'); if(!nm || !window.__tashStart) return;
      nm.removeAttribute('aria-hidden'); nm.setAttribute('role','button'); nm.tabIndex=0;
      nm.setAttribute('aria-label','הת"ש שלי – חזרה למסך הפתיחה'); nm.classList.add('g-home-link');
      function go(){
        if(app.hidden) return;
        document.body.classList.remove('gp-open','kt-open','has-fab');
        document.querySelectorAll('.gpage,#gKT').forEach(function(x){ x.hidden=true; });
        window.__tashStart(); window.scrollTo(0,0);
      }
      nm.addEventListener('click', go);
      nm.addEventListener('keydown', function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); go(); } });
    })();
    /* מספר הבקשות בתוך כותרת העמוד */
    var thc=document.getElementById('topicHead'), cnt=document.getElementById('count');
    if(thc && cnt){ var cc=document.createElement('span'); cc.className='g-th-count'; thc.appendChild(cc);
      var syncCnt=function(){ cc.textContent=cnt.textContent||''; }; syncCnt(); new MutationObserver(syncCnt).observe(cnt,{childList:true,characterData:true,subtree:true}); }
    /* איור לכל עמוד, לפי הנושא */
    var th=document.getElementById('topicHead');
    var SCN=[[/זכאויות והטבות בקבע/,'photo'],[/שאלות נפוצות/,'olive'],[/אוכלוסיות|ייעודיות|בודד|משפחה|הורות|היריון|נשוי|מידע לחייל/,'olive'],[/סיוע|כלכלי|תשלומי|קרן|החזר|מס |הלווא|נקודות/,'valley'],
             [/הלנה|דיור|רכב|נסיע|הקלות/,'path'],[/חופש|נופש|עבודה|תחומים|אתרים|נוספ/,'pines'],[/בקשות ת"ש/,'photo']];
    function pickScene(){
      if(!th) return;
      var t=(document.getElementById('topicTitle')||{}).textContent||'', k='path';
      for(var i=0;i<SCN.length;i++){ if(SCN[i][0].test(t)){ k=SCN[i][1]; break; } }
      if(th.dataset.scene!==k) th.dataset.scene=k;
    }
    var tt2=document.getElementById('topicTitle'); if(tt2) new MutationObserver(pickScene).observe(tt2,{childList:true,subtree:true,characterData:true});
    pickScene();
    function sync(){
      var m=document.body.getAttribute('data-mode')||'home', inApp=!app.hidden;
      document.documentElement.classList.toggle('theme-olive', inApp);   /* מסך הפתיחה נשאר בדיוק כמו שהוא */
      document.body.classList.toggle('has-gtabs', inApp);
      tabs.hidden=!inApp;
      tabs.querySelectorAll('[data-g]').forEach(function(b){ b.removeAttribute('aria-current'); });
      var cur = m==='home' ? 'home' : (m==='search' ? 'search' : (m==='faq' ? null : 'rights'));
      if(cur) tabs.querySelector('[data-g="'+cur+'"]').setAttribute('aria-current','page');
    }
    new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-mode']});
    new MutationObserver(sync).observe(app,{attributes:true,attributeFilter:['hidden']});
    sync();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* "עדכני לשנת 2026" – שורה בתחתית ובכל בקשה שמופיעים בה סכומים */
(function(){
  var YEAR_TXT='המידע והסכומים באפליקציה עדכניים לשנת 2026.';
  function foot(){ var lu=document.getElementById('lastUpd'); if(lu && !document.getElementById('gYear')){ var p=document.createElement('p'); p.id='gYear'; p.className='g-year-foot'; p.textContent=YEAR_TXT; lu.parentNode.insertBefore(p, lu.nextSibling); } }
  function mark(b){ if(!b || b.hidden || b.querySelector('.g-year')) return; if((b.textContent||'').indexOf('₪')<0 && !b.querySelector('img[alt*="₪"]')) return; var rid=String(b.id||'').replace(/^b-/,''), rq=(((window.__tashData||{}).requests)||[]).filter(function(x){ return x.id===rid; })[0]; var p=document.createElement('p'); p.className='g-year'; p.textContent='הסכומים עדכניים לשנת '+((rq&&rq.amountsYear)||'2026')+'.'; b.appendChild(p); }
  function scan(){ document.querySelectorAll('.card-b:not([hidden])').forEach(mark); }
  function init(){
    foot(); scan();
    var root=document.getElementById('app')||document.body;
    new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var t=ms[i].target; if(t.classList && t.classList.contains('card-b')) mark(t); else if(ms[i].type==='childList'){ scan(); break; } } })
      .observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* ---------- תפריט צד: כל הפיצ'רים והפעולות המהירות (חוץ מבקשות ת"ש וסיוע ואוכלוסיות מיוחדות) ---------- */
(function(){
  function init(){
    var top=document.querySelector('header .top'), app=document.getElementById('app');
    if(!top || !app || document.getElementById('gMenuBtn')) return;
    var SV='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    var I={
      menu:'<path d="M4 6h16M4 12h16M4 18h16"/>', close:'<path d="M6 6l12 12M18 6L6 18"/>',
      star:'<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
      bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>',
      info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
      fam:'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3 20c0-3.3 2.2-6 5-6s5 2.7 5 6M13.5 20c.3-2.6 1.7-4.5 3.5-4.5s3.5 2 3.5 4.5"/>',
      grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
      q:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 015 0c0 1.7-2.5 2-2.5 3.5M12 17h.01"/>',
      chat:'<path d="M4 5h16v11H9l-5 4z"/>', phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
      ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>', home:'<path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z"/>',
      search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
      a11y:'<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5l-3 6M12 15l3 6"/>',
      globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>'
    };
    function ico(k){ return SV+(I[k]||I.grid)+'</svg>'; }
    function track(){ return document.querySelector('[data-seg][aria-pressed="true"]') && document.querySelector('[data-seg][aria-pressed="true"]').dataset.seg==='קבע' ? 'קבע' : 'סדיר'; }
    function home(){ if(window.__tashPick) window.__tashPick(track()); window.scrollTo(0,0); }
    function qaClick(sel){ home(); setTimeout(function(){ var b=document.querySelector('.qa '+sel); if(b) b.click(); }, 80); }
    function after(fn){ return function(){ home(); setTimeout(function(){ var f=window[fn]; if(f) f(); }, 80); }; }

    var btn=document.createElement('button'); btn.type='button'; btn.id='gMenuBtn'; btn.className='g-menu-btn';
    btn.setAttribute('aria-label','תפריט'); btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-controls','gMenu');
    btn.innerHTML=ico('menu'); top.appendChild(btn);

    var ov=document.createElement('div'); ov.className='g-menu-ov'; ov.hidden=true;
    var dr=document.createElement('nav'); dr.id='gMenu'; dr.className='g-menu'; dr.hidden=true; dr.setAttribute('aria-label','תפריט'); dr.setAttribute('tabindex','-1');
    document.body.appendChild(ov); document.body.appendChild(dr);

    function items(){
      var t=track(), out=[], seen={};
      function add(o){ if(o.label){ if(seen[o.label]) return; seen[o.label]=1; var tt=window.__tashI18n && window.__tashI18n.t && window.__tashI18n.t(o.label); if(tt) seen[tt]=1; } out.push(o); }
      add({sec:'כלים'});
      add({label:'מה מגיע לי?', ic:'star', run:after('__tashWhatDue')});
      add({label:'חשוב שתדע', ic:'bulb', run:after('__tashTips')});
      if(t==='סדיר' && window.__tashKnow) add({label:'חשוב לדעת', ic:'info', run:after('__tashKnow')});
      add({label:'משפחת גולני', ic:'fam', run:after('__tashFamily')});
      if(t==='קבע') add({label:"קבע בטאץ'", ic:'grid', run:after('__tashKT')});
      add({label:'שאלות נפוצות', ic:'q', run:after('__tashFaq')});
      add({label:'לא בטוח/ה מה לבקש?', ic:'chat', run:function(){ qaClick('[data-qa="needs"]'); }});
      add({label:'צריכים עזרה?', ic:'phone', run:function(){ qaClick('[data-qa="help"]'); }});
      add({sec:'פעולות בגישה מהירה'});
      document.querySelectorAll('.qa a.qa-i, .qa a').forEach(function(a){
        var l=(a.querySelector('.qa-t')||a).textContent.trim(); if(!l || seen[l]) return;
        if(t==='קבע' && (/קבע בטאץ/.test(l) || /keva\.digital/.test(a.getAttribute('href')||''))) return;
        add({label:l, ic:'ext', href:a.getAttribute('href')});
      });
      document.querySelectorAll('.qa button').forEach(function(b){
        var l=(b.querySelector('.qa-t')||b).textContent.trim(); if(!l || seen[l]) return;
        add({label:l, ic:'grid', run:function(){ home(); setTimeout(function(){ var x=[].filter.call(document.querySelectorAll('.qa button'),function(y){ return (y.querySelector('.qa-t')||y).textContent.trim()===l; })[0]; if(x) x.click(); },60); }});
      });
      if(out[out.length-1] && out[out.length-1].sec) out.pop();
      add({sec:' '});
      add({label:'למסך הראשי', ic:'home', run:home});
      if(window.__tashI18n){ var LN=window.__tashI18n.names, cur=window.__tashI18n.lang; add({label:'שפה · Language <small class="g-mi-l" lang="'+cur+'">'+LN[cur]+'</small>', ic:'globe', run:function(){ setTimeout(function(){ window.__tashI18n.open(null); }, 120); }}); }
      add({label:'נגישות', ic:'a11y', run:function(){ var a=document.getElementById('a11yToggle'); if(a){ a.click(); window.scrollTo(0,0); var pn=document.getElementById('a11yPanel'); if(pn){ var f=pn.querySelector('button'); if(f) f.focus(); } } }});
      return out;
    }
    var RUN={};
    function draw(){
      RUN={};
      var L=items(), h='<div class="g-menu-top"><b>הת"ש שלי · '+(track()==='קבע'?'קבע':'חובה')+'</b><button type="button" class="g-menu-x" data-menu-close aria-label="סגירת התפריט">'+ico('close')+'</button></div><ul>';
      L.forEach(function(o,i){
        if(o.sec){ h+= o.sec.trim() ? '</ul><h3 class="g-menu-h">'+o.sec+'</h3><ul>' : '</ul><hr class="g-menu-hr"><ul>'; return; }
        if(o.href) h+='<li><a href="'+o.href.replace(/"/g,'&quot;')+'" target="_blank" rel="noopener" data-menu-link><span class="g-mi">'+ico(o.ic)+'</span><span>'+o.label+'</span></a></li>';
        else { RUN[i]=o.run; h+='<li><button type="button" data-mi="'+i+'"><span class="g-mi">'+ico(o.ic)+'</span><span>'+o.label+'</span></button></li>'; }
      });
      dr.innerHTML=h+'</ul>';
    }
    var lastFocus=null;
    function open(){ draw(); lastFocus=document.activeElement; dr.hidden=false; ov.hidden=false; document.body.classList.add('g-menu-open'); btn.setAttribute('aria-expanded','true');
      requestAnimationFrame(function(){ dr.classList.add('on'); ov.classList.add('on'); var f=dr.querySelector('button,a'); if(f) f.focus(); }); }
    function close(back){ dr.classList.remove('on'); ov.classList.remove('on'); btn.setAttribute('aria-expanded','false'); document.body.classList.remove('g-menu-open');
      setTimeout(function(){ dr.hidden=true; ov.hidden=true; }, 220); if(back!==false && lastFocus && lastFocus.focus) lastFocus.focus(); }
    btn.addEventListener('click', function(){ if(dr.hidden) open(); else close(); });
    ov.addEventListener('click', function(){ close(); });
    dr.addEventListener('click', function(e){
      if(e.target.closest('[data-menu-close]')){ close(); return; }
      if(e.target.closest('[data-menu-link]')){ close(false); return; }
      var b=e.target.closest('[data-mi]'); if(!b) return; var f=RUN[b.dataset.mi]; close(false); if(f) setTimeout(f, 30);
    });
    document.addEventListener('keydown', function(e){
      if(dr.hidden) return;
      if(e.key==='Escape'){ close(); return; }
      if(e.key==='Tab'){ var f=dr.querySelectorAll('button,a'); if(!f.length) return; var a=f[0], z=f[f.length-1];
        if(e.shiftKey && document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && document.activeElement===z){ e.preventDefault(); a.focus(); } }
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
