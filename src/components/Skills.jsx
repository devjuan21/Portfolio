import { Fragment } from 'react';
import { motion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export function Skills({ skills }) {
  return (
    <section id="skills" className="echo-skills" aria-labelledby="skills-heading">
      <div className="echo-container">
        <div className="echo-section-head">
          <div>
            <p className="echo-eyebrow">{skills.eyebrow}</p>
            <motion.h2
              id="skills-heading"
              className="echo-section-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: EASE }}
            >
              {skills.heading}
            </motion.h2>
          </div>
        </div>

        <div className="echo-skills-list">
          {skills.categories.map((category, index) => (
            <motion.div
              key={category.id}
              className="echo-skill-row"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, delay: 0.06 * index, ease: EASE }}
            >
              <div className="echo-skill-meta">
                <span className="echo-skill-num">{category.number}</span>
                <span className="echo-skill-cat">{category.title}</span>
              </div>

              <div className="echo-skill-words">
                {category.items.map((item, itemIdx) => (
                  <Fragment key={item}>
                    <span className="echo-skill-word">{item}</span>
                    {itemIdx < category.items.length - 1 ? (
                      <span className="echo-skill-sep" aria-hidden="true">
                        /
                      </span>
                    ) : null}
                  </Fragment>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
