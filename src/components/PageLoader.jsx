import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];

export function PageLoader({ brandMark = 'JUAN.', onComplete }) {
  const [visible, setVisible] = useState(true);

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
    }, 1550);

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
          <motion.span
            className="echo-loader-wordmark"
            initial={{ opacity: 0, scale: 0.94, letterSpacing: '0.26em' }}
            animate={{ opacity: 1, scale: 1, letterSpacing: '0.02em' }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.95, ease: EASE }}
          >
            {brandMark}
          </motion.span>
          <motion.span
            className="echo-loader-meta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            John Vee Perez — Portfolio
          </motion.span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
