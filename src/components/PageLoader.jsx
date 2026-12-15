import { useEffect, useRef, useState } from 'react';

const HOLD_START_MS = 1230;
const EXIT_START_MS = 1730;
const DONE_MS = 2460;

export function PageLoader({ brandMark = 'Juan', onComplete }) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [phase, setPhase] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'done';
    }
    return 'intro';
  });

  useEffect(() => {
    if (phase === 'done') {
      onCompleteRef.current?.();
      return undefined;
    }

    const holdTimer = window.setTimeout(() => {
      setPhase('hold');
    }, HOLD_START_MS);

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
      onCompleteRef.current?.();
    }, EXIT_START_MS);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, DONE_MS);

    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
    // Run once on initial mount only — never replay on re-renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;

  const word = brandMark.replace(/\.$/, '') || 'Juan';
  const letters = Array.from(word);

  const rootClass = [
    'page-loader',
    phase === 'hold' ? 'page-loader--hold' : '',
    phase === 'exiting' ? 'page-loader--exiting' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rootClass}
      role="status"
      aria-label={`Loading ${word} portfolio`}
      aria-live="polite"
    >
      <div className="page-loader-word" translate="no" aria-hidden="true">
        {letters.map((letter, index) => {
          const isAccent = word === 'Juan' && index >= 2;
          return (
            <span
              key={`${letter}-${index}`}
              className={
                isAccent
                  ? 'page-loader-letter page-loader-letter--accent'
                  : 'page-loader-letter'
              }
              style={{ '--letter-index': index }}
            >
              {letter === ' ' ? '\u00A0' : letter}
            </span>
          );
        })}
      </div>
    </div>
  );
}
