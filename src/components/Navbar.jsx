import { useEffect, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

export function Navbar({
  personal,
  navigation,
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 12;
      setScrolled((prev) => (prev === next ? prev : next));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleNavClick = (id) => {
    onSelectSection?.(id);
    setMenuOpen(false);
  };

  return (
    <header className={scrolled ? 'site-header site-header--scrolled' : 'site-header'}>
      <div className="container nav-inner">
        <a
          href="#home"
          className="brand-link"
          translate="no"
          onClick={() => handleNavClick('home')}
        >
          <span>{personal.brandMark}</span>
          <span className="brand-dot" aria-hidden="true" />
        </a>

        <nav className="nav-desktop" aria-label="Primary navigation">
          <ul className="nav-list">
            {navigation.map((item) => {
              const id = item.href.slice(1);
              const isActive = activeSection === id;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className={isActive ? 'nav-link nav-link--active' : 'nav-link'}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNavClick(id)}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="nav-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          <a
            href={personal.resumeUrl}
            download={personal.resumeFilename}
            className="btn btn--secondary btn--sm nav-desktop"
          >
            <Download size={15} className="icon-shift-down" aria-hidden="true" />
            <span>Resume</span>
          </a>

          <button
            type="button"
            className="nav-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="mobile-navigation-drawer"
          className="mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <nav aria-label="Mobile links">
            <ul className="mobile-nav-list">
              {navigation.map((item, index) => {
                const id = item.href.slice(1);
                const isActive = activeSection === id;
                return (
                  <li
                    key={item.href}
                    className="mobile-nav-item"
                    style={{ '--stagger-index': index }}
                  >
                    <a
                      href={item.href}
                      className={
                        isActive ? 'mobile-nav-link mobile-nav-link--active' : 'mobile-nav-link'
                      }
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleNavClick(id)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mobile-drawer-footer">
            <a
              href={personal.resumeUrl}
              download={personal.resumeFilename}
              className="btn btn--primary"
              onClick={closeMenu}
            >
              <Download size={16} aria-hidden="true" />
              <span>Download Resume</span>
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
