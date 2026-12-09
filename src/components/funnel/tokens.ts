import type { CSSProperties } from 'react';

/**
 * Design tokens and shared style objects of the public site. Kept in a module WITHOUT
 * 'use client' so server components can import the values: importing a plain object
 * from a client module only yields a client reference, and `{...gradButton}` spreads nothing.
 *
 * The colours are the light palette of the main site, intellipaas.io: near-black violet ink,
 * one violet accent, lavender greys. No gradients: the primary button is solid ink.
 * `BLUE` keeps its old name so the many call sites did not have to change; it is the violet accent.
 * The dark landing page has its own palette in `src/components/landing/theme.ts`.
 */
export const INK = '#16112B';
export const BLUE = '#6D28D9';
/** Was a blue-to-cyan gradient; now the solid ink of the primary button. */
export const GRAD = '#16112B';
export const BORDER = '#E4E0F0';
export const MUTED = '#6B6588';
export const MUTED2 = '#9A94B3';
export const BODY = '#514A6B';
/** Font stacks for inline styles; the variables come from src/app/fonts.ts on <body>. */
export const SANS_STACK = "var(--font-sans), 'Hanken Grotesk', -apple-system, 'Segoe UI', Roboto, sans-serif";
export const MONO_STACK = "var(--font-mono), 'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace";

export const GOLD_BG = '#C9A227';
export const GREEN = '#2E8B57';

export const gradButton: CSSProperties = {
  fontFamily: 'inherit',
  cursor: 'pointer',
  border: 'none',
  color: '#ffffff',
  background: GRAD,
  transition: 'transform .15s,box-shadow .15s',
};

export const backButton: CSSProperties = {
  fontFamily: 'inherit',
  cursor: 'pointer',
  background: 'none',
  border: 'none',
  color: MUTED,
  fontSize: 13.5,
  fontWeight: 600,
  padding: 0,
  marginBottom: 22,
};

export const sectionLabel: CSSProperties = {
  fontSize: 11.5,
  fontWeight: 800,
  letterSpacing: 1.4,
  textTransform: 'uppercase',
  color: MUTED,
};

export const card: CSSProperties = {
  background: '#ffffff',
  border: `1px solid ${BORDER}`,
  borderRadius: 18,
  padding: '24px 26px',
};
