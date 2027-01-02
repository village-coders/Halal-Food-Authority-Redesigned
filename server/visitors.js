import { getMongoDb } from "./mongo.js";

export const VISITORS_COLLECTION = "visitors";
export const ANALYTICS_META_COLLECTION = "analytics_meta";
export const ANALYTICS_COUNTERS_ID = "counters";

export const ACTIVE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes = currently viewing
export const MAX_VISITOR_RECORDS = 2000;
const MAX_PAGES_PER_VISITOR = 10;

// In-memory rate limit & geo lookup cache (best-effort per instance)
const trackRateMap = new Map();
const geoCache = new Map();
const GEO_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getHeader(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) || "";
  return headers[name] || headers[name.toLowerCase()] || "";
}

export function cleanIp(rawIp) {
  if (!rawIp || typeof rawIp !== "string") return "Unknown";
  let ip = rawIp.split(",")[0].trim();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  return ip.slice(0, 64) || "Unknown";
}

export function getVisitorIp(headers, fallbackIp = "") {
  const candidates = [
    getHeader(headers, "x-vercel-forwarded-for"),
    getHeader(headers, "x-forwarded-for"),
    getHeader(headers, "cf-connecting-ip"),
    getHeader(headers, "x-real-ip"),
    fallbackIp,
  ];
  for (const c of candidates) {
    const ip = cleanIp(c);
    if (ip && ip !== "Unknown") return ip;
  }
  return "Unknown";
}

export function isPrivateOrLocalIp(ip) {
  if (!ip || ip === "Unknown") return true;
  if (ip === "::1" || ip === "127.0.0.1" || ip === "localhost") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  return false;
}

function decodeHeaderValue(val) {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return String(val).trim();
  }
}

export async function resolveVisitorLocation(headers, ip) {
  // 1. Prefer Vercel edge geo headers (instant, zero latency, no external calls)
  const vercelCountry = decodeHeaderValue(getHeader(headers, "x-vercel-ip-country"));
  const vercelRegion = decodeHeaderValue(getHeader(headers, "x-vercel-ip-country-region"));
  const vercelCity = decodeHeaderValue(getHeader(headers, "x-vercel-ip-city"));
  const vercelTz = decodeHeaderValue(getHeader(headers, "x-vercel-ip-timezone"));

  if (vercelCountry) {
    return {
      city: vercelCity || "",
      region: vercelRegion || "",
      countryCode: vercelCountry.toUpperCase().slice(0, 4),
      country: getCountryName(vercelCountry.toUpperCase()) || vercelCountry.toUpperCase(),
      timezone: vercelTz || "",
      source: "edge",
    };
  }

  // 2. Local / private network addresses
  if (isPrivateOrLocalIp(ip)) {
    return {
      city: "Localhost",
      region: "Dev Machine",
      countryCode: "",
      country: "Local Network",
      timezone: "",
      source: "local",
    };
  }

  // 3. Cached external IP lookup fallback (for non-Vercel hosts)
  const cached = geoCache.get(ip);
  if (cached && Date.now() - cached.ts < GEO_CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      headers: { Accept: "application/json", "User-Agent": "HFA-Analytics/1.0" },
      signal: AbortSignal.timeout(2500),
    });
    if (res.ok) {
      const json = await res.json();
      if (!json?.error && json?.country_name) {
        const loc = {
          city: String(json.city || "").slice(0, 80),
          region: String(json.region || "").slice(0, 80),
          countryCode: String(json.country_code || "").toUpperCase().slice(0, 4),
          country: String(json.country_name || "").slice(0, 80),
          timezone: String(json.timezone || "").slice(0, 60),
          source: "ipapi",
        };
        geoCache.set(ip, { ts: Date.now(), data: loc });
        if (geoCache.size > 500) {
          const oldestKey = geoCache.keys().next().value;
          geoCache.delete(oldestKey);
        }
        return loc;
      }
    }
  } catch {
    // Non-fatal fallback below
  }

  return {
    city: "",
    region: "",
    countryCode: "",
    country: "Unknown Location",
    timezone: "",
    source: "unknown",
  };
}

