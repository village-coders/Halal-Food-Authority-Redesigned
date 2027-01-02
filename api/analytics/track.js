import { isSameOrigin } from "../../server/auth.js";
import { isMongoConfigured, logMongoError } from "../../server/mongo.js";
import {
  checkTrackRateLimit,
  getVisitorIp,
  isBotUserAgent,
  mongoRecordVisit,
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

    if (!isMongoConfigured(process.env)) {
      return Response.json({ ok: true }, { status: 200 });
    }

    const location = await resolveVisitorLocation(request.headers, ip);
    await mongoRecordVisit(validated.data, ip, location, userAgent, process.env);

    return Response.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    logMongoError("Analytics track POST", err);
    return Response.json({ ok: false }, { status: 503 });
  }
}
