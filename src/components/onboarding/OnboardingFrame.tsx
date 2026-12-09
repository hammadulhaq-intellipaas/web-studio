import { Footer } from '@/components/funnel/Footer';
import { SANS_STACK } from '@/components/funnel/tokens';

/**
 * Page chrome shared by every onboarding screen and the legal pages: the same page
 * background, type and footer as the configurator, so it all feels like one product.
 */
export function OnboardingFrame({ header, children }: { header: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      data-onboarding-root
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#F7F6FC',
        fontFamily: SANS_STACK,
        color: '#16112B',
      }}
    >
      {header}
      <main className="onb-main" style={{ flex: 1, width: '100%', maxWidth: 1140, margin: '0 auto', padding: '0 24px' }}>{children}</main>
      <Footer />
    </div>
  );
}
