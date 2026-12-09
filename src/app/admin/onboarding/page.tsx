import Link from 'next/link';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { LocalTime } from '@/components/admin/LocalTime';
import { OnboardingRemoveButton } from '@/components/admin/OnboardingRemoveButton';
import { ClickableRow, MENU_ITEM, RowMenu } from '@/components/admin/RowMenu';
import { ONB_STATUS_COLORS } from '@/lib/admin/format';
import type { OnboardingFormRecord } from '@/lib/onboarding/types';

export const dynamic = 'force-dynamic';

const STATUSES = ['all', 'in_progress', 'review', 'brief', 'confirmed', 'removed'] as const;
const COLUMNS = 'id, lead_id, locale, status, name, company, email, flags, current_step, created_at, updated_at, confirmed';

/** What each status means, shown when hovering its filter. */
const STATUS_HELP: Record<(typeof STATUSES)[number], string> = {
  all: 'Every form that is not removed',
  in_progress: 'The client is still filling in the form',
  review: 'The client is answering the follow-up questions',
  brief: 'The brief is written and waits for the client to confirm it',
  confirmed: 'The client confirmed the brief: ready for the developers',
  removed: 'Taken out of the list; the data is still in the database',
};

/**
 * Every onboarding form, newest first: who, where they are, what flags the team needs to act
 * on. Removed forms (`archived_at`) are out of the list unless "removed" is picked.
 * Like the leads list: click a row to open it; "Open lead" and "Remove" sit in its "⋯" menu.
 */
export default async function OnboardingListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;
  const supabase = await createSupabaseServerClient();

  const removedView = status === 'removed';
  const build = (withArchive: boolean) => {
    let query = supabase
      .from('onboarding_forms')
      .select(withArchive ? `${COLUMNS}, archived_at` : COLUMNS)
      .order('updated_at', { ascending: false })
      .limit(200);
    if (status && status !== 'all' && !removedView) query = query.eq('status', status);
    if (withArchive) query = removedView ? query.not('archived_at', 'is', null) : query.is('archived_at', null);
    if (q) query = query.or(`email.ilike.%${q}%,company.ilike.%${q}%,name.ilike.%${q}%,id.ilike.%${q}%`);
    return query;
  };
  let { data, error } = await build(true);
  // Before migration 20261019000019 there is no archived_at: list everything, nothing is removed.
  const archiveReady = !error;
  if (error) ({ data, error } = removedView ? { data: [], error: null } : await build(false));
  const forms = (data ?? []) as unknown as (OnboardingFormRecord & { archived_at?: string | null })[];

  // How many forms each filter holds (for the current search), shown on the filter itself.
  let countQuery = supabase.from('onboarding_forms').select(archiveReady ? 'status, archived_at' : 'status').limit(2000);
  if (q) countQuery = countQuery.or(`email.ilike.%${q}%,company.ilike.%${q}%,name.ilike.%${q}%,id.ilike.%${q}%`);
  const { data: countRows } = await countQuery;
  const counts: Record<string, number> = { all: 0, removed: 0 };
  for (const row of (countRows ?? []) as unknown as { status: string; archived_at?: string | null }[]) {
    if (row.archived_at) counts.removed += 1;
    else {
      counts.all += 1;
      counts[row.status] = (counts[row.status] ?? 0) + 1;
    }
  }
  const active = status && (STATUSES as readonly string[]).includes(status) ? status : 'all';

  return (
    <div>
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">
        Onboarding forms <span className="text-base font-semibold text-slate-400">{counts.all}</span>
      </h1>

      <form className="mb-4 flex flex-wrap items-center gap-3" action="/admin/onboarding" method="get">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search company, name, email, id…"
          data-testid="onb-admin-search"
          className="w-72 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
        {status && <input type="hidden" name="status" value={status} />}
        <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">
          Search
        </button>
      </form>

      <div className="mb-4 flex flex-wrap gap-1" data-testid="onb-admin-filters">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/onboarding?${new URLSearchParams({ ...(q ? { q } : {}), status: s })}`}
            title={STATUS_HELP[s]}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${
              active === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {s.replace('_', ' ')} <span className={active === s ? 'text-slate-300' : 'text-slate-400'}>{counts[s] ?? 0}</span>
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3 font-bold">Client</th>
              <th className="px-5 py-3 font-bold">Status</th>
              <th className="px-5 py-3 font-bold">Step</th>
              <th className="px-5 py-3 font-bold">Flags</th>
              <th className="px-5 py-3 font-bold">Lang</th>
              <th className="px-5 py-3 font-bold">Updated</th>
              <th className="w-12 px-3 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody data-testid="onb-admin-table">
            {forms.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                  {removedView ? (archiveReady ? 'No removed forms.' : 'Removing forms needs migration 20261019000019 first.') : 'No onboarding forms yet.'}
                </td>
              </tr>
            ) : (
              forms.map((f) => {
                const sales = f.flags.filter((x) => x.severity === 'sales').length;
                const warn = f.flags.filter((x) => x.severity === 'warn').length;
                return (
                  <ClickableRow key={f.id} href={`/admin/onboarding/${f.id}`} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <Link href={`/admin/onboarding/${f.id}`} className="font-semibold text-slate-900 hover:text-blue-700" data-testid={`onb-admin-row-${f.id}`}>
                        {f.company || f.name || f.email || f.id}
                      </Link>
                      <div className="text-xs text-slate-500">
                        {f.name ? `${f.name} · ` : ''}
                        {f.email ?? <span className="text-slate-400">no contact yet</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ${ONB_STATUS_COLORS[f.status] ?? ''}`}>{f.status.replace('_', ' ')}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{f.current_step ?? '—'}</td>
                    <td className="whitespace-nowrap px-5 py-3">
                      {sales > 0 && <span className="mr-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">{sales} sales</span>}
                      {warn > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">{warn} warn</span>}
                      {!sales && !warn && <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3 uppercase text-slate-500">{f.locale}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                      <LocalTime iso={f.updated_at} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <RowMenu testId={`onb-admin-menu-${f.id}`}>
                        {f.lead_id && (
                          <Link href={`/admin/leads/${f.lead_id}`} data-testid={`onb-admin-lead-${f.id}`} className={MENU_ITEM}>
                            Open lead
                          </Link>
                        )}
                        {archiveReady && <OnboardingRemoveButton id={f.id} label={f.company || f.name || f.email || f.id} archived={!!f.archived_at} menu />}
                      </RowMenu>
                    </td>
                  </ClickableRow>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
