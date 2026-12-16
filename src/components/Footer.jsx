export function Footer({ personal, socials }) {
  const year = new Date().getFullYear();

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
        </div>
      </div>
    </footer>
  );
}
