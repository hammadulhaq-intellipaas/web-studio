import { Hanken_Grotesk, IBM_Plex_Mono } from 'next/font/google';

/**
 * The type of the public site, the same pair as intellipaas.io: Hanken Grotesk for text,
 * IBM Plex Mono for small labels and numbers. Each sets a CSS variable on <body>
 * (--font-sans, --font-mono) that the pages read; the admin keeps its own font.
 */
export const sans = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

