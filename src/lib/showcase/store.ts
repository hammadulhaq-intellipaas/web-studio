import 'server-only';
import { randomUUID } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  SHOWCASE_BUCKET,
  SHOWCASE_ENGLISH_MIGRATION,
  SHOWCASE_SITE_OPTIONAL_MIGRATION,
  UPLOAD_PATH,
  type ShowcaseInput,
  type ShowcaseItem,
} from './shared';

const db = () => createSupabaseAdminClient();

const BASE_COLUMNS =
  'id, site_url, business_name, owner_name, owner_title, quote, photo_path, screenshot_path, screenshot_at, consent_at, consent_by, published, sort, updated_at, updated_by';
const COLUMNS = `${BASE_COLUMNS}, quote_en, owner_title_en`;

/** "Column does not exist": the English migration (039) has not run yet. */
const missingColumn = (code?: string) => code === '42703' || code === 'PGRST204';

/**
 * Reads entries with the English fields, or without them before migration 039 has run (they
 * then come back empty, and the English page shows the German review as before).
 */
async function readItems(publishedOnly: boolean) {
  const run = (columns: string) => {
    let query = db().from('showcase_items').select(columns);
    if (publishedOnly) query = query.eq('published', true);
    return query.order('sort').order('created_at');
  };
  const first = await run(COLUMNS);
  if (!missingColumn(first.error?.code)) return first as { data: ShowcaseItem[] | null; error: typeof first.error };
  const old = await run(BASE_COLUMNS);
  const data = ((old.data ?? []) as unknown as ShowcaseItem[]).map((i) => ({ ...i, quote_en: '', owner_title_en: '' }));
  return { data: old.error ? null : data, error: old.error };
}

/** Whether migration 039 has run (the English review and title can be stored). */
export async function showcaseEnglishReady(): Promise<boolean> {
  const { error } = await db().from('showcase_items').select('quote_en, owner_title_en').limit(1);
  return !missingColumn(error?.code);
}

/**
 * Which showcase migrations have run: none (no table), only the first (the old fields), or both.
 * Before both have run, the page explains what to run instead of failing.
 */
export async function showcaseSchemaState(): Promise<'missing' | 'outdated' | 'ready'> {
  const { error } = await db().from('showcase_items').select('id, owner_title, consent_by').limit(1);
  if (error?.code === 'PGRST205' || error?.code === '42P01') return 'missing';
  if (error?.code === '42703' || error?.code === 'PGRST204') return 'outdated';
  return 'ready';
}

/** Every entry, drafts included, in the order the homepage will show them. */
export async function loadShowcase(): Promise<ShowcaseItem[]> {
  const { data, error } = await readItems(false);
  if (error) throw new Error(`Loading the showcase failed: ${error.message}`);
  return data ?? [];
}

/**
 * What the homepage shows: published entries only, in the team's order. Never throws: if the
 * table is missing or the read fails, the homepage simply shows no client section.
 *
 * SHOWCASE_FIXTURE=1 reads .tmp/showcase-fixture.json instead (gitignored, images in
 * public/_fixture/), to preview and test the homepage without touching the real table.
 */
export async function loadPublishedShowcase(): Promise<ShowcaseItem[]> {
  if (process.env.SHOWCASE_FIXTURE === '1') {
    try {
      const { readFile } = await import('node:fs/promises');
      const raw = await readFile(`${process.cwd()}/.tmp/showcase-fixture.json`, 'utf8');
      return (JSON.parse(raw) as ShowcaseItem[]).filter((i) => i.published).map((i) => ({ ...i, quote_en: i.quote_en ?? '', owner_title_en: i.owner_title_en ?? '' }));
    } catch {
      return [];
    }
  }
  const { data, error } = await readItems(true);
  if (error) return [];
  return data ?? [];
}

/** The tag on the cached published entries: the admin's showcase actions clear it. */
export const SHOWCASE_TAG = 'showcase';

/**
 * The published entries for the public pages, kept for a minute between visits (PageSpeed,
 * 18 Dec 2026, like the catalog). Saving in the admin clears it at once.
 */
export const loadPublishedShowcaseCached =
  process.env.SHOWCASE_FIXTURE === '1'
    ? loadPublishedShowcase
    : unstable_cache(() => loadPublishedShowcase(), ['published-showcase'], { revalidate: 60, tags: [SHOWCASE_TAG] });

async function removeImages(paths: (string | null | undefined)[]): Promise<void> {
  const own = paths.filter((p): p is string => !!p && UPLOAD_PATH.test(p));
  if (own.length) await db().storage.from(SHOWCASE_BUCKET).remove(own);
}

/**
 * Creates an entry (id null, added at the end of the list) or updates one. Ticking the
 * owner's agreement records who ticked it; an image that was replaced is deleted from storage.
 */
