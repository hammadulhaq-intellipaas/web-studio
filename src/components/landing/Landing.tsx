'use client';

import Image from 'next/image';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { fmt } from '@/lib/format';
import { normalizeSiteUrl, publicImageUrl, siteDomain, type ShowcaseItem } from '@/lib/showcase/shared';
import type { Catalog, Locale } from '@/lib/types';
import { lt, pickLocale } from '@/lib/types';
import { useFunnel } from '@/stores/funnel';
import { MONO_STACK, SANS_STACK } from '@/components/funnel/tokens';
import { LanguageToggle } from '@/components/funnel/Header';
import { container, D, eyebrow, h2, primaryButton, secondaryButton } from './theme';

/**
 * The public homepage: dark, in the look of intellipaas.io. It sells with what is real: the
 * websites we built and their owners' words (from /admin/showcase), the package prices from the
 * catalog, and the steps a project actually goes through. Every "start" button opens the
 * configurator, which then runs on the light pages.
 *
 * How the showcase entries are placed, in the order the team set on /admin/showcase:
 * - entries WITH a website are projects. The first is featured large; the rest sit below it,
 *   two to a row. Each quote stands next to the site it is about.
 * - entries WITHOUT a website are quotes on their own, next to the process steps.
 * With no published entries the client section is simply left out.
 */
export function Landing({ catalog, showcase, showAdminLink }: { catalog: Catalog; showcase: ShowcaseItem[]; showAdminLink: boolean }) {
  const startSession = useFunnel((s) => s.startSession);
  const pickPersona = useFunnel((s) => s.pickPersona);

  const start = (personaId?: string) => {
    startSession();
    if (personaId) pickPersona(catalog, personaId);
    window.scrollTo({ top: 0 });
  };

  const projects = showcase.filter((i) => normalizeSiteUrl(i.site_url) && i.screenshot_path);
  const quotesOnly = showcase.filter((i) => !normalizeSiteUrl(i.site_url));

  return (
    <div data-landing style={{ background: D.bg, color: D.text, minHeight: '100vh', fontFamily: SANS_STACK, WebkitFontSmoothing: 'antialiased' }}>
      <Nav onStart={() => start()} hasWork={projects.length > 0} />
      <main>
        <Hero onStart={() => start()} projects={projects} />
        {projects.length > 0 && <Work projects={projects} />}
        <Prices catalog={catalog} onStart={() => start()} />
        <Process quotes={quotesOnly} />
        <Company catalog={catalog} />
        <Start catalog={catalog} onPick={start} />
      </main>
      <Footer catalog={catalog} showAdminLink={showAdminLink} />
    </div>
  );
}

