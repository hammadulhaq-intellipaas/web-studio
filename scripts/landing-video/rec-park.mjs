// Records the park map example for the leisure section: node scripts/landing-video/rec-park.mjs
// Writes .tmp/landing-video/park.mp4. Encode for the web like the site recordings (see rec-site.mjs).
//
// The source is a public Claude Design artifact Matt shared (19 Dec 2026), a redesign of a real
// water park. The park must not be recognisable: before anything is captured, its logo, name,
// address, phone and email are replaced with neutral placeholders, on every page the design
// shows. The design is served behind Cloudflare, so this runs in a visible Chrome window; the
// page sits in an iframe of the design viewer, and the frames are cropped to that iframe.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { chromium, easeInOut, INIT } from './recorder.mjs';

const VIEWER = 'https://3aa7dfe8-7ea0-400f-9610-54f06a5c5b49.frame.claudeusercontent.com/_f/current/';
const W = 1280, H = 800, TOP = 127; // the viewer's own bars above the page
const FPS = 30, DT = 1000 / FPS;
const OUT = '.tmp/landing-video/park.mp4';

// Runs in every frame, the design's page included. Only the design's page has these texts.
const ANON = () => {
  const SWAPS = [
    [/sydney action park/gi, 'Your Park'],
    [/info@sydneyactionpark\.com\.au/gi, 'hello@yourpark.com'],
    [/sydneyactionpark\.com\.au/gi, 'yourpark.com'],
    [/02 8857 1000/g, '01 234 5678'],
    [/427 Reservoir Rd,?/gi, '1 Park Road,'],
    [/Prospect NSW 2148/gi, 'Your Town'],
    [/\bProspect\b/g, 'Your Town'],
    [/New South Wales 2148/gi, ''],
    [/from the CBD on the M4/gi, 'from the city centre'],
    [/Western Sydney/gi, 'the west'],
  ];
  const fixText = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      let t = n.textContent;
      for (const [re, to] of SWAPS) t = t.replace(re, to);
      if (t !== n.textContent) n.textContent = t;
    }
  };
  // The logo's picture becomes a plain wordmark in the design's own colours. The image element
  // stays, so its link back to the home page keeps working.
  const MARK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260" viewBox="0 0 420 260"><g transform="skewX(-8)"><text x="230" y="118" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="92" fill="#FFD400" stroke="#0A3A8C" stroke-width="10" paint-order="stroke">YOUR</text><text x="230" y="214" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="92" fill="#FFD400" stroke="#0A3A8C" stroke-width="10" paint-order="stroke">PARK</text></g></svg>');
  const fixLogos = (root) => {
    for (const img of root.querySelectorAll('img')) {
      if (!/logo/i.test(img.getAttribute('src') || '')) continue;
      img.removeAttribute('srcset');
      img.src = MARK;
      img.alt = 'Your Park';
    }
    for (const el of root.querySelectorAll('[alt],[title],[aria-label]')) {
      for (const a of ['alt', 'title', 'aria-label']) {
        const v = el.getAttribute(a);
        if (v && /sydney/i.test(v)) el.setAttribute(a, 'Your Park');
      }
    }
  };
  const run = () => {
    if (!document.body) return;
    for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
    fixText(document.body);
    fixLogos(document.body);
    if (!document.getElementById('__anon_css')) {
      const st = document.createElement('style');
      st.id = '__anon_css';
      st.textContent = 'html{scrollbar-width:none} ::-webkit-scrollbar{display:none}';
      document.head.appendChild(st);
    }
  };
  const start = () => {
    run();
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
};

