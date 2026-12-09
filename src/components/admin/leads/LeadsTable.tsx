'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { archiveLeads } from '@/app/admin/leads/actions';
import { eur, relativeTime, STATUS_COLORS } from '@/lib/admin/format';
import type { LeadsTableRow } from '@/lib/quotes/list-rows';
import { StatusSelect } from '@/components/admin/StatusSelect';
import { LocalTime } from '@/components/admin/LocalTime';

/**
 * Click anywhere on a row to open the lead; the checkbox, the status and the "⋯" menu
 * (copy link, onboarding form, remove) work without opening it.
 *
 * Removing a lead takes it out of the CMS for good: the row (with its versions, notes and
 * files) stays in the database, but no view here lists it again — hence the confirmation.
 */
export function LeadsTable({ rows, ready }: { rows: LeadsTableRow[]; ready: boolean }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const ids = useMemo(() => Array.from(selected), [selected]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)));

  const remove = (targets: string[], what: string) => {
    if (!window.confirm(`Remove ${what} from the CMS? This cannot be undone here — the data stays in the database.`)) return;
    start(async () => {
      const r = await archiveLeads(targets, true);
      setMessage(r.ok ? (r.message ?? 'Done') : r.error);
      setSelected(new Set());
      router.refresh();
    });
  };

  const copy = async (row: LeadsTableRow) => {
    if (!row.customerLink) return;
    try {
      await navigator.clipboard.writeText(row.customerLink);
      setCopied(row.id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  // A click on a control inside the row does its own thing; anywhere else opens the lead.
  // Ctrl/Cmd-click opens it in a new tab, like a link.
  const openRow = (ev: React.MouseEvent, id: string) => {
    if ((ev.target as HTMLElement).closest('a, button, input, select, label, [data-row-menu]')) return;
    if (window.getSelection()?.toString()) return; // selecting text to copy it
    const href = `/admin/leads/${id}`;
    if (ev.metaKey || ev.ctrlKey) window.open(href, '_blank');
    else router.push(href);
  };

  return (
    <div>
      {ids.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm" data-testid="leads-bulk-bar">
          <span className="font-semibold">{ids.length} selected</span>
          <button
            type="button"
            disabled={pending}
            onClick={() => remove(ids, `${ids.length} lead${ids.length === 1 ? '' : 's'}`)}
            data-testid="leads-bulk-archive"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            Remove selected
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
            Clear
          </button>
          {pending && <span className="text-xs text-slate-500">Working…</span>}
        </div>
      )}
      {message && !ids.length && (
        <div className="mb-3 text-sm font-semibold text-emerald-700" data-testid="leads-message">
          {message}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
              <th className="w-10 px-3 py-3">
                {ready && (
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all" data-testid="leads-select-all" className="h-4 w-4 accent-blue-600" />
                )}
              </th>
              <th className="px-3 py-3 font-bold">Lead</th>
              <th className="px-3 py-3 font-bold">Quote</th>
              <th className="px-3 py-3 font-bold">Status</th>
              <th className="px-3 py-3 font-bold">Activity</th>
              <th className="w-12 px-3 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody data-testid="leads-table">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                  No leads found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr
                  key={r.id}
                  data-testid={`lead-row-${r.id}`}
                  onClick={(ev) => openRow(ev, r.id)}
                  className={`cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50 ${selected.has(r.id) ? 'bg-blue-50/60' : ''}`}
                >
                  <td className="px-3 py-3 align-top">
                    {ready && (
                      <input
                        type="checkbox"
                        checked={selected.has(r.id)}
                        onChange={() => toggle(r.id)}
                        aria-label={`Select ${r.name || r.email}`}
                        data-testid={`lead-select-${r.id}`}
                        className="mt-1 h-4 w-4 accent-blue-600"
                      />
                    )}
                  </td>
                  <td className="px-3 py-3 align-top">
                    <Link href={`/admin/leads/${r.id}`} data-testid={`lead-open-${r.id}`} className="font-semibold text-slate-900 hover:text-blue-700">
                      {r.name || r.firma || r.email}
                    </Link>
                    {r.source === 'team' && (
                      <span className="ml-2 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">team</span>
                    )}
                    <div className="max-w-[230px] truncate text-xs text-slate-500" title={`${r.firma ? r.firma + ' · ' : ''}${r.email}`}>
                      {r.firma && r.name ? <span className="font-semibold text-slate-600">{r.firma} · </span> : null}
                      {r.email}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="whitespace-nowrap font-semibold">
                      {r.bundleName}
                      {r.addonCount > 0 && <span className="font-normal text-slate-500"> + {r.addonCount} add-on{r.addonCount === 1 ? '' : 's'}</span>}
                    </div>
                    <div className="whitespace-nowrap text-xs text-slate-500">
                      {eur(r.oneTime)} · {eur(r.monthly)}/mo.
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    {ready ? (
                      <StatusSelect leadId={r.id} status={r.status} compact />
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[r.status] ?? ''}`}>{r.status}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 align-top text-xs text-slate-600">
                    {r.activityLabel ? (
                      <>
                        <div className="max-w-[180px] truncate" title={r.activityLabel}>
                          {r.activityLabel}
                        </div>
                        {r.activityAt && <div className="text-slate-400">{relativeTime(r.activityAt)}</div>}
                      </>
                    ) : (
                      <div className="text-slate-400">
                        Created <LocalTime iso={r.createdAt} />
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right align-top">
                    <RowMenu id={r.id}>
                      {r.customerLink && (
                        <MenuItem onClick={() => void copy(r)} testId={`lead-copy-${r.id}`}>
                          {copied === r.id ? 'Copied ✓' : 'Copy customer link'}
                        </MenuItem>
                      )}
                      {/* The form is created with the lead, so there is nothing to start here. */}
                      {r.onboardingFormId && (
                        <Link
                          href={`/admin/onboarding/${r.onboardingFormId}`}
                          data-testid={`lead-onboarding-${r.id}`}
                          className={MENU_ITEM}
                        >
                          Onboarding form <span className="text-slate-400">· {r.onboardingStatus?.replace('_', ' ') ?? 'in progress'}</span>
                        </Link>
                      )}
                      {ready && (
                        <MenuItem
                          onClick={() => remove([r.id], r.name || r.firma || r.email)}
                          disabled={pending}
                          testId={`lead-archive-${r.id}`}
                          danger
                        >
                          Remove from CMS
                        </MenuItem>
                      )}
                    </RowMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const MENU_BASE = 'block w-full whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium';
const MENU_ITEM = `${MENU_BASE} text-slate-700 hover:bg-slate-100 hover:text-slate-900`;

function MenuItem({
  children,
  onClick,
  testId,
  disabled,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  testId: string;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`${danger ? `${MENU_BASE} text-red-700 hover:bg-red-50` : MENU_ITEM} disabled:opacity-50`}
    >
      {children}
    </button>
  );
}

/**
 * The "⋯" button at the end of a row. The menu is fixed to the window (not the table), so
 * the table's sideways scroll never clips it; it closes on an outside click, scroll or Esc.
 */
function RowMenu({ id, children }: { id: string; children: React.ReactNode }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = (ev: Event) => {
      if (ev.type === 'mousedown' && (menu.current?.contains(ev.target as Node) || button.current?.contains(ev.target as Node))) return;
      if (ev instanceof KeyboardEvent && ev.key !== 'Escape') return;
      setPos(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  const toggle = () => {
    if (pos) return setPos(null);
    const r = button.current!.getBoundingClientRect();
    setPos({ top: r.bottom + 4, right: window.innerWidth - r.right });
  };

  return (
    <div data-row-menu className="inline-block">
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={!!pos}
        aria-label="More actions"
        data-testid={`lead-menu-${id}`}
        className={`rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${pos ? 'bg-slate-100 text-slate-900' : ''}`}
      >
        ⋯
      </button>
      {pos && (
        <div
          ref={menu}
          role="menu"
          onClick={(ev) => {
            // Picking an item closes the menu (copy shows its "Copied" tick first).
            if ((ev.target as HTMLElement).closest('a')) setPos(null);
          }}
          className="fixed z-50 min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
          style={{ top: pos.top, right: pos.right }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
