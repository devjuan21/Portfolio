import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];
const TRANSITION_LOCK_MS = 420;

const imageVariants = {
  enter: (dir) => ({
    opacity: 0,
    scale: 1.04,
    clipPath:
      dir >= 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)',
  }),
  center: {
    opacity: 1,
    scale: 1,
    clipPath: 'inset(0% 0% 0% 0%)',
    transition: { duration: 0.72, ease: EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.38, ease: EASE },
  },
};

const infoContainerVariants = {
  enter: {},
  center: {
    transition: {
      staggerChildren: 0.065,
      delayChildren: 0.08,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.03,
      staggerDirection: -1,
    },
  },
};

const infoItemVariants = {
  enter: { opacity: 0, y: 18 },
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE },
  },
  exit: {
    opacity: 0,
    y: -14,
    transition: { duration: 0.3, ease: EASE },
  },
};

export function Projects({ projects }) {
  const items = projects.items || [];
  const prefersReduced = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [previewModes, setPreviewModes] = useState({});
  const [inspected, setInspected] = useState(null);

  const sectionRef = useRef(null);
  const lockTimerRef = useRef(null);
  const isLockedRef = useRef(false);
  const swipeStartRef = useRef({ x: 0, y: 0, active: false });

  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const returnFocusRef = useRef(null);

  const count = items.length;
  const activeProject = items[activeIndex] || items[0];
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < count - 1;

  const prevIndexRef = useRef(0);

  // Notify global floating presenter when visitor switches projects in the carousel
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (prevIndexRef.current === activeIndex) return;
    prevIndexRef.current = activeIndex;
    const current = items[activeIndex];
    if (current) {
      window.dispatchEvent(
        new CustomEvent('portfolio:project-change', {
          detail: {
            index: activeIndex,
            title: current.title,
            direction,
          },
        }),
      );
    }
  }, [activeIndex, direction, items]);

  // Preload both dark and light preview images for every project so crossfades never flash
  useEffect(() => {
    items.forEach((project) => {
      const sources = [
        project.darkImage || project.previewImages?.dark || project.image,
        project.lightImage || project.previewImages?.light,
      ].filter(Boolean);
      sources.forEach((src) => {
        const img = new Image();
        img.src = src;
      });
    });
  }, [items]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    };
  }, []);

  const navigateTo = useCallback(
    (nextIndex) => {
      if (nextIndex === activeIndex || nextIndex < 0 || nextIndex >= count) return;
      if (isLockedRef.current) return;

      setDirection(nextIndex > activeIndex ? 1 : -1);
      setActiveIndex(nextIndex);

      if (!prefersReduced) {
        isLockedRef.current = true;
        if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = window.setTimeout(() => {
          isLockedRef.current = false;
          lockTimerRef.current = null;
        }, TRANSITION_LOCK_MS);
      }
    },
    [activeIndex, count, prefersReduced],
  );

  const goPrev = useCallback(() => {
    if (activeIndex > 0) navigateTo(activeIndex - 1);
  }, [activeIndex, navigateTo]);

  const goNext = useCallback(() => {
    if (activeIndex < count - 1) navigateTo(activeIndex + 1);
  }, [activeIndex, count, navigateTo]);

  // Keyboard Left/Right navigation when Projects section is in view and no input/modal is active
  useEffect(() => {
    if (inspected || count <= 1) return undefined;

    const onKeyDown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.6 && rect.bottom > window.innerHeight * 0.4;
      if (!inView) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [count, goNext, goPrev, inspected]);

  // Mobile / touch horizontal swipe handlers
  const handleTouchStart = (event) => {
    if (event.touches.length !== 1) return;
    swipeStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
      active: true,
    };
  };

  const handleTouchEnd = (event) => {
    if (!swipeStartRef.current.active || event.changedTouches.length === 0) return;
    const dx = event.changedTouches[0].clientX - swipeStartRef.current.x;
    const dy = event.changedTouches[0].clientY - swipeStartRef.current.y;
    swipeStartRef.current.active = false;

    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  // Accessible inspection modal open/close + focus trap
  const handleOpenInspect = useCallback((project, triggerEl, initialView = 'dark') => {
    returnFocusRef.current = triggerEl || document.activeElement;
    const modalImage =
      initialView === 'light'
        ? project.images?.light || project.lightImage || project.image
        : project.images?.dark || project.darkImage || project.image;
    setInspected({
      project,
      view: initialView,
      image: modalImage,
    });
  }, []);

  const handleCloseModal = useCallback(() => {
    setInspected(null);
    window.requestAnimationFrame(() => {
      returnFocusRef.current?.focus?.();
      returnFocusRef.current = null;
    });
  }, []);

  useEffect(() => {
    if (!inspected) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => closeBtnRef.current?.focus?.());

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCloseModal();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [inspected, handleCloseModal]);

  if (!activeProject) return null;

  const darkPreviewSrc =
    activeProject.darkImage || activeProject.previewImages?.dark || activeProject.image;
  const lightPreviewSrc =
    activeProject.lightImage || activeProject.previewImages?.light || null;
  const hasDualPreview = Boolean(
    darkPreviewSrc && lightPreviewSrc && darkPreviewSrc !== lightPreviewSrc,
  );
  const activePreviewMode =
    hasDualPreview && previewModes[activeProject.id] === 'light' ? 'light' : 'dark';
  const previewSrc =
    activePreviewMode === 'light' && lightPreviewSrc ? lightPreviewSrc : darkPreviewSrc;
  const previewRatio =
    activeProject.previewWidth && activeProject.previewHeight
      ? activeProject.previewWidth / activeProject.previewHeight
      : 1.6;
  const isComingSoon = Boolean(activeProject.comingSoon);

  const setActivePreviewMode = (mode) => {
    setPreviewModes((prev) =>
      prev[activeProject.id] === mode ? prev : { ...prev, [activeProject.id]: mode },
    );
  };

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="proj-agency-section"
      aria-labelledby="projects-heading"
      aria-roledescription="carousel"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <h2 id="projects-heading" className="proj-sr-only">
        {projects.heading}
      </h2>

      {/* Subtle oversized background index watermark */}
      <span className="proj-agency-watermark" aria-hidden="true">
        {activeProject.number}
      </span>

      <div className="proj-agency-stage">
        {/* Left Side: Large Landscape Project Preview (~52–55% width) */}
        <div className="proj-agency-media-col">
          <div
            className="proj-agency-media-frame"
            style={{
              aspectRatio: activeProject.previewAspect || '16 / 10',
              '--proj-ratio': previewRatio,
            }}
          >
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.button
                key={activeProject.id}
                type="button"
                className="proj-agency-img-btn"
                custom={direction}
                variants={prefersReduced ? undefined : imageVariants}
                initial={prefersReduced ? false : 'enter'}
                animate={prefersReduced ? undefined : 'center'}
                exit={prefersReduced ? undefined : 'exit'}
                onClick={(event) =>
                  handleOpenInspect(activeProject, event.currentTarget, activePreviewMode)
                }
                aria-label={`Inspect ${activeProject.title} ${activePreviewMode} preview`}
              >
                <AnimatePresence initial={false}>
                  <motion.img
                    key={previewSrc}
                    src={previewSrc}
                    alt={`${activeProject.title} ${activePreviewMode} interface preview`}
                    width={activeProject.previewWidth || 1520}
                    height={activeProject.previewHeight || 935}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="proj-agency-img proj-agency-img--layered"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.34, ease: EASE }}
                  />
                </AnimatePresence>
                <span className="proj-agency-inspect-pill" aria-hidden="true">
                  <Maximize2 size={13} />
                </span>
              </motion.button>
            </AnimatePresence>
          </div>

          {hasDualPreview ? (
            <div
              className="proj-preview-mode-bar"
              role="group"
              aria-label={`${activeProject.title} preview appearance`}
            >
              <button
                type="button"
                aria-pressed={activePreviewMode === 'dark'}
                className={
                  activePreviewMode === 'dark'
                    ? 'proj-preview-mode-btn proj-preview-mode-btn--active'
                    : 'proj-preview-mode-btn'
                }
                onClick={() => setActivePreviewMode('dark')}
              >
                Dark
              </button>
              <span className="proj-preview-mode-sep" aria-hidden="true">/</span>
              <button
                type="button"
                aria-pressed={activePreviewMode === 'light'}
                className={
                  activePreviewMode === 'light'
                    ? 'proj-preview-mode-btn proj-preview-mode-btn--active'
                    : 'proj-preview-mode-btn'
                }
                onClick={() => setActivePreviewMode('light')}
              >
                Light
              </button>
            </div>
          ) : null}
        </div>

        {/* Right Side: Editorial Project Information */}
        <div className="proj-agency-info-col" aria-live="polite">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={activeProject.id}
              className="proj-agency-info-inner"
              variants={prefersReduced ? undefined : infoContainerVariants}
              initial={prefersReduced ? false : 'enter'}
              animate={prefersReduced ? undefined : 'center'}
              exit={prefersReduced ? undefined : 'exit'}
            >
              <motion.div
                className="proj-agency-meta"
                variants={prefersReduced ? undefined : infoItemVariants}
              >
                <span className="proj-agency-dot" aria-hidden="true" />
                <span>{activeProject.category}</span>
                {activeProject.date ? (
                  <>
                    <span className="proj-agency-meta-sep" aria-hidden="true">·</span>
                    <span>{activeProject.date}</span>
                  </>
                ) : null}
              </motion.div>

              <motion.h3
                className="proj-agency-title"
                variants={prefersReduced ? undefined : infoItemVariants}
              >
                {activeProject.title}
                <span className="proj-agency-title-dot" aria-hidden="true">.</span>
              </motion.h3>

              {activeProject.tagline && activeProject.id === 'duetbooth' ? (
                <motion.p
                  className="proj-agency-tagline"
                  variants={prefersReduced ? undefined : infoItemVariants}
                >
                  {activeProject.tagline}
                </motion.p>
              ) : null}

              <motion.p
                className="proj-agency-desc"
                variants={prefersReduced ? undefined : infoItemVariants}
              >
                {activeProject.summary}
              </motion.p>

              <motion.div
                className="proj-agency-links"
                variants={prefersReduced ? undefined : infoItemVariants}
              >
                {isComingSoon ? (
                  <span className="proj-agency-coming-soon">Coming Soon</span>
                ) : (
                  <>
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proj-agency-link proj-agency-link--primary"
                    >
                      <span>View Project</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </a>

                    <a
                      href={activeProject.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proj-agency-link"
                    >
                      <span>GitHub</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </>
                )}
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Far-Right Edge: Vertical Numbered Navigator */}
        <nav
          className="proj-agency-rail"
          aria-label="Project navigation"
        >
          {items.map((project, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={project.id}
                type="button"
                className={
                  isActive
                    ? 'proj-agency-rail-btn proj-agency-rail-btn--active'
                    : 'proj-agency-rail-btn'
                }
                aria-current={isActive ? 'true' : undefined}
                aria-label={`View project ${project.number}: ${project.title}`}
                onClick={() => navigateTo(idx)}
              >
                <span>{project.number}</span>
                {isActive ? (
                  <motion.span
                    layoutId="proj-agency-rail-line"
                    className="proj-agency-rail-indicator"
                    transition={{ duration: 0.4, ease: EASE }}
                  />
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Index Indicator + Minimal Prev / Next Arrows */}
      <div className="proj-agency-footer">
        <span className="proj-agency-counter" aria-hidden="true">
          SELECTED WORK — {activeProject.number} / 0{count}
        </span>

        <div className="proj-agency-arrows">
          <button
            type="button"
            className="proj-agency-arrow-btn"
            onClick={goPrev}
            disabled={!hasPrev}
            aria-label="Previous project"
          >
            <ArrowLeft size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="proj-agency-arrow-btn"
            onClick={goNext}
            disabled={!hasNext}
            aria-label="Next project"
          >
            <ArrowRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Full-Resolution Inspection Modal */}
      <AnimatePresence>
        {inspected ? (
          <motion.div
            key="proj-inspect-backdrop"
            className="echo-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="proj-inspect-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            onClick={handleCloseModal}
          >
            <motion.div
              ref={dialogRef}
              className="echo-modal-dialog"
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="echo-modal-header">
                <div>
                  <p className="echo-eyebrow">
                    PROJECT {inspected.project.number} / {inspected.project.category}
                  </p>
                  <h3 id="proj-inspect-title" className="echo-modal-title">
                    {inspected.project.title}
                  </h3>
                  <p className="echo-eyebrow">{inspected.project.tagline}</p>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  className="echo-modal-close"
                  onClick={handleCloseModal}
                  aria-label="Close project preview"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="proj-inspect-media">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={inspected.image}
                    src={inspected.image}
                    alt={`${inspected.project.title} ${inspected.view} interface screenshot`}
                    width={1917}
                    height={935}
                    className="proj-inspect-img"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE }}
                  />
                </AnimatePresence>
              </div>

              <p className="proj-inspect-summary">{inspected.project.summary}</p>

              <div className="echo-modal-footer">
                <div className="proj-inspect-variants" role="group" aria-label="Interface theme view">
                  {inspected.project.images ? (
                    <>
                      <button
                        type="button"
                        aria-pressed={inspected.view === 'dark'}
                        className={
                          inspected.view === 'dark'
                            ? 'echo-btn echo-btn--solid echo-btn--sm'
                            : 'echo-btn echo-btn--sm'
                        }
                        onClick={() =>
                          setInspected((prev) => ({
                            ...prev,
                            view: 'dark',
                            image: prev.project.images.dark,
                          }))
                        }
                      >
                        Dark View
                      </button>
                      <button
                        type="button"
                        aria-pressed={inspected.view === 'light'}
                        className={
                          inspected.view === 'light'
                            ? 'echo-btn echo-btn--solid echo-btn--sm'
                            : 'echo-btn echo-btn--sm'
                        }
                        onClick={() =>
                          setInspected((prev) => ({
                            ...prev,
                            view: 'light',
                            image: prev.project.images.light,
                          }))
                        }
                      >
                        Light View
                      </button>
                    </>
                  ) : null}
                </div>

                <div className="echo-cert-actions">
                  <a
                    href={inspected.project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="echo-btn echo-btn--solid echo-btn--sm"
                  >
                    <span>View Project</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                  <a
                    href={inspected.project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="echo-btn echo-btn--sm"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
