// Records the process film for the landing page (one take per scene, joined by compose.mjs).
// Run against a local `next dev` on :3000:   node scripts/landing-video/journey.mjs de|en [scene]
//
// Setup, in .tmp/landing-video/:
//   form-id.txt      id of a blank onboarding form minted through /onboardingform/new (delete it after)
//   review-path.txt  /review/<slug>/<token> of a TEST lead's design review (never a real client's)
//   welcome.json     the onb_texts rows email_welcome_onboard_de/en (the real email text)
// Every write to /api is answered here, so nothing reaches the database and no email is sent.
// The pages also flush their state with keepalive requests on "pagehide", which Playwright
// cannot intercept; the init script below swallows that event (on 15 Dec one got through).
import fs from 'node:fs';
import { chromium, INIT, openRecorder, easeInOut } from './recorder.mjs';
import { inboxHtml } from './inbox.mjs';

const LOCALE = process.argv[2] === 'en' ? 'en' : 'de';
const ONLY = process.argv[3]; // run a single scene while tuning
const BASE = 'http://localhost:3000';
const PFX = LOCALE === 'en' ? '/en' : '';
const DIR = '.tmp/landing-video/';
const FORM_ID = fs.readFileSync(DIR + 'form-id.txt', 'utf8').trim();
const REVIEW = fs.readFileSync(DIR + 'review-path.txt', 'utf8').trim();
const welcome = JSON.parse(fs.readFileSync(DIR + 'welcome.json', 'utf8')).find((r) => r.locale === LOCALE);
const L = {
  de: { first: 'Lena', last: 'Berger', firm: 'Physiotherapie Berger', email: 'lena@physio-berger.de', persona: 'praxis', toLead: /Weiter zur Anfrage/, gold: 'Gold', pages: '5 bis 8 Seiten', noSite: /Nein, ich habe noch keine Website/, next: /^Weiter$/, guide: /Los geht/, approve: /^Entwurf freigeben$/, namePh: 'Ihr Name' },
  en: { first: 'Lena', last: 'Berger', firm: 'Berger Physiotherapy', email: 'lena@physio-berger.de', persona: 'praxis', toLead: /Continue to inquiry/, gold: 'Gold', pages: '5 to 8 pages', noSite: /No, I don.t have a website yet/, next: /^Continue$/, guide: /Let.s start/, approve: /^Approve the design$/, namePh: 'Your name' },
}[LOCALE];

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, '')]; }));
const b = await chromium.launch({ args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({
  viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25, locale: LOCALE === 'de' ? 'de-DE' : 'en-GB',
  httpCredentials: { username: env.ONBOARDING_BASIC_USER, password: env.ONBOARDING_BASIC_PASS },
});
await ctx.addCookies([{ name: 'NEXT_LOCALE', value: LOCALE, url: BASE }]);

// ---- no writes: answer every non-GET /api call here
let record = null;
await ctx.route(/localhost:3000\/api\//, async (route) => {
  const r = route.request();
  if (r.method() === 'GET') {
    if (/\/api\/sessions\//.test(r.url())) return route.fulfill({ status: 404, json: {} });
    return route.continue();
  }
  if (r.method() === 'PATCH' && /\/api\/onboarding\//.test(r.url()) && record) {
    const body = r.postDataJSON();
    for (const [k, v] of Object.entries(body.changes ?? {})) { if (v === null) delete record.answers[k]; else record.answers[k] = v; }
    if ('current_step' in body) record.current_step = body.current_step;
    record.rev = (record.rev ?? 0) + 1;
    return route.fulfill({ json: { record, removed: {}, redactions: 0 } });
  }
  if (/\/api\/leads/.test(r.url())) return route.fulfill({ json: { id: '00000000-0000-4000-8000-000000000000' } });
  return route.fulfill({ json: { ok: true } });
});
await ctx.route('https://mail.local/**', (route) => route.fulfill({
  contentType: 'text/html',
  body: inboxHtml({ locale: LOCALE, subject: welcome.title, body: welcome.content_markdown.replace('{name}', `${L.first} ${L.last}`).replace('{link}', `https://web-studio.intellipaas.io${PFX}/onboardingform/${FORM_ID}`), link: `https://web-studio.intellipaas.io${PFX}/onboardingform/${FORM_ID}` }),
}));

await ctx.clock.install({ time: new Date('2026-12-15T09:42:00Z') });
await ctx.addInitScript(INIT);
await ctx.addInitScript(() => window.addEventListener('pagehide', (e) => e.stopImmediatePropagation(), true));
await ctx.addInitScript(() => { try { localStorage.setItem('bloom-consent', JSON.stringify({ statistics: false, marketing: false, v: 1, at: '2026-12-01T09:00:00.000Z' })); } catch {} });
// The cursor, drawn into every top-level page: a plain arrow with a soft ring when it presses.
await ctx.addInitScript(() => {
  if (window !== window.top) return;
  const add = () => {
    if (document.getElementById('__cur')) return;
    const st = document.createElement('style');
    st.textContent = 'nextjs-portal{display:none!important} #__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform} #__cur .ring{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(124,99,255,.16);border:1px solid rgba(124,99,255,.45);opacity:0}';
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<div class="ring"></div><svg width="22" height="26" viewBox="0 0 22 26" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M3 2 L3 20.5 L7.6 16.3 L10.9 23.6 L14 22.2 L10.8 15 L17 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
});

const page = await ctx.newPage();
const cur = { x: 1000, y: 680, ring: 0, ringScale: 1, show: true };
const drawCursor = async () => {
  await page.evaluate((c) => {
    const el = document.getElementById('__cur');
    if (!el) return;
    el.style.transform = `translate(${c.x}px, ${c.y}px)`;
    el.style.opacity = c.show ? '1' : '0';
    const r = el.firstChild;
    r.style.opacity = String(c.ring);
    r.style.transform = `scale(${c.ringScale})`;
  }, cur);
  await page.mouse.move(cur.x, cur.y);
};

// ---- scene helpers
const scenes = [];
let rec;
async function scene(name, fn) {
  if (ONLY && ONLY !== name) return;
  const out = `${DIR}j-${LOCALE}-${name}.mp4`;
  rec = await openRecorder(page, { out, crf: 17 });
  rec.onFrame = drawCursor;
  await fn();
  const n = await rec.close();
  scenes.push({ name, out, seconds: n / rec.fps });
  console.log(name, (n / rec.fps).toFixed(2), 's');
}
const center = async (loc) => { const bb = await loc.boundingBox(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; };
async function moveTo(target, ms = 900) {
  const { x, y } = typeof target.x === 'number' ? target : await center(target);
  const x0 = cur.x, y0 = cur.y;
  // a slight arc, like a hand moving a mouse
  const bend = Math.min(60, Math.hypot(x - x0, y - y0) * 0.12);
  await rec.tween(ms, async (k) => {
    const arc = Math.sin(Math.PI * k) * bend;
    cur.x = x0 + (x - x0) * k + arc * 0.3;
    cur.y = y0 + (y - y0) * k - arc;
  }, easeInOut);
  cur.x = x; cur.y = y;
}
async function press() {
  await rec.tween(130, async (k) => { cur.ring = k; cur.ringScale = 0.55 + 0.45 * k; }, (t) => t);
  await page.mouse.down();
  await page.mouse.up();
  await rec.tween(330, async (k) => { cur.ring = 1 - k; cur.ringScale = 1 + 0.35 * k; }, (t) => t);
  cur.ring = 0; cur.ringScale = 1;
}
async function ensureVisible(loc) {
  const bb = await loc.boundingBox();
  if (bb && (bb.y < 110 || bb.y + bb.height > 720)) {
    const y = await page.evaluate(() => window.scrollY);
    await rec.scrollTo(Math.max(0, y + bb.y - 400), 800);
  }
}
async function clickOn(loc, ms = 800, settle = 120, quick = false) {
  await ensureVisible(loc);
  await moveTo(loc, ms); await rec.hold(settle);
  if (!quick) return press();
  await rec.tween(130, async (k) => { cur.ring = k; cur.ringScale = 0.55 + 0.45 * k; }, (t) => t);
  await page.mouse.down(); await page.mouse.up();
  cur.ring = 0; cur.ringScale = 1;
}
async function type(text, perChar = 55) {
  for (const ch of text) { await page.keyboard.type(ch); await rec.hold(perChar); }
}
async function load(url, ready) {
  await page.goto(url, { waitUntil: 'commit', timeout: 120000 });
  await page.waitForSelector(ready, { timeout: 120000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 20; i++) { await page.clock.runFor(33); await page.evaluate((d) => window.__advance(d), 33); }
}
const scrollY = (y) => page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);

// ---- 1+2: industry, then the quick questions (one continuous take)
await load(`${BASE}${PFX}/`, '#start');
const startTop = await page.evaluate(() => { const s = document.getElementById('start'); const r = s.getBoundingClientRect(); return r.top + window.scrollY + r.height / 2 - 400; });
await scrollY(startTop);
cur.x = 1040; cur.y = 690;
await scene('industry', async () => {
  await rec.hold(700);
  await clickOn(page.getByTestId(`landing-persona-${L.persona}`), 1100, 220);
  await page.waitForSelector('[data-testid=opt-langs-2]', { timeout: 60000 });
  await rec.hold(700);
  await clickOn(page.getByTestId('opt-langs-2'), 900);
  await rec.hold(250);
  await clickOn(page.getByTestId('opt-contact-booking'), 800);
  await rec.hold(300);
  const btnTop = await page.evaluate(() => { const r = document.querySelector('[data-testid=to-config]').getBoundingClientRect(); return r.top + scrollY; });
  await rec.scrollTo(btnTop - 560, 1300);
  await rec.hold(200);
  await clickOn(page.getByTestId('to-config'), 800, 120, true);
});

// ---- off camera: past the configurator (it shows prices), to the inquiry form
if (!ONLY || ONLY === 'inquiry') {
  if (ONLY === 'inquiry') {
    await load(`${BASE}${PFX}/`, '#start');
    await page.getByTestId(`landing-persona-${L.persona}`).click();
    await page.getByTestId('to-config').click();
  }
  await page.getByRole('button', { name: L.toLead }).first().click({ timeout: 60000 });
  await page.waitForSelector('[data-testid=lead-vorname]', { timeout: 60000 });
  await page.waitForTimeout(500);
  // The price summary and the voucher field stay out of the video.
  await page.evaluate(() => {
    const hideCard = (needle) => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.textContent.includes(needle)) {
        let el = w.currentNode.parentElement;
        while (el && el !== document.body && parseFloat(getComputedStyle(el).borderTopWidth) === 0) el = el.parentElement;
        if (el && el !== document.body) el.style.display = 'none';
        return;
      }
    };
    const sums = [...document.querySelectorAll('[data-screen=lead] *')].find((e) => /€|EUR|\$/.test(e.textContent) && e.children.length === 0);
    if (sums) { let el = sums; while (el && parseFloat(getComputedStyle(el).borderTopWidth) === 0) el = el.parentElement; if (el) el.style.display = 'none'; }
    const redeem = [...document.querySelectorAll('[data-screen=lead] button')].find((b) => /^(Einlösen|Redeem|Apply)$/i.test(b.textContent.trim()));
    if (redeem) { let el = redeem.parentElement; while (el && !el.querySelector('input')) el = el.parentElement; if (el) el.style.display = 'none'; }
    hideCard('€');
  });
}
await scene('inquiry', async () => {
  await scrollY(0);
  cur.x = 980; cur.y = 300;
  await rec.hold(600);
  await clickOn(page.getByTestId('lead-vorname'), 800); await type(L.first);
  await clickOn(page.getByTestId('lead-nachname'), 600); await type(L.last);
  await clickOn(page.getByTestId('lead-firma'), 600); await type(L.firm, 45);
  await clickOn(page.getByTestId('lead-email'), 600); await type(L.email, 40);
  const subTop = await page.evaluate(() => { const r = document.querySelector('[data-testid=lead-submit]').getBoundingClientRect(); return r.top + scrollY; });
  await rec.scrollTo(Math.max(0, subTop - 600), 1000);
  await clickOn(page.getByTestId('lead-consent'), 800);
  await rec.hold(200);
  await clickOn(page.getByTestId('lead-submit'), 800, 180, true);
});

// ---- 3: the link arrives by email
await load('https://mail.local/', '#first');
await scene('email', async () => {
  cur.x = 900; cur.y = 520;
  await rec.hold(900);
  await clickOn(page.locator('#first'), 1000, 250);
  await rec.hold(1600);
  await clickOn(page.locator('#link'), 1000, 250);
  await rec.hold(200);
});

// ---- 4: the brief
await load(`${BASE}${PFX}/onboardingform/${FORM_ID}`, 'input');
record = await (await page.request.get(`${BASE}/api/onboarding/${FORM_ID}`)).json().then((j) => j.record ?? j).catch(() => null);
if (record) record.answers = record.answers ?? {};
// Prefilled from the inquiry, as in the real flow.
const inputs = page.locator('main input[type=text], main input[type=email], main input:not([type])');
await inputs.nth(0).fill(`${L.first} ${L.last}`);
await inputs.nth(1).fill(L.firm);
await inputs.nth(2).fill(L.email);
await page.locator('body').click({ position: { x: 5, y: 400 } });
await scrollY(0);
await scene('brief', async () => {
  cur.x = 760; cur.y = 560;
  await rec.hold(800);
  await rec.scrollTo(230, 900);
  await clickOn(page.locator('main button').filter({ hasText: new RegExp('^' + L.gold + '$') }).first(), 800);
  await rec.hold(200);
  await clickOn(page.locator('main button').filter({ hasText: new RegExp('^' + L.pages + '$') }).first(), 700);
  await rec.hold(200);
  await clickOn(page.locator('main button').filter({ hasText: L.noSite }).first(), 700);
  await rec.hold(300);
  const nextTop = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /^(Weiter|Continue)$/.test(x.textContent.trim())).pop(); const r = b.getBoundingClientRect(); return r.top + scrollY; });
  await rec.scrollTo(Math.max(0, nextTop - 560), 900);
  await clickOn(page.locator('main button').filter({ hasText: L.next }).last(), 800, 150);
  await rec.hold(1300);
});

