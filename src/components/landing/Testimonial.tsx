'use client';

import { useState } from 'react';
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
 * A client's review with their name. On the English page, a review that has an English
 * version shows it, with a small switch to read the original German (and back). The German
 * page always shows the original, and so does the English page when there is no translation.
 */
export function Words({ item, size }: { item: ShowcaseItem; size: 'lg' | 'md' }) {
  const t = useTranslations('landing.work');
  const locale = useLocale() as Locale;
  const translated = locale === 'en' && item.quote_en.trim() !== '';
  const [original, setOriginal] = useState(false);
  const english = translated && !original;
  const [open, close] = MARKS[english ? 'en' : 'de'];
  const title = english && item.owner_title_en.trim() ? item.owner_title_en : item.owner_title;

  return (
    <>
      <blockquote
        lang={english ? 'en' : 'de'}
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
        {stripMarks(english ? item.quote_en : item.quote)}
        {close}
      </blockquote>
      {translated && (
        <button
          type="button"
          onClick={() => setOriginal((v) => !v)}
          aria-pressed={original}
          className="ld-toggle"
          data-testid="landing-review-toggle"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 12,
            padding: 0,
            background: 'none',
            border: 0,
            fontFamily: 'inherit',
            fontSize: 13.5,
            fontWeight: 500,
            color: D.muted,
            cursor: 'pointer',
          }}
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2 5h9M8 2l3 3-3 3M14 11H5M8 8l-3 3 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {original ? t('showTranslation') : t('showOriginal')}
        </button>
      )}
      <Person item={item} title={title} />
    </>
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
