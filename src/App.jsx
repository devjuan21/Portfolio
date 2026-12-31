import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { PORTFOLIO_DATA } from './data/portfolioData';
import { useActiveSection } from './hooks/useActiveSection';
import { createPortfolioTracker } from './lib/analyticsTracker';
import { PageLoader } from './components/PageLoader';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { Projects } from './components/Projects';
import { Education } from './components/Education';
import { Certifications } from './components/Certifications';
import { Services } from './components/Services';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { RobotCompanion } from './components/RobotCompanion';

const AdminApp = lazy(() => import('./admin/AdminApp'));

const SECTION_IDS = [
  'home',
  'about',
  'skills',
  'projects',
  'education',
  'certifications',
  'services',
  'contact',
];

function isAdminPath() {
  if (typeof window === 'undefined') return false;
  return /^\/admin(\/|$)/i.test(window.location.pathname);
}

export default function App() {
  const [adminRoute, setAdminRoute] = useState(() => isAdminPath());
  const { activeSection, selectSection } = useActiveSection(SECTION_IDS);
  const [heroReady, setHeroReady] = useState(false);
  const trackerRef = useRef(null);

  useEffect(() => {
    const onPopState = () => setAdminRoute(isAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Public portfolio visitor analytics (never runs on /admin)
  useEffect(() => {
    if (adminRoute) return undefined;
    const tracker = createPortfolioTracker(activeSection);
    trackerRef.current = tracker;
    return () => {
      tracker.destroy();
      trackerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminRoute]);

  useEffect(() => {
    if (adminRoute) return;
    trackerRef.current?.trackSection(activeSection);
  }, [activeSection, adminRoute]);

  const handleLoaderComplete = useCallback(() => {
    setHeroReady(true);
  }, []);

  const handleBackToPortfolio = useCallback(() => {
    window.history.pushState({}, '', '/');
    setAdminRoute(false);
  }, []);

  if (adminRoute) {
    return (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100svh',
              backgroundColor: '#0b0b0d',
              color: '#f4f4f2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.8rem',
            }}
          >
            Loading Admin Console...
          </div>
        }
      >
        <AdminApp onBackToPortfolio={handleBackToPortfolio} />
      </Suspense>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <PageLoader
        brandMark={PORTFOLIO_DATA.personal.brandMark}
        onComplete={handleLoaderComplete}
      />

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        personal={PORTFOLIO_DATA.personal}
        navigation={PORTFOLIO_DATA.navigation}
        activeSection={activeSection}
        onSelectSection={selectSection}
      />

      <main id="main-content">
        <Hero personal={PORTFOLIO_DATA.personal} ready={heroReady} />
        <About about={PORTFOLIO_DATA.about} personal={PORTFOLIO_DATA.personal} />
        <Skills skills={PORTFOLIO_DATA.skills} />
        <Projects projects={PORTFOLIO_DATA.projects} />
        <Education education={PORTFOLIO_DATA.education} />
        <Certifications certifications={PORTFOLIO_DATA.certifications} />
        <Services services={PORTFOLIO_DATA.services} />
        <Contact
          contact={PORTFOLIO_DATA.contact}
          personal={PORTFOLIO_DATA.personal}
          socials={PORTFOLIO_DATA.socials}
        />
      </main>

      <Footer
        personal={PORTFOLIO_DATA.personal}
        socials={PORTFOLIO_DATA.socials}
      />

      <RobotCompanion ready={heroReady} />
    </MotionConfig>
  );
}
