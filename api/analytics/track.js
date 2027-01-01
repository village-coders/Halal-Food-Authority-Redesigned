import { isSameOrigin } from "../../server/auth.js";
import { getUpstashConfig } from "../../server/heroSchema.js";
import {
  checkTrackRateLimit,
  getVisitorIp,
  isBotUserAgent,
  redisRecordVisit,
  resolveVisitorLocation,
  validateTrackPayload,
} from "../../server/visitors.js";

export async function POST(request) {
  try {
    if (!isSameOrigin(request.headers)) {
      return Response.json({ error: "Invalid origin." }, { status: 403 });
    }

    const userAgent = request.headers.get("user-agent") || "";
    if (isBotUserAgent(userAgent)) {
      return Response.json({ ok: true }, { status: 200 });
    }

    const ip = getVisitorIp(request.headers);
    if (!checkTrackRateLimit(ip)) {
      return Response.json({ ok: false }, { status: 429 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON." }, { status: 400 });
    }

    const validated = validateTrackPayload(body);
    if (validated.skip) {
      return Response.json({ ok: true }, { status: 200 });
    }
    if (validated.error) {
      return Response.json({ error: validated.error }, { status: 400 });
    }

    const redisCfg = getUpstashConfig(process.env);
    if (!redisCfg.configured) {
      return Response.json({ ok: true }, { status: 200 });
    }

    const location = await resolveVisitorLocation(request.headers, ip);
    await redisRecordVisit(validated.data, ip, location, userAgent, process.env);

    return Response.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Analytics track error:", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
