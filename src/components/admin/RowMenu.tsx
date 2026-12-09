'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/*
 * Shared by the admin lists (leads, onboarding forms): a row that opens on click, and the
 * "⋯" menu at its end that holds the row's other actions.
 */

export const MENU_BASE = 'block w-full whitespace-nowrap rounded-md px-3 py-2 text-left text-sm font-medium';
export const MENU_ITEM = `${MENU_BASE} text-slate-700 hover:bg-slate-100 hover:text-slate-900`;

export function MenuItem({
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
export function RowMenu({ testId, children }: { testId: string; children: React.ReactNode }) {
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
        data-testid={testId}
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

/**
 * A table row that opens `href` when clicked anywhere that is not a control of its own
 * (link, button, checkbox, select, the "⋯" menu). Ctrl/Cmd-click opens it in a new tab;
 * selecting text to copy it does not navigate.
 */
export function ClickableRow({
  href,
  className = '',
  children,
  ...rest
}: { href: string; className?: string; children: React.ReactNode } & Record<`data-${string}`, string>) {
  const router = useRouter();
  return (
    <tr
      {...rest}
      onClick={(ev) => {
        if ((ev.target as HTMLElement).closest('a, button, input, select, label, [data-row-menu]')) return;
        if (window.getSelection()?.toString()) return;
        if (ev.metaKey || ev.ctrlKey) window.open(href, '_blank');
        else router.push(href);
      }}
      className={`cursor-pointer ${className}`}
    >
      {children}
    </tr>
  );
}
