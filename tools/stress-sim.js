// Monte Carlo "random user" simulator for הת"ש שלי
// usage: node sim.js <sessions> <seedStart> <baseUrl> <outFile>
const { chromium, devices } = require('playwright');
const fs = require('fs');

const N = +process.argv[2] || 20, SEED0 = +process.argv[3] || 1;
const BASE = process.argv[4] || 'http://localhost:8765/';
const OUT = process.argv[5] || 'results.json';
const CONC = +(process.env.CONC || 4);
const STEPS = +(process.env.STEPS || 40);
const SESSION_MAX = +(process.env.SESSION_MAX || 300000); // a session stuck this long is dropped (reported as HARNESS)

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const VIEWPORTS = [
  { name: 'iPhone SE', dev: devices['iPhone SE'] },
  { name: 'iPhone 13', dev: devices['iPhone 13'] },
  { name: 'iPhone 14 Pro Max', dev: devices['iPhone 14 Pro Max'] },
  { name: 'Pixel 5', dev: devices['Pixel 5'] },
  { name: 'Galaxy S9+', dev: devices['Galaxy S9+'] },
  { name: 'iPad Mini', dev: devices['iPad Mini'] },
  { name: 'Desktop 1366', dev: { viewport: { width: 1366, height: 768 } } },
  { name: 'Desktop 1920', dev: { viewport: { width: 1920, height: 1080 } } },
  { name: 'Tiny 320', dev: { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true } },
];

const GARBAGE = ['{', 'null', '[]', '"x"', '12', 'true', '{"a":', 'undefined', 'NaN', '{"r1":[1,2]}', '{"__proto__":{"x":1}}', '"' + 'א'.repeat(5000) + '"', '[[[[', '{"x":null}', '"1.3"', '"999"', '-1'];
const SEARCHES = ['חופשה', 'כסף', 'בודד', 'אמא חולה', '<img src=x onerror=alert(1)>', '((((', '[', '\\', '.*', '😀😀', 'a'.repeat(3000), '   ', 'ק', 'הורים', 'נשוי', 'דירה', 'רכב', 'zzzzqqq', '"\'', '%00', '₪', '123', 'לידה', 'עבודה פרטית', 'ת"ש', "צ'יק"];

