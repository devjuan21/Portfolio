import { useCallback, useEffect, useRef, useState } from 'react';

const NAV_OFFSET = 72;

export function useActiveSection(sectionIds) {
  const [activeId, setActiveId] = useState(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashId = window.location.hash.slice(1);
      if (sectionIds.includes(hashId)) return hashId;
    }
    return sectionIds[0] || 'home';
  });

  const lockRef = useRef({ id: null, until: 0 });
  const rafRef = useRef(0);

  const selectSection = useCallback((id) => {
    if (!sectionIds.includes(id)) return;
    lockRef.current = {
      id,
      until: Date.now() + 800,
    };
    setActiveId(id);
  }, [sectionIds]);

  useEffect(() => {
    if (!sectionIds.length || typeof window === 'undefined') {
      return undefined;
    }

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!elements.length) return undefined;

    const resolveActiveSection = () => {
      const now = Date.now();
      if (lockRef.current.id && now < lockRef.current.until) {
        const targetEl = document.getElementById(lockRef.current.id);
        if (targetEl) {
          const dist = Math.abs(targetEl.getBoundingClientRect().top - NAV_OFFSET);
          if (dist < 28) {
            lockRef.current = { id: null, until: 0 };
          } else {
            return;
          }
        }
      } else if (lockRef.current.id) {
        lockRef.current = { id: null, until: 0 };
      }

      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (scrollY < 40) {
        setActiveId((prev) => (prev === elements[0].id ? prev : elements[0].id));
        return;
      }

      if (scrollY + viewportHeight >= docHeight - 24) {
        const lastId = elements[elements.length - 1].id;
        setActiveId((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      // Reading activation line: just below the sticky navbar (~28% into viewport)
      const activationLine = NAV_OFFSET + Math.min(viewportHeight * 0.28, 220);
      let currentId = elements[0].id;

      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= activationLine) {
          currentId = el.id;
        } else {
          break;
        }
      }

      setActiveId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleResolve = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        resolveActiveSection();
      });
    };

    // IntersectionObserver triggers whenever any section enters/leaves or crosses visibility bands
    let observer = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        () => {
          scheduleResolve();
        },
        {
          rootMargin: `-${NAV_OFFSET}px 0px -30% 0px`,
          threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
        }
      );

      for (const el of elements) {
        observer.observe(el);
      }
    }

    // Also keep synchronized during continuous manual scroll (especially inside tall sections)
    window.addEventListener('scroll', scheduleResolve, { passive: true });
    window.addEventListener('resize', scheduleResolve, { passive: true });

    // Detect initial section immediately on mount / refresh while scrolled
    resolveActiveSection();
    const initRaf = window.requestAnimationFrame(resolveActiveSection);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', scheduleResolve);
      window.removeEventListener('resize', scheduleResolve);
      window.cancelAnimationFrame(initRaf);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [sectionIds]);

  return { activeSection: activeId, selectSection };
}
