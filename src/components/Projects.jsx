import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Github } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

function ProjectPreview({ project, theme }) {
  const previewSrc = project.images
    ? project.images[theme] || project.images.dark
    : project.image;

  return (
    <div className="work-preview">
      <div className="work-preview-media">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={`${project.title} preview`}
            width="640"
            height="360"
            loading="lazy"
            draggable={false}
            className="work-preview-img"
          />
        ) : (
          <div className="work-placeholder" aria-hidden="true">
            <span className="work-placeholder-num" translate="no">
              {project.number}
            </span>
            <span className="work-placeholder-status">{project.status || 'Coming Soon'}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function Projects({ projects, theme = 'dark' }) {
  const { ref: sectionRef, isVisible: sectionVisible } = useScrollReveal();
  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const rafRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [isDragging, setIsDragging] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(projects.items.length > 1);

  const syncTrackVisuals = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const { scrollLeft, scrollWidth, clientWidth } = track;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const nextPrev = scrollLeft > 4;
    const nextNext = maxScroll > 4 && scrollLeft < maxScroll - 4;

    setCanScrollPrev((prev) => (prev === nextPrev ? prev : nextPrev));
    setCanScrollNext((prev) => (prev === nextNext ? prev : nextNext));

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let closestIdx = 0;
    let closestDist = Infinity;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;

      const cardLeft = card.offsetLeft;
      const cardWidth = card.offsetWidth || 1;
      const cardRight = cardLeft + cardWidth;

      const dist = Math.abs(cardLeft - scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }

      if (prefersReducedMotion) {
        card.style.setProperty('--card-opacity', '1');
        card.style.setProperty('--card-scale', '1');
        return;
      }

      // Compute visible fraction of this card inside the horizontal viewport
      const overlap = Math.max(
        0,
        Math.min(cardRight, scrollLeft + clientWidth) - Math.max(cardLeft, scrollLeft)
      );
      const visibilityRatio = clamp(overlap / cardWidth, 0, 1);

      // Smoothly ramp opacity 0 -> 1 as card enters, 1 near center, 1 -> 0 as it exits
      const opacity = smoothstep(0.06, 0.88, visibilityRatio);
      const scale = 0.965 + 0.035 * opacity;

      card.style.setProperty('--card-opacity', opacity.toFixed(3));
      card.style.setProperty('--card-scale', scale.toFixed(4));
    });

    setActiveIndex((prev) => (prev === closestIdx ? prev : closestIdx));
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      syncTrackVisuals();
    });
  }, [syncTrackVisuals]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    // Initial synchronous calculation so visible cards never flicker on load
    syncTrackVisuals();
    const initRaf = window.requestAnimationFrame(syncTrackVisuals);

    track.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });

    return () => {
      track.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      window.cancelAnimationFrame(initRaf);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [syncTrackVisuals, scheduleSync, projects.items.length]);

  const scrollToCard = useCallback(
    (targetIndex) => {
      const track = trackRef.current;
      const clamped = Math.max(0, Math.min(targetIndex, projects.items.length - 1));
      const targetCard = cardRefs.current[clamped];
      if (!track || !targetCard) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      track.scrollTo({
        left: targetCard.offsetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    },
    [projects.items.length]
  );

  const handlePrev = () => scrollToCard(activeIndex - 1);
  const handleNext = () => scrollToCard(activeIndex + 1);

  const handlePointerDown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (event.target.closest('a, button')) return;

    const track = trackRef.current;
    if (!track) return;

    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: track.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
    track.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragStateRef.current.active) return;
    const track = trackRef.current;
    if (!track) return;

    const deltaX = event.clientX - dragStateRef.current.startX;
    if (Math.abs(deltaX) > 6) {
      dragStateRef.current.moved = true;
    }
    track.scrollLeft = dragStateRef.current.scrollLeft - deltaX;
  };

  const endDrag = (event) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);

    const track = trackRef.current;
    if (track && event.pointerId !== undefined) {
      try {
        if (track.hasPointerCapture?.(event.pointerId)) {
          track.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
  };

  const handleTrackClickCapture = (event) => {
    if (dragStateRef.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      dragStateRef.current.moved = false;
    }
  };

  const handleTrackKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      handleNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      handlePrev();
    }
  };

  const isMultiTrack = projects.items.length > 2;

  return (
    <section id="projects" className="section" aria-labelledby="projects-heading">
      <div
        ref={sectionRef}
        className={sectionVisible ? 'container is-visible' : 'container'}
      >
        <div className="projects-toolbar reveal-heading">
          <div className="section-header">
            <h2 id="projects-heading" className="section-title">
              Selected <span className="heading-accent">Work</span>
            </h2>
            <p className="section-description">{projects.description}</p>
          </div>

          <div className="carousel-controls" aria-label="Projects navigation controls">
            {projects.items.length > 1 ? (
              <div className="carousel-dots" role="tablist" aria-label="Select project">
                {projects.items.map((project, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={`View ${project.title}`}
                      className={isCurrent ? 'carousel-dot carousel-dot--active' : 'carousel-dot'}
                      onClick={() => scrollToCard(idx)}
                    />
                  );
                })}
              </div>
            ) : null}

            <div className="carousel-arrows">
              <button
                type="button"
                className="carousel-arrow-btn"
                onClick={handlePrev}
                disabled={!canScrollPrev}
                aria-label="Previous project"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="carousel-arrow-btn"
                onClick={handleNext}
                disabled={!canScrollNext}
                aria-label="Next project"
              >
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          className={[
            'projects-track reveal-stagger',
            isMultiTrack ? 'projects-track--multi' : '',
            isDragging ? 'projects-track--dragging' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ '--stagger-index': 1 }}
          role="region"
          aria-roledescription="horizontal showcase"
          aria-label="Selected work showcase"
          tabIndex={0}
          onKeyDown={handleTrackKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={handleTrackClickCapture}
        >
          {projects.items.map((project, index) => (
            <article
              key={project.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              className="work-item work-item--fade"
              onFocusCapture={() => scrollToCard(index)}
            >
              <div>
                <ProjectPreview project={project} theme={theme} />

                <div className="work-header-row">
                  <span className="work-number" translate="no">
                    {project.number}
                  </span>
                  {project.status ? (
                    <span className="work-status">{project.status}</span>
                  ) : null}
                </div>

                <h3 className="work-title" translate="no">
                  {project.title}
                </h3>

                {project.tagline ? (
                  <p className="work-tagline">{project.tagline}</p>
                ) : null}

                {project.summary ? (
                  <p className="work-summary">{project.summary}</p>
                ) : null}
              </div>

              {!project.isPlaceholder && (project.liveUrl || project.repoUrl) ? (
                <div className="work-links">
                  {project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link"
                      aria-label={`Open ${project.title} Live Demo in a new tab`}
                    >
                      <span>Live Demo</span>
                      <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                    </a>
                  ) : null}

                  {project.repoUrl ? (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="editorial-link"
                      aria-label={`Open ${project.title} GitHub repository in a new tab`}
                    >
                      <Github size={15} aria-hidden="true" />
                      <span>GitHub</span>
                    </a>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
