import { useScrollReveal } from '../hooks/useScrollReveal';
import { SocialIcon } from './SocialIcon';

const INSTAGRAM_LINK = {
  id: 'instagram',
  label: 'Instagram',
  href: 'https://www.instagram.com/jvee.prz/',
};

export function Footer({ personal, navigation, socials }) {
  const { ref } = useScrollReveal({ threshold: 0.05, rootMargin: '0px 0px 0px 0px' });
  const year = new Date().getFullYear();

  const github = socials.find((item) => item.id === 'github');
  const linkedin = socials.find((item) => item.id === 'linkedin');
  const footerSocials = [github, linkedin, INSTAGRAM_LINK].filter(
    (item) => item && Boolean(item.href)
  );

  return (
    <footer ref={ref} className="site-footer">
      <div className="container footer-inner reveal-stagger" style={{ '--stagger-index': 0 }}>
        <div className="footer-brand-group">
          <a href="#home" className="brand-link" translate="no">
            <span>{personal.brandMark}</span>
            <span className="brand-dot" aria-hidden="true" />
          </a>
          <p className="footer-copy">
            &copy; {year} {personal.name}. All rights reserved.
          </p>
        </div>

        <nav className="footer-nav" aria-label="Footer navigation">
          {navigation.map((item) => (
            <a key={item.href} href={item.href} className="footer-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="footer-socials" aria-label="Social links">
          {footerSocials.map((social) => (
            <a
              key={social.id}
              href={social.href}
              className="footer-social-link"
              aria-label={`Open ${social.label} profile in a new tab`}
              title={social.label}
              target="_blank"
              rel="noopener noreferrer"
            >
              <SocialIcon id={social.id} size={16} />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
