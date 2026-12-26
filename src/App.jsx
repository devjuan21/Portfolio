import { useCallback, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { PORTFOLIO_DATA } from './data/portfolioData';
import { useActiveSection } from './hooks/useActiveSection';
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

export default function App() {
  const { activeSection, selectSection } = useActiveSection(SECTION_IDS);
  const [heroReady, setHeroReady] = useState(false);

  const handleLoaderComplete = useCallback(() => {
    setHeroReady(true);
  }, []);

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
