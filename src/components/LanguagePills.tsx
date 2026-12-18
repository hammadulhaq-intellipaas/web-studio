import { BORDER, INK, MUTED } from './funnel/tokens';

/**
 * The DE / EN switch as the site shows it: two pills, the active one dark. Only the look; the
 * caller decides what a switch does (the site changes its route, the review page its texts).
 * `dark` is the version for the dark landing page: the active pill turns pale instead of dark.
 */
export function LanguagePills({
  value,
  onChange,
  dark = false,
}: {
  value: 'de' | 'en';
  onChange: (locale: 'de' | 'en') => void;
  dark?: boolean;
}) {
  const pill = (target: 'de' | 'en') => {
    const active = value === target;
    return (
      <button
        key={target}
        type="button"
        onClick={() => onChange(target)}
        // The name starts with the visible "DE" / "EN", so voice control users can say what they see.
        aria-label={target === 'de' ? 'DE, Deutsch' : 'EN, English'}
        aria-pressed={active}
        style={{
          fontFamily: 'inherit',
          cursor: 'pointer',
          border: 'none',
          padding: '5px 10px',
          fontSize: 11.5,
          fontWeight: 800,
          letterSpacing: 0.5,
          background: active ? (dark ? '#ECEBF7' : INK) : 'transparent',
          color: active ? (dark ? '#0B0913' : '#ffffff') : dark ? '#AEA8C6' : MUTED,
          transition: 'all .15s',
        }}
      >
        {target.toUpperCase()}
      </button>
    );
  };

  return (
    <span
      data-testid="language-toggle"
      className="lang-toggle"
      style={{
        display: 'inline-flex',
        border: `1px solid ${dark ? '#2E2745' : BORDER}`,
        borderRadius: dark ? 999 : 6,
        overflow: 'hidden',
        flex: 'none',
      }}
    >
      {pill('de')}
      {pill('en')}
    </span>
  );
}
