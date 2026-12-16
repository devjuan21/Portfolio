import { motion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export function Education({ education }) {
  return (
    <section id="education" className="echo-education" aria-labelledby="education-heading">
      <div className="echo-container">
        <div className="echo-section-head">
          <div>
            <p className="echo-eyebrow">{education.eyebrow}</p>
            <motion.h2
              id="education-heading"
              className="echo-section-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: EASE }}
            >
              {education.heading}
            </motion.h2>
          </div>
        </div>

        <div className="echo-edu-list">
          {education.entries.map((entry, index) => (
            <motion.article
              key={entry.id}
              className="echo-edu-row"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.08 * index, ease: EASE }}
            >
              <div>
                <p className="echo-edu-period">{entry.period}</p>
                <span className="echo-edu-level">{entry.level}</span>
              </div>

              <div>
                <h3 className="echo-edu-school">{entry.institution}</h3>
                <p className="echo-edu-degree">{entry.degree}</p>
                <p className="echo-edu-location">{entry.location}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