// The drawn cursor, in the viewer page above the iframe (as in the site recordings).
const CURSOR = () => {
  const add = () => {
    if (document.getElementById('__cur') || !document.body) return;
    const st = document.createElement('style');
    st.textContent = '#__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;opacity:0} #__cur .ring{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(124,99,255,.16);border:1px solid rgba(124,99,255,.45);opacity:0}';
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<div class="ring"></div><svg width="22" height="26" viewBox="0 0 22 26" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M3 2 L3 20.5 L7.6 16.3 L10.9 23.6 L14 22.2 L10.8 15 L17 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
};

const b = await chromium.launch({ headless: false, channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
const ctx = await b.newContext({ viewport: { width: W, height: H + TOP }, deviceScaleFactor: 1.25, locale: 'en-AU' });
const page = await ctx.newPage();
await page.addInitScript(INIT);
await page.addInitScript(ANON);
await page.addInitScript(CURSOR);
await page.goto(VIEWER, { waitUntil: 'load', timeout: 120000 });

let site = null;
for (let i = 0; i < 60 && !site; i++) {
  await page.waitForTimeout(1000);
  site = page.frames().find((f) => f.url().includes('.dc.html'));
}
if (!site) throw new Error('The design did not load (Cloudflare check?)');
await site.waitForLoadState('load');
// Init scripts do not reach this nested frame, so both go in by hand once it has loaded.
await site.evaluate(`(${INIT})()`);
await site.evaluate(`(${ANON})()`);
await page.waitForTimeout(4000);
const box = await (await site.frameElement()).boundingBox();
if (Math.round(box.y) !== TOP) console.log('note: the page starts at', box.y);

// Check nothing identifying is left before recording a single frame.
const leftover = async () => site.evaluate(() => {
  const txt = document.body.innerText;
  const imgs = [...document.querySelectorAll('img')].filter((i) => /logo\.png/i.test(i.src)).length;
  return (/sydney action park|sydneyactionpark|8857|reservoir rd|prospect|2148|\bM4\b/i.test(txt) ? 'text ' : '') + (imgs ? `${imgs} logo img` : '');
});

const mapH = () => site.evaluate(() => { const i = [...document.querySelectorAll('img')].find((x) => /park-map/.test(x.src)); return i ? Math.round(i.getBoundingClientRect().height) : null; });
// Load the three pages once, unrecorded, so their images are cached.
for (const nav of ['PARK MAP', 'PLAN YOUR VISIT', 'TICKETS & PASSES', 'RIDES']) {
  await site.getByText(nav, { exact: true }).first().click();
  await page.waitForTimeout(1500);
  const h = await site.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 700) { await site.evaluate((yy) => scrollTo({ top: yy, behavior: 'instant' }), y); await page.waitForTimeout(250); }
  const left = await leftover();
  if (left) throw new Error(`Identifying content still visible on ${nav}: ${left}`);
}
// Start on the home page, at the top.
await site.locator('img[alt="Your Park"]').first().click();
await page.waitForTimeout(1500);
await site.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
await page.waitForTimeout(800);
if (await leftover()) throw new Error('Identifying content on the home page');

fs.mkdirSync('.tmp/landing-video', { recursive: true });
const cdp = await ctx.newCDPSession(page);
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-vf', `scale=${W}:${H}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
const cur = { x: 1060, y: TOP + 640, ring: 0, ringScale: 1, show: 0 };
let frames = 0;
const step = async () => {
  await site.evaluate((d) => window.__advance?.(d), DT);
  await page.evaluate((c) => {
    const el = document.getElementById('__cur');
    if (!el) return;
    el.style.transform = `translate(${c.x}px, ${c.y}px)`;
    el.style.opacity = String(c.show);
    el.firstChild.style.opacity = String(c.ring);
    el.firstChild.style.transform = `scale(${c.ringScale})`;
  }, cur);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true, clip: { x: 0, y: TOP, width: W, height: H, scale: 1 } });
  const buf = Buffer.from(data, 'base64');
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  frames++;
};
const hold = async (ms) => { for (let i = 0; i < Math.round(ms / DT); i++) await step(); };
const tween = async (ms, fn, ease = easeInOut) => { const n = Math.max(1, Math.round(ms / DT)); for (let i = 1; i <= n; i++) { await fn(ease(i / n)); await step(); } };
const scrollTo = async (y, ms) => {
  const y0 = await site.evaluate(() => scrollY);
  const max = await site.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const y1 = Math.max(0, Math.min(y, max));
  await tween(ms, (k) => site.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y0 + (y1 - y0) * k));
};
const topOf = (text) => site.evaluate((t) => {
  const el = [...document.querySelectorAll('h1,h2,h3,div,span,p')].find((e) => e.children.length === 0 && e.textContent.trim().toUpperCase() === t.toUpperCase());
  return el ? el.getBoundingClientRect().top + scrollY : null;
}, text);
async function click(text, ms, { exact = true, stay = false } = {}) {
  // The first match on screen: the same words can also sit further down the page.
  const all = site.getByText(text, { exact });
  let bb = null;
  for (let i = 0, n = await all.count(); i < n && !bb; i++) {
    const r = await all.nth(i).boundingBox({ timeout: 2000 }).catch(() => null);
    if (r && r.width > 0 && r.y >= TOP && r.y + r.height <= TOP + H) bb = r;
  }
  if (!bb) { console.log('missing', text); return; }
  const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2;
  const x0 = cur.x, y0 = cur.y, bend = Math.min(60, Math.hypot(x - x0, y - y0) * 0.12);
  if (cur.show < 1) await tween(220, async (k) => { cur.show = Math.max(cur.show, k); }, (t) => t);
  await tween(ms, async (k) => {
    const arc = Math.sin(Math.PI * k) * bend;
    cur.x = x0 + (x - x0) * k + arc * 0.3; cur.y = y0 + (y - y0) * k - arc;
    await page.mouse.move(cur.x, cur.y);
  });
  await hold(140);
  await tween(120, async (k) => { cur.ring = k; cur.ringScale = 0.55 + 0.45 * k; }, (t) => t);
  await page.mouse.down(); await page.mouse.up();
  await tween(300, async (k) => { cur.ring = 1 - k; cur.ringScale = 1 + 0.35 * k; }, (t) => t);
  cur.ring = 0; cur.ringScale = 1;
  if (!stay) await tween(450, async (k) => { cur.show = 1 - k; }, (t) => t);
}

// 1. Home, briefly, then the park map.
await hold(1400);
await click('PARK MAP', 900, { stay: true });
await site.waitForFunction(() => { const i = [...document.querySelectorAll('img')].find((x) => /park-map/.test(x.src)); return i && i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().height > 100; }, null, { timeout: 30000 });
await hold(700);
await scrollTo((await site.evaluate(() => { const i = [...document.querySelectorAll('img')].find((x) => /park-map/.test(x.src)); return i.getBoundingClientRect().top + scrollY; })) - 96, 1500);
await hold(300);
// 2. Tap two zones on the map.
await click('Three Sisters', 900, { stay: true });
await hold(1900);
await click('Bondi Breakers', 900, { stay: true });
await hold(1900);
// 3. Plan your visit: the opening calendar, then getting there and the height guide.
await click('PLAN YOUR VISIT', 1000);
await hold(800);
await scrollTo(430, 1300);
await hold(1500);
await scrollTo(((await topOf('GETTING HERE')) ?? 1100) - 140, 1300);
await hold(1500);
// 4. Tickets: the passes, then the season pass's checkout button.
await click('BUY TICKETS', 1000);
await hold(700);
await scrollTo(((await topOf('SEASON PASS')) ?? 500) - 140, 1300);
await hold(600);
await click(/buy now/i, 900, { stay: true });
await hold(1400);

ff.stdin.end();
await new Promise((r) => ff.on('close', r));
console.log('park frames', frames, 'seconds', (frames / FPS).toFixed(1));
await b.close();
