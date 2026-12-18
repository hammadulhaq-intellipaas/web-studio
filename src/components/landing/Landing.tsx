'use client';

import Image from 'next/image';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { normalizeSiteUrl, siteDomain, type ShowcaseItem } from '@/lib/showcase/shared';
import type { Catalog, Locale } from '@/lib/types';
import { lt, pickLocale } from '@/lib/types';
import { LEISURE } from '@/lib/questions';
import { useFunnel } from '@/stores/funnel';
import { SANS_STACK } from '@/components/funnel/tokens';
import { LanguageToggle } from '@/components/funnel/Header';
import { HeroReel } from './HeroReel';
import { LEISURE_DEMO, OWN_SITES } from './media';
import { ProcessFilm } from './ProcessFilm';
import { Arrow, PullQuote } from './Testimonial';
import { container, D, eyebrow, h2, primaryButton, secondaryButton } from './theme';

/**
 * The public homepage: dark, in the look of intellipaas.io. It sells with what is real: the
 * websites we built and their owners' words (from /admin/showcase), the packages from the catalog
 * (without prices: the configurator works those out), and the steps a project actually goes
 * through, with one dedicated project manager. Every "start" button opens the configurator,
 * which then runs on the light pages.
 *
 * Order (13 Dec 2026, Matt's call; leisure added 16 Dec): hero, "which industry are you in",
 * leisure venues, packages, process, IntelliPaaS.
 *
 * The leisure view (/leisure, the link Roller sends to its venues) is the same page with the
 * hero line for venues, the leisure band straight after the hero, and every "start" opening
 * with Leisure & attractions chosen. Both only appear once that industry exists in the catalog.
 *
 * How the showcase entries are placed, in the order the team set on /admin/showcase:
 * - entries WITH a website are projects. The first is featured large; the rest sit below it,
 *   two to a row. Each quote stands next to the site it is about.
 * - entries WITHOUT a website are quotes on their own, next to the process steps.
 * With no published entries the client section is simply left out.
 * On the English page a review with an English version shows that, with a switch back to the
 * client's original German words; the German page always shows the original.
 */
export type LandingView = 'home' | 'leisure';

export function Landing({
  catalog,
  showcase,
  showAdminLink,
  view = 'home',
}: {
  catalog: Catalog;
  showcase: ShowcaseItem[];
  showAdminLink: boolean;
  view?: LandingView;
}) {
  const startSession = useFunnel((s) => s.startSession);
  const pickPersona = useFunnel((s) => s.pickPersona);

  const start = (personaId?: string) => {
    startSession();
    if (personaId) pickPersona(catalog, personaId);
    window.scrollTo({ top: 0 });
  };

  const hasLeisure = catalog.personas.some((p) => p.id === LEISURE);
  const leisureView = view === 'leisure' && hasLeisure;
  // On the leisure view every start skips the industry choice.
  const startHere = () => start(leisureView ? LEISURE : undefined);

  const clientSites = showcase.filter((i) => normalizeSiteUrl(i.site_url));
  const shown = new Set(clientSites.map((i) => siteDomain(normalizeSiteUrl(i.site_url)!)));
  const projects = [...clientSites, ...OWN_SITES.filter((i) => !shown.has(siteDomain(normalizeSiteUrl(i.site_url)!)))];
  // Venues see only reviews with a business behind them (brief, 15 Dec 2026).
  const quotesOnly = showcase.filter((i) => !normalizeSiteUrl(i.site_url) && (!leisureView || i.business_name.trim()));
  const band = hasLeisure && <LeisureBand onStart={() => start(LEISURE)} />;

  return (
    <div data-landing data-view={leisureView ? 'leisure' : 'home'} style={{ background: D.bg, color: D.text, minHeight: '100vh', fontFamily: SANS_STACK, WebkitFontSmoothing: 'antialiased' }}>
      <Nav onStart={startHere} />
      <main>
        <Hero onStart={startHere} projects={projects} leisure={leisureView} />
        {leisureView && band}
        <Start catalog={catalog} onPick={start} />
        {!leisureView && band}
        <Packages catalog={catalog} onStart={startHere} />
        <ProcessFilm />
        {quotesOnly.length > 0 && <Quotes quotes={quotesOnly} />}
        <Company catalog={catalog} />
      </main>
      <LegalLine showAdminLink={showAdminLink} />
    </div>
  );
}

/* ------------------------------------------------------------------ navigation */

/**
 * Scrolls to a section without putting "#pakete" into the address bar, so the link a visitor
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
function Nav({ onStart }: { onStart: () => void }) {
  const t = useTranslations('landing.nav');
  const tc = useTranslations('common');
  const links = [
    ['pakete', t('prices')],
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

/**
 * Text on the left, our clients on the right (15 Dec 2026): a visitor should read what
 * clients say before anything else. Without published projects the text stands alone.
 */
