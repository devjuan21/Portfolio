import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'portfolio-theme';
const SWAP_DELAY_MS = 285;
const TOTAL_DURATION_MS = 690;

function getInitialTheme() {
  if (typeof document === 'undefined') return 'dark';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'light' || attr === 'dark') return attr;
  return 'dark';
}

function applyThemeToDocument(theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'light' ? '#FAFAFA' : '#0A0A0A');
  }
}

export function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);
  // displayTheme updates immediately on click so the Sun/Moon icon animates in sync at 0ms
  const [displayTheme, setDisplayTheme] = useState(getInitialTheme);
  const [transition, setTransition] = useState(null);

  const intendedThemeRef = useRef(theme);
  const swapTimerRef = useRef(null);
  const endTimerRef = useRef(null);
  const runIdRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (endTimerRef.current) {
      window.clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      clearTimers();
      document.documentElement.classList.remove('theme-cinematic-settle');
    };
  }, [clearTimers]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    const handleSystemChange = (event) => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') return;
      } catch {
        // Ignore storage access errors
      }
      const next = event.matches ? 'light' : 'dark';
      intendedThemeRef.current = next;
      setDisplayTheme(next);
      setTheme(next);
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = intendedThemeRef.current === 'dark' ? 'light' : 'dark';
    intendedThemeRef.current = next;

    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    clearTimers();
    const root = document.documentElement;
    root.classList.remove('theme-cinematic-settle');

    if (prefersReducedMotion) {
      setTransition(null);
      setDisplayTheme(next);
      setTheme(next);
      return;
    }

    // 0ms: Start Sun/Moon icon animation and dual-layer directional reveal together
    runIdRef.current += 1;
    const currentRunId = runIdRef.current;

    setDisplayTheme(next);
    setTransition({
      id: currentRunId,
      targetTheme: next,
    });

    // Mid-sweep (285ms): Solid curtain covers 100% of viewport -> swap theme + layered settlement
    swapTimerRef.current = window.setTimeout(() => {
      root.classList.add('theme-cinematic-settle');
      applyThemeToDocument(next);
      setTheme(next);
      swapTimerRef.current = null;
    }, SWAP_DELAY_MS);

    // Completion (690ms): Curtain exited viewport -> clean up overlay & settlement class
    endTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-cinematic-settle');
      setTransition((prev) => (prev && prev.id === currentRunId ? null : prev));
      endTimerRef.current = null;
    }, TOTAL_DURATION_MS);
  }, [clearTimers]);

  return {
    theme,
    displayTheme,
    transition,
    toggleTheme,
  };
}
