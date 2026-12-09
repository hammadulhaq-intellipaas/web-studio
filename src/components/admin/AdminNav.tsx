'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

const LINKS = [
  { href: '/admin', label: 'Dashboard', exact: true },
  { href: '/admin/leads', label: 'Leads' },
  { href: '/admin/onboarding', label: 'Onboarding' },
  { href: '/admin/developer', label: 'Developers' },
  { href: '/admin/calendar', label: 'Calendar' },
  { href: '/admin/catalog', label: 'Catalog' },
  { href: '/admin/vouchers', label: 'Vouchers' },
  { href: '/admin/showcase', label: 'Showcase' },
];

/**
 * The same floating pill as the landing page's navbar: logo left, the sections in the
 * middle (the current one as a light pill), sign out on the right. On a narrow window the
 * links scroll sideways instead of wrapping.
 */
export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === '/admin/login') return null;

  const signOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 px-4 pt-4">
      <nav
        className="mx-auto flex max-w-6xl items-center gap-4 rounded-full py-1.5 pl-4 pr-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_4px_20px_rgba(0,0,0,0.25)] backdrop-blur-xl"
        style={{ background: 'rgba(20, 16, 32, 0.72)' }}
      >
        <Link href="/admin" className="flex flex-none items-center gap-2.5">
          <Image
            src="/intellipaas-logo.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover"
            style={{ objectPosition: 'center 38%' }}
          />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-slate-900">
            Web Studio <span className="font-medium text-slate-500">Admin</span>
          </span>
        </Link>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-0.5 overflow-x-auto">
          {LINKS.map((l) => {
            const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? 'page' : undefined}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition ${
                  active ? 'bg-slate-900 font-semibold text-white' : 'font-medium text-slate-600 hover:text-slate-900'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <button
          onClick={signOut}
          data-testid="admin-signout"
          className="flex-none rounded-full px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
        >
          Sign out
        </button>
      </nav>
    </header>
  );
}
