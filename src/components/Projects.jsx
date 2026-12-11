import { ExternalLink, Github } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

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
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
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

  return (
    <section id="projects" className="section" aria-labelledby="projects-heading">
      <div ref={ref} className={isVisible ? 'container is-visible' : 'container'}>
        <div className="section-header reveal-heading">
          <h2 id="projects-heading" className="section-title">
            {projects.heading}
          </h2>
          <p className="section-description">{projects.description}</p>
        </div>

        <div className="projects-grid">
          {projects.items.map((project, index) => (
            <article
              key={project.id}
              className="project-card reveal-stagger"
              style={{ '--stagger-index': index }}
            >
              <div>
                <ProjectPreview project={project} />

                <div className="project-meta">
                  <span className="project-badge">{project.category}</span>
                </div>

                <h3 className="project-title" translate="no">
                  {project.title}
                </h3>

                {project.tagline ? (
                  <p className="project-tagline">{project.tagline}</p>
                ) : null}

                <p className="project-summary">{project.summary}</p>
              </div>

              <div className="project-footer">
                <div className="project-actions">
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--primary btn--sm"
                    aria-label={`Open ${project.title} Live Demo in a new tab`}
                  >
                    <span>Live Demo</span>
                    <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                  </a>

                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--secondary btn--sm"
                    aria-label={`Open ${project.title} GitHub repository in a new tab`}
                  >
                    <Github size={15} aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
