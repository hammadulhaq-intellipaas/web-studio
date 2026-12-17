import type { Answers } from './types';
import { isByow } from './pricing/engine';

export interface QuestionDef {
  /** Answer field this question writes to; also the i18n namespace `questions.<id>.*`. */
  id: keyof Answers;
  /** Option values; labels resolved via i18n key `questions.<id>.opts.<value>`. */
  opts: string[];
  multi?: boolean;
  /** Shows the URL input when hasSite != 'none'. */
  link?: boolean;
  hasHint?: boolean;
}

/** The Leisure & attractions industry (personas.id), built for Roller venues. */
export const LEISURE = 'leisure';

/** Referral sources a link may carry (`?ref=`). Anything else is ignored. */
export const REFERRALS = ['roller'] as const;
export type Referral = (typeof REFERRALS)[number];

export function asReferral(value: string | null | undefined): Referral | null {
  const v = (value ?? '').trim().toLowerCase();
  return (REFERRALS as readonly string[]).includes(v) ? (v as Referral) : null;
}

/** The venue books (or will book) through Roller, so payments never run through us. */
export function runsOnRoller(answers: Answers): boolean {
  return answers.bookingSystem === 'roller' || answers.bookingSystem === 'switching';
}

/**
 * Add-ons a Roller venue never sees: payments, a shop checkout and a booking system of our
 * own. Tickets, parties and gift cards are sold through the venue's Roller checkout.
 */
export const ROLLER_HIDDEN_ADDONS = ['bookpay', 'ecom', 'bookembed', 'bookcustom'];

export function hiddenAddonIds(answers: Answers): string[] {
  return runsOnRoller(answers) ? ROLLER_HIDDEN_ADDONS : [];
}

/**
 * Leisure venues get their own questions (brief of 15 Dec 2026): the usual ones ask about
 * Stripe payments and an online shop, which a Roller venue does not need. The page count is
 * not asked; the persona's default sets it.
 */
function buildLeisureQuestions(answers: Answers): QuestionDef[] {
  const q: QuestionDef[] = [];
  q.push({ id: 'hasSite', opts: ['none', 'website', 'social', 'concept'], link: true, hasHint: true });
  q.push({ id: 'bookingSystem', opts: ['roller', 'switching', 'other'] });
  if (runsOnRoller(answers)) {
    q.push({ id: 'bookingMode', opts: ['link', 'embed', 'custom'], hasHint: true });
  } else if (answers.bookingSystem === 'other') {
    q.push({ id: 'contact', opts: ['form', 'booking'] });
    if (answers.contact === 'booking') q.push({ id: 'fees', opts: ['nein', 'ja'], hasHint: true });
    q.push({ id: 'shop', opts: ['nein', 'paar', 'shop'], hasHint: true });
  }
  q.push({ id: 'venues', opts: ['one', 'several', 'group'] });
  q.push({ id: 'sells', multi: true, opts: ['tickets', 'memberships', 'parties', 'events', 'giftcards', 'merch'] });
  q.push({ id: 'features', multi: true, hasHint: true, opts: ['map', 'visit', 'groups', 'faq'] });
  q.push({ id: 'connect', multi: true, opts: ['accounting', 'email', 'crm', 'whatsapp', 'none'] });
  q.push({ id: 'langs', opts: ['1', '2', '3'] });
  q.push({ id: 'assets', opts: ['ja', 'teil', 'nein'] });
  return q;
}

/** Dynamic question list — ported 1:1 from the prototype's buildQuestions(). */
export function buildQuestions(answers: Answers, persona: string | null = null): QuestionDef[] {
  if (persona === LEISURE) return buildLeisureQuestions(answers);
  const q: QuestionDef[] = [];

  q.push({ id: 'hasSite', opts: ['none', 'website', 'social', 'concept'], link: true, hasHint: true });

  if (answers.hasSite === 'website') {
    q.push({ id: 'selfbuilt', opts: ['nein', 'ja'], hasHint: true });
  }

  const byow = isByow(answers);
  if (byow) {
    q.push({
      id: 'aiHas',
      multi: true,
      hasHint: true,
      opts: ['home', 'sub', 'form', 'blog', 'shop', 'booking', 'multilang', 'domain'],
    });
    q.push({
      id: 'aiMissing',
      multi: true,
      hasHint: true,
      opts: ['domain', 'hosting', 'ssl', 'legal', 'seo', 'email', 'perf', 'design'],
    });
    q.push({ id: 'byowScope', opts: ['live', 'changes'], hasHint: true });
    q.push({ id: 'langs', opts: ['1', '2', '3'] });
  } else {
    q.push({ id: 'pages', opts: ['14', '58', '912', '12p'], hasHint: true });
    q.push({ id: 'langs', opts: ['1', '2', '3'] });
  }

  q.push({ id: 'contact', opts: ['form', 'booking'] });
  if (answers.contact === 'booking') {
    q.push({ id: 'fees', opts: ['nein', 'ja'], hasHint: true });
  }
  if (!byow) {
    q.push({ id: 'shop', opts: ['nein', 'paar', 'shop'], hasHint: true });
    q.push({ id: 'blog', opts: ['ja', 'nein'] });
  }
  q.push({ id: 'assets', opts: ['ja', 'teil', 'nein'] });

  return q;
}

export const EMPTY_ANSWERS: Answers = {
  hasSite: null,
  selfbuilt: null,
  aiHas: [],
  aiMissing: [],
  byowScope: null,
  pages: null,
  langs: null,
  contact: null,
  fees: null,
  shop: null,
  blog: null,
  assets: null,
};

/** Apply an answer pick (single or multi), incl. the hasSite→selfbuilt reset rule. */
export function pickAnswer(answers: Answers, q: QuestionDef, val: string): Answers {
  const next: Answers = { ...answers };
  if (q.multi) {
    const cur = Array.isArray(next[q.id]) ? ([...(next[q.id] as string[])] as string[]) : [];
    const i = cur.indexOf(val);
    if (i >= 0) cur.splice(i, 1);
    else cur.push(val);
    // "None" rules out the others and the others rule out "none".
    const exclusive = q.id === 'connect' ? 'none' : null;
    (next[q.id] as string[]) =
      exclusive && i < 0 ? (val === exclusive ? [val] : cur.filter((v) => v !== exclusive)) : cur;
  } else {
    (next[q.id] as string | null) = val;
    if (q.id === 'hasSite' && val !== 'website') next.selfbuilt = null;
    if (q.id === 'bookingSystem') {
      // Hidden questions must not keep pricing the quote: a Roller venue books and pays
      // through Roller, so no booking calendar, Stripe or shop from us.
      if (runsOnRoller(next)) {
        next.contact = 'form';
        next.fees = null;
        next.shop = 'nein';
      } else {
        next.bookingMode = null;
      }
    }
  }
  return next;
}