function Hero({ onStart, projects, leisure }: { onStart: () => void; projects: ShowcaseItem[]; leisure: boolean }) {
  const t = useTranslations('landing.hero');
  const tq = useTranslations('quote');
  const notice = useFunnel((s) => s.notice);
  const reel = projects.length > 0;

  return (
    <section id="top" style={{ ...container, padding: 'clamp(28px, 4vw, 48px) 24px clamp(48px, 5vw, 64px)' }}>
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
      <div
        className={reel ? 'ld-split' : undefined}
        style={{
          display: 'grid',
          gridTemplateColumns: reel ? 'minmax(0, 0.95fr) minmax(0, 1.05fr)' : 'minmax(0, 1fr)',
          gap: 'clamp(36px, 5vw, 72px)',
          alignItems: reel ? 'start' : 'center',
          textAlign: reel ? 'left' : 'center',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: reel ? 'clamp(32px, 4vw, 52px)' : 'clamp(34px, 5vw, 60px)',
              fontWeight: 650,
              letterSpacing: '-0.035em',
              lineHeight: 1.06,
              margin: reel ? 0 : '0 auto',
              maxWidth: 1000,
              textWrap: 'balance',
            }}
          >
            <span style={{ display: 'block', color: D.head }}>{t('titleA')}</span>
            <span style={{ display: 'block', color: D.accent }}>{t('titleB')}</span>
          </h1>
          <p style={{ fontSize: 'clamp(16px, 1.5vw, 18.5px)', lineHeight: 1.6, color: D.body, margin: reel ? '24px 0 0' : '26px auto 0', maxWidth: 560, textWrap: 'pretty' }}>
            {t(leisure ? 'subLeisure' : 'sub')}
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: reel ? 'flex-start' : 'center', flexWrap: 'wrap', marginTop: 34 }}>
            <button onClick={onStart} className="ld-primary" style={primaryButton} data-testid="landing-start">
              {t('cta')}
            </button>
            <a href="#ablauf" onClick={(e) => jumpTo(e, 'ablauf')} className="ld-secondary" style={secondaryButton}>
              {t('secondary')}
            </a>
          </div>
        </div>
        {reel && <HeroReel items={projects} />}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ leisure venues */

/** The intellipaas.io hero colours, cyan to lilac: they mark the one partner section. */
const PARTNER_GRADIENT = 'linear-gradient(90deg, #8FE3F2 0%, #B8C3FF 50%, #D9BBFF 100%)';

/**
 * For leisure venues on ROLLER (brief of 15 Dec 2026): what the site does for them, in plain
 * words, as a list next to the heading like the packages, not a row of cards. Payments always
 * run through ROLLER, so nothing here may suggest we take them. No ROLLER logo until ROLLER
 * has approved how we show their name. The brand is written in capitals everywhere (18 Dec).
 *
 * It sits on its own lifted panel with the intellipaas.io colours, so it stands out from the
 * plain sections around it (18 Dec 2026). The park map example shows once its recording is
 * in media.ts; it comes from a real venue whose name must never show.
 */
