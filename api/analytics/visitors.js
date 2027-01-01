import { getSessionFromHeaders, isSameOrigin } from "../../server/auth.js";
import { getUpstashConfig } from "../../server/heroSchema.js";
import {
  buildVisitorSummary,
  redisClearVisitors,
  redisGetVisitors,
} from "../../server/visitors.js";

export async function GET(request) {
  try {
    const session = getSessionFromHeaders(request.headers, process.env);
    if (!session) {
      return Response.json({ error: "Authentication required." }, { status: 401 });
    }

    const redisCfg = getUpstashConfig(process.env);
    if (!redisCfg.configured) {
      return Response.json(
        {
          ...buildVisitorSummary([], 0),
          storageMode: "unconfigured",
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const payload = await redisGetVisitors(process.env);
    return Response.json(
      {
        ...payload,
        storageMode: "redis",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Analytics visitors GET error:", err);
    return Response.json({ error: "Failed to load visitor analytics." }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    if (!isSameOrigin(request.headers)) {
      return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }

    const session = getSessionFromHeaders(request.headers, process.env);
    if (!session) {
      return Response.json({ error: "Authentication required." }, { status: 401 });
    }

    const redisCfg = getUpstashConfig(process.env);
    if (!redisCfg.configured) {
      return Response.json({ ok: true, storageMode: "unconfigured" }, { status: 200 });
    }

    await redisClearVisitors(process.env);
    return Response.json(
      { ok: true, storageMode: "redis" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Analytics visitors DELETE error:", err);
    return Response.json({ error: "Failed to clear visitor log." }, { status: 500 });
  }
}