let displayNames;
try {
  displayNames = new Intl.DisplayNames(["en"], { type: "region" });
} catch {
  displayNames = null;
}

function getCountryName(code) {
  if (!code || code.length !== 2 || !displayNames) return code;
  try {
    return displayNames.of(code) || code;
  } catch {
    return code;
  }
}

export function parseUserAgent(ua = "") {
  const s = String(ua || "");
  let device = "Desktop";
  if (/iPad|Tablet|PlayBook|Silk/i.test(s)) {
    device = "Tablet";
  } else if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(s)) {
    device = "Mobile";
  }

  let browser = "Unknown";
  if (/Edg\//i.test(s)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(s)) browser = "Opera";
  else if (/Chrome\//i.test(s) && !/Chromium/i.test(s)) browser = "Chrome";
  else if (/Firefox\//i.test(s)) browser = "Firefox";
  else if (/Safari\//i.test(s) && !/Chrome\//i.test(s)) browser = "Safari";
  else if (/MSIE|Trident/i.test(s)) browser = "Internet Explorer";

  let os = "Unknown";
  if (/Windows NT 10/i.test(s)) os = "Windows 10/11";
  else if (/Windows/i.test(s)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(s)) os = "iOS";
  else if (/Android/i.test(s)) os = "Android";
  else if (/Mac OS X/i.test(s)) os = "macOS";
  else if (/Linux/i.test(s)) os = "Linux";
  else if (/CrOS/i.test(s)) os = "ChromeOS";

  return { device, browser, os };
}

export function isBotUserAgent(ua = "") {
  return /bot|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|bingpreview|lighthouse/i.test(
    String(ua || "")
  );
}

export function validateTrackPayload(body) {
  if (!body || typeof body !== "object") {
    return { error: "Invalid payload." };
  }

  const rawId = typeof body.visitorId === "string" ? body.visitorId.trim() : "";
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(rawId)) {
    return { error: "Invalid visitor identifier." };
  }

  const rawPath = typeof body.path === "string" ? body.path.trim() : "/";
  const safePath = rawPath.startsWith("/") ? rawPath.slice(0, 180) : "/";
  // Never track the admin portal itself
  if (/^(\/[a-z]{2})?\/admin(\/|$|\?)/i.test(safePath)) {
    return { skip: true };
  }

  const eventType =
    body.eventType === "heartbeat" || body.eventType === "leave"
      ? body.eventType
      : "pageview";

  const language =
    typeof body.language === "string" ? body.language.trim().slice(0, 16) : "";

  let referrer = "";
  if (typeof body.referrer === "string" && body.referrer.trim()) {
    try {
      const refUrl = new URL(body.referrer.trim());
      if (refUrl.protocol === "http:" || refUrl.protocol === "https:") {
        referrer = refUrl.hostname.slice(0, 100);
      }
    } catch {
      referrer = "";
    }
  }

  return {
    data: {
      visitorId: rawId,
      path: safePath,
      eventType,
      language,
      referrer,
    },
  };
}

export function checkTrackRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxPerMin = 45;
  const entry = trackRateMap.get(ip);
  if (!entry || now - entry.start > windowMs) {
    trackRateMap.set(ip, { start: now, count: 1 });
    if (trackRateMap.size > 2000) {
      const oldest = trackRateMap.keys().next().value;
      trackRateMap.delete(oldest);
    }
    return true;
  }
  entry.count += 1;
  return entry.count <= maxPerMin;
}

export function mergeVisitorRecord(existing, payload, ip, location, userAgent, nowMs = Date.now()) {
  const nowIso = new Date(nowMs).toISOString();
  const uaInfo = parseUserAgent(userAgent);

  if (payload.eventType === "leave") {
    if (!existing) return null;
    return {
      ...existing,
      lastSeen: nowIso,
      lastSeenMs: nowMs,
      isOnline: false,
    };
  }

  const pagesViewed = Array.isArray(existing?.pagesViewed) ? [...existing.pagesViewed] : [];
  if (payload.eventType === "pageview" || !pagesViewed.length) {
    if (pagesViewed[0] !== payload.path) {
      pagesViewed.unshift(payload.path);
    }
    if (pagesViewed.length > MAX_PAGES_PER_VISITOR) {
      pagesViewed.length = MAX_PAGES_PER_VISITOR;
    }
  }

  const isNewVisit = !existing || payload.eventType === "pageview";

  return {
    visitorId: payload.visitorId,
    ip,
    location,
    browser: uaInfo.browser,
    os: uaInfo.os,
    device: uaInfo.device,
    language: payload.language || existing?.language || "",
    referrer: existing?.referrer || payload.referrer || "Direct",
    currentPath: payload.path,
    pagesViewed,
    pageViews: (existing?.pageViews || 0) + (isNewVisit ? 1 : 0),
    firstSeen: existing?.firstSeen || nowIso,
    lastSeen: nowIso,
    lastSeenMs: nowMs,
    isOnline: true,
  };
}

export function buildVisitorSummary(records, totalHits = 0) {
  const nowMs = Date.now();
  const enriched = records
    .map((r) => {
      const ms = typeof r.lastSeenMs === "number" ? r.lastSeenMs : Date.parse(r.lastSeen || 0);
      const online = r.isOnline !== false && nowMs - ms <= ACTIVE_WINDOW_MS;
      return {
        ...r,
        lastSeenMs: ms,
        online,
      };
    })
    .sort((a, b) => b.lastSeenMs - a.lastSeenMs);

  const activeVisitors = enriched.filter((r) => r.online);
  const countriesSet = new Set();
  for (const r of enriched) {
    const country = r?.location?.country;
    if (country && country !== "Unknown Location" && country !== "Local Network") {
      countriesSet.add(country);
    }
  }

  const computedHits = enriched.reduce((sum, r) => sum + (r.pageViews || 0), 0);

  return {
    summary: {
      activeNow: activeVisitors.length,
      totalVisitors: enriched.length,
      totalPageViews: Math.max(totalHits, computedHits),
      uniqueCountries: countriesSet.size,
      activeWindowSeconds: ACTIVE_WINDOW_MS / 1000,
    },
    activeVisitors,
    allVisitors: enriched,
  };
}

// ---------- MongoDB helpers ----------
export async function mongoRecordVisit(payload, ip, location, userAgent, env = process.env) {
  const db = await getMongoDb(env);
  const col = db.collection(VISITORS_COLLECTION);
  const nowMs = Date.now();

  const existing = await col.findOne({ _id: payload.visitorId });
  const updated = mergeVisitorRecord(existing, payload, ip, location, userAgent, nowMs);
  if (!updated) return null;

  await col.updateOne(
    { _id: payload.visitorId },
    { $set: updated },
    { upsert: true }
  );

  if (payload.eventType === "pageview" || !existing) {
    await db.collection(ANALYTICS_META_COLLECTION).updateOne(
      { _id: ANALYTICS_COUNTERS_ID },
      { $inc: { totalHits: 1 } },
      { upsert: true }
    );
  }

  return updated;
}

export async function mongoGetVisitors(env = process.env) {
  const db = await getMongoDb(env);
  const [docs, counterDoc] = await Promise.all([
    db
      .collection(VISITORS_COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .sort({ lastSeenMs: -1 })
      .limit(MAX_VISITOR_RECORDS)
      .toArray(),
    db.collection(ANALYTICS_META_COLLECTION).findOne({ _id: ANALYTICS_COUNTERS_ID }),
  ]);

  const totalHits = Number(counterDoc?.totalHits || 0) || 0;
  return buildVisitorSummary(docs, totalHits);
}

export async function mongoClearVisitors(env = process.env) {
  const db = await getMongoDb(env);
  await Promise.all([
    db.collection(VISITORS_COLLECTION).deleteMany({}),
    db.collection(ANALYTICS_META_COLLECTION).deleteMany({}),
  ]);
}
