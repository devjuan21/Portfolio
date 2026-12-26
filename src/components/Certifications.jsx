import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, FileText, X } from 'lucide-react';

const EASE_ENTER = [0.22, 1, 0.36, 1];
const EASE_EXIT = [0.4, 0, 0.2, 1];
const FLIGHT_OPEN_S = 0.68;
const FLIGHT_CLOSE_S = 0.62;

const slideVariants = {
  enter: (dir) => ({ opacity: 0, x: dir > 0 ? 22 : -22 }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.34, ease: EASE_ENTER },
  },
  exit: (dir) => ({
    opacity: 0,
    x: dir > 0 ? -22 : 22,
    transition: { duration: 0.28, ease: EASE_EXIT },
  }),
};

function measurePose(el) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const transform = window.getComputedStyle(el).transform;

  let angle = 0;
  let scale = 1;
  if (transform && transform !== 'none') {
    const m = new DOMMatrixReadOnly(transform);
    angle = Math.atan2(m.b, m.a) * (180 / Math.PI);
    scale = Math.hypot(m.a, m.b) || 1;
  }

  return {
    cx,
    cy,
    width: (el.offsetWidth || rect.width) * scale,
    height: (el.offsetHeight || rect.height) * scale,
    angle,
  };
}

export function Certifications({ certifications }) {
  const sectionRef = useRef(null);
  // Strict preview lifecycle: 'closed' | 'opening' | 'open' | 'closing'
  const [phase, setPhase] = useState('closed');
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [direction, setDirection] = useState(1);
  const [flight, setFlight] = useState(null);

  const docRefs = useRef({});
  const dialogRef = useRef(null);
  const mediaRef = useRef(null);
  const flightRef = useRef(null);
  const closeBtnRef = useRef(null);
  const pendingOpenRef = useRef(null);

  const items = certifications.items || [];
  const primaryCert = items[0];
  const secondaryCert = items[1];
  const selectedCert = selectedIndex !== null ? items[selectedIndex] : null;
  const hasPrev = selectedIndex !== null && selectedIndex > 0;
  const hasNext = selectedIndex !== null && selectedIndex < items.length - 1;

  const isModalMounted = selectedCert !== null && phase !== 'closed';
  const isBackdropVisible = phase === 'opening' || phase === 'open';
  const showModalImage = phase === 'open';
  const liftedCertId = isModalMounted ? selectedCert.id : null;

  // Scroll-linked subtle depth & perspective choreography for the floating physical documents
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 26,
    mass: 0.35,
  });

  const primaryY = useTransform(smoothScroll, [0, 0.5, 1], ['7%', '0%', '-5%']);
  const primaryRotate = useTransform(smoothScroll, [0, 0.5, 1], [-4.2, -1.8, -0.4]);

  const secondaryY = useTransform(smoothScroll, [0, 0.5, 1], ['15%', '0%', '-9%']);
  const secondaryRotate = useTransform(smoothScroll, [0, 0.5, 1], [5.2, 2.4, 0.8]);

  // Notify global floating companion across the entire certificate viewer lifecycle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('portfolio:cert-open', {
        detail: {
          open: phase !== 'closed',
          phase,
        },
      }),
    );
  }, [phase]);

  // Preload certificate images so FLIP flight & Previous/Next never flash
  useEffect(() => {
    items.forEach((cert) => {
      if (cert.image) {
        const img = new Image();
        img.src = cert.image;
      }
    });
  }, [items]);

  const registerDocRef = useCallback((id, el) => {
    if (el) docRefs.current[id] = el;
    else delete docRefs.current[id];
  }, []);

  // Launch single opacity-1 flying image from actual tilted document into centered modal
  useLayoutEffect(() => {
    if (phase !== 'opening' || !pendingOpenRef.current) return;

    const { cert, fromPose } = pendingOpenRef.current;
    pendingOpenRef.current = null;

    const mediaEl = mediaRef.current;
    if (!mediaEl || !cert.image) {
      setPhase('open');
      closeBtnRef.current?.focus?.();
      return;
    }

    const toRect = mediaEl.getBoundingClientRect();
    const toPose = {
      cx: toRect.left + toRect.width / 2,
      cy: toRect.top + toRect.height / 2,
      width: toRect.width,
      height: toRect.height,
    };

    // Single uniform scale guarantees zero aspect-ratio stretching or squashing
    const uniformScale = fromPose.width / Math.max(toPose.width, 1);

    setFlight({
      id: `open-${cert.id}-${Date.now()}`,
      mode: 'open',
      src: cert.image,
      left: toPose.cx - toPose.width / 2,
      top: toPose.cy - toPose.height / 2,
      width: toPose.width,
      height: toPose.height,
      initial: {
        x: fromPose.cx - toPose.cx,
        y: fromPose.cy - toPose.cy,
        scale: uniformScale,
        rotate: fromPose.angle,
      },
      animate: {
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
      },
    });
  }, [phase]);

  const handleOpenCert = useCallback(
    (index, sourceEl) => {
      if (phase !== 'closed') return;
      const cert = items[index];
      if (!cert) return;

      setDirection(1);
      setSelectedIndex(index);

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const originEl = sourceEl || docRefs.current[cert.id];

      if (prefersReduced || !cert.image || !originEl) {
        setPhase('open');
        window.requestAnimationFrame(() => closeBtnRef.current?.focus?.());
        return;
      }

      pendingOpenRef.current = {
        cert,
        fromPose: measurePose(originEl),
      };
      setPhase('opening');
    },
    [items, phase],
  );

  const handleClose = useCallback(() => {
    // Allow closing both when fully open and mid-opening (smooth reversal without flicker)
    if (phase !== 'open' && phase !== 'opening') return;

    const currentCert = selectedIndex !== null ? items[selectedIndex] : null;
    const targetEl = currentCert ? docRefs.current[currentCert.id] : null;
    const mediaEl = mediaRef.current;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !currentCert?.image || !targetEl || !mediaEl) {
      setFlight(null);
      setSelectedIndex(null);
      setPhase('closed');
      targetEl?.focus?.();
      return;
    }

    // If closing mid-open, capture the flying element's exact current pose so it reverses seamlessly
    const liveFlightEl = phase === 'opening' ? flightRef.current : null;
    const fromPose = liveFlightEl
      ? measurePose(liveFlightEl)
      : (() => {
          const r = mediaEl.getBoundingClientRect();
          return {
            cx: r.left + r.width / 2,
            cy: r.top + r.height / 2,
            width: r.width,
            height: r.height,
            angle: 0,
          };
        })();
    const toPose = measurePose(targetEl);

    // Single uniform scale preserves exact 1750:1352 certificate proportions during return
    const endScale = toPose.width / Math.max(fromPose.width, 1);

    setFlight({
      id: `close-${currentCert.id}-${Date.now()}`,
      mode: 'close',
      src: currentCert.image,
      left: fromPose.cx - fromPose.width / 2,
      top: fromPose.cy - fromPose.height / 2,
      width: fromPose.width,
      height: fromPose.height,
      initial: {
        x: 0,
        y: 0,
        scale: 1,
        rotate: fromPose.angle,
      },
      animate: {
        x: toPose.cx - fromPose.cx,
        y: toPose.cy - fromPose.cy,
        scale: endScale,
        rotate: toPose.angle,
      },
    });
    setPhase('closing');
  }, [items, phase, selectedIndex]);

  const handleFlightComplete = useCallback(() => {
    if (!flight) return;
    if (flight.mode === 'open') {
      setFlight(null);
      setPhase('open');
      closeBtnRef.current?.focus?.();
    } else {
      const currentCert = selectedIndex !== null ? items[selectedIndex] : null;
      setFlight(null);
      setSelectedIndex(null);
      setPhase('closed');
      if (currentCert) {
        docRefs.current[currentCert.id]?.focus?.();
      }
    }
  }, [flight, items, selectedIndex]);

  const goPrev = useCallback(() => {
    if (phase !== 'open') return;
    if (selectedIndex !== null && selectedIndex > 0) {
      setDirection(-1);
      setSelectedIndex(selectedIndex - 1);
      window.dispatchEvent(
        new CustomEvent('portfolio:cert-nav', { detail: { direction: -1 } }),
      );
    }
  }, [phase, selectedIndex]);

  const goNext = useCallback(() => {
    if (phase !== 'open') return;
    if (selectedIndex !== null && selectedIndex < items.length - 1) {
      setDirection(1);
      setSelectedIndex(selectedIndex + 1);
      window.dispatchEvent(
        new CustomEvent('portfolio:cert-nav', { detail: { direction: 1 } }),
      );
    }
  }, [items.length, phase, selectedIndex]);

  useEffect(() => {
    if (!isModalMounted) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'Tab' && dialogRef.current) {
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

    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isModalMounted, handleClose, goPrev, goNext]);

  return (
    <section
      ref={sectionRef}
      id="certifications"
      data-surface="paper"
      className="cert-editorial-section"
      aria-labelledby="certifications-heading"
    >
      <div className="echo-container">
        <div className="cert-editorial-topbar">
          <div>
            <p className="proj-micro-label">
              <span className="proj-emerald-dot" aria-hidden="true" />
              <span>{certifications.eyebrow}</span>
            </p>
            <motion.h2
              id="certifications-heading"
              className="cert-editorial-heading"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.75, ease: EASE_ENTER }}
            >
              {certifications.heading}
            </motion.h2>
          </div>

          <div className="cert-editorial-counter">
            <span className="proj-micro-label">
              0{items.length} VERIFIED CREDENTIALS — FREECODECAMP
            </span>
            <span className="cert-editorial-hint">Click either document to inspect full size</span>
          </div>
        </div>

        {/* Asymmetrical floating physical-document composition (primary prominent, secondary layered behind/beside) */}
        <div className="cert-composition-stage">
          {primaryCert ? (
            <motion.article
              className="cert-float-unit cert-float-unit--primary"
              style={{ y: primaryY }}
              initial={{ opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.85, ease: EASE_ENTER }}
            >
              <motion.button
                ref={(el) => registerDocRef(primaryCert.id, el)}
                type="button"
                className="cert-document-sheet cert-document-sheet--primary"
                style={{
                  rotateZ: primaryRotate,
                  visibility: liftedCertId === primaryCert.id ? 'hidden' : 'visible',
                }}
                whileHover={{
                  y: -6,
                  rotateZ: -0.6,
                  transition: { duration: 0.3, ease: EASE_ENTER },
                }}
                onClick={(e) => handleOpenCert(0, e.currentTarget)}
                aria-label={`Inspect ${primaryCert.title} certificate (${primaryCert.date})`}
              >
                <img
                  src={primaryCert.image}
                  alt={`${primaryCert.title} — ${primaryCert.issuer} (${primaryCert.date})`}
                  className="cert-document-img"
                  loading="lazy"
                  draggable={false}
                />
              </motion.button>

              <div className="cert-editorial-caption cert-editorial-caption--primary">
                <div className="cert-caption-meta">
                  <span className="proj-emerald-dot" aria-hidden="true" />
                  <span>{primaryCert.number} / PRIMARY CREDENTIAL</span>
                  <span>—</span>
                  <span>{primaryCert.date}</span>
                </div>
                <h3 className="cert-caption-title">{primaryCert.title}</h3>
                <div className="cert-caption-links">
                  <a
                    href={primaryCert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Verify Credential ↗
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={primaryCert.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open PDF ↗
                  </a>
                </div>
              </div>
            </motion.article>
          ) : null}

          {secondaryCert ? (
            <motion.article
              className="cert-float-unit cert-float-unit--secondary"
              style={{ y: secondaryY }}
              initial={{ opacity: 0, y: 48 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.9, delay: 0.12, ease: EASE_ENTER }}
            >
              <motion.button
                ref={(el) => registerDocRef(secondaryCert.id, el)}
                type="button"
                className="cert-document-sheet cert-document-sheet--secondary"
                style={{
                  rotateZ: secondaryRotate,
                  visibility: liftedCertId === secondaryCert.id ? 'hidden' : 'visible',
                }}
                whileHover={{
                  y: -6,
                  rotateZ: 0.8,
                  transition: { duration: 0.3, ease: EASE_ENTER },
                }}
                onClick={(e) => handleOpenCert(1, e.currentTarget)}
                aria-label={`Inspect ${secondaryCert.title} certificate (${secondaryCert.date})`}
              >
                <img
                  src={secondaryCert.image}
                  alt={`${secondaryCert.title} — ${secondaryCert.issuer} (${secondaryCert.date})`}
                  className="cert-document-img"
                  loading="lazy"
                  draggable={false}
                />
              </motion.button>

              <div className="cert-editorial-caption cert-editorial-caption--secondary">
                <div className="cert-caption-meta">
                  <span>{secondaryCert.number} / {secondaryCert.issuer}</span>
                  <span>—</span>
                  <span>{secondaryCert.date}</span>
                </div>
                <h3 className="cert-caption-title">{secondaryCert.title}</h3>
                <div className="cert-caption-links">
                  <a
                    href={secondaryCert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Verify Credential ↗
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href={secondaryCert.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open PDF ↗
                  </a>
                </div>
              </div>
            </motion.article>
          ) : null}
        </div>
      </div>

      {/* Centered uncropped preview modal */}
      {isModalMounted ? (
        <motion.div
          className="echo-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="echo-cert-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: isBackdropVisible ? 1 : 0 }}
          transition={{
            duration: isBackdropVisible ? 0.42 : 0.46,
            ease: isBackdropVisible ? EASE_ENTER : EASE_EXIT,
          }}
          onClick={handleClose}
        >
          <motion.div
            ref={dialogRef}
            className="echo-modal-dialog"
            initial={{ opacity: 0 }}
            animate={{ opacity: isBackdropVisible ? 1 : 0 }}
            transition={{
              duration: isBackdropVisible ? 0.34 : 0.22,
              delay: isBackdropVisible ? 0.14 : 0,
              ease: isBackdropVisible ? EASE_ENTER : EASE_EXIT,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="echo-modal-header">
              <div style={{ overflow: 'hidden', minWidth: 0 }}>
                <AnimatePresence initial={false} mode="wait" custom={direction}>
                  <motion.div
                    key={`meta-${selectedCert.id}`}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <p className="echo-eyebrow">{selectedCert.issuer}</p>
                    <h3 id="echo-cert-modal-title" className="echo-modal-title">
                      {selectedCert.title}
                    </h3>
                    <p className="echo-eyebrow">{selectedCert.date}</p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                className="echo-modal-close"
                onClick={handleClose}
                aria-label="Close certificate preview"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div
              ref={mediaRef}
              className="echo-modal-media"
              style={{
                aspectRatio: '1750 / 1352',
                borderColor: showModalImage ? 'var(--ink-border)' : 'transparent',
                backgroundColor: showModalImage ? '#ffffff' : 'transparent',
              }}
            >
              <div
                className="echo-modal-layer"
                style={{ visibility: showModalImage ? 'visible' : 'hidden' }}
              >
                <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                  <motion.div
                    key={selectedCert.id}
                    className="echo-modal-layer"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <img
                      src={selectedCert.image}
                      alt={`${selectedCert.title} certificate`}
                      className="echo-modal-img"
                      draggable={false}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="echo-modal-footer">
              <div className="echo-cert-actions">
                <a
                  href={selectedCert.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="echo-btn echo-btn--solid echo-btn--sm"
                >
                  <span>Verify Credential</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  href={selectedCert.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="echo-btn echo-btn--sm"
                >
                  <FileText size={13} aria-hidden="true" />
                  <span>Open PDF</span>
                </a>
              </div>

              {items.length > 1 ? (
                <div className="echo-modal-nav" aria-label="Certificate navigation">
                  <button
                    type="button"
                    className="echo-btn echo-btn--sm"
                    onClick={goPrev}
                    disabled={!hasPrev}
                    aria-label="Previous certificate"
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <span className="echo-modal-counter" aria-live="polite" aria-atomic="true">
                    {selectedIndex + 1} / {items.length}
                  </span>
                  <button
                    type="button"
                    className="echo-btn echo-btn--sm"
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

      {/* Single opaque (opacity: 1) shared-element flying document — zero ghosting or stretch */}
      {flight ? (
        <motion.img
          ref={flightRef}
          key={flight.id}
          src={flight.src}
          alt=""
          aria-hidden="true"
          style={{
            position: 'fixed',
            zIndex: 240,
            left: flight.left,
            top: flight.top,
            width: flight.width,
            height: flight.height,
            objectFit: 'contain',
            objectPosition: 'center',
            backgroundColor: '#ffffff',
            boxShadow: '0 26px 60px rgba(0, 0, 0, 0.36)',
            pointerEvents: 'none',
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
          initial={flight.initial}
          animate={flight.animate}
          transition={{
            duration: flight.mode === 'open' ? FLIGHT_OPEN_S : FLIGHT_CLOSE_S,
            ease: flight.mode === 'open' ? EASE_ENTER : EASE_EXIT,
          }}
          onAnimationComplete={handleFlightComplete}
        />
      ) : null}
    </section>
  );
}
