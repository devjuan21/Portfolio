import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Award, ExternalLink, FileText, X } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { CertificateFolder } from './CertificateFolder';

const FOLDER_ANIMATION_LOCK_MS = 900;
const PREVIEW_OPEN_MS = 720;
const PREVIEW_CLOSE_MS = 580;

function getSheetPose(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const transform = window.getComputedStyle(el).transform;

  let angle = 0;
  let scale = 1;
  if (transform && transform !== 'none') {
    const matrix = new DOMMatrixReadOnly(transform);
    angle = Math.atan2(matrix.b, matrix.a) * (180 / Math.PI);
    scale = Math.hypot(matrix.a, matrix.b) || 1;
  }

  return {
    cx,
    cy,
    width: (el.offsetWidth || rect.width) * scale,
    height: (el.offsetHeight || rect.height) * scale,
    angle,
  };
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

export function Certifications({ certifications }) {
  const { ref } = useScrollReveal();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [viewerPhase, setViewerPhase] = useState('closed'); // 'closed' | 'opening' | 'open' | 'closing'
  const [direction, setDirection] = useState('next');
  const [ghost, setGhost] = useState(null);

  const isAnimatingRef = useRef(false);
  const lockTimerRef = useRef(null);
  const previewTimerRef = useRef(null);
  const rafRef = useRef(null);
  const sheetRefs = useRef({});
  const mediaRef = useRef(null);
  const closeBtnRef = useRef(null);
  const pendingOpenPoseRef = useRef(null);

  const items = certifications.items || [];
  const selectedCert = selectedIndex !== null ? items[selectedIndex] : null;
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < items.length - 1;
  const isPreviewVisible = viewerPhase !== 'closed';
  const isPreviewActive = viewerPhase === 'opening' || viewerPhase === 'open';

  const registerSheetRef = useCallback((certId, el) => {
    if (el) {
      sheetRefs.current[certId] = el;
    } else {
      delete sheetRefs.current[certId];
    }
  }, []);

  const clearPreviewTimers = useCallback(() => {
    if (previewTimerRef.current) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const goPrev = useCallback(() => {
    if (viewerPhase !== 'open') return;
    setDirection('prev');
    setSelectedIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
  }, [viewerPhase]);

  const goNext = useCallback(() => {
    if (viewerPhase !== 'open') return;
    setDirection('next');
    setSelectedIndex((prev) => (prev !== null && prev < items.length - 1 ? prev + 1 : prev));
  }, [items.length, viewerPhase]);

  const handleClosePreview = useCallback(() => {
    if (viewerPhase === 'closed' || viewerPhase === 'closing') return;

    clearPreviewTimers();
    const currentCert = selectedIndex !== null ? items[selectedIndex] : null;
    const targetEl = currentCert ? sheetRefs.current[currentCert.id] : null;
    const mediaEl = mediaRef.current;

    if (prefersReducedMotion() || !currentCert?.image || !targetEl || !mediaEl) {
      setSelectedIndex(null);
      setViewerPhase('closed');
      setGhost(null);
      targetEl?.focus?.();
      return;
    }

    const fromRect = mediaEl.getBoundingClientRect();
    const toPose = getSheetPose(targetEl);

    setViewerPhase('closing');
    setGhost({
      src: currentCert.image,
      alt: '',
      transition: 'none',
      left: `${fromRect.left}px`,
      top: `${fromRect.top}px`,
      width: `${fromRect.width}px`,
      height: `${fromRect.height}px`,
      transform: 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)',
      borderRadius: '10px',
    });

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        const dx = toPose.cx - (fromRect.left + fromRect.width / 2);
        const dy = toPose.cy - (fromRect.top + fromRect.height / 2);
        const sx = toPose.width / Math.max(fromRect.width, 1);
        const sy = toPose.height / Math.max(fromRect.height, 1);

        setGhost((prev) =>
          prev
            ? {
                ...prev,
                transition: `transform ${PREVIEW_CLOSE_MS}ms cubic-bezier(0.22, 1, 0.36, 1), border-radius ${PREVIEW_CLOSE_MS}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${PREVIEW_CLOSE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy}) rotate(${toPose.angle}deg)`,
                borderRadius: '8px',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.25)',
              }
            : null,
        );
      });
    });

    previewTimerRef.current = window.setTimeout(() => {
      setSelectedIndex(null);
      setViewerPhase('closed');
      setGhost(null);
      previewTimerRef.current = null;
      targetEl.focus?.();
    }, PREVIEW_CLOSE_MS);
  }, [clearPreviewTimers, items, selectedIndex, viewerPhase]);

  useEffect(() => {
    if (viewerPhase !== 'opening' || !pendingOpenPoseRef.current) return undefined;

    const { cert, fromPose } = pendingOpenPoseRef.current;
    pendingOpenPoseRef.current = null;

    rafRef.current = window.requestAnimationFrame(() => {
      const mediaEl = mediaRef.current;
      if (!mediaEl || !cert.image) {
        setViewerPhase('open');
        setGhost(null);
        closeBtnRef.current?.focus?.();
        return;
      }

      const targetRect = mediaEl.getBoundingClientRect();
      const dx = fromPose.cx - (targetRect.left + targetRect.width / 2);
      const dy = fromPose.cy - (targetRect.top + targetRect.height / 2);
      const sx = fromPose.width / Math.max(targetRect.width, 1);
      const sy = fromPose.height / Math.max(targetRect.height, 1);

      // Start ghost exactly aligned with the tilted certificate inside the folder
      setGhost({
        src: cert.image,
        alt: '',
        transition: 'none',
        left: `${targetRect.left}px`,
        top: `${targetRect.top}px`,
        width: `${targetRect.width}px`,
        height: `${targetRect.height}px`,
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy}) rotate(${fromPose.angle}deg)`,
        borderRadius: '8px',
        boxShadow: '0 18px 42px rgba(0, 0, 0, 0.38)',
      });

      // Next frame: glide smoothly to center preview at scale(1) rotate(0deg)
      rafRef.current = window.requestAnimationFrame(() => {
        setGhost((prev) =>
          prev
            ? {
                ...prev,
                transition: `transform ${PREVIEW_OPEN_MS}ms cubic-bezier(0.22, 1, 0.36, 1), border-radius ${PREVIEW_OPEN_MS}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${PREVIEW_OPEN_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                transform: 'translate3d(0, 0, 0) scale(1, 1) rotate(0deg)',
                borderRadius: '10px',
                boxShadow: '0 28px 68px rgba(0, 0, 0, 0.55)',
              }
            : null,
        );
      });

      previewTimerRef.current = window.setTimeout(() => {
        setViewerPhase('open');
        setGhost(null);
        previewTimerRef.current = null;
        closeBtnRef.current?.focus?.();
      }, PREVIEW_OPEN_MS);
    });

    return undefined;
  }, [viewerPhase]);

  useEffect(() => {
    if (!isPreviewVisible) return undefined;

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
  }, [isPreviewVisible, handleClosePreview, goPrev, goNext]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
      clearPreviewTimers();
    };
  }, [clearPreviewTimers]);

  const handleToggleFolder = () => {
    if (isAnimatingRef.current || isPreviewVisible) return;

    if (!prefersReducedMotion()) {
      isAnimatingRef.current = true;
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
      lockTimerRef.current = window.setTimeout(() => {
        isAnimatingRef.current = false;
        lockTimerRef.current = null;
      }, FOLDER_ANIMATION_LOCK_MS);
    }

    setIsOpen((prev) => !prev);
  };

  const handleSelectCert = (cert, sourceEl) => {
    const idx = items.findIndex((item) => item.id === cert.id);
    if (idx === -1 || isPreviewVisible) return;

    clearPreviewTimers();
    setDirection('next');
    setSelectedIndex(idx);

    const originEl = sourceEl || sheetRefs.current[cert.id];
    if (prefersReducedMotion() || !cert.image || !originEl) {
      setViewerPhase('open');
      rafRef.current = window.requestAnimationFrame(() => {
        closeBtnRef.current?.focus?.();
      });
      return;
    }

    pendingOpenPoseRef.current = {
      cert,
      fromPose: getSheetPose(originEl),
    };
    setViewerPhase('opening');
  };

  return (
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
            isOpen={isOpen}
            isPreviewOpen={isPreviewActive}
            items={items}
            onToggle={handleToggleFolder}
            onSelectCert={handleSelectCert}
            onRegisterSheetRef={registerSheetRef}
          />
        </div>
      </div>

      {selectedCert && isPreviewVisible ? (
        <div
          className={`cert-lightbox-backdrop cert-lightbox-backdrop--${viewerPhase}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cert-lightbox-title"
          onClick={handleClosePreview}
        >
          <div
            className={`cert-lightbox-dialog cert-lightbox-dialog--${viewerPhase}`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cert-lightbox-header cert-lightbox-chrome">
              <div
                key={`meta-${selectedCert.id}`}
                className={
                  viewerPhase === 'open'
                    ? direction === 'prev'
                      ? 'cert-slide-prev'
                      : 'cert-slide-next'
                    : ''
                }
              >
                <p className="cert-doc-issuer">{selectedCert.issuer}</p>
                <h3 id="cert-lightbox-title" className="cert-lightbox-title">
                  {selectedCert.title}
                </h3>
                <p className="cert-doc-date">{selectedCert.date}</p>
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

            <div ref={mediaRef} className="cert-viewer-media">
              <div
                key={`media-${selectedCert.id}`}
                className={
                  viewerPhase === 'open'
                    ? direction === 'prev'
                      ? 'cert-slide-prev'
                      : 'cert-slide-next'
                    : ''
                }
              >
                {selectedCert.image ? (
                  <img
                    src={selectedCert.image}
                    alt={`${selectedCert.title} certificate`}
                    className={`cert-viewer-img${viewerPhase === 'open' ? '' : ' cert-viewer-img--hidden'}`}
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
              </div>
            </div>

            <div className="cert-lightbox-footer cert-lightbox-chrome">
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
          </div>
        </div>
      ) : null}

      {ghost ? (
        <img
          src={ghost.src}
          alt={ghost.alt}
          aria-hidden="true"
          className="cert-flip-ghost"
          style={{
            left: ghost.left,
            top: ghost.top,
            width: ghost.width,
            height: ghost.height,
            transform: ghost.transform,
            transition: ghost.transition,
            borderRadius: ghost.borderRadius,
            boxShadow: ghost.boxShadow,
          }}
        />
      ) : null}
    </section>
  );
}
