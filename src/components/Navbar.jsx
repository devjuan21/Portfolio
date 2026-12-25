import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

export function Navbar({ personal, navigation, activeSection, onSelectSection }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overPaper, setOverPaper] = useState(true);

  useEffect(() => {
    const paperSections = Array.from(document.querySelectorAll('[data-surface="paper"]'));
    if (paperSections.length === 0) return undefined;

    let rafId = 0;
    const probeY = 36; // vertical midpoint of the 72px fixed navbar

    const evaluateSurface = () => {
      rafId = 0;
      const isPaperUnderNav = paperSections.some((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top <= probeY && rect.bottom >= probeY;
      });
      setOverPaper((prev) => (prev === isPaperUnderNav ? prev : isPaperUnderNav));
    };

    const scheduleEvaluate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(evaluateSurface);
    };

    evaluateSurface();
    window.addEventListener('scroll', scheduleEvaluate, { passive: true });
    window.addEventListener('resize', scheduleEvaluate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleEvaluate);
      window.removeEventListener('resize', scheduleEvaluate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const handleLinkClick = (href) => {
    const id = href.replace('#', '');
    onSelectSection?.(id);
    setDrawerOpen(false);
  };

  return (
    <>
      <header className={overPaper ? 'echo-nav echo-nav--paper' : 'echo-nav echo-nav--dark'}>
        <div className="echo-nav-inner">
          <a
            href="#home"
            className="echo-brand"
            onClick={() => handleLinkClick('#home')}
          >
            {personal.brandMark}
          </a>

          <nav aria-label="Primary navigation" className="echo-nav-links">
            {navigation.map((item) => {
              const id = item.href.replace('#', '');
              const isActive = activeSection === id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={isActive ? 'echo-nav-link echo-nav-link--active' : 'echo-nav-link'}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleLinkClick(item.href)}
                >
                  {item.label}
                  {isActive ? (
                    <motion.span
                      layoutId="echo-nav-underline"
                      className="echo-nav-indicator"
                      transition={{ duration: 0.3, ease: EASE }}
                    />
                  ) : null}
                </a>
              );
            })}
          </nav>

          <div className="echo-nav-actions">
            <a
              href={personal.resumeUrl}
              download={personal.resumeFilename}
              className="echo-nav-resume"
            >
              <span>Resume</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>

            <button
              type="button"
              className="echo-nav-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen ? (
          <motion.div
            key="echo-drawer"
            className="echo-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: '-6%' }}
            animate={{ opacity: 1, y: '0%' }}
            exit={{ opacity: 0, y: '-6%' }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="echo-drawer-top">
              <span className="echo-brand">{personal.brandMark}</span>
              <button
                type="button"
                className="echo-nav-menu-btn"
                style={{ display: 'inline-flex' }}
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <nav className="echo-drawer-links" aria-label="Mobile navigation links">
              {navigation.map((item, idx) => {
                const id = item.href.replace('#', '');
                const isActive = activeSection === id;
                return (
                  <motion.a
                    key={item.href}
                    href={item.href}
                    className={
                      isActive ? 'echo-drawer-link echo-drawer-link--active' : 'echo-drawer-link'
                    }
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: 0.05 * idx, ease: EASE }}
                    onClick={() => handleLinkClick(item.href)}
                  >
                    {item.label}
                  </motion.a>
                );
              })}
            </nav>

            <div className="echo-drawer-foot">
              <span>{personal.location}</span>
              <a
                href={personal.resumeUrl}
                download={personal.resumeFilename}
                onClick={() => setDrawerOpen(false)}
              >
                Resume ↗
              </a>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
