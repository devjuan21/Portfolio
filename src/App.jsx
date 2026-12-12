import { useCallback, useState } from 'react';
import { PORTFOLIO_DATA } from './data/portfolioData';
import { useActiveSection } from './hooks/useActiveSection';
import { useTheme } from './hooks/useTheme';
import { PageLoader } from './components/PageLoader';
import { ThemeTransitionLayer } from './components/ThemeTransitionLayer';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Skills } from './components/Skills';
import { Projects } from './components/Projects';
import { Education } from './components/Education';
import { Certifications } from './components/Certifications';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { ScrollToTop } from './components/ScrollToTop';

const SECTION_IDS = ['home', 'about', 'skills', 'projects', 'certifications', 'contact'];

export default function App() {
  const { activeSection, selectSection } = useActiveSection(SECTION_IDS);
  const { theme, displayTheme, transition, toggleTheme } = useTheme();
  const [heroReady, setHeroReady] = useState(false);

  const handleLoaderComplete = useCallback(() => {
    setHeroReady(true);
  }, []);

  return (
    <>
      <PageLoader
        brandMark={PORTFOLIO_DATA.personal.brandMark}
        onComplete={handleLoaderComplete}
      />

      <ThemeTransitionLayer transition={transition} />

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        personal={PORTFOLIO_DATA.personal}
        navigation={PORTFOLIO_DATA.navigation}
        activeSection={activeSection}
        onSelectSection={selectSection}
        theme={displayTheme}
        onToggleTheme={toggleTheme}
      />

      <main id="main-content">
        <Hero
          personal={PORTFOLIO_DATA.personal}
          socials={PORTFOLIO_DATA.socials}
          ready={heroReady}
        />
        <About about={PORTFOLIO_DATA.about} />
        <Skills skills={PORTFOLIO_DATA.skills} />
        <Projects projects={PORTFOLIO_DATA.projects} theme={theme} />
        <Education education={PORTFOLIO_DATA.education} />
        <Certifications certifications={PORTFOLIO_DATA.certifications} />
        <Contact
          contact={PORTFOLIO_DATA.contact}
          personal={PORTFOLIO_DATA.personal}
          socials={PORTFOLIO_DATA.socials}
        />
      </main>

      <Footer
        personal={PORTFOLIO_DATA.personal}
        navigation={PORTFOLIO_DATA.navigation}
        socials={PORTFOLIO_DATA.socials}
      />

      <ScrollToTop />
    </>
  );
}
