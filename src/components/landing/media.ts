import type { Locale } from '@/lib/types';
import { normalizeSiteUrl, siteDomain, type ShowcaseItem } from '@/lib/showcase/shared';

/**
 * The recordings on the landing page, served from /public/landing. They are made with the
 * frame-by-frame Playwright recorder (Dec 2026), not uploaded through the admin: a new client
 * site gets a video by recording it and adding its domain here. A site without a video still
 * shows in the hero, with its screenshot.
 */
const SITE_VIDEOS: Record<string, string> = {
  'functional-med.de': 'fm',
  'bloommothers.de': 'bloom',
  'agenturartz.de': 'artz',
  'intellipaas.io': 'ip',
};

/**
 * Our own websites in the hero reel, after the clients (17 Dec 2026). They have no review, so
 * they are not showcase entries (publishing one needs a review and the owner's agreement); the
 * reel shows the name and the link instead of a quote. A showcase entry for the same domain
 * takes its place.
 */
export const OWN_SITES: ShowcaseItem[] = [
  {
    id: 'own-intellipaas',
    site_url: 'https://intellipaas.io',
    business_name: 'IntelliPaaS',
    owner_name: '',
    owner_title: '',
    quote: '',
    quote_en: '',
    owner_title_en: '',
    photo_path: null,
    screenshot_path: null,
    screenshot_at: null,
    consent_at: null,
    consent_by: null,
    published: true,
    sort: 1000,
    updated_at: null,
    updated_by: null,
  },
];

export interface SiteVideo {
  src: string;
  poster: string;
}

/** A site recording also comes as a 640 px copy for phones (`-sm`, made with ffmpeg). */
export interface SiteRecording extends SiteVideo {
  small: string;
}

export function siteVideo(siteUrl: string | null | undefined): SiteRecording | null {
  const url = normalizeSiteUrl(siteUrl ?? '');
  if (!url) return null;
  const key = SITE_VIDEOS[siteDomain(url)];
  return key ? { src: `/landing/site-${key}.mp4`, small: `/landing/site-${key}-sm.mp4`, poster: `/landing/site-${key}.jpg` } : null;
}

/**
 * The process film: one take of a made-up client (Lena Berger) from the first click to the
 * live site, in each language. `chapters` are the second marks where each process step
 * starts, in the order of `landing.process.steps`; they come from the recorder's scene list.
 */
export const PROCESS_FILM: Record<Locale, SiteVideo & { chapters: number[] }> = {
  de: { src: '/landing/process-de.mp4', poster: '/landing/process-de.webp', chapters: [0, 9.8, 20.8, 26.5, 36.9, 47.9] },
  en: { src: '/landing/process-en.mp4', poster: '/landing/process-en.webp', chapters: [0, 9.8, 20.7, 26.4, 36.9, 47.9] },
};

/**
 * The park map example in the leisure section (19 Dec 2026): an interactive park map, a
 * plan-your-visit page and the ticket checkout, from a redesign Matt shared of a real water
 * park. The venue must not be recognisable: scripts/landing-video/rec-park.mjs swaps its logo,
 * name, address, phone and email for placeholders before recording, and stops if any is left.
 */
export const LEISURE_DEMO: SiteRecording | null = {
  src: '/landing/leisure-park.mp4',
  small: '/landing/leisure-park-sm.mp4',
  poster: '/landing/leisure-park.webp',
};
