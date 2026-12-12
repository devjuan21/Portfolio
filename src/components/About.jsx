import { useScrollReveal } from '../hooks/useScrollReveal';

export function About({ about }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="about-heading" className="section-title">
            About <span className="heading-accent">Me</span>
          </h2>
        </div>

        <div className="about-editorial-grid">
          <div className="about-copy">
            <p className="about-lead reveal-stagger" style={{ '--stagger-index': 0 }}>
              {about.lead}
            </p>
            {about.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="about-paragraph reveal-stagger"
                style={{ '--stagger-index': index + 1 }}
              >
                {paragraph}
              </p>
            ))}
          </div>

          <dl className="about-details" aria-label="Profile summary">
            {about.details.map((item, index) => (
              <div
                key={item.label}
                className="about-detail-row reveal-stagger"
                style={{ '--stagger-index': index + 1 }}
              >
                <dt className="about-detail-label">{item.label}</dt>
                <dd className="about-detail-value">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
