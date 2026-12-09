import type { CSSProperties } from 'react';
import { MONO_STACK } from '@/components/funnel/tokens';

/**
 * The dark palette of the landing page, read off the live intellipaas.io (Dec 2026) so the two
 * sites look like one company. The landing page and the admin are dark (the admin through the
 * `admin-dark` block in globals.css); every customer page after "start" uses the light palette
 * in `src/components/funnel/tokens.ts`.
 *
 * One deliberate difference: intellipaas.io fills its buttons with a cyan-to-lavender gradient.
 * Here the button is one solid pale periwinkle, so the page carries no gradients at all.
 */
export const D = {
  bg: '#0B0913',
  raised: '#141020',
  overlay: '#1C1730',
  edge: '#2E2745',
  head: '#F4F4F6',
  text: '#ECEBF7',
  body: '#AEA8C6',
  muted: '#8A84A6',
  accent: '#B8C3FF',
  link: '#C9B8FF',
  onAccent: '#0B0B0D',
} as const;

export const container: CSSProperties = {
  width: '100%',
  maxWidth: 1180,
  margin: '0 auto',
  padding: '0 24px',
};

export const eyebrow: CSSProperties = {
  fontFamily: MONO_STACK,
  fontSize: 12,
  fontWeight: 500,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: D.muted,
  margin: '0 0 14px',
};

export const h2: CSSProperties = {
  fontSize: 'clamp(28px, 3.4vw, 40px)',
  fontWeight: 650,
  letterSpacing: '-0.025em',
  lineHeight: 1.12,
  color: D.head,
  margin: 0,
  textWrap: 'balance',
};

const buttonBase: CSSProperties = {
  fontFamily: 'inherit',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  borderRadius: 6,
  fontWeight: 600,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  transition: 'background-color .15s, border-color .15s, color .15s',
};

export const primaryButton: CSSProperties = {
  ...buttonBase,
  border: 'none',
  background: D.accent,
  color: D.onAccent,
  padding: '14px 26px',
  fontSize: 15.5,
};

export const secondaryButton: CSSProperties = {
  ...buttonBase,
  border: `1px solid ${D.edge}`,
  background: 'transparent',
  color: D.text,
  padding: '13px 24px',
  fontSize: 15.5,
};
