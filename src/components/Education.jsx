import { useScrollReveal } from '../hooks/useScrollReveal';

export function Education({ education }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section id="education" className="section" aria-labelledby="education-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="education-heading" className="section-title">
            {education.heading}
          </h2>
          <p className="section-description">{education.description}</p>
        </div>

        <div className="education-timeline">
          <div className="education-rail" aria-hidden="true" />

          <div className="education-list">
            {education.entries.map((entry, index) => (
              <div key={entry.id} className="education-node">
                <span className="education-node-dot" aria-hidden="true" />
                <article
                  className="education-card reveal-stagger"
                  style={{ '--stagger-index': index }}
                >
                  <div className="education-head">
                    <div>
                      <h3 className="education-degree">{entry.degree}</h3>
                      <p className="education-institution">{entry.institution}</p>
                    </div>
                    <div className="education-meta">
                      <span className="education-period">{entry.period}</span>
                      <span>{entry.location}</span>
                      {entry.standing ? <span>{entry.standing}</span> : null}
                    </div>
                  </div>

                  <ul className="education-highlights" aria-label="Academic highlights">
                    {entry.highlights.map((item, idx) => (
                      <li key={idx} className="education-highlight-item">
                        <span className="feature-bullet" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
