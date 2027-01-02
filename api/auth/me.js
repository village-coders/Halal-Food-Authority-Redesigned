import { getSessionFromHeaders } from "../../server/auth.js";
import { isMongoConfigured } from "../../server/mongo.js";

export async function GET(request) {
  try {
    const session = getSessionFromHeaders(request.headers, process.env);

    if (!session) {
      return Response.json(
        { authenticated: false },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      {
        authenticated: true,
        username: session.username,
        expiresAt: session.expiresAt,
        storageMode: isMongoConfigured(process.env) ? "mongodb" : "unconfigured",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Admin session check error:", err);
    return Response.json({ authenticated: false }, { status: 500 });
  }
}
