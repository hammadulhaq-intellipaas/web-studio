import type { Metadata } from 'next';
import { mono, sans } from '../fonts';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Design review · Web Studio',
  robots: { index: false, follow: false },
};

/** The client's review page has its own frame: no site navigation, no admin. */
export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className={`${sans.className} ${sans.variable} ${mono.variable} bg-zinc-100 text-zinc-900 antialiased`}>{children}</body>
    </html>
  );
}
