import { ArrowDownRight, Mail } from 'lucide-react';
import { SocialIcon } from './SocialIcon';
import { Magnet } from './reactbits/Magnet';

export function Hero({ personal, socials, ready }) {
  const initial = personal.name.trim().charAt(0).toUpperCase() || 'J';
  const nameChars = Array.from(personal.name);

  return (
    <section
      id="home"
      className={ready ? 'section section--hero hero-ready' : 'section section--hero'}
      aria-labelledby="hero-heading"
    >
      <div className="container hero-grid">
        <div>
          <p className="hero-greeting hero-stagger" style={{ '--hero-step': 0 }}>
            {personal.greeting}
          </p>

          <h1 id="hero-heading" className="hero-name" translate="no" aria-label={personal.name}>
            <span className="hero-name-line" aria-hidden="true">
              {nameChars.map((char, index) => {
                const isAccent = personal.name === 'Juan' && index >= 2;
                return (
                  <span key={`${char}-${index}`} className="hero-char-mask">
                    <span
                      className={isAccent ? 'hero-char hero-char--accent' : 'hero-char'}
                      style={{ '--char-index': index }}
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </span>
                  </span>
                );
              })}
            </span>
          </h1>

          <p className="hero-role hero-stagger" style={{ '--hero-step': 2 }}>
            {personal.role}
          </p>

          <p className="hero-intro hero-stagger" style={{ '--hero-step': 3 }}>
            {personal.intro}
          </p>

          <div className="hero-actions hero-stagger" style={{ '--hero-step': 4 }}>
            <Magnet padding={24} strength={5}>
              <a href="#projects" className="btn btn--primary">
                <span>View My Projects</span>
                <ArrowDownRight size={16} className="icon-shift-down" aria-hidden="true" />
              </a>
            </Magnet>
            <a href="#contact" className="btn btn--secondary">
              <Mail size={16} aria-hidden="true" />
              <span>Contact Me</span>
            </a>
          </div>

          <div className="hero-socials hero-stagger" style={{ '--hero-step': 5 }}>
            {socials.slice(0, 3).map((social) => (
              <a
                key={social.id}
                href={social.href}
                className="icon-link"
                aria-label={social.label}
                target={social.id === 'email' ? undefined : '_blank'}
                rel={social.id === 'email' ? undefined : 'noopener noreferrer'}
              >
                <SocialIcon id={social.id} size={18} />
              </a>
            ))}

            <span className="hero-status">
              <span className="status-dot" aria-hidden="true" />
              <span>{personal.availability}</span>
            </span>
          </div>
        </div>

        <div className="hero-portrait-wrap">
          <div className="hero-portrait-enter">
            <span className="portrait-accent-tl" aria-hidden="true" />
            <span className="portrait-accent-br" aria-hidden="true" />

            <figure className="portrait-frame">
              <div className="portrait-media">
                {personal.profileImage ? (
                  <img
                    src={personal.profileImage}
                    alt={personal.profileAlt}
                    width="360"
                    height="450"
                    fetchPriority="high"
                    className="portrait-image"
                  />
                ) : (
                  <div className="portrait-placeholder" role="img" aria-label={personal.profileAlt}>
                    <div className="portrait-monogram" aria-hidden="true">
                      {initial}
                    </div>
                    <p className="portrait-placeholder-title">Profile Photo Placeholder</p>
                    <p className="portrait-placeholder-hint">
                      Add your image in /public and set profileImage in portfolioData.js
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="portrait-caption">
                <span>{personal.location}</span>
                <span className="portrait-tag" translate="no">
                  BSIT
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
