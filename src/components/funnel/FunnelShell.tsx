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
import { Landing } from '@/components/landing/Landing';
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
}: {
  catalog: Catalog;
  teamEmail?: string | null;
  /** Published showcase entries, for the landing page. */
  showcase?: ShowcaseItem[];
}) {
  const step = useFunnel((s) => s.step);
  const setTeamMode = useFunnel((s) => s.setTeamMode);
  // Adopts/restores the shareable session and mirrors state to the server.
  useSessionSync();
  // A signed-in team member (verified server-side on the page) edits quotes in team mode.
  useEffect(() => {
    setTeamMode(!!teamEmail);
  }, [teamEmail, setTeamMode]);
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
        <Landing catalog={catalog} showcase={showcase} showAdminLink={!!teamEmail} />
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
