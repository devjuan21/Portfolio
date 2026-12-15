import { useEffect, useRef } from 'react';
import './SplitHeading.css';

/**
 * React Bits-style SplitText heading reveal (JS + plain CSS, zero dependencies).
 * Splits heading words into masked rising spans driven by IntersectionObserver
 * with bidirectional reveal and zero React re-renders on scroll.
 */
export function SplitHeading({
  text,
  accentWord = null,
  id,
  as: Tag = 'h2',
  className = 'section-title',
}) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      node.setAttribute('data-split-visible', 'true');
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          node.setAttribute('data-split-visible', entry.isIntersecting ? 'true' : 'false');
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const words = text.split(' ');

  return (
    <Tag ref={ref} id={id} className={`rb-split-heading ${className}`.trim()} aria-label={text}>
      {words.map((word, index) => {
        const isAccent = accentWord && word === accentWord;
        return (
          <span key={`${word}-${index}`} className="rb-split-mask" aria-hidden="true">
            <span
              className={isAccent ? 'rb-split-word heading-accent' : 'rb-split-word'}
              style={{ '--word-index': index }}
            >
              {word}
            </span>
            {index < words.length - 1 ? '\u00A0' : null}
          </span>
        );
      })}
    </Tag>
  );
}
