import Image from 'next/image';
import { D } from '@/components/landing/theme';
import { normalizeSiteUrl, publicImageUrl, siteDomain, type ShowcaseInput } from '@/lib/showcase/shared';

const stripMarks = (text: string) => text.replace(/^["'„“”‚‘’»«]+|["'„“”‚‘’»«]+$/g, '').trim();

/**
 * The entry as the German homepage shows it, drawn the way src/components/landing/Landing.tsx
 * draws it (Work, Quote, Person, Visit): the screenshot, the owner's words, the photo only if
 * there is one (never initials), and the domain. An entry without a website shows as the
 * quote box next to the process steps. Keep the two in step when the landing changes.
 * (Landing's own pieces need the site's translations, which the admin does not load.)
 */
export function ShowcasePreview({ item }: { item: ShowcaseInput }) {
  const url = normalizeSiteUrl(item.site_url);
  const quote = stripMarks(item.quote);
  const role = [item.owner_title.trim(), item.business_name.trim()].filter(Boolean).join(', ');

  const words = (
    <>
      <blockquote lang="de" style={{ margin: 0, fontSize: 16.5, lineHeight: 1.5, fontWeight: 450, color: D.text }}>
        {quote ? `„${quote}“` : <span style={{ color: D.muted }}>The review appears here.</span>}
      </blockquote>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
        {item.photo_path && (
          <span style={{ position: 'relative', flex: 'none', width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', background: D.overlay }}>
            <Image src={publicImageUrl(item.photo_path)} alt="" fill sizes="44px" style={{ objectFit: 'cover' }} />
          </span>
        )}
        <span style={{ minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 15, fontWeight: 600, color: D.head }}>{item.owner_name || 'Owner name'}</span>
          {role && <span style={{ display: 'block', fontSize: 14, lineHeight: 1.45, color: D.body }}>{role}</span>}
        </span>
      </div>
    </>
  );

  return (
    <div data-testid="showcase-preview" style={{ background: D.bg, border: `1px solid ${D.edge}`, borderRadius: 8, padding: 20 }}>
      {url ? (
        <>
          <div style={{ position: 'relative', aspectRatio: '16 / 10', borderRadius: 8, overflow: 'hidden', border: `1px solid ${D.edge}`, background: D.raised }}>
            {item.screenshot_path ? (
              <Image src={publicImageUrl(item.screenshot_path)} alt="" fill sizes="400px" style={{ objectFit: 'cover', objectPosition: 'top' }} />
            ) : (
              <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 13, color: D.muted }}>No screenshot yet</span>
            )}
          </div>
          <div style={{ marginTop: 22 }}>{words}</div>
          <span style={{ display: 'inline-block', marginTop: 18, fontSize: 14.5, fontWeight: 600, color: D.link }}>
            {siteDomain(url)} ansehen{' '}
            {/* An svg, not "↗": Windows draws that character as a blue emoji. */}
            <svg width={12} height={12} viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px' }}>
              <path d="M3.5 8.5l5-5M4.5 3.5h4v4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </>
      ) : (
        <figure style={{ margin: 0, padding: 24, background: D.raised, border: `1px solid ${D.edge}`, borderRadius: 8 }}>{words}</figure>
      )}
    </div>
  );
}
