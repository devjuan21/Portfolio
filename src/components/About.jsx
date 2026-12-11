import { useScrollReveal } from '../hooks/useScrollReveal';

export function About({ about }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section id="about" className="section" aria-labelledby="about-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="about-heading" className="section-title">
            {about.heading}
          </h2>
        </div>

        <div className="about-grid">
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

          <div className="highlights-grid" aria-label="Key highlights">
            {about.highlights.map((item, index) => (
              <div
                key={item.label}
                className="highlight-card reveal-stagger"
                style={{ '--stagger-index': index + 1 }}
              >
                <span className="highlight-value">{item.value}</span>
                <span className="highlight-label">{item.label}</span>
                <span className="highlight-detail">{item.detail}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
