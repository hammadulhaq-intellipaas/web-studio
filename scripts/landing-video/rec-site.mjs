// Records one client website for the landing hero: node scripts/landing-video/rec-site.mjs fm
// Writes .tmp/landing-video/<site>.mp4 (high quality). Encode for the web with
//   ffmpeg -i <site>.mp4 -vf scale=1280:800:flags=lanczos -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart -an site-<key>.mp4
// and add the domain to SITE_VIDEOS in src/components/landing/media.ts.
import fs from 'node:fs';
import { chromium, easeInOut, INIT, openRecorder } from './recorder.mjs';
const [, , which, mode] = process.argv;
// Each stop: scroll to an element (`sel`), the section holding a heading (`head`) or a y,
// taking `ms`, then hold `hold` ms. A `click` stop moves a drawn cursor to the element with
// that text (in `ms`), clicks it and holds; sites with `cursor: true` get the cursor.
const SITES = {
  fm: { url: 'https://functional-med.de/', store: ['fm-analytics-consent', 'denied'], skip: 3600, intro: 0, stops: [
    { y: 0, ms: 0, hold: 4700 }, { sel: '#bereiche', off: -40, ms: 2200, hold: 1500 }, { sel: '#haus', ms: 2200, hold: 1600 },
    { sel: '#tennis', ms: 2000, hold: 1500 }, { sel: '#team', ms: 2000, hold: 1700 } ] },
  bloom: { url: 'https://www.bloommothers.de/', store: ['bloom-consent', JSON.stringify({ statistics: false, marketing: false, v: 1, at: '2026-12-15T10:00:00.000Z' })], intro: 0, stops: [
    { y: 0, ms: 0, hold: 2200 }, { sel: '#warum', ms: 2000, hold: 1500 }, { sel: '#kurse', ms: 2000, hold: 1500 },
    { sel: '#erlebnis', ms: 2400, hold: 1600 }, { sel: '#nina', ms: 2400, hold: 1800 } ] },
  da: { url: 'https://www.agenturartz.de/', store: ['artz-consent', 'necessary'], intro: 0, stops: [
    { y: 0, ms: 0, hold: 2400 }, { y: 800, ms: 2200, hold: 1500 }, { y: 1900, ms: 2400, hold: 1700 },
    { y: 2700, ms: 2000, hold: 1600 }, { y: 3150, ms: 1800, hold: 1800 } ] },
  // Our own site (17 Dec 2026): cookie consent is a cookie, and the announcement bar is
  // dismissed by its key (data-dismiss-key on .site-banner; update it if the bar changes).
  ip: { url: 'https://www.intellipaas.io/', locale: 'en-US', store: ['banner-dismissed', '2026-11-27T12:22:02Z'],
    cookies: [{ name: 'ip_consent', value: 'v1.a0', domain: '.intellipaas.io', path: '/' }], intro: 0,
    // The handbook video has preload=none and only loads on play(), which the recorder
    // replaces; without this it never becomes ready and the recording waits for it forever.
    init: () => {
      const P = HTMLMediaElement.prototype;
      const play = P.play;
      P.play = function () {
        if (this.readyState === 0 && this.preload === 'none') { this.preload = 'auto'; this.load(); }
        return play.call(this);
      };
      // The hero demo's own idle cursor would show next to ours while it clicks.
      const hide = () => {
        const st = document.createElement('style');
        st.textContent = '[class*="__hdCursor"]{display:none!important}';
        document.head.appendChild(st);
      };
      if (document.head) hide(); else document.addEventListener('DOMContentLoaded', hide);
    },
    // 18 Dec: the hero demo only runs when someone clicks a prompt, so the take clicks one and
    // lets the specialist work (about 10 s) before two short sections.
    skip: 800, cursor: true,
    stops: [
    { y: 0, ms: 0, hold: 2000 }, { y: 300, ms: 1300, hold: 300 },
    { click: "Check last night's supplier invoices", ms: 1000, hold: 10200 },
    { head: 'Specialists work as a team', ms: 2000, hold: 1400 }, { sel: '#mapper', ms: 2000, hold: 1700 } ] },
};
const s = SITES[which];
const b = await chromium.launch({ args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25, locale: s.locale ?? 'de-DE' });
if (s.cookies) await ctx.addCookies(s.cookies);
const page = await ctx.newPage();
await page.clock.install({ time: new Date('2026-12-15T10:00:00Z') });
await page.addInitScript(INIT);
if (s.init) await page.addInitScript(s.init);
await page.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch {} }, s.store);
// The cursor (as in the process film): a plain arrow with a soft ring when it presses.
if (s.cursor) await page.addInitScript(() => {
  const add = () => {
    if (document.getElementById('__cur')) return;
    const st = document.createElement('style');
    st.textContent = '#__cur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;opacity:0} #__cur .ring{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(124,99,255,.16);border:1px solid rgba(124,99,255,.45);opacity:0}';
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<div class="ring"></div><svg width="22" height="26" viewBox="0 0 22 26" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M3 2 L3 20.5 L7.6 16.3 L10.9 23.6 L14 22.2 L10.8 15 L17 15 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
});
await page.goto(s.url, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
fs.mkdirSync('.tmp/landing-video', { recursive: true });
const rec = await openRecorder(page, { out: `.tmp/landing-video/${which}${mode ? '-' + mode : ''}.mp4`, crf: 17 });
// Load all lazy images first (scroll through, invisible to the recording), then back to top.
const H = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 600) { await page.evaluate((yy) => scrollTo({ top: yy, behavior: 'instant' }), y); await rec.idle(100); }
await page.waitForTimeout(2000);
await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
{ await page.reload({ waitUntil: 'commit', timeout: 90000 }); await page.waitForFunction(() => document.readyState !== 'loading' && document.querySelectorAll('video').length > 0 || document.readyState === 'complete', null, { timeout: 90000, polling: 200 }); await page.waitForTimeout(2500); await page.waitForTimeout(3000); }
const cur = { x: 1060, y: 700, ring: 0, ringScale: 1, show: 0 };
if (s.cursor) rec.onFrame = () => page.evaluate((c) => {
  const el = document.getElementById('__cur');
  if (!el) return;
  el.style.transform = `translate(${c.x}px, ${c.y}px)`;
  el.style.opacity = String(c.show);
  el.firstChild.style.opacity = String(c.ring);
  el.firstChild.style.transform = `scale(${c.ringScale})`;
}, cur);
async function clickText(text, ms) {
  const loc = page.getByText(text, { exact: false }).first();
  const bb = await loc.boundingBox();
  if (!bb) { console.log('missing', text); return; }
  const x = bb.x + Math.min(bb.width / 2, 90), y = bb.y + bb.height / 2;
  const x0 = cur.x, y0 = cur.y, bend = Math.min(60, Math.hypot(x - x0, y - y0) * 0.12);
  await rec.tween(250, async (k) => { cur.show = k; }, (t) => t);
  // a slight arc, like a hand moving a mouse
  await rec.tween(ms, async (k) => {
    const arc = Math.sin(Math.PI * k) * bend;
    cur.x = x0 + (x - x0) * k + arc * 0.3; cur.y = y0 + (y - y0) * k - arc;
    await page.mouse.move(cur.x, cur.y);
  }, easeInOut);
  await rec.hold(150);
  await rec.tween(130, async (k) => { cur.ring = k; cur.ringScale = 0.55 + 0.45 * k; }, (t) => t);
  await page.mouse.down(); await page.mouse.up();
  await rec.tween(330, async (k) => { cur.ring = 1 - k; cur.ringScale = 1 + 0.35 * k; }, (t) => t);
  cur.ring = 0; cur.ringScale = 1;
  // The cursor steps aside so the demo is seen, not the pointer.
  await rec.tween(600, async (k) => { cur.show = 1 - k; }, (t) => t);
}
await rec.idle(300 + (s.skip ?? 0));
if (s.intro) await rec.hold(s.intro);
for (const st of (mode === 'intro' ? s.stops.slice(0, 1) : s.stops)) {
  if (st.click) { await clickText(st.click, st.ms); await rec.hold(st.hold); continue; }
  if (st.ms) {
    const y = st.sel || st.head ? await page.evaluate(([q, head, off]) => {
      const e = q ? document.querySelector(q) : [...document.querySelectorAll('h1, h2')].find((h) => h.textContent.includes(head))?.closest('section');
      return e ? e.getBoundingClientRect().top + scrollY + off : null;
    }, [st.sel, st.head, st.off ?? 0]) : st.y;
    if (y == null) { console.log('missing', st.sel ?? st.head); continue; }
    await rec.scrollTo(Math.min(y, H - 800), st.ms);
  }
  await rec.hold(st.hold);
}
const n = await rec.close();
console.log(which, 'frames', n, 'seconds', (n / 30).toFixed(1));
await b.close();
