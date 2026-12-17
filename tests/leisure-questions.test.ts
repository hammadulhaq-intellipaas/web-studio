import { describe, expect, it } from 'vitest';
import type { Answers } from '@/lib/types';
import { asReferral, buildQuestions, EMPTY_ANSWERS, hiddenAddonIds, LEISURE, pickAnswer } from '@/lib/questions';
import { buildCategoryTree } from '@/lib/catalog-tree';
import type { Addon, AddonCategory } from '@/lib/types';

const ids = (a: Answers, persona: string | null = LEISURE) => buildQuestions(a, persona).map((q) => q.id);
const q = (a: Answers, id: keyof Answers) => buildQuestions(a, LEISURE).find((x) => x.id === id)!;

describe('leisure questions', () => {
  it('asks a Roller venue how guests book, never about Stripe or a shop', () => {
    const list = ids({ ...EMPTY_ANSWERS, bookingSystem: 'roller' });
    expect(list).toEqual(['hasSite', 'bookingSystem', 'bookingMode', 'venues', 'sells', 'features', 'connect', 'langs', 'assets']);
    expect(ids({ ...EMPTY_ANSWERS, bookingSystem: 'switching' })).toContain('bookingMode');
  });

  it('asks a venue on another system the usual booking, payment and shop questions', () => {
    const list = ids({ ...EMPTY_ANSWERS, bookingSystem: 'other', contact: 'booking' });
    expect(list).toContain('contact');
    expect(list).toContain('fees');
    expect(list).toContain('shop');
    expect(list).not.toContain('bookingMode');
  });

  it('leaves every other industry on the usual questions', () => {
    expect(ids({ ...EMPTY_ANSWERS }, 'gastro')).not.toContain('bookingSystem');
    expect(ids({ ...EMPTY_ANSWERS }, null)).toContain('pages');
  });

  it('switching to Roller clears the answers that would price a booking calendar, Stripe or a shop', () => {
    const before: Answers = { ...EMPTY_ANSWERS, bookingSystem: 'other', contact: 'booking', fees: 'ja', shop: 'shop' };
    const after = pickAnswer(before, q(before, 'bookingSystem'), 'roller');
    expect(after).toMatchObject({ bookingSystem: 'roller', contact: 'form', fees: null, shop: 'nein' });
  });

  it('leaving Roller drops the Roller booking mode', () => {
    const before: Answers = { ...EMPTY_ANSWERS, bookingSystem: 'roller', bookingMode: 'custom' };
    expect(pickAnswer(before, q(before, 'bookingSystem'), 'other').bookingMode).toBeNull();
  });

  it('"none for now" and real systems rule each other out', () => {
    const a: Answers = { ...EMPTY_ANSWERS, bookingSystem: 'roller', connect: ['email', 'crm'] };
    const none = pickAnswer(a, q(a, 'connect'), 'none');
    expect(none.connect).toEqual(['none']);
    expect(pickAnswer(none, q(none, 'connect'), 'whatsapp').connect).toEqual(['whatsapp']);
    // Unticking still works as before.
    expect(pickAnswer(a, q(a, 'connect'), 'crm').connect).toEqual(['email']);
  });
});

describe('payments for Roller venues', () => {
  const cat = { id: 'inhalte', parent_id: null, name_de: '', name_en: '', note_de: null, note_en: null, sort: 1 } as AddonCategory;
  const addon = (id: string) => ({ id, category_id: 'inhalte', sort: 1, byow_only: false, not_byow: false }) as unknown as Addon;
  const addons = ['bookpay', 'ecom', 'bookembed', 'bookcustom', 'maps'].map(addon);
  const shown = (a: Answers) =>
    buildCategoryTree([cat], addons, 'gold', hiddenAddonIds(a))[0].directAddons.map((x) => x.id);

  it('hides payment, shop and booking add-ons when the venue runs on Roller', () => {
    expect(shown({ ...EMPTY_ANSWERS, bookingSystem: 'roller' })).toEqual(['maps']);
    expect(shown({ ...EMPTY_ANSWERS, bookingSystem: 'switching' })).toEqual(['maps']);
  });

  it('shows them to everyone else', () => {
    expect(shown({ ...EMPTY_ANSWERS })).toHaveLength(5);
    expect(shown({ ...EMPTY_ANSWERS, bookingSystem: 'other' })).toHaveLength(5);
  });
});

describe('referral links', () => {
  it('accepts known partners only', () => {
    expect(asReferral('roller')).toBe('roller');
    expect(asReferral(' ROLLER ')).toBe('roller');
    expect(asReferral('square')).toBeNull();
    expect(asReferral(undefined)).toBeNull();
  });
});
