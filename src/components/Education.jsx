import { useScrollReveal } from '../hooks/useScrollReveal';

export function Education({ education }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section id="education" className="section" aria-labelledby="education-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header editorial-section-header reveal-heading">
          <h2 id="education-heading" className="section-title">
            {education.heading}
          </h2>
        </div>

        <ol className="editorial-timeline" aria-label="Educational history">
          {education.entries.map((entry, index) => (
            <li
              key={entry.id}
              className="editorial-entry reveal-stagger"
              style={{ '--stagger-index': index }}
            >
              <div className="editorial-date-col">
                <span className="editorial-marker" aria-hidden="true" />
                <div className="editorial-date-stack">
                  {entry.level ? (
                    <span className="editorial-level">{entry.level}</span>
                  ) : null}
                  <span className="editorial-period">{entry.period}</span>
                </div>
              </div>

              <div className="editorial-details-col">
                <h3 className="editorial-institution">{entry.institution}</h3>
                <p className="editorial-degree">{entry.degree}</p>
                {entry.location ? (
                  <p className="editorial-location">{entry.location}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
