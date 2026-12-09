'use client';

import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useFunnel, type FunnelStep } from '@/stores/funnel';
import { LanguagePills } from '../LanguagePills';
import { BORDER, INK, MUTED } from './ui';

const STEP_NUMS: Partial<Record<FunnelStep, number>> = {
  persona: 1,
  questions: 2,
  config: 3,
  lead: 4,
};

const TOTAL_STEPS = 4;

/**
 * DE / EN switch. Shared with the onboarding form, which passes `onChange` so the chosen
 * locale is also written onto its record.
 */
export function LanguageToggle({ onChange, dark = false }: { onChange?: (locale: 'de' | 'en') => void; dark?: boolean } = {}) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <LanguagePills
      dark={dark}
      value={locale === 'en' ? 'en' : 'de'}
      onChange={(target) => {
        onChange?.(target);
        // Keep the query string: `?c=<id>` is the customer's link to this configuration,
        // and dropping it would restart the funnel on the next mount.
        const query = Object.fromEntries(new URLSearchParams(window.location.search).entries());
        router.replace({ pathname, query }, { locale: target });
      }}
    />
  );
}

export function Header() {
  const t = useTranslations('common');
  const step = useFunnel((s) => s.step);
  const go = useFunnel((s) => s.go);
  const stepNum = STEP_NUMS[step];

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
        <button
          onClick={() => go('intro')}
          title={t('logoAlt')}
          style={{
            fontFamily: 'inherit',
            cursor: 'pointer',
            background: 'none',
            border: 'none',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            minWidth: 0,
          }}
          className="hov-fade site-brand-link"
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
            {/* The same wordmark as the dark landing page: no badge, the studio name in grey. */}
            <span className="site-brand" style={{ fontWeight: 650, fontSize: 16.5, letterSpacing: '-0.01em', color: INK, whiteSpace: 'nowrap' }}>
              IntelliPaaS <span className="site-badge" style={{ color: MUTED, fontWeight: 500 }}>{t('webStudio')}</span>
            </span>
          </span>
        </button>
        <div className="site-header-right" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {stepNum ? (
            <>
              <span
                className="site-step-full"
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: MUTED,
                  whiteSpace: 'nowrap',
                }}
              >
                {t('stepOf', { num: stepNum, total: TOTAL_STEPS })}
              </span>
              {/* Phones: "3/4" instead of "Step 3 of 4", so the bar never outgrows the screen. */}
              <span className="site-step-short" style={{ display: 'none', fontSize: 12, fontWeight: 700, color: MUTED, whiteSpace: 'nowrap' }}>
                {stepNum}/{TOTAL_STEPS}
              </span>
              <div
                className="site-progress"
                style={{
                  width: 140,
                  height: 6,
                  borderRadius: 999,
                  background: BORDER,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    borderRadius: 999,
                    background: '#6D28D9',
                    width: `${(stepNum / TOTAL_STEPS) * 100}%`,
                    transition: 'width .45s cubic-bezier(.4,0,.2,1)',
                  }}
                />
              </div>
            </>
          ) : null}
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
