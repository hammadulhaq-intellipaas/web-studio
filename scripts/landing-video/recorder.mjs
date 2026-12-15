// Deterministic frame-by-frame recorder: the page clock, CSS/WAAPI animations and <video>
// elements only move when we step them, so every output frame is exactly 1/fps apart.
import { spawn } from 'node:child_process';
export { chromium } from 'playwright';

export const INIT = () => {
  const P = HTMLMediaElement.prototype;
  const nativePause = P.pause;
  P.play = function () { this.__playing = true; nativePause.call(this); this.dispatchEvent(new Event('play')); this.dispatchEvent(new Event('playing')); return Promise.resolve(); };
  P.pause = function () { this.__playing = false; nativePause.call(this); this.dispatchEvent(new Event('pause')); };
  const vt = new WeakMap();
  window.__advance = async (dt) => {
    // Time only moves once every video that is meant to show has data, so a slow download
    // never lets the page's own timeline run ahead of it.
    const loading = [...document.querySelectorAll('video')].filter((v) => (v.currentSrc || v.src) && (v.__playing || v.autoplay || v.preload !== 'none') && v.readyState < 3);
    await Promise.all(loading.map((v) => new Promise((r) => { const to = setTimeout(r, 15000); const ok = () => { clearTimeout(to); r(); }; v.addEventListener('canplaythrough', ok, { once: true }); v.addEventListener('canplay', ok, { once: true }); if (v.readyState >= 3) ok(); })));
    for (const v of document.querySelectorAll('video')) {
      if (!v.__seen) { v.__seen = true; if (v.autoplay) v.__playing = true; v.muted = true; }
      if (!v.paused) nativePause.call(v);
    }
    for (const a of document.getAnimations()) {
      let t = vt.has(a) ? vt.get(a) : (a.currentTime ?? 0);
      if (!vt.has(a) && !(a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity)) t = 0;
      t += dt; vt.set(a, t);
      try { a.pause(); a.currentTime = t; } catch {}
    }
    const waits = [];
    for (const v of document.querySelectorAll('video')) {
      if (!v.__playing || !(v.duration > 0)) continue;
      let t = v.currentTime + dt / 1000, ended = false;
      if (t >= v.duration - 0.001) { if (v.loop) t = t % v.duration; else { t = v.duration; ended = true; } }
      waits.push(new Promise((r) => { const to = setTimeout(r, 3000); v.addEventListener('seeked', () => { clearTimeout(to); r(); }, { once: true }); v.currentTime = t; }));
      if (ended) { v.__playing = false; queueMicrotask(() => v.dispatchEvent(new Event('ended'))); }
    }
    await Promise.all(waits);
  };
};

export async function openRecorder(page, { out, fps = 30, crf = 22 }) {
  const cdp = await page.context().newCDPSession(page);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const dt = 1000 / fps;
  let frames = 0;
  const step = async () => {
    await page.clock.runFor(dt);
    await page.evaluate((d) => window.__advance(d), dt);
    if (rec.onFrame) await rec.onFrame();
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
    const buf = Buffer.from(data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    frames++;
  };
  const rec = {
    fps, dt,
    get frames() { return frames; },
    /** Advance the page without recording (setup, loading). */
    async idle(ms) { for (let t = 0; t < ms; t += dt) { await page.clock.runFor(dt); await page.evaluate((d) => window.__advance(d), dt); } },
    async hold(ms) { const n = Math.round(ms / dt); for (let i = 0; i < n; i++) await step(); },
    /** Run fn(k) with k from 0..1 (eased) for each frame over ms. */
    async tween(ms, fn, ease = easeInOut) { const n = Math.max(1, Math.round(ms / dt)); for (let i = 1; i <= n; i++) { await fn(ease(i / n)); await step(); } },
    async scrollTo(y, ms) {
      const y0 = await page.evaluate(() => scrollY);
      await rec.tween(ms, (k) => page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y0 + (y - y0) * k));
    },
    step,
    async close() { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); return frames; },
  };
  return rec;
}
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
