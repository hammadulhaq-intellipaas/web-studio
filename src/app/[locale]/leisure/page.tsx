import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicCatalog } from '@/lib/catalog';
import { asReferral } from '@/lib/questions';
import { actorEmail, currentActor } from '@/lib/quotes/actor';
import { FunnelShell } from '@/components/funnel/FunnelShell';
import { loadPublishedShowcaseCached } from '@/lib/showcase/store';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return { title: t('leisureTitle'), description: t('leisureDescription') };
}

/**
 * The homepage for leisure venues, the link Roller's account executives send
 * (/en/leisure?ref=roller). Same page and configurator, but the hero speaks to venues, the
 * leisure band comes first and "start" opens with Leisure & attractions already chosen. A
 * known `ref` is remembered and tagged on the lead, so referrals can be reported back.
 */
export default async function LeisurePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
}) {
  const { locale } = await params;
  const { ref } = await searchParams;
  setRequestLocale(locale);
  const [catalog, actor, showcase] = await Promise.all([getPublicCatalog(), currentActor(), loadPublishedShowcaseCached()]);

  return (
    <FunnelShell
      catalog={catalog}
      teamEmail={actorEmail(actor)}
      showcase={showcase}
      view="leisure"
      referral={asReferral(Array.isArray(ref) ? ref[0] : ref)}
    />
  );
}
