'use client';

import { useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { normalizeSiteUrl, publicImageUrl, siteDomain, type ShowcaseItem } from '@/lib/showcase/shared';
import type { Locale } from '@/lib/types';
import { D } from './theme';

/** A small up-right arrow, drawn: the ↗ character turns into a coloured emoji on Windows. */
export function Arrow({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px', marginLeft: 3 }}>
      <path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const MARKS: Record<Locale, [string, string]> = { de: ['„', '“'], en: ['“', '”'] };
const stripMarks = (text: string) => text.replace(/^["'„“”‚‘’»«]+|["'„“”‚‘’»«]+$/g, '').trim();

/**
 * Which text of a review to show. On the English page, a review that has an English version
 * shows it, with a small switch to read the original German (and back). The German page always
 * shows the original, and so does the English page when there is no translation.
 */
function useReview(item: ShowcaseItem) {
  const locale = useLocale() as Locale;
  const translated = locale === 'en' && item.quote_en.trim() !== '';
  const [original, setOriginal] = useState(false);
  const english = translated && !original;
  return {
    translated,
    original,
    toggle: () => setOriginal((v) => !v),
    lang: english ? 'en' : 'de',
    text: stripMarks(english ? item.quote_en : item.quote),
    title: english && item.owner_title_en.trim() ? item.owner_title_en : item.owner_title,
  } as const;
}

function Toggle({ original, onClick, style }: { original: boolean; onClick: () => void; style?: CSSProperties }) {
  const t = useTranslations('landing.work');
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={original}
      className="ld-toggle"
      data-testid="landing-review-toggle"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: 0,
        background: 'none',
        border: 0,
        fontFamily: 'inherit',
        fontSize: 13.5,
        fontWeight: 500,
        color: D.muted,
        cursor: 'pointer',
        ...style,
      }}
    >
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M2 5h9M8 2l3 3-3 3M14 11H5M8 8l-3 3 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {original ? t('showTranslation') : t('showOriginal')}
    </button>
  );
}

/** A client's review with their name, as it sits next to their website in the reel. */
export function Words({ item, size }: { item: ShowcaseItem; size: 'lg' | 'md' }) {
  const r = useReview(item);
  const [open, close] = MARKS[r.lang];

  return (
    <>
      <blockquote
        lang={r.lang}
        style={{
          margin: 0,
          fontSize: size === 'lg' ? 'clamp(19px, 1.9vw, 23px)' : 17,
          lineHeight: 1.55,
          fontWeight: 450,
          letterSpacing: '-0.005em',
          color: D.text,
          textWrap: 'pretty',
        }}
      >
        {open}
        {r.text}
        {close}
      </blockquote>
      {r.translated && <Toggle original={r.original} onClick={r.toggle} style={{ marginTop: 12 }} />}
      <Person item={item} title={r.title} />
    </>
  );
}

/** A large drawn opening quote mark: the typed one is too thin at this size. */
function QuoteMark() {
  return (
    <svg width="44" height="34" viewBox="0 0 48 36" aria-hidden="true" style={{ display: 'block', color: D.accent }}>
      <path fill="currentColor" d="M0 36V22C0 10.5 6 3 18 0l2.5 4.5C14 7.5 11 12 10.5 17H20v19H0Zm28 0V22C28 10.5 34 3 46 0l2.5 4.5C42 7.5 39 12 38.5 17H48v19H28Z" />
    </svg>
  );
}

/**
 * A review with no website behind it, set as a pull quote: the words large, the name on a
 * line under them. No box around it, so it reads as a voice and not as another card.
 */
export function PullQuote({ item }: { item: ShowcaseItem }) {
  const r = useReview(item);
  const role = [r.title.trim(), item.business_name.trim()].filter(Boolean).join(', ');

  return (
    <figure
      className="ld-pull"
      style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto minmax(0, 1fr)', gap: 'clamp(18px, 3vw, 40px)', alignItems: 'start' }}
    >
      <QuoteMark />
      <div>
        <blockquote
          lang={r.lang}
          style={{
            margin: 0,
            maxWidth: '30em',
            fontSize: 'clamp(22px, 2.5vw, 32px)',
            lineHeight: 1.36,
            fontWeight: 500,
            letterSpacing: '-0.018em',
            color: D.head,
            textWrap: 'pretty',
          }}
        >
          {r.text}
        </blockquote>
        <figcaption style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px 28px', marginTop: 'clamp(24px, 3vw, 36px)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {item.photo_path ? (
              <span style={{ position: 'relative', flex: 'none', width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', background: D.overlay }}>
                <Image src={publicImageUrl(item.photo_path)} alt={item.owner_name} fill sizes="44px" style={{ objectFit: 'cover' }} />
              </span>
            ) : (
              <span aria-hidden="true" style={{ flex: 'none', width: 28, height: 2, background: D.accent }} />
            )}
            <span>
              <span style={{ fontSize: 16, fontWeight: 600, color: D.head }}>{item.owner_name}</span>
              {role && <span style={{ fontSize: 15, color: D.body }}>{`, ${role}`}</span>}
            </span>
          </span>
          {r.translated && <Toggle original={r.original} onClick={r.toggle} />}
        </figcaption>
      </div>
    </figure>
  );
}

/** Name, title and business. The photo shows only when there is one: never initials in its place. */
function Person({ item, title }: { item: ShowcaseItem; title: string }) {
  const role = [title.trim(), item.business_name.trim()].filter(Boolean).join(', ');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18 }}>
      {item.photo_path && (
        <span style={{ position: 'relative', flex: 'none', width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', background: D.overlay }}>
          <Image src={publicImageUrl(item.photo_path)} alt={item.owner_name} fill sizes="44px" style={{ objectFit: 'cover' }} />
        </span>
      )}
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: D.head }}>{item.owner_name}</span>
        {role && <span style={{ display: 'block', fontSize: 14, lineHeight: 1.45, color: D.body }}>{role}</span>}
      </span>
    </div>
  );
}

export function Visit({ item, tabIndex }: { item: ShowcaseItem; tabIndex?: number }) {
  const t = useTranslations('landing.work');
  const url = normalizeSiteUrl(item.site_url);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={tabIndex}
      className="ld-arrow-link"
      style={{ fontSize: 14.5, fontWeight: 600, color: D.link, textDecoration: 'none', whiteSpace: 'nowrap' }}
    >
      {t('visit', { domain: siteDomain(url) })} <Arrow />
    </a>
  );
}
