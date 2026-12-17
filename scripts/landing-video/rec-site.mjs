// Records one client website for the landing hero: node scripts/landing-video/rec-site.mjs fm
// Writes .tmp/landing-video/<site>.mp4 (high quality). Encode for the web with
//   ffmpeg -i <site>.mp4 -vf scale=1280:800:flags=lanczos -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart -an site-<key>.mp4
// and add the domain to SITE_VIDEOS in src/components/landing/media.ts.
import fs from 'node:fs';
import { chromium, INIT, openRecorder } from './recorder.mjs';
const [, , which, mode] = process.argv;
// Each stop: scroll to an element (`sel`), the section holding a heading (`head`) or a y,
// taking `ms`, then hold `hold` ms.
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
    },
    stops: [
    { y: 0, ms: 0, hold: 5000 }, { head: 'Specialists work as a team', ms: 2000, hold: 1500 }, { sel: '#mapper', ms: 2000, hold: 1600 },
    { sel: '#permissions', ms: 2200, hold: 1600 }, { head: 'Ask the handbook', ms: 2200, hold: 1900 } ] },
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
await page.goto(s.url, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
fs.mkdirSync('.tmp/landing-video', { recursive: true });
const rec = await openRecorder(page, { out: `.tmp/landing-video/${which}${mode ? '-' + mode : ''}.mp4`, crf: 17 });
// Load all lazy images first (scroll through, invisible to the recording), then back to top.
const H = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < H; y += 600) { await page.evaluate((yy) => scrollTo({ top: yy, behavior: 'instant' }), y); await rec.idle(100); }
await page.waitForTimeout(2000);
await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
{ await page.reload({ waitUntil: 'commit', timeout: 90000 }); await page.waitForFunction(() => document.readyState !== 'loading' && document.querySelectorAll('video').length > 0 || document.readyState === 'complete', null, { timeout: 90000, polling: 200 }); await page.waitForTimeout(2500); await page.waitForTimeout(3000); }
await rec.idle(300 + (s.skip ?? 0));
if (s.intro) await rec.hold(s.intro);
for (const st of (mode === 'intro' ? s.stops.slice(0, 1) : s.stops)) {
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
