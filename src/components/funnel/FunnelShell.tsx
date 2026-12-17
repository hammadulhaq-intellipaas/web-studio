'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { SANS_STACK } from '@/components/funnel/tokens';
import type { ShowcaseItem } from '@/lib/showcase/shared';
import type { Catalog } from '@/lib/types';
import { useFunnel } from '@/stores/funnel';
import { CatalogProvider } from './CatalogContext';
import { useSessionSync } from './useSessionSync';
import { Header } from './Header';
import { Footer } from './Footer';
import { Landing, type LandingView } from '@/components/landing/Landing';
import { PersonaStep } from './PersonaStep';
import { QuestionsStep } from './QuestionsStep';
import { ConfiguratorStep } from './ConfiguratorStep';
import { LeadStep } from './LeadStep';
import { DoneScreen } from './DoneScreen';
import { QuoteBanner } from './QuoteBanner';
import { UnsavedChangesBar } from './UnsavedChangesBar';

export function FunnelShell({
  catalog,
  teamEmail = null,
  showcase = [],
  view = 'home',
  referral = null,
}: {
  catalog: Catalog;
  teamEmail?: string | null;
  /** Published showcase entries, for the landing page. */
  showcase?: ShowcaseItem[];
  /** Which landing page: the homepage or the one for leisure venues (/leisure). */
  view?: LandingView;
  /** A known referral from the link (`?ref=roller`), already validated on the server. */
  referral?: string | null;
}) {
  const step = useFunnel((s) => s.step);
  const setTeamMode = useFunnel((s) => s.setTeamMode);
  const setReferral = useFunnel((s) => s.setReferral);
  // Adopts/restores the shareable session and mirrors state to the server.
  useSessionSync();
  // A signed-in team member (verified server-side on the page) edits quotes in team mode.
  useEffect(() => {
    setTeamMode(!!teamEmail);
  }, [teamEmail, setTeamMode]);
  // Only ever set, never cleared: a referred visitor who comes back without the link still counts.
  useEffect(() => {
    if (referral) setReferral(referral);
  }, [referral, setReferral]);
  // Avoid hydration mismatches: the persisted store only exists client-side,
  // so the server (and first client render) always shows the intro.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // The landing page is its own dark page with its own header and footer. The server and the
  // first client render always show it; the configurator steps after it use the light shell below.
  if (!hydrated || step === 'intro') {
    return (
      <CatalogProvider catalog={catalog}>
        <Landing catalog={catalog} showcase={showcase} showAdminLink={!!teamEmail} view={view} />
      </CatalogProvider>
    );
  }

  return (
    <CatalogProvider catalog={catalog}>
    <div
      data-funnel-root
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#F7F6FC',
        fontFamily: SANS_STACK,
        color: '#16112B',
      }}
    >
      <Header />
      <QuoteBanner catalog={catalog} />
      <main style={{ flex: 1, width: '100%', maxWidth: 1140, margin: '0 auto', padding: '0 24px' }}>
        {step === 'persona' ? (
          <PersonaStep catalog={catalog} />
        ) : step === 'questions' ? (
          <QuestionsStep catalog={catalog} />
        ) : step === 'config' ? (
          <ConfiguratorStep catalog={catalog} />
        ) : step === 'lead' ? (
          <LeadStep catalog={catalog} />
        ) : (
          <DoneScreen catalog={catalog} />
        )}
      </main>
      <Footer showAdminLink={!!teamEmail} />
      <UnsavedChangesBar />
    </div>
    </CatalogProvider>
  );
}
