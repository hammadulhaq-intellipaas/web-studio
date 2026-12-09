import type { Metadata } from 'next';
import '../globals.css';
import { mono, sans } from '../fonts';
import { AdminNav } from '@/components/admin/AdminNav';

export const metadata: Metadata = {
  title: 'Web Studio Admin',
  robots: { index: false, follow: false },
};

/**
 * The admin is dark like the landing page. `admin-dark` (globals.css) swaps Tailwind's
 * colour scales for dark ones, so the pages keep their ordinary light-mode classes.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`admin-dark ${sans.variable} ${mono.variable} font-sans bg-slate-50 text-slate-900 antialiased`}>
        <div className="min-h-screen">
          <AdminNav />
          <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
