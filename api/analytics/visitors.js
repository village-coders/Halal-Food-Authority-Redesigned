import { getSessionFromHeaders, isSameOrigin } from "../../server/auth.js";
import { isMongoConfigured, logMongoError } from "../../server/mongo.js";
import {
  buildVisitorSummary,
  mongoClearVisitors,
  mongoGetVisitors,
} from "../../server/visitors.js";

export async function GET(request) {
  try {
    const session = getSessionFromHeaders(request.headers, process.env);
    if (!session) {
      return Response.json({ error: "Authentication required." }, { status: 401 });
    }

    if (!isMongoConfigured(process.env)) {
      return Response.json(
        {
          ...buildVisitorSummary([], 0),
          storageMode: "unconfigured",
        },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const payload = await mongoGetVisitors(process.env);
    return Response.json(
      {
        ...payload,
        storageMode: "mongodb",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const classified = logMongoError("Analytics visitors GET", err);
    return Response.json(
      {
        error: "Unable to load visitor activity right now.",
        code: classified.code,
        detail: classified.hint,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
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

    if (!isMongoConfigured(process.env)) {
      return Response.json({ ok: true, storageMode: "unconfigured" }, { status: 200 });
    }

    await mongoClearVisitors(process.env);
    return Response.json(
      { ok: true, storageMode: "mongodb" },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    logMongoError("Analytics visitors DELETE", err);
    return Response.json(
      { error: "Failed to clear visitor log." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
