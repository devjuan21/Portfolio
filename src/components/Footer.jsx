import { MapPin } from 'lucide-react';
import { SocialIcon } from './SocialIcon';

export function Footer({ personal, navigation, socials }) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand-group">
          <a href="#home" className="brand-link" translate="no">
            <span>{personal.brandMark}</span>
            <span className="brand-dot" aria-hidden="true" />
          </a>
          <p className="footer-copy">
            &copy; {year} {personal.name}. All rights reserved.
          </p>
          <p className="footer-location">
            <MapPin size={13} aria-hidden="true" />
            <span>{personal.location}</span>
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
          {socials.map((social) => {
            const isEmail = social.id === 'email';
            return (
              <a
                key={social.id}
                href={social.href}
                className="btn btn--secondary btn--sm"
                aria-label={isEmail ? `Email ${personal.email}` : `${social.label} profile`}
                target={isEmail ? undefined : '_blank'}
                rel={isEmail ? undefined : 'noopener noreferrer'}
              >
                <SocialIcon id={social.id} size={15} />
                <span>{social.label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
