import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import {
  isAnalyticsOptedOut,
  setAnalyticsOptOut,
} from '../lib/analyticsTracker';

export function Footer({ personal, socials }) {
  const year = new Date().getFullYear();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [optedOut, setOptedOut] = useState(() => isAnalyticsOptedOut());

  const handleToggleOptOut = () => {
    const next = !optedOut;
    setAnalyticsOptOut(next);
    setOptedOut(next);
  };

  return (
    <footer className="echo-footer">
      <div className="echo-container echo-footer-inner">
        <span>
          © {year} {personal.name} ({personal.handle})
        </span>

        <div className="echo-footer-links">
          {socials.map((social) => (
            <a
              key={social.id}
              href={social.href}
              target={social.id === 'email' ? undefined : '_blank'}
              rel={social.id === 'email' ? undefined : 'noopener noreferrer'}
            >
              {social.label}
            </a>
          ))}
          <button
            type="button"
            className="echo-footer-privacy-btn"
            onClick={() => setPrivacyOpen(true)}
          >
            Privacy
          </button>
        </div>
      </div>

      {privacyOpen ? (
        <div
          className="echo-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-notice-title"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="echo-privacy-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="echo-privacy-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldCheck size={16} color="#10b981" aria-hidden="true" />
                <h2 id="privacy-notice-title" className="echo-privacy-title">
                  Privacy &amp; Visitor Analytics
                </h2>
              </div>
              <button
                type="button"
                className="echo-modal-close"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Close privacy notice"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <p className="echo-privacy-copy">
              This portfolio uses privacy-friendly, first-party anonymous analytics
              aligned with data minimization principles and the Philippine Data
              Privacy Act (RA 10173).
            </p>

            <ul className="echo-privacy-list">
              <li>
                Records only anonymous session IDs, sections viewed, browser/OS/device
                category, referrer domain, and approximate country/city.
              </li>
              <li>
                Never requests GPS location, never stores raw IP addresses or
                street-level coordinates, and never uses invasive fingerprinting.
              </li>
              <li>
                Analytics records are automatically subject to a 90-day retention
                policy.
              </li>
            </ul>

            <div className="echo-privacy-actions">
              <button
                type="button"
                className="echo-btn echo-btn--sm"
                onClick={handleToggleOptOut}
              >
                {optedOut ? 'Enable Anonymous Analytics' : 'Opt Out of Analytics'}
              </button>
              <span className="echo-eyebrow">
                Status: {optedOut ? 'Opted Out' : 'Active'}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </footer>
  );
}
