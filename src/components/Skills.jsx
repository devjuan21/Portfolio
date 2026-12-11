import { Cpu, Database, Layout, Wrench } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

function CategoryIcon({ name }) {
  switch (name) {
    case 'layout':
      return <Layout size={19} aria-hidden="true" />;
    case 'database':
      return <Database size={19} aria-hidden="true" />;
    case 'cpu':
      return <Cpu size={19} aria-hidden="true" />;
    default:
      return <Wrench size={19} aria-hidden="true" />;
  }
}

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

        <div className="skills-grid">
          {skills.categories.map((category, index) => (
            <article
              key={category.id}
              className="skill-card reveal-stagger"
              style={{ '--stagger-index': index }}
            >
              <div className="skill-card-head">
                <div
                  className="skill-icon-box skill-icon-anim"
                  style={{ '--stagger-index': index }}
                >
                  <CategoryIcon name={category.icon} />
                </div>
                <div>
                  <h3 className="skill-card-title">{category.title}</h3>
                  <p className="skill-card-summary">{category.summary}</p>
                </div>
              </div>

              <ul className="skill-list" aria-label={`${category.title} skills`}>
                {category.items.map((item) => (
                  <li key={item} className="skill-item" translate="no">
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