async function runSession(browser, seed) {
  const R = rng(seed * 7919 + 13);
  const pick = a => a[Math.floor(R() * a.length)];
  const chance = p => R() < p;
  const vp = pick(VIEWPORTS);
  const sc = {
    seed, device: vp.name,
    corruptLS: chance(0.3),
    firebase: pick(['blocked', 'blocked', 'hang', 'slow-fail']),
    slowNet: chance(0.25),
    dataFail: chance(0.06) ? pick(['500', 'abort', 'badjson', 'empty', 'hang']) : null,
    preferTrack: pick(['סדיר', 'קבע', null]),
    hash: chance(0.1) ? pick(['#keva', '#sadir', '#topic', '#garbage']) : '',
  };
  sc.sw = chance(0.6) ? 'allow' : 'block';
  const ctx = await browser.newContext({ ...vp.dev, locale: 'he-IL', serviceWorkers: sc.sw });
  const issues = [];
  const log = (type, msg, step) => { if (issues.length < 60) issues.push({ type, msg: String(msg).slice(0, 400), step }); };

  // Never touch real external services; Firebase simulated as down / hanging / slow-failing
  await ctx.route(url => !url.href.startsWith(BASE), async route => {
    const u = route.request().url();
    if (/googleapis|firebase|gstatic|google\.com/.test(u)) {
      if (sc.firebase === 'hang') return; // never answer
      if (sc.firebase === 'slow-fail') { await new Promise(r => setTimeout(r, 3000)); return route.abort().catch(() => {}); }
      return route.abort().catch(() => {});
    }
    return route.abort().catch(() => {});
  });
  await ctx.route(url => url.href.startsWith(BASE), async route => {
    const u = route.request().url();
    if (sc.slowNet) await new Promise(r => setTimeout(r, 150 + R() * 900));
    if (sc.dataFail && /data\.json/.test(u)) {
      if (sc.dataFail === '500') return route.fulfill({ status: 500, body: 'err' });
      if (sc.dataFail === 'abort') return route.abort();
      if (sc.dataFail === 'badjson') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"requests":[{' });
      if (sc.dataFail === 'empty') return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
      if (sc.dataFail === 'hang') return; // never answers
    }
    return route.continue().catch(() => {});
  });

  const page = await ctx.newPage();
  ctx.on('page', p => { if (p !== page) { p.close().catch(() => {}); } });
  let step = -1;
  page.on('pageerror', e => log('pageerror', e.message + ' @ ' + (e.stack || '').split('\n')[1], step));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|net::ERR|ERR_FAILED|ERR_INTERNET_DISCONNECTED/.test(t)) return; // expected under offline / blocked
    log('console.error', t, step);
  });
  page.on('dialog', d => { log('dialog', d.message(), step); d.dismiss().catch(() => {}); });

  if (sc.corruptLS) {
    const vals = {};
    ['tash-checks', 'tash-track', 'tash-scale', 'tash-hc', 'tash-bm-x', 'tash-sync-base', 'tash-sync-uid', 'tash-lang'].forEach(k => { if (chance(0.7)) vals[k] = pick(GARBAGE); });
    sc.ls = vals;
    await ctx.addInitScript(v => { if (location.protocol !== 'http:') return; try { if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1'); } catch (e) { return; } { for (const k in v) try { localStorage.setItem(k, v[k]); } catch (e) {} } }, vals);
  }
  // שפה: LANGS="he,en,fr,ru" – כל סשן מתחיל בשפה אקראית (ברירת מחדל: עברית בלבד)
  { const langs = (process.env.LANGS || 'he').split(','); sc.lang = pick(langs);
    if (sc.lang !== 'he') await ctx.addInitScript(l => { try { if (sessionStorage.getItem('__lang')) return; sessionStorage.setItem('__lang', '1'); if (!localStorage.getItem('tash-lang')) localStorage.setItem('tash-lang', JSON.stringify(l)); } catch (e) {} }, sc.lang); }
  if (chance(0.05)) { sc.noStorage = true; await ctx.addInitScript(() => { try { Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError: storage disabled'); } }); } catch (e) {} }); }

  async function health(label) {
    // blank-screen check: something meaningful must be visible
    const h0 = page.url().startsWith(BASE) ? null : {};
    const h = h0 || await page.evaluate(() => {
      const vis = el => !!el && !el.hidden && el.offsetParent !== null || (el && getComputedStyle(el).position === 'fixed' && !el.hidden);
      const w = document.getElementById('welcome'), a = document.getElementById('app'), err = document.querySelector('.load-err'), ld = document.getElementById('bootLoading');
      const fview = document.getElementById('fview');
      const txt = (document.querySelector('main') || document.body).innerText.trim().length;
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      return { welcome: !!w && !w.hidden, app: !!a && !a.hidden, err: !!err, loading: !!ld, fview: !!fview && !fview.hidden, txt, overflow, booted: !!window.__tashBooted, mode: document.body.getAttribute('data-mode') };
    }).catch(e => ({ evalFail: String(e).slice(0, 200) }));
    const url = page.url();
    if (!url.startsWith(BASE)) {
      // user left the site (e.g. pressed back on the first page) or browser error page
      if (/^chrome-error/.test(url)) log(offline ? 'offline-no-cache' : 'BROWSER-ERROR-PAGE', label + ' ' + url, step);
      await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
      await page.waitForFunction(() => window.__tashBooted || document.querySelector('.load-err'), null, { timeout: 15000 }).catch(() => { if (!offline) log('BOOT-TIMEOUT', 'after re-enter', step); });
      return { left: url };
    }
    if (h.evalFail) { if (!/navigat|destroyed|closed/i.test(h.evalFail)) log('eval', h.evalFail, step); return h; }
    if (!h.welcome && !h.app && !h.err && !h.loading) log('BLANK', label + ' ' + JSON.stringify(h), step);
    if (h.app && h.txt < 40) log('NEAR-BLANK', label + ' ' + JSON.stringify(h), step);
    if (h.overflow > 4) log('h-overflow', label + ' overflow ' + h.overflow + 'px mode=' + h.mode, step);
    return h;
  }

  const t0 = Date.now();
  try {
    await page.goto(BASE + sc.hash, { waitUntil: 'domcontentloaded', timeout: 20000 });
  } catch (e) { log('goto', e.message, -1); }
  // wait for boot or error
  try { await page.waitForFunction(() => window.__tashBooted || document.querySelector('.load-err'), null, { timeout: sc.dataFail === 'hang' ? 18000 : 12000 }); }
  catch (e) { log('BOOT-TIMEOUT', 'no boot and no error message after wait', -1); }
  sc.bootMs = Date.now() - t0;
  await health('after-boot');
  if (sc.dataFail) { // expected path: friendly error. try retry button
    const err = await page.$('.load-err');
    if (!err) log('NO-ERROR-MSG', 'data failed but no friendly error shown', -1);
    await ctx.unroute(url => url.href.startsWith(BASE)).catch(() => {});
    sc.dataFail = null;
    try { if (err) { await page.click('.load-err button', { timeout: 3000 }); await page.waitForFunction(() => window.__tashBooted, null, { timeout: 10000 }); } } catch (e) { log('RETRY-FAIL', e.message, -1); }
    await health('after-retry');
  }

  const actions = [
    ['click-random', 30], ['enter-track', 6], ['open-card', 10], ['checkbox', 6], ['search', 6], ['needs', 4], ['chip', 3],
    ['back', 6], ['forward', 2], ['reload', 3], ['offline-toggle', 3], ['rapid-taps', 4], ['a11y', 3], ['hc', 2], ['quiz', 5], ['form', 3],
    ['seg-switch', 3], ['fab', 3], ['lang-switch', +(process.env.LANGS ? 3 : 0)], ['resize', 2], ['scroll', 3], ['escape', 1], ['copy', 2],
  ];
  const total = actions.reduce((s, a) => s + a[1], 0);
  function pickAction() { let x = R() * total; for (const a of actions) { if ((x -= a[1]) < 0) return a[0]; } return 'click-random'; }
  let offline = false;
  const trail = [];

  async function clickRandomIn(sel, opts = {}) {
    const handles = await page.$$(sel);
    const vis = [];
    for (const h of handles) { if (await h.isVisible().catch(() => false)) vis.push(h); }
    if (!vis.length) return null;
    const h = pick(vis);
    const label = (await h.evaluate(e => (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30)).catch(() => '?'));
    await h.click({ timeout: 2500, force: !!opts.force, ...opts }).catch(() => {});
    return label;
  }

  for (step = 0; step < STEPS; step++) {
    const a = pickAction();
    let detail = '';
    try {
      switch (a) {
        case 'click-random': detail = await clickRandomIn('button, a:not([href^="http"]):not([href^="tel"]):not([href^="mailto"]), [role=link], input[type=checkbox], summary'); break;
        case 'enter-track': {
          if (await page.isVisible('#joinBtn').catch(() => false)) await page.click('#joinBtn', { timeout: 2000 }).catch(() => {});
          const t = sc.preferTrack || pick(['סדיר', 'קבע']);
          if (await page.isVisible(`[data-pick="${t}"]`).catch(() => false)) { await page.click(`[data-pick="${t}"]`, { timeout: 2000 }).catch(() => {}); detail = t; }
          if (await page.isVisible('.topic').catch(() => false)) { detail += ' ' + await clickRandomIn('.topic'); }
          if (await page.isVisible('.topic').catch(() => false)) { detail += ' ' + await clickRandomIn('.topic'); }
          break;
        }
        case 'open-card': detail = await clickRandomIn('.card-h, .acc-h'); break;
        case 'checkbox': detail = await clickRandomIn('.docs input[type=checkbox]'); break;
        case 'search': {
          if (await page.isVisible('#q').catch(() => false)) { const s = pick(SEARCHES); await page.fill('#q', s, { timeout: 2000 }).catch(() => {}); detail = s.slice(0, 20); await page.waitForTimeout(250); if (chance(0.3)) await page.fill('#q', '').catch(() => {}); }
          break;
        }
        case 'needs': {
          if (await page.isVisible('#needsToggle').catch(() => false)) {
            if (!(await page.isVisible('#needsText').catch(() => false))) await page.click('#needsToggle').catch(() => {});
            const s = pick(SEARCHES); await page.fill('#needsText', s).catch(() => {}); detail = s.slice(0, 20);
            await page.click('.needs-go', { timeout: 2000 }).catch(() => {});
          }
          break;
        }
        case 'chip': {
          if (await page.isVisible('#needsToggle').catch(() => false) && !(await page.isVisible('#needsChips button').catch(() => false))) await page.click('#needsToggle').catch(() => {});
          detail = await clickRandomIn('#needsChips button'); break;
        }
        case 'back': await page.goBack({ timeout: 4000 }).catch(() => {}); break;
        case 'forward': await page.goForward({ timeout: 4000 }).catch(() => {}); break;
        case 'reload': {
          await page.reload({ timeout: 15000, waitUntil: 'domcontentloaded' }).catch(e => { if (!offline) log('reload', e.message, step); });
          await page.waitForFunction(() => window.__tashBooted || document.querySelector('.load-err'), null, { timeout: 18000 }).catch(() => log('BOOT-TIMEOUT', 'after reload offline=' + offline, step));
          break;
        }
        case 'lang-switch': {
          const langs = (process.env.LANGS || 'he').split(','); const l = pick(langs);
          let clicked = null;
          if (chance(0.7) && await page.locator('#gLangBtn').isVisible().catch(() => false)) clicked = await page.click('#gLangBtn', { timeout: 3000 }).then(() => page.click('.lang-pop [data-lang="' + l + '"]', { timeout: 3000 })).then(() => 'corner').catch(() => null);
          if (!clicked) clicked = await page.evaluate(l => { const b = [...document.querySelectorAll('[data-lang="' + l + '"]')].find(x => x.offsetParent); if (b) { b.click(); return 'click'; } if (window.__tashI18n && window.__tashI18n.set) { window.__tashI18n.set(l); return 'api'; } return 'none'; }, l).catch(() => 'nav');
          await page.waitForTimeout(500); await page.waitForLoadState('domcontentloaded', { timeout: 8000 }).catch(() => {});
          await page.waitForFunction(() => window.__tashBooted || document.querySelector('.load-err'), null, { timeout: 12000 }).catch(() => { if (!offline) log('BOOT-TIMEOUT', 'after lang switch', step); });
          const st = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang })).catch(() => null);
          if (st && !offline && clicked !== 'none') { const want = l === 'he' ? 'rtl' : 'ltr'; if (st.dir !== want) log('DIR-MISMATCH', l + ' got ' + JSON.stringify(st), step); }
          detail = l + ' ' + clicked; break;
        }
        case 'offline-toggle': offline = !offline; await ctx.setOffline(offline); detail = offline ? 'OFF' : 'ON'; break;
        case 'rapid-taps': {
          const vis = [];
          for (const h of await page.$$('button, .card-h, .topic, [data-pick]')) if (await h.isVisible().catch(() => false)) vis.push(h);
          if (vis.length) { const h = pick(vis); const n = 3 + Math.floor(R() * 10); detail = 'x' + n; for (let i = 0; i < n; i++) await h.click({ timeout: 800, force: true, delay: 0 }).catch(() => {}); }
          break;
        }
        case 'a11y': await page.click('#a11yToggle').catch(() => {}); detail = await clickRandomIn('#a11yPanel button'); break;
        case 'quiz': { detail = await clickRandomIn('[data-quiz], .yn button, [data-again]'); break; }
        case 'form': { detail = await clickRandomIn('a.formdl'); await page.waitForTimeout(200); detail += ' ' + await clickRandomIn('#fsView, #fsClose, #fvClose, #fsShare'); break; }
        case 'seg-switch': detail = await clickRandomIn('#segTrack button'); break;
        case 'fab': detail = await clickRandomIn('.fab button, .crumbs button, #backBtn, #switchBtn, .bar-name'); break;
        case 'resize': { const w = pick([320, 375, 414, 768, 1024, 1440]); await page.setViewportSize({ width: w, height: pick([568, 740, 900]) }); detail = '' + w; break; }
        case 'scroll': await page.mouse.wheel(0, (R() - 0.3) * 3000).catch(() => page.evaluate(y => scrollBy(0, y), (R() - 0.3) * 3000)); break;
        case 'escape': await page.keyboard.press('Escape'); break;
        case 'hc': await page.click('#a11yToggle').catch(() => {}); await page.click('#hcBtn', { timeout: 2000 }).catch(() => {}); break;
        case 'copy': detail = await clickRandomIn('[data-copy]'); break;
      }
    } catch (e) { log('action-throw', a + ': ' + e.message, step); }
    trail.push(step + ':' + a + (detail ? '(' + String(detail).replace(/\s+/g, ' ').slice(0, 30) + ')' : ''));
    await page.waitForTimeout(40 + R() * 200);
    // if we're offline and reloaded without a SW cache, an offline browser page is expected, not an app bug
    const h = await health(a);
  }
  if (offline) await ctx.setOffline(false);
  // final: reload once online and make sure state survives
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => window.__tashBooted || document.querySelector('.load-err'), null, { timeout: 12000 }).catch(() => log('BOOT-TIMEOUT', 'final reload', 'final'));
  await health('final');
  const shot = issues.some(i => /BLANK|BOOT|pageerror/.test(i.type));
  if (shot) await page.screenshot({ path: `shot-${seed}.png` }).catch(() => {});
  await ctx.close().catch(() => {});
  return { sc, issues, trail };
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  let next = SEED0;
  const end = SEED0 + N;
  async function worker() {
    while (next < end) {
      const s = next++;
      try { const r = await Promise.race([runSession(browser, s), new Promise((_, rej) => setTimeout(() => rej(new Error('session over ' + SESSION_MAX / 1000 + 's (harness)')), SESSION_MAX))]); results.push(r); process.stdout.write(r.issues.length ? 'X' : '.'); }
      catch (e) { results.push({ sc: { seed: s }, issues: [{ type: 'HARNESS', msg: e.message }] }); process.stdout.write('!'); }
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  await browser.close();
  fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
  const agg = {};
  results.forEach(r => r.issues.forEach(i => { const k = i.type + ' | ' + i.msg.replace(/\d+px/g, 'Npx').replace(/"txt":\d+/, '').slice(0, 160); (agg[k] = agg[k] || []).push(r.sc.seed); }));
  console.log('\n\nsessions', results.length, 'with issues', results.filter(r => r.issues.length).length);
  Object.entries(agg).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => console.log(v.length + 'x  ' + k + '   seeds:' + v.slice(0, 6).join(',')));
})();
