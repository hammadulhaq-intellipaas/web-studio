'use client';

import { useEffect, useRef, useState } from 'react';
import type { SiteRecording } from './media';
import { D } from './theme';

/**
 * The park map example under the leisure section: a recording of an interactive map, a
 * plan-your-visit page and a ticket checkout (19 Dec 2026). It sits far down the page, so the
 * recording only loads once the visitor scrolls near it (phones get the smaller copy) and only
 * plays while it is on screen. With "reduce motion" set it does not play by itself and has
 * its own controls.
 */
export function LeisureDemo({ demo, label }: { demo: SiteRecording; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduced(still);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSrc((s) => s ?? (window.matchMedia('(max-width: 700px)').matches ? demo.small : demo.src));
          if (!still && v.currentSrc) void v.play().catch(() => undefined);
        } else {
          v.pause();
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [demo]);

  return (
    <figure data-testid="landing-leisure-demo" style={{ margin: 0, padding: '0 clamp(28px, 4.5vw, 56px) clamp(28px, 4.5vw, 56px)' }}>
      <div style={{ position: 'relative', aspectRatio: '16 / 10', borderRadius: 8, overflow: 'hidden', border: `1px solid ${D.edge}`, background: D.raised }}>
        <video
          ref={ref}
          src={src ?? undefined}
          poster={demo.poster}
          muted
          playsInline
          loop
          autoPlay={!reduced}
          controls={reduced}
          preload="none"
          aria-label={label}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
      <figcaption style={{ fontSize: 13.5, color: D.muted, marginTop: 12 }}>{label}</figcaption>
    </figure>
  );
}
