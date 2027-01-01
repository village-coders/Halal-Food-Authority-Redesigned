import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "hfa_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 2; // 2 hours

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const loginAttempts = new Map();

function safeStringEqual(a, b) {
  const bufA = Buffer.from(String(a), "utf8");
  const bufB = Buffer.from(String(b), "utf8");
  if (bufA.length !== bufB.length) {
    // Still run timingSafeEqual against same-length dummy to avoid leaking length quickly
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAuthConfig(env = process.env) {
  const username = (env.ADMIN_USERNAME || "").trim();
  const passwordHash = (env.ADMIN_PASSWORD_HASH || "").trim();
  const sessionSecret = (env.ADMIN_SESSION_SECRET || "").trim();
  const configured = Boolean(username && passwordHash.includes(":") && sessionSecret.length >= 32);
  return { username, passwordHash, sessionSecret, configured };
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || !storedHash || !storedHash.includes(":")) {
    return false;
  }
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyCredentials(username, password, env = process.env) {
  const cfg = getAuthConfig(env);
  if (!cfg.configured) return { ok: false, notConfigured: true };
  if (typeof username !== "string" || typeof password !== "string") {
    return { ok: false };
  }
  const userMatch = safeStringEqual(username.trim(), cfg.username);
  const passMatch = verifyPassword(password, cfg.passwordHash);
  return { ok: userMatch && passMatch, username: cfg.username };
}

export function createSessionToken(username, sessionSecret) {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload = {
    u: username,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
    n: crypto.randomBytes(12).toString("hex"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", sessionSecret)
    .update(payloadB64)
    .digest("base64url");
  return { token: `${payloadB64}.${sigB64}`, expiresAt: payload.exp * 1000 };
}

export function verifySessionToken(token, sessionSecret) {
  if (!token || typeof token !== "string" || !sessionSecret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac("sha256", sessionSecret)
    .update(payloadB64)
    .digest("base64url");

  if (!safeStringEqual(sigB64, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload?.u || typeof payload.exp !== "number" || payload.exp <= nowSec) {
      return null;
    }
    return {
      username: payload.u,
      expiresAt: payload.exp * 1000,
    };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return cookies;
  for (const part of cookieHeader.split(";")) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function getSessionFromHeaders(headers, env = process.env) {
  const cfg = getAuthConfig(env);
  if (!cfg.configured) return null;
  const cookieHeader =
    typeof headers.get === "function" ? headers.get("cookie") : headers.cookie;
  const cookies = parseCookies(cookieHeader);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME], cfg.sessionSecret);
}

export function buildSessionCookie(token, isSecure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function buildClearSessionCookie(isSecure) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
  ];
  if (isSecure) parts.push("Secure");
  return parts.join("; ");
}

export function isRequestSecure(requestOrHeaders, urlProtocol = "") {
  const get = (name) =>
    typeof requestOrHeaders.get === "function"
      ? requestOrHeaders.get(name)
      : requestOrHeaders[name];
  const proto = get("x-forwarded-proto") || "";
  if (proto.toLowerCase().includes("https")) return true;
  if (urlProtocol === "https:") return true;
  return false;
}

export function isSameOrigin(headers) {
  const get = (name) =>
    typeof headers.get === "function" ? headers.get(name) : headers[name];
  const origin = get("origin");
  if (!origin) return true; // Non-browser clients / same-origin curl without Origin
  const host = (get("x-forwarded-host") || get("host") || "").split(",")[0].trim().toLowerCase();
  if (!host) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host;
  } catch {
    return false;
  }
}

export function getClientIp(headers) {
  const get = (name) =>
    typeof headers.get === "function" ? headers.get(name) : headers[name];
  const fwd = get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return get("x-real-ip") || "unknown";
}

export function checkLoginRateLimit(ip) {
  const entry = loginAttempts.get(ip);
  if (!entry) return { allowed: true };
  if (entry.lockUntil && Date.now() < entry.lockUntil) {
    const retryAfterSec = Math.ceil((entry.lockUntil - Date.now()) / 1000);
    return { allowed: false, retryAfterSec };
  }
  if (entry.lockUntil && Date.now() >= entry.lockUntil) {
    loginAttempts.delete(ip);
  }
  return { allowed: true };
}

export function recordLoginFailure(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip) || { count: 0, lockUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockUntil = now + LOCKOUT_MS;
    entry.count = 0;
  }
  loginAttempts.set(ip, entry);
}

export function clearLoginFailures(ip) {
  loginAttempts.delete(ip);
}
