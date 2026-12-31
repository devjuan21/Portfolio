import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const ALLOWED_SECTIONS = new Set([
  "home",
  "about",
  "skills",
  "projects",
  "education",
  "certifications",
  "services",
  "contact",
]);

const ALLOWED_EVENTS = new Set([
  "session_start",
  "page_view",
  "heartbeat",
  "session_end",
]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    },
  });
}

function sanitizeId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeSection(value: unknown): string {
  if (typeof value !== "string") return "home";
  const lower = value.trim().toLowerCase();
  return ALLOWED_SECTIONS.has(lower) ? lower : "home";
}

function sanitizeText(value: unknown, maxLen = 180): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function sanitizeInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function extractReferrerDomain(referrer: string | null): string | null {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    return url.hostname.replace(/^www\./, "").slice(0, 120) || null;
  } catch {
    return null;
  }
}

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === "::1" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.")) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  return false;
}

function getClientIpInMemory(req: Request): string | null {
  const candidates = [
    req.headers.get("cf-connecting-ip"),
    req.headers.get("x-real-ip"),
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
  ];
  for (const ip of candidates) {
    if (ip && !isPrivateIp(ip)) return ip;
  }
  return null;
}

async function resolveApproxGeo(req: Request): Promise<{
  country: string;
  country_code: string | null;
  region: string | null;
  city: string | null;
}> {
  const headerCountryCode = sanitizeText(
    req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country"),
    8,
  );
  const ip = getClientIpInMemory(req);

  if (ip) {
    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 1600);
      const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
        signal: ctrl.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success !== false && data.country) {
          return {
            country: String(data.country).slice(0, 80),
            country_code: sanitizeText(data.country_code, 8),
            region: sanitizeText(data.region, 80),
            city: sanitizeText(data.city, 80),
          };
        }
      }
    } catch {
      // Fallback gracefully without failing visit ingestion
    }
  }

  return {
    country: headerCountryCode && headerCountryCode !== "XX" ? headerCountryCode : "Unknown",
    country_code: headerCountryCode && headerCountryCode !== "XX" ? headerCountryCode : null,
    region: null,
    city: null,
  };
}

