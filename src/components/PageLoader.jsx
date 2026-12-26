import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];
const INTRO_DURATION_MS = 2100;

export function PageLoader({ brandMark = 'Juan.', onComplete }) {
  const [visible, setVisible] = useState(true);
  const letters = Array.from(brandMark || 'Juan.');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setVisible(false);
      onComplete?.();
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      setVisible(false);
      document.body.style.overflow = previousOverflow;
      onComplete?.();
    }, INTRO_DURATION_MS);

    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="echo-loader"
          className="echo-loader"
          aria-hidden="true"
          initial={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.78, ease: EASE }}
        >
          <div className="echo-loader-stage">
            {/* Reserved visual space above wordmark where the live RobotCompanion enters */}
            <div className="echo-loader-robot-slot" aria-hidden="true" />

            <motion.div
              className="echo-loader-wordmark"
              aria-label={brandMark}
              initial={{ letterSpacing: '0.02em' }}
              animate={{ letterSpacing: '0.06em' }}
              exit={{ opacity: 0, y: -22 }}
              transition={{ duration: 0.85, delay: 1.15, ease: EASE }}
            >
              {letters.map((char, index) => {
                const isAccent = char === '.' || index >= 2;
                return (
                  <motion.span
                    key={`${char}-${index}`}
                    className={
                      isAccent
                        ? 'echo-loader-char echo-loader-char--accent'
                        : 'echo-loader-char'
                    }
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.42,
                      delay: 0.42 + index * 0.11,
                      ease: EASE,
                    }}
                  >
                    {char}
                  </motion.span>
                );
              })}
            </motion.div>

            {/* Minimal solid emerald progress bar */}
            <motion.div
              className="echo-loader-progress-track"
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <motion.span
                className="echo-loader-progress-fill"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.75, delay: 0.2, ease: EASE }}
              />
            </motion.div>
          </div>

          <motion.span
            className="echo-loader-meta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, delay: 0.35 }}
          >
            John Vee Perez — Portfolio
          </motion.span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
