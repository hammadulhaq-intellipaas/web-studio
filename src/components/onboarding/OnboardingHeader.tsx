'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LanguageToggle } from '@/components/funnel/Header';
import { BORDER, INK, MUTED } from '@/components/funnel/ui';

/**
 * Same chrome as the configurator header (logo, Web Studio badge, DE/EN) with an optional
 * progress bar and a "save and come back later" control supplied by the shell. The legal
 * pages use it too, with the logo leading back to the homepage.
 */
export function OnboardingHeader({
  homeHref = '/onboardingform',
  progress,
  stepLabel,
  onLocaleChange,
  actions,
}: {
  /** Where the logo leads. */
  homeHref?: string;
  /** 0–100, or undefined for pages without a progress bar. */
  progress?: number;
  stepLabel?: string;
  onLocaleChange?: (locale: 'de' | 'en') => void;
  actions?: React.ReactNode;
}) {
  const t = useTranslations('common');

  return (
    <header
      style={{
        background: '#ffffff',
        borderBottom: `1px solid ${BORDER}`,
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        className="site-header-row"
        style={{
          maxWidth: 1140,
          margin: '0 auto',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <Link
          href={homeHref}
          title={t('logoAlt')}
          className="hov-fade site-brand-link"
          style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', minWidth: 0 }}
        >
          <Image
            src="/intellipaas-logo.png"
            alt={t('logoAlt')}
            width={44}
            height={44}
            className="site-logo"
            style={{ height: 44, width: 44, objectFit: 'cover', objectPosition: 'center 38%' }}
          />
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
            {/* The same wordmark as the site header and the landing page: no badge. */}
            <span className="site-brand" style={{ fontWeight: 650, fontSize: 16.5, letterSpacing: '-0.01em', color: INK, whiteSpace: 'nowrap' }}>
              IntelliPaaS <span className="site-badge" style={{ color: MUTED, fontWeight: 500 }}>{t('webStudio')}</span>
            </span>
          </span>
        </Link>
        <div className="site-header-right" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {progress !== undefined && (
            <>
              {stepLabel && (
                <span
                  data-testid="onb-step-label"
                  className="onb-desktop-only onb-step-label"
                  style={{ fontSize: 12.5, fontWeight: 600, color: MUTED, whiteSpace: 'nowrap' }}
                >
                  {stepLabel}
                </span>
              )}
              <div
                aria-hidden
                className="site-progress"
                style={{ width: 140, height: 6, borderRadius: 999, background: BORDER, overflow: 'hidden' }}
              >
                <div
                  data-testid="onb-progress"
                  style={{
                    height: '100%',
                    borderRadius: 999,
                    background: '#6D28D9',
                    width: `${Math.max(0, Math.min(100, progress))}%`,
                    transition: 'width .45s cubic-bezier(.4,0,.2,1)',
                  }}
                />
              </div>
            </>
          )}
          {actions}
          <LanguageToggle onChange={onLocaleChange} />
        </div>
      </div>
    </header>
  );
}
