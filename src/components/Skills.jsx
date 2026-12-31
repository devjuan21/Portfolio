import { motion } from 'framer-motion';
import { TechIcon } from './TechIcon';

const EASE = [0.22, 1, 0.36, 1];

const ICON_ID_MAP = {
  HTML: 'html5',
  CSS: 'css3',
  JavaScript: 'javascript',
  React: 'react',
  PHP: 'php',
  MySQL: 'mysql',
  'Node.js': 'nodejs',
  Supabase: 'supabase',
  Firebase: 'firebase',
  Python: 'python',
  'C/C++': 'cpp',
  Arduino: 'arduino',
  ESP32: 'esp32',
  Git: 'git',
  GitHub: 'github',
  'VS Code': 'vscode',
  Cursor: 'cursor',
  Figma: 'figma',
  Canva: 'canva',
};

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

              <ul className="echo-skill-logos" aria-label={category.title}>
                {category.items.map((item) => {
                  const iconId = ICON_ID_MAP[item] || item.toLowerCase();
                  return (
                    <li key={item} className="echo-skill-logo-item" title={item}>
                      <span className="echo-skill-logo-icon">
                        <TechIcon id={iconId} size={36} />
                      </span>
                      <span className="echo-skill-logo-name">{item}</span>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
