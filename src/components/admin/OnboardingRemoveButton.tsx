'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { archiveOnboardingForms } from '@/app/admin/onboarding/actions';
import { MENU_BASE, MENU_ITEM } from '@/components/admin/RowMenu';

/**
 * "Remove" / "Restore" on one row of the onboarding list. Nothing is deleted either way.
 * `menu` styles it as an item of the row's "⋯" menu.
 */
export function OnboardingRemoveButton({ id, label, archived, menu = false }: { id: string; label: string; archived: boolean; menu?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (!archived && !window.confirm(`Remove "${label}" from the CMS? The form and its answers stay in the database, and the client's link keeps working. You can restore it under "removed".`)) return;
    setError(null);
    start(async () => {
      const r = await archiveOnboardingForms([id], !archived);
      if (!r.ok) setError(r.error);
      router.refresh();
    });
  };

  return (
    <span className={menu ? 'block' : 'inline-flex flex-col items-end gap-1'}>
      <button
        type="button"
        disabled={pending}
        onClick={run}
        data-testid={`onb-admin-${archived ? 'restore' : 'remove'}-${id}`}
        title={archived ? 'Put the form back in the list' : 'Takes the form out of the CMS list; the data stays in the database'}
        className={
          menu
            ? `${archived ? MENU_ITEM : `${MENU_BASE} text-red-700 hover:bg-red-50`} disabled:opacity-50`
            : archived
            ? 'rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50'
            : 'rounded-lg border border-transparent px-2.5 py-1 text-xs font-bold text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50'
        }
      >
        {pending ? '…' : archived ? 'Restore' : menu ? 'Remove from CMS' : 'Remove'}
      </button>
      {error && <span className={`block max-w-[220px] text-[11px] font-semibold text-red-600 ${menu ? 'px-3 pb-2' : 'text-right'}`}>{error}</span>}
    </span>
  );
}
