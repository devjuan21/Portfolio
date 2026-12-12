import { useScrollReveal } from '../hooks/useScrollReveal';
import { TechIcon } from './TechIcon';

export function Skills({ skills }) {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section id="skills" className="section" aria-labelledby="skills-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="skills-heading" className="section-title">
            {skills.heading}
          </h2>
          <p className="section-description">{skills.description}</p>
        </div>

        <div className="skills-directory">
          {skills.categories.map((category, index) => (
            <div
              key={category.id}
              className="skills-row reveal-stagger"
              style={{ '--stagger-index': index }}
            >
              <h3 className="skills-category-title">{category.title}</h3>

              <ul className="skills-items-grid" aria-label={`${category.title} technologies`}>
                {category.items.map((tech) => (
                  <li key={tech.id} className="skills-tech-item">
                    <span className="skills-tech-icon">
                      <TechIcon id={tech.id} />
                    </span>
                    <span className="skills-tech-name" translate="no">
                      {tech.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
