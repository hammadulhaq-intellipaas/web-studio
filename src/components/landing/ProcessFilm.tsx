'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Locale } from '@/lib/types';
import { MONO_STACK } from '@/components/funnel/tokens';
import { PROCESS_FILM } from './media';
import { container, D, eyebrow, h2 } from './theme';

/**
 * "How your website comes together", told by a recording: a made-up client picks her industry,
 * sends the inquiry, gets the link by email, fills in the brief, approves the design and sees
 * the site live. The steps on the left follow the recording, and clicking one jumps to it.
 * No prices anywhere in the film or the steps (decided 15 Dec 2026).
 *
 * The recording loads only once the section is on screen, pauses when it leaves, and with
 * "reduce motion" set it does not start by itself.
 */
export function ProcessFilm() {
  const t = useTranslations('landing.process');
  const locale = useLocale() as Locale;
  const film = PROCESS_FILM[locale];
  const steps = t.raw('steps') as { title: string; body: string }[];
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const [reduced, setReduced] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
        const v = videoRef.current;
        if (!v || !v.currentSrc) return;
        if (entry.intersectionRatio >= 0.35 && !reduced) void v.play().catch(() => undefined);
        else v.pause();
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const chapterAt = (time: number) => {
    let i = 0;
    film.chapters.forEach((start, n) => {
      if (time >= start) i = n;
    });
    return Math.min(i, steps.length - 1);
  };

  const jump = (i: number) => {
    setActive(i);
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = film.chapters[i] ?? 0;
    void v.play().catch(() => undefined);
  };

  return (
    <section id="ablauf" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div
        className="ld-split"
        style={{
          ...container,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 0.85fr) minmax(0, 1.4fr)',
          gap: 'clamp(32px, 5vw, 64px)',
          padding: 'clamp(56px, 8vw, 96px) 24px',
          alignItems: 'center',
        }}
      >
        <div>
          <p style={eyebrow}>{t('eyebrow')}</p>
          <h2 style={h2}>{t('title')}</h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: D.body, margin: '18px 0 0' }}>{t('intro')}</p>
          <ol style={{ listStyle: 'none', margin: '28px 0 0', padding: 0 }} data-testid="process-steps">
            {steps.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => jump(i)}
                    aria-current={on ? 'step' : undefined}
                    className="ld-step"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '30px minmax(0, 1fr)',
                      gap: 8,
                      width: '100%',
                      textAlign: 'left',
                      padding: '11px 0 11px 16px',
                      background: 'none',
                      border: 0,
                      borderLeft: `2px solid ${on ? D.accent : D.edge}`,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      transition: 'border-color .25s',
                    }}
                  >
                    <span style={{ fontFamily: MONO_STACK, fontSize: 12.5, color: on ? D.accent : D.muted, paddingTop: 2, transition: 'color .25s' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <span style={{ display: 'block', fontSize: 16.5, fontWeight: 600, color: on ? D.head : D.body, transition: 'color .25s' }}>{s.title}</span>
                      <span
                        style={{
                          display: 'grid',
                          gridTemplateRows: on ? '1fr' : '0fr',
                          transition: 'grid-template-rows .3s ease',
                        }}
                      >
                        <span style={{ overflow: 'hidden', fontSize: 14.5, lineHeight: 1.55, color: D.body }}>
                          <span style={{ display: 'block', paddingTop: 4 }}>{s.body}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div
          ref={frameRef}
          style={{
            position: 'relative',
            aspectRatio: '16 / 10',
            borderRadius: 8,
            overflow: 'hidden',
            border: `1px solid ${D.edge}`,
            background: D.raised,
          }}
        >
          <video
            ref={videoRef}
            src={near ? film.src : undefined}
            poster={film.poster}
            muted
            loop
            playsInline
            autoPlay={!reduced}
            controls={reduced}
            preload="none"
            onTimeUpdate={(e) => setActive(chapterAt(e.currentTarget.currentTime))}
            aria-label={t('filmLabel')}
            data-testid="process-film"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
      </div>
    </section>
  );
}
