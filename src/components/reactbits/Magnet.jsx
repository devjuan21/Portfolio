import { useCallback, useEffect, useRef, useState } from 'react';
import './Magnet.css';

/**
 * React Bits-style Magnet interaction (JS + plain CSS, zero dependencies).
 * Subtle pointer-tracking offset disabled on touch devices & reduced motion.
 */
export function Magnet({
  children,
  padding = 28,
  strength = 4,
  disabled = false,
  className = '',
}) {
  const wrapperRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  const handleMouseMove = useCallback(
    (event) => {
      const node = wrapperRef.current;
      if (!node) return;

      const rect = node.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distX = Math.abs(centerX - event.clientX);
      const distY = Math.abs(centerY - event.clientY);

      if (distX < rect.width / 2 + padding && distY < rect.height / 2 + padding) {
        setIsActive(true);
        setOffset({
          x: (event.clientX - centerX) / strength,
          y: (event.clientY - centerY) / strength,
        });
      } else {
        setIsActive(false);
        setOffset({ x: 0, y: 0 });
      }
    },
    [padding, strength]
  );

  useEffect(() => {
    if (disabled || typeof window === 'undefined') return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (prefersReducedMotion || !isFinePointer) return undefined;

    const reset = () => {
      setIsActive(false);
      setOffset({ x: 0, y: 0 });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', reset, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', reset);
    };
  }, [disabled, handleMouseMove]);

  return (
    <span ref={wrapperRef} className={`rb-magnet ${className}`.trim()}>
      <span
        className={isActive ? 'rb-magnet-inner rb-magnet-inner--active' : 'rb-magnet-inner'}
        style={{
          transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
        }}
      >
        {children}
      </span>
    </span>
  );
}
