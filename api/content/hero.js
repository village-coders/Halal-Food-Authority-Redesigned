import { getSessionFromHeaders, isSameOrigin } from "../../server/auth.js";
import {
  getUpstashConfig,
  redisGetHero,
  redisSetHero,
  translateHeroWithGemini,
  validateHeroInput,
} from "../../server/heroSchema.js";

export async function GET() {
  try {
    const cfg = getUpstashConfig(process.env);
    if (!cfg.configured) {
      return Response.json(
        { data: null, storageMode: "default" },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const record = await redisGetHero(process.env);
    return Response.json(
      { data: record, storageMode: "redis" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Hero content GET error:", err);
    return Response.json(
      { data: null, storageMode: "default" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PUT(request) {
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
      console.error("Hero PUT attempted while Upstash Redis is not configured.");
      return Response.json(
        { error: "Unable to save changes right now. Please contact the site administrator." },
        { status: 503 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const validated = validateHeroInput(body);
    if (validated.error) {
      return Response.json({ error: validated.error }, { status: 400 });
    }

    const translatedContent = await translateHeroWithGemini(validated.data, process.env);

    const record = {
      content: translatedContent,
      applyToAllLanguages: validated.applyToAllLanguages,
      updatedAt: new Date().toISOString(),
      updatedBy: session.username,
    };

    await redisSetHero(record, process.env);

    return Response.json(
      {
        ok: true,
        data: record,
        storageMode: "redis",
        translatedLanguages: Object.keys(translatedContent),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Hero content PUT error:", err);
    return Response.json({ error: "Failed to save hero content." }, { status: 500 });
  }
}
