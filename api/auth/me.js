import { getAuthConfig, getSessionFromHeaders } from "../../server/auth.js";
import { getUpstashConfig } from "../../server/heroSchema.js";

export async function GET(request) {
  try {
    const authCfg = getAuthConfig(process.env);
    const redisCfg = getUpstashConfig(process.env);
    const session = getSessionFromHeaders(request.headers, process.env);

    if (!session) {
      return Response.json(
        {
          authenticated: false,
          authConfigured: authCfg.configured,
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      {
        authenticated: true,
        username: session.username,
        expiresAt: session.expiresAt,
        storageMode: redisCfg.configured ? "redis" : "unconfigured",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Admin session check error:", err);
    return Response.json({ authenticated: false }, { status: 500 });
  }
}