function LeisureBand({ onStart }: { onStart: () => void }) {
  const t = useTranslations('landing.leisure');
  const items = t.raw('items') as { title: string; body: string }[];

  return (
    <section id="leisure" data-testid="landing-leisure" style={{ ...container, padding: 'clamp(40px, 5vw, 64px) 24px' }}>
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 10,
          border: '1px solid rgba(184, 195, 255, 0.22)',
          background: 'radial-gradient(90% 70% at 100% 0%, rgba(143, 227, 242, 0.07), transparent 60%), #15112A',
        }}
      >
        <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: PARTNER_GRADIENT }} />
        <div className="ld-split" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.4fr)', gap: 'clamp(32px, 5vw, 72px)', padding: 'clamp(28px, 4.5vw, 56px)' }}>
          <div>
            <p style={{ ...eyebrow, color: D.accent }}>{t('eyebrow')}</p>
            <h2 style={h2}>
              {t.rich('title', {
                hl: (chunks) => (
                  <span style={{ background: PARTNER_GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>{chunks}</span>
                ),
              })}
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: D.body, margin: '22px 0 0' }}>{t('intro')}</p>
            <button onClick={onStart} className="ld-primary" style={{ ...primaryButton, marginTop: 30 }} data-testid="landing-leisure-start">
              {t('cta')}
            </button>
          </div>
          <div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${D.edge}` }}>
              {items.map((item) => (
                <li key={item.title} style={{ padding: '20px 0', borderBottom: `1px solid ${D.edge}` }}>
                  <div style={{ fontSize: 18.5, fontWeight: 650, color: D.head }}>{item.title}</div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.55, color: D.body, marginTop: 6 }}>{item.body}</div>
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: D.body, margin: '22px 0 0' }}>{t('growth')}</p>
          </div>
        </div>
        {LEISURE_DEMO && (
          <figure data-testid="landing-leisure-demo" style={{ margin: 0, padding: '0 clamp(28px, 4.5vw, 56px) clamp(28px, 4.5vw, 56px)' }}>
            <div style={{ position: 'relative', aspectRatio: '16 / 10', borderRadius: 8, overflow: 'hidden', border: `1px solid ${D.edge}`, background: D.raised }}>
              <video
                src={LEISURE_DEMO.src}
                poster={LEISURE_DEMO.poster}
                muted
                playsInline
                autoPlay
                loop
                preload="none"
                aria-label={t('demo')}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
            <figcaption style={{ fontSize: 13.5, color: D.muted, marginTop: 12 }}>{t('demo')}</figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ prices */

/**
 * The packages and what each includes, without prices: the price depends on the extras a
 * client picks, so the configurator works it out (decided 13 Dec 2026).
 */
function Packages({ catalog, onStart }: { catalog: Catalog; onStart: () => void }) {
  const t = useTranslations('landing.prices');
  const locale = useLocale() as Locale;
  const bundles = catalog.bundles.filter((b) => b.active).sort((a, b) => a.sort - b.sort);
  if (!bundles.length) return null;

  return (
    <section id="pakete" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div className="ld-split" style={{ ...container, display: 'grid', gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.4fr)', gap: 'clamp(32px, 5vw, 72px)', padding: 'clamp(48px, 6vw, 80px) 24px' }}>
        <div>
          <p style={eyebrow}>{t('eyebrow')}</p>
          <h2 style={h2}>{t('title')}</h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: D.body, margin: '22px 0 0' }}>{t('note')}</p>
          <button onClick={onStart} className="ld-primary" style={{ ...primaryButton, marginTop: 30 }}>
            {t('cta')}
          </button>
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${D.edge}` }}>
          {bundles.map((b) => (
            <li key={b.id} style={{ padding: '22px 0', borderBottom: `1px solid ${D.edge}` }}>
              <div style={{ fontSize: 19, fontWeight: 650, color: D.head }}>{b.name}</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.55, color: D.body, marginTop: 6 }}>
                {b.chips
                  .slice(0, 4)
                  .map((c) => lt(c, locale))
                  .join(' · ')}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ reviews without a website */

/** Clients we have no website to show for (yet): their words, under the process film. */
function Quotes({ quotes }: { quotes: ShowcaseItem[] }) {
  return (
    <section data-testid="landing-quotes" style={{ ...container, padding: 'clamp(16px, 3vw, 32px) 24px clamp(48px, 6vw, 80px)' }}>
      <div style={{ display: 'grid', gap: 'clamp(40px, 5vw, 64px)' }}>
        {quotes.map((q) => (
          <PullQuote key={q.id} item={q} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ IntelliPaaS */

function Company({ catalog }: { catalog: Catalog }) {
  const t = useTranslations('landing.company');
  const locale = useLocale() as Locale;
  return (
    <section id="intellipaas" style={{ ...container, padding: '0 24px clamp(40px, 5vw, 64px)' }}>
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
  const tp = useTranslations('persona');
  const locale = useLocale() as Locale;
  if (!catalog.personas.length) return null;
  return (
    <section id="start" style={{ borderTop: `1px solid ${D.edge}` }}>
      <div style={{ ...container, textAlign: 'center', padding: 'clamp(48px, 6vw, 80px) 24px' }}>
        <h2 style={{ ...h2, margin: '0 auto', maxWidth: 680 }}>{t('title')}</h2>
        <p style={{ fontSize: 16.5, color: D.body, margin: '16px auto 0', maxWidth: 520 }}>{t('sub')}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 34, maxWidth: 860, marginInline: 'auto' }}>
          {catalog.personas.map((p) => (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              className="ld-secondary"
              data-testid={`landing-persona-${p.id}`}
              title={p.id === LEISURE ? tp('hints.leisure') : undefined}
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

/* ------------------------------------------------------------------ legal line */

// No footer by choice (10 Dec): only the legally required links stay, so the
// Impressum and privacy policy are one click from the homepage.
function LegalLine({ showAdminLink }: { showAdminLink: boolean }) {
  const tc = useTranslations('common');
  const link = { color: D.muted, textDecoration: 'none' } as const;

  return (
    <div style={{ ...container, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 20, padding: '20px 24px 28px', fontSize: 13 }}>
      <Link href="/impressum" className="ld-link" style={link}>{tc('impressum')}</Link>
      <Link href="/datenschutz" className="ld-link" style={link}>{tc('datenschutz')}</Link>
      {showAdminLink && (
        <NextLink href="/admin" className="ld-link" style={link} data-testid="footer-admin-link">
          {tc('adminLink')}
        </NextLink>
      )}
    </div>
  );
}

