import { useEffect, useState } from 'react';

export function PageLoader({ brandMark, onComplete }) {
  const [phase, setPhase] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'done';
    }
    return 'loading';
  });

  useEffect(() => {
    if (phase === 'done') {
      onComplete?.();
      return undefined;
    }

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
      onComplete?.();
    }, 700);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1040);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [phase, onComplete]);

  if (phase === 'done') return null;

  return (
    <div
      className={phase === 'exiting' ? 'page-loader page-loader--exiting' : 'page-loader'}
      role="status"
      aria-label="Loading portfolio"
      aria-live="polite"
    >
      <div className="page-loader-inner">
        <div className="page-loader-mark" translate="no">
          <span className="page-loader-text">{brandMark.replace(/\.$/, '')}</span>
          <span className="page-loader-dot" aria-hidden="true" />
        </div>
        <div className="page-loader-track" aria-hidden="true">
          <div className="page-loader-bar" />
        </div>
      </div>
    </div>
  );
}