function parseUserAgent(ua: string) {
  const s = ua || "";

  let device_type = "Desktop";
  if (/iPad|Tablet|PlayBook|Silk|(android(?!.*mobile))/i.test(s)) {
    device_type = "Tablet";
  } else if (/Mobile|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry/i.test(s)) {
    device_type = "Mobile";
  }

  let browser_name = "Unknown";
  let browser_version: string | null = null;
  const browserMatchers: Array<[string, RegExp]> = [
    ["Edge", /Edg(?:A|iOS)?\/(\d+(?:\.\d+)?)/],
    ["Opera", /(?:OPR|Opera)\/(\d+(?:\.\d+)?)/],
    ["Samsung Internet", /SamsungBrowser\/(\d+(?:\.\d+)?)/],
    ["Chrome", /(?:Chrome|CriOS)\/(\d+(?:\.\d+)?)/],
    ["Firefox", /(?:Firefox|FxiOS)\/(\d+(?:\.\d+)?)/],
    ["Safari", /Version\/(\d+(?:\.\d+)?).*Safari/],
  ];
  for (const [name, rx] of browserMatchers) {
    const m = s.match(rx);
    if (m) {
      browser_name = name;
      browser_version = m[1] || null;
      break;
    }
  }

  let os_name = "Unknown";
  let os_version: string | null = null;
  if (/Windows NT 10\.0/i.test(s)) {
    os_name = "Windows";
    os_version = "10/11";
  } else if (/Windows NT (\d+\.\d+)/i.test(s)) {
    os_name = "Windows";
    os_version = s.match(/Windows NT (\d+\.\d+)/i)?.[1] || null;
  } else if (/iPhone OS ([\d_]+)|CPU OS ([\d_]+)/i.test(s)) {
    os_name = "iOS";
    const m = s.match(/(?:iPhone OS|CPU OS) ([\d_]+)/i);
    os_version = m?.[1]?.replace(/_/g, ".") || null;
  } else if (/Mac OS X ([\d_]+)/i.test(s)) {
    os_name = "macOS";
    os_version = s.match(/Mac OS X ([\d_]+)/i)?.[1]?.replace(/_/g, ".") || null;
  } else if (/Android ([\d.]+)/i.test(s)) {
    os_name = "Android";
    os_version = s.match(/Android ([\d.]+)/i)?.[1] || null;
  } else if (/CrOS/i.test(s)) {
    os_name = "ChromeOS";
  } else if (/Linux/i.test(s)) {
    os_name = "Linux";
  }

  let device_brand: string | null = null;
  let device_model: string | null = null;
  if (/iPhone/i.test(s)) {
    device_brand = "Apple";
    device_model = "iPhone";
  } else if (/iPad/i.test(s)) {
    device_brand = "Apple";
    device_model = "iPad";
  } else if (/Macintosh/i.test(s)) {
    device_brand = "Apple";
    device_model = "Mac";
  } else if (/Pixel\s+([A-Za-z0-9 ]+?)(?:;|\))/i.test(s)) {
    device_brand = "Google";
    device_model = s.match(/Pixel\s+([A-Za-z0-9 ]+?)(?:;|\))/i)?.[0]?.trim() || "Pixel";
  } else if (/SM-[A-Z0-9]+/i.test(s)) {
    device_brand = "Samsung";
    device_model = s.match(/SM-[A-Z0-9]+/i)?.[0] || "Galaxy";
  }

  return {
    device_type,
    browser_name,
    browser_version,
    os_name,
    os_version,
    device_brand,
    device_model,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({ error: "Server configuration missing" }, 500);
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const eventType = typeof payload.event_type === "string" ? payload.event_type : "";
  if (!ALLOWED_EVENTS.has(eventType)) {
    return jsonResponse({ error: "Invalid event type" }, 400);
  }

  const visitorId = sanitizeId(payload.visitor_id);
  const sessionId = sanitizeId(payload.session_id);
  if (!visitorId || !sessionId) {
    return jsonResponse({ error: "Invalid identifiers" }, 400);
  }

  const section = sanitizeSection(payload.section);
  const previousSection = payload.previous_section ? sanitizeSection(payload.previous_section) : null;
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Check global tracking toggle
  const { data: settings } = await supabase
    .from("analytics_settings")
    .select("tracking_enabled")
    .eq("id", 1)
    .maybeSingle();

  if (settings && settings.tracking_enabled === false) {
    return jsonResponse({ ok: true, skipped: true });
  }

  const nowIso = new Date().toISOString();

  if (eventType === "session_start") {
    const ua = req.headers.get("user-agent") || "";
    const parsedUa = parseUserAgent(ua);
    const geo = await resolveApproxGeo(req);

    const referrer = sanitizeText(payload.referrer, 300);
    const referrerDomain = extractReferrerDomain(referrer);
    const utmSource = sanitizeText(payload.utm_source, 80);

    const { data: existingVisitor } = await supabase
      .from("analytics_visitors")
      .select("visitor_id, visit_count")
      .eq("visitor_id", visitorId)
      .maybeSingle();

    const isReturning = Boolean(existingVisitor);
    const nextVisitCount = (existingVisitor?.visit_count ?? 0) + 1;

    await supabase.from("analytics_visitors").upsert(
      {
        visitor_id: visitorId,
        first_seen_at: existingVisitor ? undefined : nowIso,
        last_seen_at: nowIso,
        visit_count: nextVisitCount,
        last_country: geo.country,
        last_country_code: geo.country_code,
        last_device_type: parsedUa.device_type,
      },
      { onConflict: "visitor_id" },
    );

    const { data: existingSession } = await supabase
      .from("analytics_sessions")
      .select("session_id")
      .eq("session_id", sessionId)
      .maybeSingle();

    if (!existingSession) {
      await supabase.from("analytics_sessions").insert({
        session_id: sessionId,
        visitor_id: visitorId,
        is_returning: isReturning,
        started_at: nowIso,
        last_activity_at: nowIso,
        duration_seconds: 0,
        device_type: parsedUa.device_type,
        browser_name: parsedUa.browser_name,
        browser_version: parsedUa.browser_version,
        os_name: parsedUa.os_name,
        os_version: parsedUa.os_version,
        device_brand: parsedUa.device_brand,
        device_model: parsedUa.device_model,
        screen_width: sanitizeInt(payload.screen_width, 100, 10000),
        screen_height: sanitizeInt(payload.screen_height, 100, 10000),
        viewport_width: sanitizeInt(payload.viewport_width, 100, 10000),
        viewport_height: sanitizeInt(payload.viewport_height, 100, 10000),
        country: geo.country,
        country_code: geo.country_code,
        region: geo.region,
        city: geo.city,
        location_approximate: true,
        referrer,
        referrer_domain: referrerDomain,
        utm_source: utmSource,
        entry_section: section,
        current_section: section,
        pages_visited: [section],
        page_view_count: 1,
      });

      await supabase.from("analytics_page_views").insert({
        session_id: sessionId,
        visitor_id: visitorId,
        section,
        previous_section: null,
        referrer_domain: referrerDomain,
        viewed_at: nowIso,
      });
    }

    return jsonResponse({ ok: true });
  }

  if (eventType === "page_view") {
    const { data: sessionRow } = await supabase
      .from("analytics_sessions")
      .select("started_at, pages_visited, page_view_count, referrer_domain")
      .eq("session_id", sessionId)
      .maybeSingle();

    if (sessionRow) {
      const startedMs = new Date(sessionRow.started_at).getTime();
      const durationSec = Math.max(0, Math.min(14400, Math.round((Date.now() - startedMs) / 1000)));
      const prevPages: string[] = Array.isArray(sessionRow.pages_visited)
        ? sessionRow.pages_visited
        : [];
      const nextPages =
        prevPages[prevPages.length - 1] === section ? prevPages : [...prevPages, section].slice(-30);

      await supabase
        .from("analytics_sessions")
        .update({
          current_section: section,
          last_activity_at: nowIso,
          duration_seconds: durationSec,
          pages_visited: nextPages,
          page_view_count: (sessionRow.page_view_count || 0) + 1,
        })
        .eq("session_id", sessionId);

      await supabase.from("analytics_visitors").update({ last_seen_at: nowIso }).eq("visitor_id", visitorId);

      await supabase.from("analytics_page_views").insert({
        session_id: sessionId,
        visitor_id: visitorId,
        section,
        previous_section: previousSection,
        referrer_domain: sessionRow.referrer_domain,
        viewed_at: nowIso,
      });
    }

    return jsonResponse({ ok: true });
  }

  // heartbeat or session_end
  const { data: sessionRow } = await supabase
    .from("analytics_sessions")
    .select("started_at")
    .eq("session_id", sessionId)
    .maybeSingle();

  if (sessionRow) {
    const startedMs = new Date(sessionRow.started_at).getTime();
    const durationSec = Math.max(0, Math.min(14400, Math.round((Date.now() - startedMs) / 1000)));
    await supabase
      .from("analytics_sessions")
      .update({
        current_section: section,
        last_activity_at: nowIso,
        duration_seconds: durationSec,
        ...(eventType === "session_end" ? { ended_at: nowIso } : {}),
      })
      .eq("session_id", sessionId);

    await supabase.from("analytics_visitors").update({ last_seen_at: nowIso }).eq("visitor_id", visitorId);
  }

  return jsonResponse({ ok: true });
});
