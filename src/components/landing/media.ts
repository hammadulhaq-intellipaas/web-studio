import type { Locale } from '@/lib/types';
import { normalizeSiteUrl, siteDomain } from '@/lib/showcase/shared';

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
};

export interface SiteVideo {
  src: string;
  poster: string;
}

export function siteVideo(siteUrl: string | null | undefined): SiteVideo | null {
  const url = normalizeSiteUrl(siteUrl ?? '');
  if (!url) return null;
  const key = SITE_VIDEOS[siteDomain(url)];
  return key ? { src: `/landing/site-${key}.mp4`, poster: `/landing/site-${key}.jpg` } : null;
}

/**
 * The process film: one take of a made-up client (Lena Berger) from the first click to the
 * live site, in each language. `chapters` are the second marks where each process step
 * starts, in the order of `landing.process.steps`; they come from the recorder's scene list.
 */
export const PROCESS_FILM: Record<Locale, SiteVideo & { chapters: number[] }> = {
  de: { src: '/landing/process-de.mp4', poster: '/landing/process-de.jpg', chapters: [0, 9.8, 20.8, 26.5, 36.9, 47.9] },
  en: { src: '/landing/process-en.mp4', poster: '/landing/process-en.jpg', chapters: [0, 9.8, 20.7, 26.4, 36.9, 47.9] },
};
