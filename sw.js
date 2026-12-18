// הת"ש שלי – עבודה גם בלי קליטה. הגרסה נקבעת אוטומטית לפי התוכן בכל בנייה.
var CORE = 'tash-core-a008caac10';
var FORMS = 'tash-forms-2a747489ea';
var CORE_FILES = ["./", "index.html", "styles.css", "app.js", "i18n.js", "i18n/en.json", "i18n/ru.json", "i18n/fr.json", "cloud.js", "firebase-config.js", "vendor/firebase-13.4.0.js", "data.json", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon-32.png", "img/i-115bf3be68.webp", "img/i-2217190659.webp", "img/i-486c798418.webp", "img/i-598e28a4fd.webp", "img/i-8281f9e6e6.webp", "img/i-95100a5a4d.webp", "img/i-d4325af070.webp", "img/i-eadbd2c7e7.webp", "img/il-benefits.webp", "img/il-car.webp", "img/il-contact.webp", "img/il-docs.webp", "img/il-familypay.webp", "img/il-finance.webp", "img/il-golanifamily.webp", "img/il-housing.webp", "img/il-insurance.webp", "img/il-kevatouch.webp", "img/il-leave.webp", "img/il-lone.webp", "img/il-parenting.webp", "img/il-pop.webp", "img/il-rent.webp", "img/il-search.webp", "img/il-tash.webp", "img/il-tax.webp", "img/il-tip.webp", "img/il-updates.webp", "img/il-vacation.webp", "img/il-whatdue.webp", "img/il-work.webp", "img/il-zakai.webp", "img/scene-baby.svg", "img/scene-bear.svg", "img/scene-camp.svg", "img/scene-car.svg", "img/scene-ease.svg", "img/scene-family.svg", "img/scene-family_pay.svg", "img/scene-faq.svg", "img/scene-finance.svg", "img/scene-gear.svg", "img/scene-housing.svg", "img/scene-howto.svg", "img/scene-leave.svg", "img/scene-lone.svg", "img/scene-night.svg", "img/scene-olive.svg", "img/scene-path.svg", "img/scene-phone.svg", "img/scene-pines.svg", "img/scene-refund.svg", "img/scene-rings.svg", "img/scene-signpost.svg", "img/scene-tax.svg", "img/scene-valley.svg", "img/scene-work.svg", "img/scene-wreath.svg", "fonts/assistant-hebrew-400.woff2", "fonts/assistant-hebrew-600.woff2", "fonts/assistant-hebrew-700.woff2", "fonts/assistant-hebrew-800.woff2", "fonts/assistant-latin-400.woff2", "fonts/assistant-latin-600.woff2", "fonts/assistant-latin-700.woff2", "fonts/assistant-latin-800.woff2", "fonts/f-7846cbf04f.woff2", "fonts/f-98b08fde64.woff2", "img/il-errands.webp", "img/il-errands-page.webp", "img/il-holidays.webp", "img/il-submitted.webp", "img/il-times.webp", "library.js", "img/il-library.webp", "library/c/cal-goodi.webp", "library/c/education.webp", "library/c/field-cards.webp", "library/c/home-repairs.webp", "library/c/insurance.webp", "library/c/keva-touch.webp", "library/c/nofesh-2027.webp", "library/c/nofesh-carry.webp", "library/c/nurse.webp", "library/c/rent-malat.webp", "library/c/shavuot.webp", "library/c/finance-married.webp", "library/c/hanukkah.webp"];
var FORM_FILES = ["forms/f02.pdf", "forms/f04.pdf", "forms/f06.pdf", "forms/f14.pdf", "forms/f15.pdf", "forms/f16.pdf", "forms/f17.pdf", "forms/f18.pdf", "forms/f21.pdf", "forms/f22.pdf", "forms/f23.pdf", "forms/f26.pdf", "forms/f28.pdf", "forms/f29.pdf", "forms/f30.pdf", "forms/f31.pdf", "forms/f32.pdf", "forms/f33.pdf", "forms/f34.pdf", "forms/f35.pdf", "forms/f38.pdf", "forms/f39.pdf", "forms/f40.pdf", "forms/f41.pdf", "forms/f42.pdf", "forms/f48.pdf"];
self.addEventListener('install', function (e) {
  // הטפסים נשמרים ברקע כמה שאפשר – טופס אחד שנכשל לא עוצר כלום, וההתקנה לא מחכה להם
  // (כך בקליטה חלשה האתר עובד בלי אינטרנט כבר אחרי כמה שניות, ולא רק אחרי שכל הטפסים ירדו)
  function cacheForms() {
    return caches.open(FORMS).then(function (c) {
      return Promise.all(FORM_FILES.map(function (f) {
        return c.match(f).then(function (hit) { return hit || c.add(f).catch(function () {}); });
      }));
    }).catch(function () {});
  }
  e.waitUntil(
    caches.open(CORE).then(function (c) { return c.addAll(CORE_FILES); })
      .then(function () { cacheForms(); return self.skipWaiting(); })
  );
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CORE && k !== FORMS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// קודם מהרשת (כדי לקבל עדכונים), ואם אין קליטה או שהרשת איטית מדי – מהזיכרון
var NET_TIMEOUT = 6000;
self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // קובצי ה-PDF המלאים של מאגר הפרסומים גדולים – נטענים מהרשת רק כשמבקשים להוריד, ולא נשמרים בזיכרון האפליקציה
  if (/\/library\/[^/]+\.pdf$/.test(url.pathname)) return;
  var isForm = /\/forms\/[^/]+\.pdf$/.test(url.pathname);
  function fromCache() {
    return caches.match(req, { ignoreSearch: true }).then(function (r) {
      return r || (req.mode === 'navigate' ? caches.match('index.html') : undefined);
    });
  }
  var net = fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      caches.open(isForm ? FORMS : CORE).then(function (c) { return c.put(req, copy); }).catch(function () {});
    }
    return res;
  });
  e.respondWith(new Promise(function (resolve) {
    var settled = false;
    function done(r) { if (!settled && r) { settled = true; resolve(r); } }
    // רשת איטית: אחרי כמה שניות מגישים מהזיכרון אם יש עותק
    var t = setTimeout(function () { fromCache().then(done).catch(function () {}); }, NET_TIMEOUT);
    net.then(function (res) { clearTimeout(t); done(res); }).catch(function () {
      clearTimeout(t);
      fromCache().then(function (r) { if (!settled) { settled = true; resolve(r || Response.error()); } })
        .catch(function () { if (!settled) { settled = true; resolve(Response.error()); } });
    });
  }));
});
