import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Award, ExternalLink, FileText, X } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { CertificateFolder } from './CertificateFolder';
import { CERT_EASE_ENTER, CERT_EASE_EXIT, CERT_TIMINGS } from './certMotion';

function getBreakpoint() {
  if (typeof window === 'undefined') return 'desktop';
  if (window.matchMedia('(max-width: 640px)').matches) return 'mobile';
  if (window.matchMedia('(max-width: 960px)').matches) return 'tablet';
  return 'desktop';
}

const navVariants = {
  enter: (dir) => ({
    opacity: 0,
    x: dir > 0 ? 24 : -24,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: CERT_TIMINGS.navSlide,
      ease: CERT_EASE_ENTER,
    },
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir > 0 ? -24 : 24,
    transition: {
      duration: CERT_TIMINGS.navSlide,
      ease: CERT_EASE_EXIT,
    },
  }),
};

export function Certifications({ certifications }) {
  const { ref } = useScrollReveal();
  // Single explicit 7-state machine:
  // 'closed' | 'opening' | 'open' | 'preview-opening' | 'preview-open' | 'preview-closing' | 'closing'
  const [phase, setPhase] = useState('closed');
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [direction, setDirection] = useState(1);
  const [breakpoint, setBreakpoint] = useState(getBreakpoint);

  const phaseTimerRef = useRef(null);
  const sheetRefs = useRef({});
  const closeBtnRef = useRef(null);

  const items = certifications.items || [];
  const selectedCert = selectedIndex !== null ? items[selectedIndex] : null;
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < items.length - 1;
  const isPreviewOpen =
    phase === 'preview-opening' || phase === 'preview-open';
  // Hand layoutId straight back to the folder on the exact frame preview starts closing
  const activeCertId = selectedCert && isPreviewOpen ? selectedCert.id : null;

  // Preload certificate images so Previous/Next never flashes
  useEffect(() => {
    items.forEach((cert) => {
      if (cert.image) {
        const img = new Image();
        img.src = cert.image;
      }
    });
  }, [items]);

  // Keep breakpoint synchronized with responsive CSS
  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 640px)');
    const tabletQuery = window.matchMedia('(max-width: 960px)');
    const handleChange = () => setBreakpoint(getBreakpoint());

    mobileQuery.addEventListener('change', handleChange);
    tabletQuery.addEventListener('change', handleChange);
    return () => {
      mobileQuery.removeEventListener('change', handleChange);
      tabletQuery.removeEventListener('change', handleChange);
    };
  }, []);

  const clearPhaseTimer = useCallback(() => {
    if (phaseTimerRef.current) {
      window.clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPhaseTimer(), [clearPhaseTimer]);

  const registerSheetRef = useCallback((certId, el) => {
    if (el) {
      sheetRefs.current[certId] = el;
    } else {
      delete sheetRefs.current[certId];
    }
  }, []);

  // Safe, velocity-preserving folder toggle (reverses cleanly if clicked mid-transition)
  const handleToggleFolder = useCallback(() => {
    if (
      phase === 'preview-opening' ||
      phase === 'preview-open' ||
      phase === 'preview-closing'
    ) {
      return;
    }

    clearPhaseTimer();
    const shouldOpen = phase === 'closed' || phase === 'closing';
    const nextPhase = shouldOpen ? 'opening' : 'closing';
    const settledPhase = shouldOpen ? 'open' : 'closed';
    const durationMs =
      (shouldOpen
        ? CERT_TIMINGS.folderOpen + CERT_TIMINGS.staggerStep * Math.max(items.length - 1, 0)
        : CERT_TIMINGS.folderClose + CERT_TIMINGS.staggerStep * Math.max(items.length - 1, 0)) *
      1000;

    setPhase(nextPhase);
    phaseTimerRef.current = window.setTimeout(() => {
      setPhase(settledPhase);
      phaseTimerRef.current = null;
    }, durationMs);
  }, [clearPhaseTimer, items.length, phase]);

  const handleSelectCert = useCallback(
    (cert) => {
      if (phase !== 'open') return;
      const idx = items.findIndex((item) => item.id === cert.id);
      if (idx === -1) return;

      clearPhaseTimer();
      setDirection(1);
      setSelectedIndex(idx);
      setPhase('preview-opening');

      phaseTimerRef.current = window.setTimeout(() => {
        setPhase('preview-open');
        closeBtnRef.current?.focus?.();
        phaseTimerRef.current = null;
      }, CERT_TIMINGS.previewOpen * 1000);
    },
    [clearPhaseTimer, items, phase],
  );

  const handleClosePreview = useCallback(() => {
    if (phase !== 'preview-open' && phase !== 'preview-opening') return;

    clearPhaseTimer();
    const currentCert = selectedIndex !== null ? items[selectedIndex] : null;
    setPhase('preview-closing');

    phaseTimerRef.current = window.setTimeout(() => {
      setSelectedIndex(null);
      setPhase('open');
      phaseTimerRef.current = null;
      if (currentCert) {
        sheetRefs.current[currentCert.id]?.focus?.();
      }
    }, CERT_TIMINGS.previewClose * 1000);
  }, [clearPhaseTimer, items, phase, selectedIndex]);

  const goPrev = useCallback(() => {
    if (phase !== 'preview-open') return;
    if (selectedIndex !== null && selectedIndex > 0) {
      setDirection(-1);
      setSelectedIndex(selectedIndex - 1);
    }
  }, [phase, selectedIndex]);

  const goNext = useCallback(() => {
    if (phase !== 'preview-open') return;
    if (selectedIndex !== null && selectedIndex < items.length - 1) {
      setDirection(1);
      setSelectedIndex(selectedIndex + 1);
    }
  }, [items.length, phase, selectedIndex]);

  // Keyboard shortcuts & background scroll lock while preview is open
  useEffect(() => {
    if (!isPreviewOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClosePreview();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [goNext, goPrev, handleClosePreview, isPreviewOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <section id="certifications" className="section" aria-labelledby="certifications-heading">
        <div ref={ref} className="container">
          <div className="section-header cert-section-header reveal-heading">
            <h2 id="certifications-heading" className="section-title">
              {certifications.heading}
            </h2>
            <p className="section-description">{certifications.description}</p>
          </div>

          <div className="cert-folder-stage reveal-stagger" style={{ '--stagger-index': 1 }}>
            <CertificateFolder
              phase={phase}
              breakpoint={breakpoint}
              items={items}
              activeCertId={activeCertId}
              onToggle={handleToggleFolder}
              onSelectCert={handleSelectCert}
              onRegisterSheetRef={registerSheetRef}
            />
          </div>
        </div>

        <AnimatePresence>
          {isPreviewOpen && selectedCert ? (
            <motion.div
              key="cert-backdrop"
              className="cert-lightbox-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cert-lightbox-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 0.45,
                ease: CERT_EASE_ENTER,
              }}
              onClick={handleClosePreview}
            >
              <motion.div
                className="cert-lightbox-dialog"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{
                  duration: 0.45,
                  ease: CERT_EASE_ENTER,
                }}
                onClick={(event) => event.stopPropagation()}
              >
                <div className="cert-lightbox-header">
                  <div className="cert-meta-clip">
                    <AnimatePresence initial={false} mode="wait" custom={direction}>
                      <motion.div
                        key={`meta-${selectedCert.id}`}
                        custom={direction}
                        variants={navVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        <p className="cert-doc-issuer">{selectedCert.issuer}</p>
                        <h3 id="cert-lightbox-title" className="cert-lightbox-title">
                          {selectedCert.title}
                        </h3>
                        <p className="cert-doc-date">{selectedCert.date}</p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <button
                    ref={closeBtnRef}
                    type="button"
                    className="cert-lightbox-close"
                    onClick={handleClosePreview}
                    aria-label="Close certificate preview"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>

                <div className="cert-viewer-media">
                  <motion.div
                    layoutId={`cert-shared-${selectedCert.id}`}
                    className="cert-viewer-layer"
                    transition={{
                      layout: {
                        duration: CERT_TIMINGS.previewOpen,
                        ease: CERT_EASE_ENTER,
                      },
                    }}
                  >
                    <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                      <motion.div
                        key={selectedCert.id}
                        className="cert-viewer-layer"
                        custom={direction}
                        variants={navVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                      >
                        {selectedCert.image ? (
                          <img
                            src={selectedCert.image}
                            alt={`${selectedCert.title} certificate`}
                            className="cert-viewer-img"
                            draggable={false}
                          />
                        ) : selectedCert.pdfUrl ? (
                          <iframe
                            src={`${selectedCert.pdfUrl}#view=FitH`}
                            title={`${selectedCert.title} certificate PDF`}
                            className="cert-viewer-pdf"
                          />
                        ) : (
                          <div className="cert-empty-box">
                            <span className="cert-empty-icon" aria-hidden="true">
                              <Award size={24} />
                            </span>
                            <p className="cert-empty-title">No preview file attached yet</p>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </motion.div>
                </div>

                <div className="cert-lightbox-footer">
                  <div className="cert-viewer-actions">
                    {selectedCert.credentialUrl ? (
                      <a
                        href={selectedCert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--primary btn--sm"
                      >
                        <span>Verify Credential</span>
                        <ExternalLink size={14} className="icon-shift-diag" aria-hidden="true" />
                      </a>
                    ) : null}
                    {selectedCert.pdfUrl ? (
                      <a
                        href={selectedCert.pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn--secondary btn--sm"
                      >
                        <FileText size={14} aria-hidden="true" />
                        <span>Open PDF</span>
                      </a>
                    ) : null}
                  </div>

                  {items.length > 1 ? (
                    <div className="cert-modal-nav" aria-label="Certificate navigation">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={goPrev}
                        disabled={!hasPrev}
                        aria-label="Previous certificate"
                      >
                        <ArrowLeft size={14} aria-hidden="true" />
                        <span>Previous</span>
                      </button>

                      <span className="cert-modal-counter" aria-live="polite" aria-atomic="true">
                        {selectedIndex + 1} / {items.length}
                      </span>

                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={goNext}
                        disabled={!hasNext}
                        aria-label="Next certificate"
                      >
                        <span>Next</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}
