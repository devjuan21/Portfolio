import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1];
const EYE_SPRING = { stiffness: 240, damping: 24, mass: 0.32 };
const BODY_SPRING = { stiffness: 165, damping: 21, mass: 0.58 };
const TILT_SPRING = { stiffness: 200, damping: 20, mass: 0.45 };

const SECTION_IDS = [
  'home',
  'about',
  'skills',
  'projects',
  'education',
  'certifications',
  'services',
  'contact',
];

/**
 * Presentation choreography per section (eyes, tilt, gesture, bubble).
 * Deliberately contains NO horizontal X overrides — horizontal travel is owned
 * exclusively by the Scroll Controller so sections never fight or cause flicker.
 */
const SECTION_PRESENTER = {
  home: {
    state: 'welcoming',
    lookY: -1.4,
    tiltMag: 6.0,
    bob: -6,
    gesture: 'wave',
    pulse: true,
    bubble: 'Hey! Welcome to my portfolio.',
  },
  about: {
    state: 'introducing',
    lookY: -1.0,
    tiltMag: 6.5,
    bob: -5,
    gesture: 'present',
    pulse: false,
    bubble: 'Let me introduce myself!',
  },
  skills: {
    state: 'pointing',
    lookY: -1.2,
    tiltMag: 6.0,
    bob: -5,
    gesture: 'scan',
    pulse: true,
    bubble: "Here's what I work with.",
  },
  projects: {
    state: 'presenting',
    lookY: -1.2,
    tiltMag: 6.5,
    bob: -5,
    gesture: 'present',
    pulse: false,
    bubble: 'Let me show you my work.',
  },
  education: {
    state: 'presenting',
    lookY: -1.4,
    tiltMag: 5.0,
    bob: -4,
    gesture: 'present',
    pulse: false,
    bubble: "Here's my educational background.",
  },
  certifications: {
    state: 'pointing',
    lookY: -1.4,
    tiltMag: 6.2,
    bob: -5,
    gesture: 'present',
    pulse: true,
    bubble: 'Some of my achievements.',
  },
  services: {
    state: 'presenting',
    lookY: -0.9,
    tiltMag: 5.5,
    bob: -4,
    gesture: 'present',
    pulse: false,
    bubble: 'How I can help build.',
  },
  contact: {
    state: 'contactGreeting',
    lookY: -1.5,
    tiltMag: 5.8,
    bob: -6,
    gesture: 'wave',
    pulse: true,
    bubble: "Let's get in touch!",
  },
};

const INTERACTIVE_SELECTOR = 'a, button, input, textarea, [role="button"]';
const HYSTERESIS_PX = 80;
const SECTION_STABILIZE_MS = 450;
const INACTIVITY_SLEEP_MS = 20000;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function isFormFocused() {
  if (typeof document === 'undefined') return false;
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function getHorizontalBounds(botEl) {
  if (typeof window === 'undefined') {
    return { minX: 24, maxX: 24, width: 54 };
  }
  const vw = window.innerWidth;
  const safeMargin = vw <= 640 ? 14 : vw <= 900 ? 18 : 24;
  const width = botEl?.offsetWidth || (vw <= 640 ? 44 : vw <= 900 ? 48 : 54);
  const maxX = Math.max(safeMargin, vw - width - safeMargin);
  return { minX: safeMargin, maxX, width };
}

function getScrollProgress() {
  if (typeof window === 'undefined') return 0;
  const doc = document.documentElement;
  const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
  return clamp(window.scrollY / maxScroll, 0, 1);
}

/**
 * Hysteresis-protected active section resolution relative to a single viewport
 * reference line (45% down the viewport). Keeps the current section active until
 * a new section is clearly dominant past HYSTERESIS_PX, preventing boundary flicker.
 */
function resolveStableSection(currentId) {
  if (typeof window === 'undefined') return currentId;
  const vh = window.innerHeight;
  const docHeight = document.documentElement.scrollHeight;

  if (window.scrollY < 48) return SECTION_IDS[0];
  if (window.scrollY + vh >= docHeight - 32) {
    return SECTION_IDS[SECTION_IDS.length - 1];
  }

  const refY = vh * 0.45;

  // Keep current section if it still comfortably spans the reference line with hysteresis margin
  const currentEl = document.getElementById(currentId);
  if (currentEl) {
    const r = currentEl.getBoundingClientRect();
    if (r.top <= refY - HYSTERESIS_PX && r.bottom >= refY + HYSTERESIS_PX) {
      return currentId;
    }
  }

  // Otherwise pick the section whose visible vertical band is closest to / contains refY
  let bestId = currentId;
  let bestDist = Infinity;

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= vh) continue;

    if (r.top <= refY && r.bottom >= refY) {
      // Only switch away from currentId once the new section has crossed at least 40px past refY
      const penetration = Math.min(refY - r.top, r.bottom - refY);
      if (id === currentId || penetration >= 40) {
        return id;
      }
    }

    const center = (r.top + r.bottom) / 2;
    const dist = Math.abs(center - refY);
    if (dist < bestDist) {
      bestDist = dist;
      bestId = id;
    }
  }

  return bestId;
}