// ---- 5: the design, for review
await load(`${BASE}${REVIEW}`, 'iframe');
await page.getByRole('button', { name: /Let.s start|Los geht/ }).click({ timeout: 15000 });
await page.waitForTimeout(800);
await page.getByRole('button', { name: LOCALE === 'de' ? 'Deutsch' : 'English', exact: true }).first().click();
await page.waitForTimeout(800);
await page.evaluate(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.textContent.includes('Bloom (Test)')) w.currentNode.textContent = w.currentNode.textContent.replace('Bloom (Test)', 'Bloom Mothers');
});
// The draft is a real client's page; its course prices stay out of the video.
for (const f of page.frames()) if (f !== page.mainFrame()) await f.evaluate(() => {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (w.nextNode()) if (/€\s?\d|\d\s?€/.test(w.currentNode.textContent)) hits.push(w.currentNode.parentElement);
  for (const el of hits) el.style.visibility = 'hidden';
}).catch(() => {});
await scene('design', async () => {
  cur.x = 700; cur.y = 560;
  await rec.hold(900);
  const f = page.frames().find((x) => x !== page.mainFrame());
  await rec.tween(2600, async (k) => { await f.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), 300 * k); });
  await rec.hold(500);
  await clickOn(page.locator('input[maxlength="80"]').first(), 900);
  await type(`${L.first} ${L.last}`);
  await rec.hold(300);
  const approve = page.getByRole('button', { name: L.approve });
  await approve.evaluate((el) => { let p = el.parentElement; while (p && p.scrollHeight <= p.clientHeight + 1) p = p.parentElement; if (p) { const r = el.getBoundingClientRect(); const pr = p.getBoundingClientRect(); window.__sp = { el: p, from: p.scrollTop, to: p.scrollTop + r.top - pr.top - pr.height / 2 }; } });
  await rec.tween(900, async (k) => { await page.evaluate((kk) => { const s = window.__sp; if (s) s.el.scrollTop = s.from + (s.to - s.from) * kk; }, k); });
  await clickOn(approve, 800, 200);
  await rec.hold(700);
  await clickOn(page.getByRole('dialog').getByRole('button').last(), 700, 150, true);
});

// ---- 6: live
await load('https://www.bloommothers.de/', 'header');
await page.waitForTimeout(2500);
cur.show = false;
await scene('live', async () => {
  await rec.hold(1800);
  const y = await page.evaluate(() => { const e = document.querySelector('#warum'); return e ? e.getBoundingClientRect().top + scrollY : 1000; });
  await rec.scrollTo(y, 2000);
  await rec.hold(1500);
});

await b.close();
fs.writeFileSync(`${DIR}j-${LOCALE}-scenes.json`, JSON.stringify(scenes, null, 1));