export async function saveShowcaseItem(id: string | null, input: ShowcaseInput, by: string | null): Promise<string> {
  const stamp = { updated_at: new Date().toISOString(), updated_by: by };
  // Before migration 039 the English fields have nowhere to go: saving without them is fine,
  // but a typed-in translation would be lost silently, so that asks for the migration instead.
  let value: Partial<ShowcaseInput> = input;
  if (!(await showcaseEnglishReady())) {
    if (input.quote_en || input.owner_title_en) {
      throw new Error(`The English version can be saved once supabase/migrations/${SHOWCASE_ENGLISH_MIGRATION} has been run in the Supabase SQL editor.`);
    }
    const { quote_en: _q, owner_title_en: _t, ...rest } = input;
    void _q;
    void _t;
    value = rest;
  }
  if (!id) {
    const { data: last } = await db().from('showcase_items').select('sort').order('sort', { ascending: false }).limit(1).maybeSingle();
    const sort = ((last as { sort: number } | null)?.sort ?? -1) + 1;
    const { data, error } = await db()
      .from('showcase_items')
      .insert({ ...value, ...stamp, sort, consent_by: value.consent_at ? by : null })
      .select('id')
      .single();
    if (error) throw new Error(friendly(error.message));
    return (data as { id: string }).id;
  }
  const { data: before } = await db().from('showcase_items').select('photo_path, screenshot_path, consent_at, consent_by').eq('id', id).maybeSingle();
  if (!before) throw new Error('This entry no longer exists.');
  const old = before as Pick<ShowcaseItem, 'photo_path' | 'screenshot_path' | 'consent_at' | 'consent_by'>;
  const consent_by = !value.consent_at ? null : old.consent_at ? old.consent_by : by;
  const { error } = await db()
    .from('showcase_items')
    .update({ ...value, ...stamp, consent_by })
    .eq('id', id);
  if (error) throw new Error(friendly(error.message));
  await removeImages([
    old.photo_path !== value.photo_path ? old.photo_path : null,
    old.screenshot_path !== value.screenshot_path ? old.screenshot_path : null,
  ]);
  return id;
}

export async function deleteShowcaseItem(id: string): Promise<void> {
  const { data } = await db().from('showcase_items').delete().eq('id', id).select('photo_path, screenshot_path').maybeSingle();
  const row = data as Pick<ShowcaseItem, 'photo_path' | 'screenshot_path'> | null;
  if (row) await removeImages([row.photo_path, row.screenshot_path]);
}

/** Moves an entry one place up (-1) or down (1) and numbers the list 0, 1, 2… again. */
export async function moveShowcaseItem(id: string, step: -1 | 1): Promise<void> {
  const { data, error } = await db().from('showcase_items').select('id, sort').order('sort').order('created_at');
  if (error) throw new Error(`Loading the order failed: ${error.message}`);
  const rows = (data ?? []) as { id: string; sort: number }[];
  const from = rows.findIndex((r) => r.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= rows.length) return;
  [rows[from], rows[to]] = [rows[to]!, rows[from]!];
  const changed = rows.map((r, index) => ({ ...r, index })).filter((r) => r.sort !== r.index);
  const results = await Promise.all(changed.map((r) => db().from('showcase_items').update({ sort: r.index }).eq('id', r.id)));
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(`Saving the order failed: ${failed.error.message}`);
}

export interface ImageUploadTicket {
  bucket: string;
  path: string;
  token: string;
}

/** A signed URL the browser uploads one image to (the owner's photo, or a screenshot by hand). */
export async function createImageUpload(contentType: string, size: number): Promise<ImageUploadTicket> {
  const ext = IMAGE_TYPES[contentType];
  if (!ext) throw new Error('Please use a JPG, PNG or WebP image.');
  if (!(size > 0) || size > MAX_IMAGE_BYTES) throw new Error('The image is larger than 5 MB.');
  const { data, error } = await db().storage.from(SHOWCASE_BUCKET).createSignedUploadUrl(`uploads/${randomUUID()}.${ext}`);
  if (error || !data) throw new Error(`Preparing the upload failed: ${error?.message ?? 'unknown'}`);
  return { bucket: SHOWCASE_BUCKET, path: data.path, token: data.token };
}

/** Stores a screenshot the server took; the editor saves its path with the entry. */
export async function storeScreenshot(image: Buffer): Promise<string> {
  const path = `uploads/${randomUUID()}.jpg`;
  const { error } = await db().storage.from(SHOWCASE_BUCKET).upload(path, image, { contentType: 'image/jpeg' });
  if (error) throw new Error(`Saving the screenshot failed: ${error.message}`);
  return path;
}

/** Removes images from an editor that was closed without saving. Saved images stay. */
export async function discardUploads(paths: string[]): Promise<void> {
  const candidates = paths.filter((p) => UPLOAD_PATH.test(p));
  if (!candidates.length) return;
  const [photos, screenshots] = await Promise.all([
    db().from('showcase_items').select('photo_path').in('photo_path', candidates),
    db().from('showcase_items').select('screenshot_path').in('screenshot_path', candidates),
  ]);
  if (photos.error || screenshots.error) return; // when unsure, keep the files
  const used = new Set([
    ...(photos.data ?? []).map((r: { photo_path: string | null }) => r.photo_path),
    ...(screenshots.data ?? []).map((r: { screenshot_path: string | null }) => r.screenshot_path),
  ]);
  await removeImages(candidates.filter((p) => !used.has(p)));
}

/** The database's own publish check, in words. */
function friendly(message: string): string {
  return message.includes('showcase_items_publish_ready')
    ? `To publish, the entry needs a name, title, review and the owner's agreement, and a screenshot if it has a website. ` +
        `A review without a website can only be published once supabase/migrations/${SHOWCASE_SITE_OPTIONAL_MIGRATION} has been run in the Supabase SQL editor.`
    : message;
}
