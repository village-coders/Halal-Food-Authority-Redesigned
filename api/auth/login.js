import {
  buildSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createSessionToken,
  getAuthConfig,
  getClientIp,
  isRequestSecure,
  isSameOrigin,
  recordLoginFailure,
  verifyCredentials,
} from "../../server/auth.js";

export async function POST(request) {
  try {
    if (!isSameOrigin(request.headers)) {
      return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const cfg = getAuthConfig(process.env);
    if (!cfg.configured) {
      console.error("Admin login attempted while ADMIN_* environment variables are not configured.");
      return Response.json(
        {
          error:
            "Admin authentication is not configured yet. Set ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET in environment variables.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request.headers);
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      return Response.json(
        { error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const { username, password } = body || {};
    const result = verifyCredentials(username, password, process.env);

    if (!result.ok) {
      recordLoginFailure(ip);
      return Response.json({ error: "Invalid username or password." }, { status: 401 });
    }

    clearLoginFailures(ip);
    const { token, expiresAt } = createSessionToken(result.username, cfg.sessionSecret);
    const secure = isRequestSecure(request.headers, new URL(request.url).protocol);

    return Response.json(
      { authenticated: true, username: result.username, expiresAt },
      {
        status: 200,
        headers: {
          "Set-Cookie": buildSessionCookie(token, secure),
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error("Admin login error:", err);
    return Response.json({ error: "Authentication service error." }, { status: 500 });
  }
}
