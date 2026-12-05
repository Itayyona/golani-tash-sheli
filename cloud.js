// הת"ש שלי – שמירה בענן (Firebase).
// כל משתמש מקבל חשבון (אנונימי אוטומטית, או Google כדי לשמור בין מכשירים),
// והסימונים שלו נשמרים במסמך אחד: users/{uid}.
// הכל עטוף בהגנות: אם Firebase לא זמין, לא מוגדר או נכשל – האפליקציה ממשיכה לעבוד מהטלפון בלבד.

var CONFIG = window.TASH_FIREBASE_CONFIG;
var LS_BASE = 'tash-sync-base';   // המצב האחרון שסונכרן בהצלחה (לבסיס המיזוג)
var LS_UID = 'tash-sync-uid';     // המשתמש שאליו שייך הבסיס
var PUSH_DELAY = 1200;            // איחוד כמה שינויים לכתיבה אחת

function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function same(a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }

// מיזוג תלת-כיווני לכל בקשה: מה שהשתנה בטלפון מאז הסנכרון האחרון גובר, וכל השאר מגיע מהענן
function mergeChecks(local, remote, base) {
  local = isObj(local) ? local : {}; remote = isObj(remote) ? remote : {};
  var out = {}, k;
  for (k in remote) if (isObj(remote[k])) out[k] = remote[k];
  for (k in local) {
    if (!isObj(local[k])) continue;
    if (base === null) { if (!(k in out)) out[k] = local[k]; }          // חשבון אחר: משלימים רק מה שחסר
    else if (!same(local[k], base[k])) out[k] = local[k];               // שינוי מקומי שלא נשלח
  }
  return out;
}

function waitForApp() {
  return new Promise(function (resolve) {
    if (window.__tashBooted && window.__tashStore) return resolve();
    document.addEventListener('tash:ready', function () { resolve(); }, { once: true });
  });
}

// ---------- ממשק: שורת חשבון קטנה מתחת ל"מוצג עבור" ----------
var ui = null;
function buildUI() {
  var who = document.querySelector('#app .who');
  if (!who || ui) return;
  var bar = document.createElement('div');
  bar.className = 'cloud';
  bar.setAttribute('aria-live', 'polite');
  bar.innerHTML =
    '<span class="cloud-st" id="cloudSt">☁️ מתחבר…</span>' +
    '<button type="button" class="linkbtn" id="cloudIn" hidden>שמירה בין מכשירים (Google)</button>' +
    '<button type="button" class="linkbtn" id="cloudOut" hidden>התנתקות</button>';
  who.parentNode.insertBefore(bar, who.nextSibling);
  ui = { bar: bar, st: bar.querySelector('#cloudSt'), inBtn: bar.querySelector('#cloudIn'), outBtn: bar.querySelector('#cloudOut') };
}
function setUI(state, user) {
  if (!ui) return;
  var txt = {
    off: '📱 נשמר בטלפון בלבד (אין חיבור לענן כרגע)',
    anon: '☁️ ההתקדמות שלך נשמרת',
    google: '☁️ מחובר/ת' + (user && user.email ? ' (' + user.email + ')' : '') + ' – נשמר בכל המכשירים',
    saving: '☁️ שומר…',
    offline: '📴 אין קליטה – יישמר כשתחזור הקליטה',
    error: '⚠️ השמירה בענן נכשלה – הנתונים שמורים בטלפון'
  }[state] || '';
  ui.st.textContent = txt;
  var isGoogle = !!(user && !user.isAnonymous);
  ui.inBtn.hidden = !(user && user.isAnonymous);
  ui.outBtn.hidden = !isGoogle;
}

