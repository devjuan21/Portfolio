const VISITOR_STORAGE_KEY = 'jp_visitor_v1';
const SESSION_STORAGE_KEY = 'jp_session_v1';
const OPT_OUT_KEY = 'jp_analytics_opt_out';

const VISITOR_TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90-day retention
const SESSION_TTL_MS = 30 * 60 * 1000; // 30-minute session inactivity timeout

function randomId(prefix) {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function isAnalyticsOptedOut() {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(OPT_OUT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAnalyticsOptOut(optedOut) {
  if (typeof window === 'undefined') return;
  try {
    if (optedOut) {
      window.localStorage.setItem(OPT_OUT_KEY, 'true');
      window.localStorage.removeItem(VISITOR_STORAGE_KEY);
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.removeItem(OPT_OUT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getOrCreateVisitorId() {
  const now = Date.now();
  try {
    const raw = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id && parsed?.expiresAt > now) {
        return parsed.id;
      }
    }
    const id = randomId('v');
    window.localStorage.setItem(
      VISITOR_STORAGE_KEY,
      JSON.stringify({ id, expiresAt: now + VISITOR_TTL_MS }),
    );
    return id;
  } catch {
    return randomId('v');
  }
}

function getOrCreateSessionId() {
  const now = Date.now();
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.id && parsed?.expiresAt > now) {
        window.sessionStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({ id: parsed.id, expiresAt: now + SESSION_TTL_MS }),
        );
        return { id: parsed.id, isNew: false };
      }
    }
    const id = randomId('s');
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ id, expiresAt: now + SESSION_TTL_MS }),
    );
    return { id, isNew: true };
  } catch {
    return { id: randomId('s'), isNew: true };
  }
}

function getTrackEndpoint() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!url) return null;
  return `${url.replace(/\/$/, '')}/functions/v1/track-visit`;
}

async function sendTrackEvent(payload, useBeacon = false) {
  const endpoint = getTrackEndpoint();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!endpoint || !anonKey) return;

  const body = JSON.stringify(payload);

  if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
    try {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
      navigator.sendBeacon(endpoint, blob);
      return;
    } catch {
      // Fallback to keepalive fetch
    }
  }

  try {
    await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      body,
      keepalive: useBeacon,
    });
  } catch {
    // Silent failure so visitor UX is never impacted
  }
}

export function createPortfolioTracker(initialSection = 'home') {
  if (typeof window === 'undefined' || isAnalyticsOptedOut()) {
    return {
      trackSection: () => {},
      destroy: () => {},
    };
  }

  const visitorId = getOrCreateVisitorId();
  const { id: sessionId, isNew } = getOrCreateSessionId();
  let currentSection = initialSection || 'home';
  let lastTrackedSection = currentSection;
  let sectionTimer = null;
  let heartbeatTimer = null;

  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get('utm_source');

  if (isNew) {
    sendTrackEvent({
      event_type: 'session_start',
      visitor_id: visitorId,
      session_id: sessionId,
      section: currentSection,
      referrer: document.referrer || null,
      utm_source: utmSource || null,
      screen_width: window.screen?.width || null,
      screen_height: window.screen?.height || null,
      viewport_width: window.innerWidth || null,
      viewport_height: window.innerHeight || null,
    });
  }

  const trackSection = (nextSection) => {
    if (!nextSection || isAnalyticsOptedOut()) return;
    currentSection = nextSection;
    if (sectionTimer) window.clearTimeout(sectionTimer);

    // Debounce slightly so rapid scrolling doesn't spam section views
    sectionTimer = window.setTimeout(() => {
      if (currentSection === lastTrackedSection) return;
      const previous = lastTrackedSection;
      lastTrackedSection = currentSection;
      getOrCreateSessionId(); // Extend session activity window
      sendTrackEvent({
        event_type: 'page_view',
        visitor_id: visitorId,
        session_id: sessionId,
        section: currentSection,
        previous_section: previous,
      });
    }, 950);
  };

  heartbeatTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible' && !isAnalyticsOptedOut()) {
      getOrCreateSessionId();
      sendTrackEvent({
        event_type: 'heartbeat',
        visitor_id: visitorId,
        session_id: sessionId,
        section: currentSection,
      });
    }
  }, 35000);

  const onPageHide = () => {
    if (isAnalyticsOptedOut()) return;
    sendTrackEvent(
      {
        event_type: 'session_end',
        visitor_id: visitorId,
        session_id: sessionId,
        section: currentSection,
      },
      true,
    );
  };

  window.addEventListener('pagehide', onPageHide);

  return {
    trackSection,
    destroy: () => {
      if (sectionTimer) window.clearTimeout(sectionTimer);
      if (heartbeatTimer) window.clearInterval(heartbeatTimer);
      window.removeEventListener('pagehide', onPageHide);
    },
  };
}