export function RobotCompanion({ ready = true }) {
  const prefersReduced = useReducedMotion();
  const botRef = useRef(null);

  /**
   * Explicit presenter state machine:
   * 'idle' | 'welcoming' | 'introducing' | 'presenting' | 'pointing'
   * | 'curious' | 'excited' | 'contactGreeting' | 'returningToIdle'
   */
  const [botState, setBotState] = useState('idle');
  const botStateRef = useRef('idle');

  /**
   * Coordinated activity / sleep lifecycle:
   * 'active' | 'idle' | 'sleeping' | 'hidden' | 'waking' | 'presenting'
   */
  const [sleepState, setSleepState] = useState('active');
  const sleepStateRef = useRef('active');
  const isSleepingRef = useRef(false);

  const [stableSection, setStableSection] = useState('home');
  const stableSectionRef = useRef('home');
  const candidateSectionRef = useRef('home');

  const [eyeMode, setEyeMode] = useState('open');
  const [accentPulse, setAccentPulse] = useState(false);
  const [bubbleText, setBubbleText] = useState(null);
  const [bubbleAlignRight, setBubbleAlignRight] = useState(false);
  const [certViewerOpen, setCertViewerOpen] = useState(false);
  const certViewerOpenRef = useRef(false);
  const [introActive, setIntroActive] = useState(!ready);
  const introActiveRef = useRef(!ready);
  const [gestureTick, setGestureTick] = useState({ id: 0, type: 'none' });

  const isTouchRef = useRef(false);
  const hoveredRef = useRef(false);
  const tabHiddenRef = useRef(
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const presentedSectionsRef = useRef(new Set());
  const lastInteractionRef = useRef(Date.now());
  const timersRef = useRef(new Set());

  // =========================================================================
  // 1. SCROLL CONTROLLER STATE (sole owner of horizontal X travel)
  // =========================================================================
  const boundsRef = useRef({ minX: 24, maxX: 24, width: 54 });
  const targetXRef = useRef(24);
  const currentXRef = useRef(24);
  const velXRef = useRef(0);

  // GPU MotionValues (zero React re-renders on scroll/float)
  const travelX = useMotionValue(24);
  const idleFloatY = useMotionValue(0);
  const idleFloatRotate = useMotionValue(0);
  const idleFloatScale = useMotionValue(1);

  // Seamless loading-screen -> companion handoff offsets (single robot, never unmounts)
  const rawIntroY = useMotionValue(0);
  const rawIntroScale = useMotionValue(1);
  const introY = useSpring(rawIntroY, { stiffness: 86, damping: 18, mass: 0.8 });
  const introScale = useSpring(rawIntroScale, { stiffness: 110, damping: 20, mass: 0.65 });

  // Presentation & interaction offsets (ONLY eyes, tilt, micro-bob — NEVER overrides travelX!)
  const rawPresentY = useMotionValue(0);
  const rawPresentRotate = useMotionValue(0);
  const rawEyeX = useMotionValue(0);
  const rawEyeY = useMotionValue(0);
  const rawAntennaX = useMotionValue(0);
  const rawAntennaY = useMotionValue(0);

  const presentY = useSpring(rawPresentY, BODY_SPRING);
  const presentRotate = useSpring(rawPresentRotate, TILT_SPRING);
  const eyeX = useSpring(rawEyeX, EYE_SPRING);
  const eyeY = useSpring(rawEyeY, EYE_SPRING);
  const antennaX = useSpring(rawAntennaX, EYE_SPRING);
  const antennaY = useSpring(rawAntennaY, EYE_SPRING);

  // Clean transform composition: each axis has non-competing contributors
  const combinedY = useTransform(
    [idleFloatY, presentY, introY],
    ([fy, py, iy]) => fy + py + iy,
  );
  const combinedRotate = useTransform(
    [idleFloatRotate, presentRotate],
    ([fr, pr]) => fr + pr,
  );
  const combinedScale = useTransform(
    [idleFloatScale, introScale],
    ([fs, is]) => fs * is,
  );

  const scheduleTimeout = useCallback((fn, delay) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, delay);
    timersRef.current.add(id);
    return id;
  }, []);

  const clearScheduledTimeout = useCallback((id) => {
    if (!id) return;
    window.clearTimeout(id);
    timersRef.current.delete(id);
  }, []);

  const setStateSafe = useCallback((next) => {
    if (botStateRef.current === next) return;
    botStateRef.current = next;
    setBotState(next);
  }, []);

  const pulseTimerRef = useRef(null);
  const bubbleTimerRef = useRef(null);
  const returnIdleTimerRef = useRef(null);
  const scrollStopTimerRef = useRef(null);
  const sectionStabilizeTimerRef = useRef(null);
  const inactivityTimerRef = useRef(null);
  const wakeSettleTimerRef = useRef(null);
  const lastActivityResetRef = useRef(0);

  const setSleepStateSafe = useCallback((next) => {
    if (sleepStateRef.current === next) return;
    sleepStateRef.current = next;
    setSleepState(next);
  }, []);

  const triggerAccentPulse = useCallback(
    (ms = 800) => {
      setAccentPulse(true);
      clearScheduledTimeout(pulseTimerRef.current);
      pulseTimerRef.current = scheduleTimeout(() => {
        setAccentPulse(false);
        pulseTimerRef.current = null;
      }, ms);
    },
    [clearScheduledTimeout, scheduleTimeout],
  );

  /**
   * Direction toward viewport center from the robot's current X position:
   * +1 when on left half (look/tilt right toward content), -1 when on right half.
   */
  const getDirTowardContent = useCallback(() => {
    const { minX, maxX } = boundsRef.current;
    const mid = (minX + maxX) / 2;
    return currentXRef.current < mid ? 1 : -1;
  }, []);

  const showBubble = useCallback(
    (text, durationMs = 2800) => {
      if (!text || isFormFocused()) return;
      const { minX, maxX } = boundsRef.current;
      const mid = (minX + maxX) / 2;
      setBubbleAlignRight(currentXRef.current >= mid);
      setBubbleText(text);

      clearScheduledTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = scheduleTimeout(() => {
        setBubbleText(null);
        bubbleTimerRef.current = null;
      }, durationMs);
    },
    [clearScheduledTimeout, scheduleTimeout],
  );

  const transitionToIdle = useCallback(
    (delayMs = 300) => {
      clearScheduledTimeout(returnIdleTimerRef.current);
      if (hoveredRef.current) return;
      setStateSafe('returningToIdle');
      rawPresentY.set(0);
      rawPresentRotate.set(0);
      rawAntennaX.set(0);
      rawAntennaY.set(0);

      returnIdleTimerRef.current = scheduleTimeout(() => {
        if (
          !hoveredRef.current &&
          !isSleepingRef.current &&
          botStateRef.current === 'returningToIdle'
        ) {
          setStateSafe('idle');
          setSleepStateSafe('idle');
          setEyeMode('open');
        }
        returnIdleTimerRef.current = null;
      }, delayMs);
    },
    [
      clearScheduledTimeout,
      rawAntennaX,
      rawAntennaY,
      rawPresentRotate,
      rawPresentY,
      scheduleTimeout,
      setStateSafe,
    ],
  );

  // =========================================================================
  // 2. PRESENTATION CONTROLLER (eyes, tilt, gesture, bubble — NEVER touches X)
  // =========================================================================
  const presentSection = useCallback(
    (sectionId, { forceBubble = false } = {}) => {
      const preset = SECTION_PRESENTER[sectionId] || SECTION_PRESENTER.home;
      const alreadyPresented = presentedSectionsRef.current.has(sectionId);
      const shouldShowBubble = forceBubble || !alreadyPresented;
      if (shouldShowBubble) {
        presentedSectionsRef.current.add(sectionId);
      }

      const dir = getDirTowardContent();
      setStateSafe(preset.state);
      setSleepStateSafe('presenting');
      lastInteractionRef.current = Date.now();

      if (!prefersReduced) {
        rawEyeX.set(dir * 2.8);
        rawEyeY.set(preset.lookY);
        rawPresentRotate.set(dir * preset.tiltMag);
        rawPresentY.set(preset.bob);
        rawAntennaX.set(dir * 1.9);
        rawAntennaY.set(-1.3);

        setGestureTick((prev) => ({
          id: prev.id + 1,
          type: preset.gesture,
        }));

        if (preset.gesture === 'scan') {
          setEyeMode('curious');
          scheduleTimeout(() => {
            rawEyeX.set(-dir * 1.6);
            rawPresentRotate.set(dir * 2.5);
          }, 340);
          scheduleTimeout(() => {
            rawEyeX.set(dir * 2.8);
            rawPresentRotate.set(dir * preset.tiltMag);
          }, 680);
        }
      }

      if (preset.pulse) triggerAccentPulse(900);
      if (shouldShowBubble) {
        showBubble(preset.bubble, 2800);
      }

      scheduleTimeout(() => {
        if (botStateRef.current === preset.state && !hoveredRef.current) {
          rawEyeX.set(0);
          rawEyeY.set(0);
          transitionToIdle(340);
        }
      }, preset.gesture === 'scan' ? 1080 : 900);
    },
    [
      getDirTowardContent,
      prefersReduced,
      rawAntennaX,
      rawAntennaY,
      rawEyeX,
      rawEyeY,
      rawPresentRotate,
      rawPresentY,
      scheduleTimeout,
      setStateSafe,
      showBubble,
      transitionToIdle,
      triggerAccentPulse,
    ],
  );

  // Sync horizontal bounds & scroll-mapped X on mount + resize
  const syncHorizontalScrollTarget = useCallback(
    (snap = false) => {
      if (typeof window === 'undefined') return;
      const bounds = getHorizontalBounds(botRef.current);
      boundsRef.current = bounds;
      const mappedX = introActiveRef.current
        ? Math.max(bounds.minX, (window.innerWidth - bounds.width) / 2)
        : certViewerOpenRef.current
          ? bounds.maxX
          : bounds.minX + getScrollProgress() * (bounds.maxX - bounds.minX);
      targetXRef.current = mappedX;
      if (snap || prefersReduced) {
        currentXRef.current = mappedX;
        velXRef.current = 0;
        travelX.set(mappedX);
      }
    },
    [prefersReduced, travelX],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    isTouchRef.current = Boolean(
      window.matchMedia?.('(pointer: coarse)').matches,
    );
    syncHorizontalScrollTarget(true);

    const onResize = () => syncHorizontalScrollTarget(false);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current.clear();
    };
  }, [syncHorizontalScrollTarget]);

  // Loading-screen choreography: robot enters centered above "Juan.", watches letters
  // reveal left-to-right, blinks & welcomes, then glides seamlessly into companion spot
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    if (prefersReduced) {
      introActiveRef.current = false;
      setIntroActive(false);
      rawIntroY.set(0);
      rawIntroScale.set(1);
      syncHorizontalScrollTarget(true);
      return undefined;
    }

    const bounds = getHorizontalBounds(botRef.current);
    boundsRef.current = bounds;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bottomPx = vw <= 640 ? 46 : vw <= 900 ? 60 : 76;
    const centerX = Math.max(bounds.minX, (vw - bounds.width) / 2);
    // Position robot cleanly inside .echo-loader-robot-slot above the "Juan." wordmark
    const slotCenterY = vh * 0.5 - 64;
    const companionRestY = vh - bottomPx - 29;
    const offsetY = slotCenterY - companionRestY;

    if (!ready) {
      introActiveRef.current = true;
      setIntroActive(true);
      setStateSafe('welcoming');

      // Snap initial center stage position immediately so robot fades in right on stage
      targetXRef.current = centerX;
      currentXRef.current = centerX;
      velXRef.current = 0;
      travelX.set(centerX);
      rawIntroY.set(offsetY);
      introY.jump(offsetY);
      rawIntroScale.set(1.28);
      introScale.jump(1.28);

      // Step 1: Natural blink & subtle curious tilt as "Juan." begins writing
      const t1 = scheduleTimeout(() => {
        setEyeMode('blink');
        rawPresentRotate.set(-5.5);
      }, 360);
      const t2 = scheduleTimeout(() => {
        setEyeMode('open');
        // Track downward-left toward the first letter "J"
        rawEyeX.set(-2.5);
        rawEyeY.set(2.5);
      }, 490);
      // Step 2: Eyes glide left-to-right following "J -> u -> a -> n -> ."
      const t3 = scheduleTimeout(() => {
        rawEyeX.set(0);
        rawEyeY.set(2.6);
        rawPresentRotate.set(2.5);
      }, 760);
      const t4 = scheduleTimeout(() => {
        rawEyeX.set(2.6);
        rawEyeY.set(2.4);
        rawPresentRotate.set(5.0);
      }, 1020);
      // Step 3: Welcoming reaction once full "Juan." wordmark is complete
      const t5 = scheduleTimeout(() => {
        rawEyeX.set(0);
        rawEyeY.set(0);
        rawPresentRotate.set(0);
        triggerAccentPulse(800);
        setGestureTick((prev) => ({ id: prev.id + 1, type: 'wave' }));
      }, 1360);

      return () => {
        clearScheduledTimeout(t1);
        clearScheduledTimeout(t2);
        clearScheduledTimeout(t3);
        clearScheduledTimeout(t4);
        clearScheduledTimeout(t5);
      };
    }

    // Loader just completed: glide seamlessly from center stage to companion resting position
    if (introActiveRef.current) {
      const mappedX =
        bounds.minX + getScrollProgress() * (bounds.maxX - bounds.minX);
      targetXRef.current = mappedX;
      rawIntroY.set(0);
      rawIntroScale.set(1);
      rawEyeX.set(0);
      rawEyeY.set(0);
      rawPresentRotate.set(0);

      const settleId = scheduleTimeout(() => {
        introActiveRef.current = false;
        setIntroActive(false);
        if (!presentedSectionsRef.current.has(stableSectionRef.current)) {
          presentSection(stableSectionRef.current);
        }
      }, 760);

      return () => clearScheduledTimeout(settleId);
    }

    return undefined;
  }, [
    clearScheduledTimeout,
    prefersReduced,
    presentSection,
    rawEyeX,
    rawEyeY,
    rawIntroScale,
    rawIntroY,
    rawPresentRotate,
    ready,
    scheduleTimeout,
    setStateSafe,
    syncHorizontalScrollTarget,
    travelX,
    triggerAccentPulse,
  ]);

  // =========================================================================
  // 3. SINGLE UNIFIED 60FPS LOOP (Scroll X Spring + Idle Vertical Float)
  // =========================================================================
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') {
      syncHorizontalScrollTarget(true);
      idleFloatY.set(0);
      idleFloatRotate.set(0);
      idleFloatScale.set(1);
      rawPresentY.set(0);
      rawPresentRotate.set(0);
      rawEyeX.set(0);
      rawEyeY.set(0);
      rawAntennaX.set(0);
      rawAntennaY.set(0);
      return undefined;
    }

    let rafId = 0;
    let elapsed = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      if (tabHiddenRef.current) {
        rafId = 0;
        return;
      }
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      const { minX, maxX } = boundsRef.current;

      // Critically damped spring for silky, zero-overshoot horizontal scroll travel
      const stiffness = 74;
      const damping = 17.2;
      const dispX = targetXRef.current - currentXRef.current;
      const accelX = dispX * stiffness - velXRef.current * damping;
      velXRef.current += accelX * dt;
      currentXRef.current = clamp(
        currentXRef.current + velXRef.current * dt,
        minX,
        maxX,
      );

      // Snap tiny residual sub-pixel velocity to 0 when settled
      if (Math.abs(dispX) < 0.15 && Math.abs(velXRef.current) < 0.4) {
        currentXRef.current = targetXRef.current;
        velXRef.current = 0;
      }

      const amp = hoveredRef.current ? 0.35 : 1;
      const speedRatio = clamp(Math.abs(velXRef.current) / 420, 0, 1);

      let fy;
      let frot;
      let fscale;
      if (isSleepingRef.current) {
        // Calm, slower, smaller sleeping breath & gentle drift
        fy = Math.sin(elapsed * 0.72) * 1.8;
        frot = Math.sin(elapsed * 0.45) * 0.65;
        fscale = 1 + Math.sin(elapsed * 0.72) * 0.018;
      } else {
        // Gentle vertical harmonic floating + slight buoyant lift while gliding
        fy =
          (Math.sin(elapsed * 1.24) * 3.8 +
            Math.sin(elapsed * 0.57 + 1.1) * 1.6 +
            Math.cos(elapsed * 0.31) * 0.8) *
            amp -
          speedRatio * 4.0;

        frot =
          (Math.sin(elapsed * 0.73 + 2.1) * 1.3 +
            Math.cos(elapsed * 0.41) * 0.65) *
          amp;
        fscale = 1 + Math.sin(elapsed * 0.89) * 0.011 * amp;
      }
      const travelTilt = clamp(velXRef.current * 0.014, -8.5, 8.5);

      travelX.set(currentXRef.current);
      idleFloatY.set(fy);
      idleFloatRotate.set(frot + travelTilt);
      idleFloatScale.set(fscale);

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId && !tabHiddenRef.current) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onVisibilityChange = () => {
      tabHiddenRef.current = document.hidden;
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    startLoop();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    idleFloatRotate,
    idleFloatScale,
    idleFloatY,
    prefersReduced,
    rawAntennaX,
    rawAntennaY,
    rawEyeX,
    rawEyeY,
    rawPresentRotate,
    rawPresentY,
    syncHorizontalScrollTarget,
    travelX,
  ]);

  // =========================================================================
  // 4. SCROLL CONTROLLER + HYSTERESIS SECTION OBSERVER (vertical scroll only)
  // =========================================================================
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    let lastY = window.scrollY;
    let rafId = 0;

    const handleVerticalScroll = () => {
      rafId = 0;
      if (tabHiddenRef.current) return;

      const currentY = window.scrollY;
      const delta = currentY - lastY;
      lastY = currentY;

      // Strictly ignore horizontal events (e.g., Projects carousel) that do not change scrollY
      if (Math.abs(delta) < 0.5) return;

      // 1) Update monotonic horizontal travel target from overall page scroll progress
      //    (Keep corner parking while certificate viewer overlay is open)
      const bounds = getHorizontalBounds(botRef.current);
      boundsRef.current = bounds;
      const progress = getScrollProgress();
      const mappedX = certViewerOpenRef.current
        ? bounds.maxX
        : bounds.minX + progress * (bounds.maxX - bounds.minX);
      targetXRef.current = mappedX;

      if (prefersReduced) {
        currentXRef.current = mappedX;
        travelX.set(mappedX);
      } else {
        const dir = delta > 0 ? 1 : -1;
        lastInteractionRef.current = Date.now();
        rawEyeX.set(dir * 2.6);
        rawAntennaX.set(-dir * 1.5);

        clearScheduledTimeout(scrollStopTimerRef.current);
        scrollStopTimerRef.current = scheduleTimeout(() => {
          rawEyeX.set(0);
          rawAntennaX.set(0);
          scrollStopTimerRef.current = null;
        }, 220);
      }

      // 2) Hysteresis-protected section detection + stabilization period
      const nextCandidate = resolveStableSection(stableSectionRef.current);
      if (nextCandidate !== stableSectionRef.current) {
        if (candidateSectionRef.current !== nextCandidate) {
          candidateSectionRef.current = nextCandidate;
        }
        clearScheduledTimeout(sectionStabilizeTimerRef.current);
        sectionStabilizeTimerRef.current = scheduleTimeout(() => {
          const confirmed = resolveStableSection(stableSectionRef.current);
          if (confirmed !== stableSectionRef.current) {
            stableSectionRef.current = confirmed;
            candidateSectionRef.current = confirmed;
            setStableSection(confirmed);
            if (ready) {
              presentSection(confirmed);
            }
          }
          sectionStabilizeTimerRef.current = null;
        }, SECTION_STABILIZE_MS);
      } else {
        // Returned to current section before stabilization elapsed — cancel pending switch
        candidateSectionRef.current = stableSectionRef.current;
        clearScheduledTimeout(sectionStabilizeTimerRef.current);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(handleVerticalScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      clearScheduledTimeout(scrollStopTimerRef.current);
      clearScheduledTimeout(sectionStabilizeTimerRef.current);
    };
  }, [
    clearScheduledTimeout,
    prefersReduced,
    presentSection,
    rawAntennaX,
    rawEyeX,
    ready,
    scheduleTimeout,
    travelX,
  ]);

  // =========================================================================
  // 5. IDLE CONTROLLER (irregular blinking + calm curious glances)
  // =========================================================================
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;

    let blinkId = null;
    let curiousId = null;
    let mounted = true;

    const scheduleBlink = () => {
      const delay = 2900 + Math.random() * 3500;
      blinkId = scheduleTimeout(() => {
        if (!mounted) return;
        if (tabHiddenRef.current || isSleepingRef.current) {
          scheduleBlink();
          return;
        }
        setEyeMode('blink');
        scheduleTimeout(() => {
          if (!mounted || isSleepingRef.current) return;
          setEyeMode(hoveredRef.current ? 'hover' : 'open');
          if (Math.random() < 0.2 && !hoveredRef.current) {
            scheduleTimeout(() => {
              if (!mounted || tabHiddenRef.current || isSleepingRef.current) return;
              setEyeMode('blink');
              scheduleTimeout(() => {
                if (!mounted || isSleepingRef.current) return;
                setEyeMode(hoveredRef.current ? 'hover' : 'open');
                scheduleBlink();
              }, 115);
            }, 130);
          } else {
            scheduleBlink();
          }
        }, 135);
      }, delay);
    };

    const scheduleCurious = () => {
      const delay = 5200 + Math.random() * 4400;
      curiousId = scheduleTimeout(() => {
        if (!mounted) return;
        const inactiveMs = Date.now() - lastInteractionRef.current;
        if (
          !tabHiddenRef.current &&
          !isSleepingRef.current &&
          !hoveredRef.current &&
          botStateRef.current === 'idle' &&
          inactiveMs > 3000
        ) {
          setStateSafe('curious');
          setEyeMode('curious');
          const dir = getDirTowardContent();
          rawEyeX.set(dir * (1.8 + Math.random() * 1.3));
          rawEyeY.set(-0.6 - Math.random() * 1.1);
          rawPresentRotate.set(dir * 3.0);

          scheduleTimeout(() => {
            if (!mounted) return;
            if (botStateRef.current === 'curious') {
              rawEyeX.set(0);
              rawEyeY.set(0);
              transitionToIdle(320);
            }
          }, 1200);
        }
        scheduleCurious();
      }, delay);
    };

    scheduleBlink();
    scheduleCurious();

    return () => {
      mounted = false;
      clearScheduledTimeout(blinkId);
      clearScheduledTimeout(curiousId);
    };
  }, [
    clearScheduledTimeout,
    getDirTowardContent,
    prefersReduced,
    rawEyeX,
    rawEyeY,
    rawPresentRotate,
    scheduleTimeout,
    setStateSafe,
    transitionToIdle,
  ]);

  // =========================================================================
  // 6. DESKTOP CURSOR TRACKING (eyes & subtle tilt only — never touches X)
  // =========================================================================
  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return undefined;

    let rafId = 0;
    let latestEvent = null;

    const pointEyesToward = (targetX, targetY, strength = 1) => {
      const el = botRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = targetX - cx;
      const dy = targetY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const normX = dx / Math.max(dist, 130);
      const normY = dy / Math.max(dist, 130);

      rawEyeX.set(clamp(normX * 3.5 * strength, -3.5, 3.5));
      rawEyeY.set(clamp(normY * 2.4 * strength, -2.4, 2.4));
      rawAntennaX.set(clamp(normX * 1.9 * strength, -1.9, 1.9));
      rawAntennaY.set(clamp(normY * 1.4 * strength, -1.4, 1.4));

      if (botStateRef.current === 'idle' || botStateRef.current === 'curious') {
        rawPresentRotate.set(clamp(normX * 3.6 * strength, -4.0, 4.0));
      }
    };

    const processPointer = () => {
      rafId = 0;
      const event = latestEvent;
      if (!event || tabHiddenRef.current) return;

      const interactive =
        event.target instanceof Element
          ? event.target.closest(INTERACTIVE_SELECTOR)
          : null;
      if (interactive && interactive !== botRef.current) {
        const r = interactive.getBoundingClientRect();
        pointEyesToward(r.left + r.width / 2, r.top + r.height / 2, 1.05);
      } else {
        pointEyesToward(event.clientX, event.clientY, 1);
      }
    };

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (isTouchRef.current) return;
      latestEvent = event;
      lastInteractionRef.current = Date.now();
      if (!rafId) {
        rafId = window.requestAnimationFrame(processPointer);
      }
    };

    const onPointerLeaveWindow = () => {
      if (hoveredRef.current) return;
      rawEyeX.set(0);
      rawEyeY.set(0);
      transitionToIdle(320);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    prefersReduced,
    rawAntennaX,
    rawAntennaY,
    rawEyeX,
    rawEyeY,
    rawPresentRotate,
    transitionToIdle,
  ]);

  // =========================================================================
  // 7. PROJECTS CAROUSEL & CERTIFICATIONS REACTIONS (zero X jump!)
  // =========================================================================
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const onProjectChange = (event) => {
      const title = event?.detail?.title;
      const dir = getDirTowardContent();
      lastInteractionRef.current = Date.now();
      setStateSafe('presenting');
      triggerAccentPulse(850);

      if (!prefersReduced) {
        rawEyeX.set(dir * 3.0);
        rawEyeY.set(-1.1);
        rawPresentRotate.set(dir * 6.5);
        rawPresentY.set(-5);
        setGestureTick((prev) => ({ id: prev.id + 1, type: 'present' }));
      }

      if (title) {
        showBubble(`Now showing ${title}!`, 2400);
      }

      scheduleTimeout(() => {
        if (botStateRef.current === 'presenting' && !hoveredRef.current) {
          rawEyeX.set(0);
          rawEyeY.set(0);
          transitionToIdle(320);
        }
      }, 950);
    };

    const onCertOpen = (event) => {
      const isOpen = Boolean(event?.detail?.open);
      const phase = event?.detail?.phase;
      const wasOpen = certViewerOpenRef.current;
      certViewerOpenRef.current = isOpen;
      setCertViewerOpen(isOpen);

      const bounds = getHorizontalBounds(botRef.current);
      boundsRef.current = bounds;

      if (isOpen) {
        // Park smoothly in bottom-right corner above the modal backdrop, clear of controls
        targetXRef.current = bounds.maxX;
        if (prefersReduced) {
          currentXRef.current = bounds.maxX;
          travelX.set(bounds.maxX);
        }
      } else {
        // Restore normal scroll-mapped horizontal position smoothly after closing
        const mappedX =
          bounds.minX + getScrollProgress() * (bounds.maxX - bounds.minX);
        targetXRef.current = mappedX;
        if (prefersReduced) {
          currentXRef.current = mappedX;
          travelX.set(mappedX);
        }
        return;
      }

      // Only play the excited opening reaction once when opening starts
      if (wasOpen && phase !== 'opening') return;
      lastInteractionRef.current = Date.now();
      setStateSafe('excited');
      setEyeMode('excited');
      triggerAccentPulse(1200);

      if (!prefersReduced) {
        rawEyeX.set(-2.8);
        rawEyeY.set(-1.8);
        rawPresentRotate.set(-7.0);
        rawPresentY.set(-7);
        setGestureTick((prev) => ({ id: prev.id + 1, type: 'celebrate' }));
      }

      setBubbleAlignRight(true);
      showBubble('Proud of this one!', 2400);

      scheduleTimeout(() => {
        if (botStateRef.current === 'excited' && !hoveredRef.current) {
          setEyeMode('open');
          rawEyeX.set(0);
          rawEyeY.set(0);
          transitionToIdle(320);
        }
      }, 1050);
    };

    const onCertNav = (event) => {
      const dir = event?.detail?.direction || 1;
      lastInteractionRef.current = Date.now();
      setStateSafe('curious');
      triggerAccentPulse(650);
      if (!prefersReduced) {
        rawEyeX.set(-2.8);
        rawEyeY.set(dir > 0 ? -1.4 : -0.6);
        rawPresentRotate.set(dir > 0 ? -6.0 : -3.5);
        setGestureTick((prev) => ({ id: prev.id + 1, type: 'present' }));
      }
      scheduleTimeout(() => {
        if (botStateRef.current === 'curious' && !hoveredRef.current) {
          rawEyeX.set(0);
          rawEyeY.set(0);
          transitionToIdle(280);
        }
      }, 720);
    };

    window.addEventListener('portfolio:project-change', onProjectChange);
    window.addEventListener('portfolio:cert-open', onCertOpen);
    window.addEventListener('portfolio:cert-nav', onCertNav);
    return () => {
      window.removeEventListener('portfolio:project-change', onProjectChange);
      window.removeEventListener('portfolio:cert-open', onCertOpen);
      window.removeEventListener('portfolio:cert-nav', onCertNav);
    };
  }, [
    getDirTowardContent,
    prefersReduced,
    rawEyeX,
    rawEyeY,
    rawPresentRotate,
    rawPresentY,
    scheduleTimeout,
    setStateSafe,
    showBubble,
    transitionToIdle,
    travelX,
    triggerAccentPulse,
  ]);

  // =========================================================================
  // 8. SMART SLEEPING (20s inactivity + Page Visibility API) & WAKE-UP
  // =========================================================================
  const enterSleep = useCallback(
    (mode = 'sleeping') => {
      if (introActiveRef.current) return;
      clearScheduledTimeout(wakeSettleTimerRef.current);
      clearScheduledTimeout(returnIdleTimerRef.current);
      isSleepingRef.current = true;
      setSleepStateSafe(mode);
      setStateSafe(mode);
      setEyeMode('sleep');
      setBubbleText(null);

      if (!prefersReduced) {
        rawEyeX.set(0);
        rawEyeY.set(1.2);
        rawPresentRotate.set(7.5);
        rawPresentY.set(3.5);
        rawAntennaX.set(0);
        rawAntennaY.set(1.4);
      }
    },
    [
      clearScheduledTimeout,
      prefersReduced,
      rawAntennaX,
      rawAntennaY,
      rawEyeX,
      rawEyeY,
      rawPresentRotate,
      rawPresentY,
      setSleepStateSafe,
      setStateSafe,
    ],
  );

  const scheduleInactivitySleep = useCallback(() => {
    clearScheduledTimeout(inactivityTimerRef.current);
    if (!ready || tabHiddenRef.current) return;
    inactivityTimerRef.current = scheduleTimeout(() => {
      if (!tabHiddenRef.current && !introActiveRef.current) {
        enterSleep('sleeping');
      }
      inactivityTimerRef.current = null;
    }, INACTIVITY_SLEEP_MS);
  }, [clearScheduledTimeout, enterSleep, ready, scheduleTimeout]);

  const wakeUp = useCallback(
    ({ fromTabReturn = false, clientX = null, clientY = null } = {}) => {
      if (!isSleepingRef.current) return;
      isSleepingRef.current = false;
      lastInteractionRef.current = Date.now();
      setSleepStateSafe('waking');
      setStateSafe('waking');
      setEyeMode('open');
      triggerAccentPulse(750);

      if (!prefersReduced) {
        rawPresentRotate.set(0);
        rawPresentY.set(0);
        rawAntennaX.set(0);
        rawAntennaY.set(0);
        setGestureTick((prev) => ({ id: prev.id + 1, type: 'wake' }));

        if (clientX !== null && clientY !== null && botRef.current) {
          const r = botRef.current.getBoundingClientRect();
          const dx = clientX - (r.left + r.width / 2);
          const dy = clientY - (r.top + r.height / 2);
          const dist = Math.hypot(dx, dy) || 1;
          rawEyeX.set(clamp((dx / Math.max(dist, 130)) * 3.0, -3.0, 3.0));
          rawEyeY.set(clamp((dy / Math.max(dist, 130)) * 2.0, -2.0, 2.0));
        } else {
          const dir = getDirTowardContent();
          rawEyeX.set(dir * 2.2);
          rawEyeY.set(-0.8);
        }
      }

      clearScheduledTimeout(wakeSettleTimerRef.current);
      wakeSettleTimerRef.current = scheduleTimeout(() => {
        if (isSleepingRef.current) return;
        rawEyeX.set(0);
        rawEyeY.set(0);
        setSleepStateSafe('active');
        if (fromTabReturn) {
          presentSection(stableSectionRef.current, { forceBubble: false });
        } else {
          setStateSafe('idle');
        }
        scheduleInactivitySleep();
        wakeSettleTimerRef.current = null;
      }, 560);
    },
    [
      clearScheduledTimeout,
      getDirTowardContent,
      prefersReduced,
      presentSection,
      rawAntennaX,
      rawAntennaY,
      rawEyeX,
      rawEyeY,
      rawPresentRotate,
      rawPresentY,
      scheduleInactivitySleep,
      scheduleTimeout,
      setSleepStateSafe,
      setStateSafe,
      triggerAccentPulse,
    ],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !ready) return undefined;

    const recordActivity = (event) => {
      const now = Date.now();
      lastInteractionRef.current = now;
      if (isSleepingRef.current) {
        wakeUp({
          clientX: typeof event?.clientX === 'number' ? event.clientX : null,
          clientY: typeof event?.clientY === 'number' ? event.clientY : null,
        });
        return;
      }
      // Throttle inactivity timer resets to at most once every 350ms
      if (now - lastActivityResetRef.current > 350) {
        lastActivityResetRef.current = now;
        if (sleepStateRef.current === 'idle') {
          setSleepStateSafe('active');
        }
        scheduleInactivitySleep();
      }
    };

    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden' || document.hidden;
      tabHiddenRef.current = hidden;
      if (hidden) {
        clearScheduledTimeout(inactivityTimerRef.current);
        enterSleep('hidden');
      } else {
        wakeUp({ fromTabReturn: true });
      }
    };

    scheduleInactivitySleep();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', recordActivity, { passive: true });
    window.addEventListener('pointerdown', recordActivity, { passive: true });
    window.addEventListener('scroll', recordActivity, { passive: true });
    window.addEventListener('keydown', recordActivity, { passive: true });
    window.addEventListener('touchstart', recordActivity, { passive: true });

    return () => {
      clearScheduledTimeout(inactivityTimerRef.current);
      clearScheduledTimeout(wakeSettleTimerRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', recordActivity);
      window.removeEventListener('pointerdown', recordActivity);
      window.removeEventListener('scroll', recordActivity);
      window.removeEventListener('keydown', recordActivity);
      window.removeEventListener('touchstart', recordActivity);
    };
  }, [
    clearScheduledTimeout,
    enterSleep,
    ready,
    scheduleInactivitySleep,
    setSleepStateSafe,
    wakeUp,
  ]);

  const handleHoverStart = () => {
    if (isTouchRef.current) return;
    hoveredRef.current = true;
    lastInteractionRef.current = Date.now();
    setEyeMode('hover');
    triggerAccentPulse(650);
    if (!prefersReduced) {
      rawPresentRotate.set(-4.5);
      rawPresentY.set(-3.5);
    }
  };

  const handleHoverEnd = () => {
    hoveredRef.current = false;
    setEyeMode('open');
    transitionToIdle(280);
  };

  const handleClick = () => {
    lastInteractionRef.current = Date.now();
    setEyeMode('click');
    triggerAccentPulse(1250);
    presentSection(stableSectionRef.current, { forceBubble: true });

    scheduleTimeout(() => {
      setEyeMode(hoveredRef.current ? 'hover' : 'open');
    }, 460);
  };

  const eyeScaleY =
    eyeMode === 'blink' || eyeMode === 'sleep'
      ? 0.08
      : eyeMode === 'click'
        ? 0.72
        : eyeMode === 'excited'
          ? 1.12
          : eyeMode === 'hover'
            ? 1.08
            : eyeMode === 'curious'
              ? 1.05
              : 1;

  const eyeScaleX =
    eyeMode === 'click' ? 1.12 : eyeMode === 'hover' ? 1.03 : 1;

  const eyeTransitionDuration =
    eyeMode === 'sleep'
      ? 0.48
      : eyeMode === 'blink'
        ? 0.1
        : sleepState === 'waking'
          ? 0.34
          : 0.18;

  const getGestureAnimate = () => {
    if (prefersReduced || gestureTick.id === 0) return undefined;
    if (gestureTick.type === 'wake') {
      return {
        scaleX: [1, 0.94, 1.07, 1],
        scaleY: [1, 1.09, 0.95, 1],
        y: [0, -7, 1, 0],
      };
    }
    if (gestureTick.type === 'wave') {
      return {
        rotate: [0, -9, 7, -4, 0],
        y: [0, -6, 0, -2.5, 0],
        scaleX: [1, 1.04, 0.98, 1],
        scaleY: [1, 0.96, 1.03, 1],
      };
    }
    if (gestureTick.type === 'celebrate') {
      return {
        scaleX: [1, 1.12, 0.92, 1.05, 1],
        scaleY: [1, 0.88, 1.1, 0.96, 1],
        y: [0, -11, 1, -3.5, 0],
      };
    }
    if (gestureTick.type === 'present' || gestureTick.type === 'scan') {
      return {
        scaleX: [1, 1.05, 0.97, 1],
        scaleY: [1, 0.96, 1.03, 1],
        y: [0, -5.5, 0],
      };
    }
    return undefined;
  };

  const content = (
    <div
      className={[
        'robot-companion-anchor',
        certViewerOpen ? 'robot-companion-anchor--cert-open' : '',
        introActive ? 'robot-companion-anchor--loading' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-bot-state={botState}
      data-bot-sleep={sleepState}
      data-bot-section={stableSection}
      data-bot-loading={introActive ? 'true' : 'false'}
      aria-live="polite"
    >
      <motion.div
        className={
          bubbleAlignRight
            ? 'robot-travel-stage robot-travel-stage--right'
            : 'robot-travel-stage'
        }
        style={{
          x: travelX,
          y: prefersReduced ? 0 : combinedY,
        }}
      >
        {sleepState === 'sleeping' && !prefersReduced ? (
          <div className="robot-zzz-layer" aria-hidden="true">
            <span className="robot-zzz-glyph robot-zzz-glyph--1">z</span>
            <span className="robot-zzz-glyph robot-zzz-glyph--2">Z</span>
          </div>
        ) : null}

        <AnimatePresence>
          {bubbleText ? (
            <motion.div
              key={bubbleText}
              className="robot-bubble"
              role="status"
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.24, ease: EASE }}
            >
              {bubbleText}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <motion.div
          className="robot-entrance-wrap"
          initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.84 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.52, ease: EASE }}
        >
          <motion.button
            ref={botRef}
            type="button"
            className="robot-btn"
            style={
              prefersReduced
                ? undefined
                : {
                    rotate: combinedRotate,
                    scale: combinedScale,
                  }
            }
            whileHover={
              prefersReduced || isTouchRef.current ? undefined : { scale: 1.08 }
            }
            whileTap={prefersReduced ? undefined : { scale: 0.91 }}
            onHoverStart={handleHoverStart}
            onHoverEnd={handleHoverEnd}
            onClick={handleClick}
            aria-label="Interactive portfolio guide robot. Click to replay section introduction."
          >
            <motion.svg
              key={gestureTick.id}
              viewBox="0 0 80 86"
              width="54"
              height="58"
              className="robot-svg"
              aria-hidden="true"
              initial={
                gestureTick.id > 0 && !prefersReduced
                  ? { rotate: 0, y: 0, scaleX: 1, scaleY: 1 }
                  : false
              }
              animate={getGestureAnimate()}
              transition={{ duration: 0.56, ease: EASE }}
            >
              {/* Top floating circular antenna dot */}
              <motion.circle
                cx="40"
                cy="12"
                r="5.6"
                fill={accentPulse ? '#10B981' : '#0B0B0D'}
                stroke="rgba(255, 255, 255, 0.22)"
                strokeWidth="1.2"
                style={
                  prefersReduced
                    ? undefined
                    : { x: antennaX, y: antennaY }
                }
                transition={{ duration: 0.24 }}
              />

              {/* Rounded squircle black robot body matching reference */}
              <path
                d="M40 22 C63 22, 72 30.5, 72 52 C72 73.5, 63 82, 40 82 C17 82, 8 73.5, 8 52 C8 30.5, 17 22, 40 22 Z"
                fill="#0B0B0D"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="1.4"
              />

              {/* Two large white circular eyes */}
              <motion.g
                style={
                  prefersReduced
                    ? undefined
                    : { x: eyeX, y: eyeY }
                }
              >
                <motion.ellipse
                  cx="28.5"
                  cy="53.5"
                  rx="10.2"
                  ry="10.2"
                  fill="#FFFFFF"
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'center',
                  }}
                  animate={{ scaleX: eyeScaleX, scaleY: eyeScaleY }}
                  transition={{
                    duration: eyeTransitionDuration,
                    ease: EASE,
                  }}
                />
                <motion.ellipse
                  cx="51.5"
                  cy="53.5"
                  rx="10.2"
                  ry="10.2"
                  fill="#FFFFFF"
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'center',
                  }}
                  animate={{ scaleX: eyeScaleX, scaleY: eyeScaleY }}
                  transition={{
                    duration: eyeTransitionDuration,
                    ease: EASE,
                  }}
                />
              </motion.g>
            </motion.svg>
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );

  if (typeof document === 'undefined') return content;
  return createPortal(content, document.body);
}