async function main() {
  if (window.TASH_CLOUD_OFF === true) return; // מתג חירום ב-firebase-config.js – עובדים מקומית בלבד
  if (!isObj(CONFIG) || !CONFIG.apiKey || !CONFIG.projectId) return; // לא הוגדר – עובדים מקומית בלבד
  await waitForApp();
  buildUI();
  if (!ui) return;

  var fb;
  try { fb = await import('./vendor/firebase-13.4.0.js'); }
  catch (e) { console.warn('Firebase לא נטען', e); setUI('off'); return; }

  var app, auth;
  try { app = fb.initializeApp(CONFIG); auth = fb.getAuth(app); }
  catch (e) { console.warn('Firebase init נכשל', e); setUI('off'); return; }
  var db;
  try {
    db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  } catch (e) {
    // דפדפן בלי IndexedDB (למשל גלישה פרטית) – זיכרון בלבד
    db = fb.initializeFirestore(app, { localCache: fb.memoryLocalCache() });
  }

  // לבדיקות מקומיות בלבד: window.TASH_FIREBASE_CONFIG.emulator = true
  if (CONFIG.emulator === true && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    fb.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    fb.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  var store = window.__tashStore;
  var user = null, unsub = null, pushTimer = null, lastStatus = 'anon';
  var paused = false; // נגמרה המכסה / אין הרשאה – מפסיקים לנסות עד הטעינה הבאה, הכל נשאר בטלפון
  var fails = 0;
  function isHardError(e) { var c = (e && e.code) || ''; return /resource-exhausted|permission-denied|unauthenticated|quota/i.test(c + ' ' + ((e && e.message) || '')); }

  function status(s) { lastStatus = s; setUI(s, user); }

  function snapshotLocal() {
    var s = store.get();
    return { checks: isObj(s.checks) ? s.checks : {}, scale: String(s.scale || '1'), hc: s.hc === true,
             track: (s.track === 'סדיר' || s.track === 'קבע') ? s.track : null };
  }

  function push() {
    if (!user || paused) return;
    clearTimeout(pushTimer);
    var local = snapshotLocal(), uid = user.uid;
    status(navigator.onLine === false ? 'offline' : 'saving');
    fb.setDoc(fb.doc(db, 'users', uid), {
      checks: local.checks, scale: local.scale, hc: local.hc, track: local.track,
      v: 1, updatedAt: fb.serverTimestamp()
    }).then(function () {
      if (!user || user.uid !== uid) return;
      fails = 0;
      lsSet(LS_BASE, local.checks); lsSet(LS_UID, uid);
      status(user.isAnonymous ? 'anon' : 'google');
    }).catch(function (e) {
      console.warn('שמירה בענן נכשלה', e);
      fails++;
      if (isHardError(e) || fails >= 3) paused = true;
      status('error');
    });
  }
  function schedulePush() { clearTimeout(pushTimer); pushTimer = setTimeout(push, PUSH_DELAY); }

  // app.js קורא לזה בכל שינוי (סימון מסמך, גודל טקסט, ניגודיות, סוג שירות)
  window.__tashCloud = { changed: function () { try { if (user && !paused) schedulePush(); } catch (e) {} } };

  function listen(u) {
    if (unsub) { unsub(); unsub = null; }
    unsub = fb.onSnapshot(fb.doc(db, 'users', u.uid), function (snap) {
      if (snap.metadata.hasPendingWrites) return; // ההד של הכתיבה שלנו
      var remote = snap.exists() ? snap.data() : null;
      var local = snapshotLocal();
      var baseUid = lsGet(LS_UID, null);
      var base = baseUid === u.uid ? lsGet(LS_BASE, {}) : null;
      var merged = mergeChecks(local.checks, remote && remote.checks, base);
      var apply = { checks: merged };
      // הגדרות תצוגה: מהענן רק כשזה אותו חשבון (אחרת שומרים את מה שבטלפון)
      if (remote && base !== null) { apply.scale = remote.scale; apply.hc = remote.hc; }
      if (!same(merged, local.checks) || (apply.scale !== undefined && (apply.scale !== local.scale || apply.hc !== local.hc))) store.apply(apply);
      lsSet(LS_UID, u.uid);
      // אם יש אצלנו משהו שאין בענן – שולחים
      if (!remote || !same(merged, remote.checks)) schedulePush();
      else { lsSet(LS_BASE, merged); status(u.isAnonymous ? 'anon' : 'google'); }
    }, function (e) {
      console.warn('קריאה מהענן נכשלה', e);
      status('error');
    });
  }

  fb.onAuthStateChanged(auth, function (u) {
    user = u;
    if (!u) {
      if (unsub) { unsub(); unsub = null; }
      status('off');
      fb.signInAnonymously(auth).catch(function (e) { console.warn('כניסה אנונימית נכשלה', e); status('off'); });
      return;
    }
    status(u.isAnonymous ? 'anon' : 'google');
    listen(u);
  });

  // חזרה מהתחברות במסך מלא (redirect)
  fb.getRedirectResult(auth).catch(function (e) { handleSignInError(e); });

  function handleSignInError(e) {
    if (!e) return;
    var code = e.code || '';
    if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
      // כבר יש חשבון Google כזה (למשל ממכשיר אחר) – עוברים אליו. הסימונים מהטלפון יתמזגו פנימה.
      var cred = fb.GoogleAuthProvider.credentialFromError(e);
      if (cred) return fb.signInWithCredential(auth, cred).catch(function (e2) { console.warn(e2); status('error'); });
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    console.warn('התחברות נכשלה', e);
    status('error');
  }

  ui.inBtn.addEventListener('click', function () {
    var provider = new fb.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    var cur = auth.currentUser;
    // חלון קופץ עובד הכי טוב גם באייפון (redirect נחסם בספארי כשהאתר והדומיין של Firebase שונים)
    var p = (cur && cur.isAnonymous) ? fb.linkWithPopup(cur, provider) : fb.signInWithPopup(auth, provider);
    p.then(function (res) {
      // אחרי קישור החשבון האנונימי ה-uid נשאר זהה, אז onAuthStateChanged לא תמיד נקרא – מרעננים ידנית
      if (res && res.user) { user = res.user; status('google'); }
    }).catch(function (e) {
      if (e && e.code === 'auth/popup-blocked') {
        return (cur && cur.isAnonymous ? fb.linkWithRedirect(cur, provider) : fb.signInWithRedirect(auth, provider)).catch(handleSignInError);
      }
      handleSignInError(e);
    });
  });

  ui.outBtn.addEventListener('click', function () {
    // התנתקות: הנתונים נשארים בטלפון, ונפתח חשבון אנונימי חדש
    lsSet(LS_UID, null);
    fb.signOut(auth).catch(function (e) { console.warn(e); });
  });

  window.addEventListener('online', function () { if (user && lastStatus === 'offline') push(); });
}

main().catch(function (e) { console.warn('cloud', e); try { setUI('off'); } catch (_) {} });