/** A small up-right arrow, drawn: the ↗ character turns into a coloured emoji on Windows. */
function Arrow({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px', marginLeft: 3 }}>
      <path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ navigation */

/**
 * Scrolls to a section without putting "#preise" into the address bar, so the link a visitor
 * copies stays clean. The href stays on the link for screen readers and "open in new tab".
 */
function jumpTo(event: React.MouseEvent, id: string) {
  event.preventDefault();
  if (id === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * A slim floating pill, after serval.com: logo left, small links in the middle, the language
 * switch and one small button on the right. Translucent with a blur, a faint hairline edge.
 */
function Nav({ onStart, hasWork }: { onStart: () => void; hasWork: boolean }) {
  const t = useTranslations('landing.nav');
  const tc = useTranslations('common');
  const links = [
    ...(hasWork ? [['projekte', t('work')]] : []),
    ['preise', t('prices')],
    ['ablauf', t('process')],
    ['intellipaas', t('company')],
  ];

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 50, padding: '16px 16px 0' }}>
      <div
        className="ld-nav"
        style={{
          maxWidth: 1100,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '6px 6px 6px 16px',
          borderRadius: 999,
          background: 'rgba(20, 16, 32, 0.72)',
          backdropFilter: 'blur(30px) saturate(0.85)',
          WebkitBackdropFilter: 'blur(30px) saturate(0.85)',
          boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.12), 0 4px 20px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ flex: '1 1 0', minWidth: 0 }}>
          <a
            href="#top"
            onClick={(e) => jumpTo(e, 'top')}
            title={tc('logoAlt')}
            className="ld-logo"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 9, textDecoration: 'none', color: D.head }}
          >
            <Image
              src="/intellipaas-logo.png"
              alt=""
              width={28}
              height={28}
              style={{ width: 28, height: 28, objectFit: 'cover', objectPosition: 'center 38%', borderRadius: 999 }}
            />
            <span style={{ fontWeight: 650, fontSize: 15, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              IntelliPaaS <span style={{ color: D.muted, fontWeight: 500 }}>Web Studio</span>
            </span>
          </a>
        </div>
        <nav className="ld-nav-links" style={{ display: 'flex', gap: 30 }}>
          {links.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => jumpTo(e, id)}
              className="ld-link"
              style={{ color: D.body, fontSize: 14, fontWeight: 450, textDecoration: 'none', whiteSpace: 'nowrap' }}
            >
              {label}
            </a>
          ))}
        </nav>
        <div style={{ flex: '1 1 0', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
          <LanguageToggle dark />
          <button
            onClick={onStart}
            className="ld-primary ld-nav-cta"
            style={{ ...primaryButton, borderRadius: 999, padding: '8px 16px', fontSize: 14 }}
          >
            {t('cta')}
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero({ onStart, projects }: { onStart: () => void; projects: ShowcaseItem[] }) {
  const t = useTranslations('landing.hero');
  const tq = useTranslations('quote');
  const notice = useFunnel((s) => s.notice);

  return (
    <section id="top" style={{ ...container, textAlign: 'center', padding: 'clamp(28px, 3.5vw, 44px) 24px clamp(64px, 8vw, 96px)' }}>
      {notice === 'link_dead' && (
        <div
          data-testid="notice-link-dead"
          role="status"
          style={{
            display: 'inline-block',
            border: '1px solid #5A3F1E',
            background: '#3A2A14',
            color: '#F4C77A',
            borderRadius: 6,
            padding: '10px 16px',
            fontSize: 14,
            fontWeight: 500,
            marginBottom: 28,
          }}
        >
          {tq('linkDead')}
        </div>
      )}
      <h1
        style={{
          fontSize: 'clamp(34px, 5vw, 60px)',
          fontWeight: 650,
          letterSpacing: '-0.035em',
          lineHeight: 1.05,
          margin: '0 auto',
          maxWidth: 1000,
          textWrap: 'balance',
        }}
      >
        <span style={{ display: 'block', color: D.head }}>{t('titleA')}</span>
        <span style={{ display: 'block', color: D.accent }}>{t('titleB')}</span>
      </h1>
      <p style={{ fontSize: 'clamp(16.5px, 1.6vw, 19px)', lineHeight: 1.6, color: D.body, margin: '26px auto 0', maxWidth: 640, textWrap: 'pretty' }}>
        {t('sub')}
      </p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 36 }}>
        <button onClick={onStart} className="ld-primary" style={primaryButton} data-testid="landing-start">
          {t('cta')}
        </button>
        {projects.length > 0 && (
          <a href="#projekte" onClick={(e) => jumpTo(e, 'projekte')} className="ld-secondary" style={secondaryButton}>
            {t('secondary')}
          </a>
        )}
      </div>
      {/* The proof in one plain line: the live sites we built, each a real link. */}
      {projects.length > 0 && (
        <p style={{ fontFamily: MONO_STACK, fontSize: 13, color: D.muted, margin: '40px 0 0', lineHeight: 1.9 }}>
          {t('recent')}{' '}
          {projects.map((p, i) => {
            const url = normalizeSiteUrl(p.site_url)!;
            return (
              <span key={p.id}>
                {i > 0 && <span aria-hidden="true"> · </span>}
                <a href={url} target="_blank" rel="noopener noreferrer" className="ld-domain" style={{ color: D.body, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                  {siteDomain(url)}
                </a>
              </span>
            );
          })}
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ work + testimonials */

const MARKS: Record<Locale, [string, string]> = { de: ['„', '“'], en: ['“', '”'] };
const stripMarks = (text: string) => text.replace(/^["'„“”‚‘’»«]+|["'„“”‚‘’»«]+$/g, '').trim();

function Work({ projects }: { projects: ShowcaseItem[] }) {
  const t = useTranslations('landing.work');
  const locale = useLocale() as Locale;
  const [featured, ...rest] = projects;

  return (
    <section id="projekte" style={{ ...container, padding: 'clamp(56px, 8vw, 96px) 24px' }}>
      <p style={eyebrow}>{t('eyebrow')}</p>
      <h2 style={{ ...h2, maxWidth: 640 }}>{t('title')}</h2>

      <article className="ld-featured" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: 'clamp(28px, 4vw, 56px)', alignItems: 'center', marginTop: 48 }}>
        <Shot item={featured} sizes="(max-width: 900px) 100vw, 700px" />
        <div>
          <Quote item={featured} size="lg" />
          <Person item={featured} />
          <Visit item={featured} />
        </div>
      </article>

      {rest.length > 0 && (
        <div className="ld-work-rest" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'clamp(32px, 4vw, 56px)', marginTop: 'clamp(56px, 7vw, 88px)' }}>
          {rest.map((item) => (
            <article key={item.id}>
              <Shot item={item} sizes="(max-width: 900px) 100vw, 560px" />
              <div style={{ marginTop: 26 }}>
                <Quote item={item} size="md" />
                <Person item={item} />
                <Visit item={item} />
              </div>
            </article>
          ))}
        </div>
      )}

      {locale === 'en' && <p style={{ fontSize: 13.5, color: D.muted, margin: '40px 0 0' }}>{t('originalNote')}</p>}
    </section>
  );
}

/** The site's homepage as captured: a plain picture with a hairline edge, no fake browser frame. */
function Shot({ item, sizes }: { item: ShowcaseItem; sizes: string }) {
  const t = useTranslations('landing.work');
  const url = normalizeSiteUrl(item.site_url)!;
  const name = item.business_name || siteDomain(url);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="ld-shot"
      style={{
        position: 'relative',
        display: 'block',
        aspectRatio: '16 / 10',
        borderRadius: 8,
        overflow: 'hidden',
        border: `1px solid ${D.edge}`,
        background: D.raised,
      }}
    >
      <Image
        src={publicImageUrl(item.screenshot_path!)}
        alt={t('shotAlt', { name })}
        fill
        sizes={sizes}
        style={{ objectFit: 'cover', objectPosition: 'top' }}
      />
    </a>
  );
}

function Quote({ item, size }: { item: ShowcaseItem; size: 'lg' | 'md' }) {
  const locale = useLocale() as Locale;
  const [open, close] = MARKS[locale];
  return (
    <blockquote
      lang="de"
      style={{
        margin: 0,
        fontSize: size === 'lg' ? 'clamp(19px, 1.9vw, 23px)' : 17.5,
        lineHeight: 1.5,
        fontWeight: 450,
        letterSpacing: '-0.005em',
        color: D.text,
        textWrap: 'pretty',
      }}
    >
      {open}
      {stripMarks(item.quote)}
      {close}
    </blockquote>
  );
}

/** Name, title and business. The photo shows only when there is one: never initials in its place. */
function Person({ item }: { item: ShowcaseItem }) {
  const role = [item.owner_title.trim(), item.business_name.trim()].filter(Boolean).join(', ');
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 22 }}>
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

function Visit({ item }: { item: ShowcaseItem }) {
  const t = useTranslations('landing.work');
  const url = normalizeSiteUrl(item.site_url);
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="ld-arrow-link"
      style={{ display: 'inline-block', marginTop: 20, fontSize: 14.5, fontWeight: 600, color: D.link, textDecoration: 'none' }}
    >
      {t('visit', { domain: siteDomain(url) })} <Arrow />
    </a>
  );
}

/* ------------------------------------------------------------------ prices */

function Prices({ catalog, onStart }: { catalog: Catalog; onStart: () => void }) {
  const t = useTranslations('landing.prices');
  const locale = useLocale() as Locale;
  const bundles = catalog.bundles.filter((b) => b.active).sort((a, b) => a.sort - b.sort);
  const cheapestCare = catalog.carePlans.length ? Math.min(...catalog.carePlans.map((c) => c.price_monthly)) : null;
  if (!bundles.length) return null;

  return (
    <section id="preise" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div className="ld-split" style={{ ...container, display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.4fr)', gap: 'clamp(32px, 5vw, 72px)', padding: 'clamp(56px, 8vw, 96px) 24px' }}>
        <div>
          <p style={eyebrow}>{t('eyebrow')}</p>
          <h2 style={h2}>{t('title')}</h2>
          {cheapestCare !== null && (
            <p style={{ fontSize: 16, lineHeight: 1.6, color: D.body, margin: '22px 0 0' }}>{t('care', { price: fmt(cheapestCare, locale, catalog) })}</p>
          )}
          <p style={{ fontSize: 13.5, lineHeight: 1.6, color: D.muted, margin: '14px 0 0' }}>{t('vat')}</p>
          <button onClick={onStart} className="ld-primary" style={{ ...primaryButton, marginTop: 30 }}>
            {t('cta')}
          </button>
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${D.edge}` }}>
          {bundles.map((b) => (
            <li
              key={b.id}
              className="ld-price-row"
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) auto',
                gap: '6px 24px',
                padding: '22px 0',
                borderBottom: `1px solid ${D.edge}`,
              }}
            >
              <div>
                <div style={{ fontSize: 19, fontWeight: 650, color: D.head }}>{b.name}</div>
                <div style={{ fontSize: 14, lineHeight: 1.55, color: D.body, marginTop: 6 }}>
                  {b.chips
                    .slice(0, 4)
                    .map((c) => lt(c, locale))
                    .join(' · ')}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontFamily: MONO_STACK, fontSize: 11.5, letterSpacing: '0.1em', textTransform: 'uppercase', color: D.muted }}>{t('from')}</div>
                <div style={{ fontSize: 24, fontWeight: 650, letterSpacing: '-0.02em', color: D.head, marginTop: 2, whiteSpace: 'nowrap' }}>{fmt(b.price, locale, catalog)}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ process */

function Process({ quotes }: { quotes: ShowcaseItem[] }) {
  const t = useTranslations('landing.process');
  const steps = t.raw('steps') as { title: string; body: string }[];

  return (
    <section id="ablauf" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div
        className={quotes.length ? 'ld-split' : undefined}
        style={{
          ...container,
          display: 'grid',
          gridTemplateColumns: quotes.length ? 'minmax(0, 1.3fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
          gap: 'clamp(32px, 5vw, 72px)',
          padding: 'clamp(56px, 8vw, 96px) 24px',
          alignItems: 'start',
        }}
      >
        <div>
          <p style={eyebrow}>{t('eyebrow')}</p>
          <h2 style={h2}>{t('title')}</h2>
          <ol style={{ listStyle: 'none', margin: '36px 0 0', padding: 0, borderTop: `1px solid ${D.edge}`, maxWidth: 720 }}>
            {steps.map((s, i) => (
              <li key={s.title} style={{ display: 'grid', gridTemplateColumns: '44px minmax(0, 1fr)', gap: 12, padding: '20px 0', borderBottom: `1px solid ${D.edge}` }}>
                <span style={{ fontFamily: MONO_STACK, fontSize: 13, color: D.muted, paddingTop: 3 }}>{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span style={{ display: 'block', fontSize: 17.5, fontWeight: 600, color: D.head }}>{s.title}</span>
                  <span style={{ display: 'block', fontSize: 15, lineHeight: 1.6, color: D.body, marginTop: 4 }}>{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        {quotes.length > 0 && (
          <div className="ld-sticky" style={{ display: 'grid', gap: 20 }}>
            {quotes.map((q) => (
              <figure key={q.id} style={{ margin: 0, padding: 'clamp(24px, 3vw, 36px)', background: D.raised, border: `1px solid ${D.edge}`, borderRadius: 8 }}>
                <Quote item={q} size="md" />
                <Person item={q} />
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ IntelliPaaS */

function Company({ catalog }: { catalog: Catalog }) {
  const t = useTranslations('landing.company');
  const locale = useLocale() as Locale;
  return (
    <section id="intellipaas" style={{ ...container, padding: '0 24px clamp(56px, 8vw, 96px)' }}>
      <div
        className="ld-split"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
          gap: 'clamp(32px, 5vw, 64px)',
          padding: 'clamp(28px, 5vw, 56px)',
          background: D.raised,
          border: `1px solid ${D.edge}`,
          borderRadius: 8,
        }}
      >
        <div>
          <p style={eyebrow}>{t('eyebrow')}</p>
          <h2 style={h2}>{t('title')}</h2>
          <p style={{ fontSize: 16.5, lineHeight: 1.65, color: D.body, margin: '20px 0 0', maxWidth: 620 }}>{t('body')}</p>
          <a href="https://intellipaas.io" target="_blank" rel="noopener noreferrer" className="ld-secondary" style={{ ...secondaryButton, marginTop: 28 }}>
            {t('link')} <Arrow />
          </a>
        </div>
        {catalog.trustItems.length > 0 && (
          <div>
            <p style={{ ...eyebrow, marginBottom: 6 }}>{t('factsTitle')}</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {catalog.trustItems.map((item) => (
                <li key={item.de} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 0', borderBottom: `1px solid ${D.edge}`, fontSize: 15.5, color: D.text }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: 'none' }}>
                    <path d="M5 12.5l4.5 4.5L19 7.5" stroke={D.accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {lt(item, locale)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ start by industry */

function Start({ catalog, onPick }: { catalog: Catalog; onPick: (personaId?: string) => void }) {
  const t = useTranslations('landing.start');
  const locale = useLocale() as Locale;
  if (!catalog.personas.length) return null;
  return (
    <section id="start" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div style={{ ...container, textAlign: 'center', padding: 'clamp(64px, 9vw, 112px) 24px' }}>
        <h2 style={{ ...h2, margin: '0 auto', maxWidth: 680 }}>{t('title')}</h2>
        <p style={{ fontSize: 16.5, color: D.body, margin: '16px auto 0', maxWidth: 520 }}>{t('sub')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 34, maxWidth: 860, marginInline: 'auto' }}>
          {catalog.personas.map((p) => (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              className="ld-secondary"
              data-testid={`landing-persona-${p.id}`}
              style={{ ...secondaryButton, padding: '11px 20px', fontSize: 15 }}
            >
              {pickLocale(p as unknown as Record<string, unknown>, 'label', locale)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ footer */

function Footer({ catalog, showAdminLink }: { catalog: Catalog; showAdminLink: boolean }) {
  const t = useTranslations('landing.footer');
  const tn = useTranslations('landing.nav');
  const tc = useTranslations('common');
  const head = { ...eyebrow, fontSize: 11.5, marginBottom: 14 };
  const link = { display: 'block', color: D.body, fontSize: 14.5, textDecoration: 'none', padding: '4px 0' } as const;

  return (
    <footer style={{ borderTop: `1px solid ${D.edge}`, background: '#0E0B18' }}>
      <div className="ld-footer" style={{ ...container, display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', gap: 32, padding: '56px 24px 40px' }}>
        <div>
          <Image
            src="/intellipaas-logo.png"
            alt=""
            width={40}
            height={40}
            style={{ width: 40, height: 40, objectFit: 'cover', objectPosition: 'center 38%', borderRadius: 6 }}
          />
          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: D.body, margin: '14px 0 0', maxWidth: 300 }}>{t('tagline')}</p>
        </div>
        <div>
          <p style={head}>{t('studio')}</p>
          <a href="#projekte" onClick={(e) => jumpTo(e, 'projekte')} className="ld-link" style={link}>{tn('work')}</a>
          <a href="#preise" onClick={(e) => jumpTo(e, 'preise')} className="ld-link" style={link}>{tn('prices')}</a>
          <a href="#ablauf" onClick={(e) => jumpTo(e, 'ablauf')} className="ld-link" style={link}>{tn('process')}</a>
        </div>
        <div>
          <p style={head}>{t('legal')}</p>
          <Link href="/impressum" className="ld-link" style={link}>{tc('impressum')}</Link>
          <Link href="/datenschutz" className="ld-link" style={link}>{tc('datenschutz')}</Link>
        </div>
        <div>
          <p style={head}>{t('company')}</p>
          <a href="https://intellipaas.io" target="_blank" rel="noopener noreferrer" className="ld-link" style={link}>intellipaas.io <Arrow size={11} /></a>
          {catalog.supportEmail && (
            <a href={`mailto:${catalog.supportEmail}`} className="ld-link" style={link}>{catalog.supportEmail}</a>
          )}
        </div>
      </div>
      <div style={{ ...container, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '20px 24px 32px', borderTop: `1px solid ${D.edge}`, fontSize: 13, color: D.muted }}>
        <span>{tc('footerCopyright', { year: new Date().getFullYear() })}</span>
        {showAdminLink && (
          <NextLink href="/admin" className="ld-link" style={{ color: D.muted, textDecoration: 'none' }} data-testid="footer-admin-link">
            {tc('adminLink')}
          </NextLink>
        )}
      </div>
    </footer>
  );
}
