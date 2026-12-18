'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { normalizeSiteUrl, publicImageUrl, siteDomain, type ShowcaseItem } from '@/lib/showcase/shared';
import { MONO_STACK } from '@/components/funnel/tokens';
import { siteVideo } from './media';
import { Visit, Words } from './Testimonial';
import { D } from './theme';

/** How long a slide without a video stays before the next one, in ms. */
const STILL_MS = 9000;

/**
 * The hero's right half: our clients' words, one at a time, each above a short recording of
 * the website we built for them. It moves on by itself when a recording ends; the arrows
 * (or a swipe) move it by hand. Only the current quote is shown, so a short one leaves no
 * empty band under it; the reel pauses while it is off screen, so the height change between
 * slides happens while the visitor is looking at it, not while they read further down.
 *
 * With "reduce motion" set, nothing plays or moves by itself: the recording shows its first
 * frame and has its own play button.
 *
 * Loading (PageSpeed, 18 Dec 2026): the first thing painted is the recording's still, as a
 * sized image fetched first. The recording itself starts loading only after the page has, so
 * it does not hold up the page's own code; phones get a smaller copy of it.
 */
export function HeroReel({ items }: { items: ShowcaseItem[] }) {
  const t = useTranslations('landing.reel');
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  // Which copy of the recordings to load, set once the page has loaded: null until then.
  const [copy, setCopy] = useState<'full' | 'small' | null>(null);
  // The slide whose recording has a frame to show; until then its still shows through.
  const [shownId, setShownId] = useState<string | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const swipe = useRef<number | null>(null);

  const count = items.length;
  const go = useCallback((to: number) => setIndex(((to % count) + count) % count), [count]);
  const item = items[index];
  const video = siteVideo(item?.site_url);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    let timer = 0;
    const pick = () => {
      timer = window.setTimeout(() => {
        const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        setCopy(window.matchMedia('(max-width: 700px)').matches || conn?.saveData ? 'small' : 'full');
      }, 200);
    };
    if (document.readyState === 'complete') pick();
    else window.addEventListener('load', pick, { once: true });
    return () => {
      window.removeEventListener('load', pick);
      window.clearTimeout(timer);
    };
  }, []);

  // Only play while the reel is on screen.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (visible && !reduced) void v.play().catch(() => undefined);
    else v.pause();
  }, [visible, reduced, index, copy]);

  // A slide without a recording moves on after a while, like one with a recording would.
  useEffect(() => {
    if (video || reduced || !visible || count < 2) return;
    const id = window.setTimeout(() => go(index + 1), STILL_MS);
    return () => window.clearTimeout(id);
  }, [video, reduced, visible, index, count, go]);

  // The thin line under the recording shows how far it has played.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const v = videoRef.current;
      if (barRef.current) barRef.current.style.transform = `scaleX(${v && v.duration ? v.currentTime / v.duration : 0})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index]);

  if (!item) return null;
  const url = normalizeSiteUrl(item.site_url);
  const name = item.business_name || (url ? siteDomain(url) : item.owner_name);

  return (
    <div role="region" aria-roledescription={t('roledescription')} aria-label={t('label')} data-testid="hero-reel">
      <div
        ref={frameRef}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch') swipe.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipe.current === null) return;
          const dx = e.clientX - swipe.current;
          swipe.current = null;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        }}
        style={{
          position: 'relative',
          aspectRatio: '16 / 10',
          borderRadius: 8,
          overflow: 'hidden',
          border: `1px solid ${D.edge}`,
          background: D.raised,
          touchAction: 'pan-y',
        }}
      >
        {video ? (
          <>
            <Image
              key={`still-${item.id}`}
              src={video.poster}
              alt=""
              fill
              sizes="(max-width: 960px) 100vw, 620px"
              preload={index === 0}
              className="ld-fade"
              style={{ objectFit: 'cover' }}
            />
            {copy && (
              <video
                key={item.id}
                ref={videoRef}
                src={copy === 'small' ? video.small : video.src}
                poster={reduced ? video.poster : undefined}
                muted
                playsInline
                autoPlay={!reduced}
                controls={reduced}
                preload="auto"
                onLoadedData={() => setShownId(item.id)}
                onEnded={() => !reduced && count > 1 && go(index + 1)}
                aria-label={t('video', { name })}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  opacity: shownId === item.id || reduced ? 1 : 0,
                  transition: 'opacity 0.3s ease',
                }}
              />
            )}
          </>
        ) : item.screenshot_path ? (
          <Image
            key={item.id}
            src={publicImageUrl(item.screenshot_path)}
            alt={t('still', { name })}
            fill
            sizes="(max-width: 960px) 100vw, 620px"
            className="ld-fade"
            style={{ objectFit: 'cover', objectPosition: 'top' }}
          />
        ) : null}
        {video && !reduced && (
          <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, background: 'rgba(255,255,255,0.12)' }}>
            <span ref={barRef} style={{ display: 'block', height: '100%', background: D.accent, transformOrigin: 'left', transform: 'scaleX(0)' }} />
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 18 }}>
        <span aria-live="polite" style={{ fontFamily: MONO_STACK, fontSize: 12.5, letterSpacing: '0.08em', color: D.muted }}>
          <span className="sr-only">{t('position', { n: index + 1, total: count })}</span>
          <span aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </span>
        {count > 1 && (
          <span style={{ display: 'flex', gap: 8 }}>
            <ReelButton label={t('prev')} onClick={() => go(index - 1)} dir="prev" />
            <ReelButton label={t('next')} onClick={() => go(index + 1)} dir="next" />
          </span>
        )}
      </div>

      <figure key={item.id} className="ld-fade" style={{ margin: '18px 0 0' }}>
        {item.quote.trim() ? (
          <Words item={item} size="md" />
        ) : (
          // Our own sites have no review: just the name, never empty quote marks.
          <figcaption style={{ fontSize: 17, fontWeight: 600, color: D.head }}>{name}</figcaption>
        )}
        <div style={{ marginTop: 16 }}>
          <Visit item={item} />
        </div>
      </figure>
    </div>
  );
}

function ReelButton({ label, onClick, dir }: { label: string; onClick: () => void; dir: 'prev' | 'next' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="ld-secondary"
      data-testid={`hero-reel-${dir}`}
      style={{
        width: 38,
        height: 38,
        display: 'grid',
        placeItems: 'center',
        borderRadius: 6,
        border: `1px solid ${D.edge}`,
        background: 'transparent',
        color: D.text,
        cursor: 'pointer',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d={dir === 'prev' ? 'M10 3L5 8l5 5' : 'M6 3l5 5-5 5'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
