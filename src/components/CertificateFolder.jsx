import { motion } from 'framer-motion';
import {
  CERT_EASE_ENTER,
  CERT_EASE_EXIT,
  CERT_TIMINGS,
  getSheetHoverPose,
  getSheetPose,
} from './certMotion';

export function CertificateFolder({
  phase,
  breakpoint = 'desktop',
  items = [],
  activeCertId = null,
  onToggle,
  onSelectCert,
  onRegisterSheetRef,
}) {
  const count = items.length;
  const countLabel = `${count} ${count === 1 ? 'Certificate' : 'Certificates'}`;
  const previewItems = items.slice(0, 3);

  const isExpanded =
    phase === 'opening' ||
    phase === 'open' ||
    phase === 'preview-opening' ||
    phase === 'preview-open' ||
    phase === 'preview-closing';
  const isPreviewActive =
    phase === 'preview-opening' || phase === 'preview-open';
  const isFolderSettledOpen = phase === 'open';
  const isClosing = phase === 'closing';

  const unitTransition = {
    duration: isExpanded ? CERT_TIMINGS.folderOpen : CERT_TIMINGS.folderClose,
    ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
  };

  const coverTransition = {
    duration: isExpanded ? CERT_TIMINGS.folderOpen : CERT_TIMINGS.folderClose,
    ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
    delay: isClosing ? 0.05 : 0,
  };

  return (
    <motion.div
      className="cert-folder-unit"
      initial={false}
      animate={{
        scale: isExpanded ? 1.02 : 1,
        opacity: isPreviewActive ? 0.22 : 1,
      }}
      transition={unitTransition}
      whileHover={
        phase === 'closed'
          ? { y: -4, transition: { duration: 0.28, ease: CERT_EASE_ENTER } }
          : undefined
      }
    >
      <div className="cert-folder-graphic">
        {/* Back folder layer with sloped upper-left tab */}
        <svg
          className="cert-folder-back-svg"
          viewBox="0 0 440 340"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M36 16 H158 C170 16 179 22 187 32 L212 62 C218 69 226 73 235 73 H404 C420 73 432 85 432 101 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 V44 C8 28 20 16 36 16 Z"
            className="cert-svg-back"
          />
          <path
            d="M36 16 H158 C170 16 179 22 187 32 L212 62 C218 69 226 73 235 73 H404 C420 73 432 85 432 101 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 V44 C8 28 20 16 36 16 Z"
            className="cert-svg-stroke"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        </svg>

        {/* Certificate sheets always live at z-index: 2 (between back layer 1 and front cover 4) */}
        <div className="cert-folder-docs">
          {previewItems.length > 0 ? (
            previewItems.map((cert, index) => {
              const targetPose = getSheetPose(index, isExpanded, breakpoint);
              const hoverPose = getSheetHoverPose(index, isExpanded, breakpoint);
              const isLifted = activeCertId === cert.id;
              const reverseIndex = previewItems.length - 1 - index;
              const sheetDelay = isClosing
                ? reverseIndex * CERT_TIMINGS.staggerStep
                : isExpanded && phase === 'opening'
                  ? 0.04 + index * CERT_TIMINGS.staggerStep
                  : 0;

              return (
                <motion.button
                  key={cert.id}
                  ref={(el) => onRegisterSheetRef?.(cert.id, el)}
                  type="button"
                  className={`cert-folder-sheet cert-folder-sheet--slot-${index}`}
                  style={{
                    zIndex: index === 1 ? 3 : index === 0 ? 2 : 1,
                    pointerEvents: isFolderSettledOpen ? 'auto' : 'none',
                  }}
                  initial={false}
                  animate={{
                    x: targetPose.x,
                    y: targetPose.y,
                    rotate: targetPose.rotate,
                    scale: targetPose.scale,
                    opacity: isLifted ? 0 : 1,
                  }}
                  transition={{
                    x: {
                      duration: isExpanded ? CERT_TIMINGS.certPopOut : CERT_TIMINGS.folderClose,
                      ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
                      delay: sheetDelay,
                    },
                    y: {
                      duration: isExpanded ? CERT_TIMINGS.certPopOut : CERT_TIMINGS.folderClose,
                      ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
                      delay: sheetDelay,
                    },
                    rotate: {
                      duration: isExpanded ? CERT_TIMINGS.certPopOut : CERT_TIMINGS.folderClose,
                      ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
                      delay: sheetDelay,
                    },
                    scale: {
                      duration: isExpanded ? CERT_TIMINGS.certPopOut : CERT_TIMINGS.folderClose,
                      ease: isExpanded ? CERT_EASE_ENTER : CERT_EASE_EXIT,
                      delay: sheetDelay,
                    },
                    opacity: { duration: 0 },
                  }}
                  whileHover={
                    isFolderSettledOpen && !isLifted
                      ? {
                          ...hoverPose,
                          zIndex: 10,
                          transition: { duration: 0.28, ease: CERT_EASE_ENTER },
                        }
                      : undefined
                  }
                  tabIndex={isFolderSettledOpen ? 0 : -1}
                  aria-hidden={!isExpanded}
                  aria-label={`Open preview of ${cert.title}`}
                  onClick={() => {
                    if (isFolderSettledOpen) {
                      onSelectCert?.(cert);
                    }
                  }}
                >
                  {!isLifted ? (
                    <motion.div
                      layoutId={`cert-shared-${cert.id}`}
                      className="cert-folder-sheet-media"
                      transition={{
                        layout: {
                          duration: CERT_TIMINGS.previewClose,
                          ease: CERT_EASE_EXIT,
                        },
                      }}
                    >
                      {cert.image ? (
                        <img
                          src={cert.image}
                          alt={isExpanded ? `${cert.title} certificate` : ''}
                          width="320"
                          height="200"
                          loading="eager"
                          draggable={false}
                          className="cert-folder-sheet-img"
                        />
                      ) : (
                        <span className="cert-folder-sheet-fallback">
                          <span className="cert-folder-sheet-title">{cert.title}</span>
                          <span className="cert-folder-sheet-issuer">{cert.issuer}</span>
                        </span>
                      )}
                    </motion.div>
                  ) : (
                    <span className="cert-folder-sheet-media" aria-hidden="true" />
                  )}
                </motion.button>
              );
            })
          ) : (
            <span className="cert-folder-sheet cert-folder-sheet--slot-0" aria-hidden="true" />
          )}
        </div>

        {/* Clickable front cover */}
        <motion.button
          type="button"
          className="cert-folder-front-btn"
          style={{ transformOrigin: 'bottom center' }}
          initial={false}
          animate={{
            y: isExpanded ? 14 : 0,
            scaleY: isExpanded ? 0.92 : 1,
          }}
          transition={coverTransition}
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls="certificates-folder-panel"
          aria-label={
            isExpanded
              ? 'Close My Certificates folder'
              : `Open My Certificates folder (${countLabel})`
          }
        >
          <svg
            className="cert-folder-front-svg"
            viewBox="0 0 440 340"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 164 C8 148 20 136 36 136 H210 C220 136 229 131 236 123 L254 103 C261 95 270 90 280 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 Z"
              className="cert-svg-front"
            />
            <path
              d="M402 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H398 C410 328 418 316 418 300 V118 C418 102 412 90 402 90 Z"
              className="cert-svg-bevel"
            />
            <path
              d="M8 164 C8 148 20 136 36 136 H210 C220 136 229 131 236 123 L254 103 C261 95 270 90 280 90 H404 C420 90 432 102 432 118 V300 C432 316 420 328 404 328 H36 C20 328 8 316 8 300 Z"
              className="cert-svg-stroke"
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </svg>

          <span className="cert-folder-cover-label" aria-hidden="true">
            My Certificates
          </span>

          <span className="cert-folder-badge" translate="no" aria-hidden="true">
            {count}
          </span>
        </motion.button>
      </div>

      <button
        type="button"
        className="cert-folder-meta"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls="certificates-folder-panel"
        aria-label={
          isExpanded
            ? 'Close My Certificates folder'
            : `Open My Certificates folder (${countLabel})`
        }
      >
        <span className="cert-folder-action">{isExpanded ? 'Close folder' : 'Open folder'}</span>
      </button>
    </motion.div>
  );
}
