import { useMemo, useState } from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

const CATEGORIES = ['All', 'Web & App', 'Hardware'];

function ProjectPreview({ project }) {
  return (
    <div className="project-preview">
      <div className="project-preview-media">
        {project.image ? (
          <img
            src={project.image}
            alt={`${project.title} preview`}
            width="640"
            height="360"
            loading="lazy"
            className="project-preview-img"
          />
        ) : (
          <div className="project-schematic" aria-hidden="true">
            <div className="schematic-bar">
              <div className="schematic-dots">
                <span className="schematic-dot schematic-dot--accent" />
                <span className="schematic-dot" />
                <span className="schematic-dot" />
              </div>
              <span className="schematic-code" translate="no">
                {project.id}
              </span>
            </div>

            <div className="schematic-grid">
              {project.features.slice(0, 3).map((feature, idx) => (
                <div
                  key={feature}
                  className={
                    idx === 0 ? 'schematic-block schematic-block--accent' : 'schematic-block'
                  }
                >
                  <span
                    className={
                      idx === 0 ? 'schematic-line schematic-line--accent' : 'schematic-line'
                    }
                  />
                  <span className="schematic-line schematic-line--short" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Projects({ projects }) {
  const { ref, isVisible } = useScrollReveal();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [pendingLinkNotice, setPendingLinkNotice] = useState(null);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return projects.items;
    return projects.items.filter((item) => item.category === selectedCategory);
  }, [projects.items, selectedCategory]);

  const handleUnavailableClick = (projectId, linkType) => {
    setPendingLinkNotice({
      projectId,
      message: `${linkType} link is not published yet. Add your real URL in src/data/portfolioData.js when ready.`,
    });
  };

  return (
    <section id="projects" className="section" aria-labelledby="projects-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="projects-toolbar reveal-heading">
          <div className="section-header">
            <h2 id="projects-heading" className="section-title">
              {projects.heading}
            </h2>
            <p className="section-description">{projects.description}</p>
          </div>

          <div className="filter-group" role="group" aria-label="Filter projects by category">
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  className={isActive ? 'filter-btn filter-btn--active' : 'filter-btn'}
                  aria-pressed={isActive}
                  onClick={() => {
                    setSelectedCategory(category);
                    setPendingLinkNotice(null);
                  }}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="projects-grid">
          {filteredItems.map((project, index) => {
            const isFeatured = project.featured && selectedCategory === 'All';
            const noticeForCard =
              pendingLinkNotice && pendingLinkNotice.projectId === project.id
                ? pendingLinkNotice.message
                : null;

            return (
              <article
                key={`${selectedCategory}-${project.id}`}
                className={
                  isFeatured
                    ? 'project-card project-card--featured reveal-stagger project-card-enter'
                    : 'project-card reveal-stagger project-card-enter'
                }
                style={{ '--stagger-index': index }}
              >
                <div>
                  <ProjectPreview project={project} />

                  <div className="project-meta">
                    <span className="project-badge">{project.category}</span>
                    <span className="project-status">{project.status}</span>
                  </div>

                  <h3 className="project-title">{project.title}</h3>
                  <p className="project-summary">{project.summary}</p>

                  <ul className="project-features" aria-label={`${project.title} key features`}>
                    {project.features.map((feature) => (
                      <li key={feature} className="project-feature-item">
                        <span className="feature-bullet" aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="project-footer">
                  <ul className="tech-tags" aria-label="Technologies used">
                    {project.technologies.map((tech) => (
                      <li key={tech} className="tech-tag" translate="no">
                        {tech}
                      </li>
                    ))}
                  </ul>

                  <div className="project-actions">
                    {project.liveUrl ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--primary btn--sm"
                      >
                        <span>Live Demo</span>
                        <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => handleUnavailableClick(project.id, 'Live Demo')}
                      >
                        <span>Live Demo</span>
                        <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                      </button>
                    )}

                    {project.repoUrl ? (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--secondary btn--sm"
                      >
                        <Code2 size={15} aria-hidden="true" />
                        <span>Source Code</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => handleUnavailableClick(project.id, 'Source Code')}
                      >
                        <Code2 size={15} aria-hidden="true" />
                        <span>Source Code</span>
                      </button>
                    )}
                  </div>

                  {noticeForCard ? (
                    <p className="project-link-note" role="status" aria-live="polite">
                      {noticeForCard}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
