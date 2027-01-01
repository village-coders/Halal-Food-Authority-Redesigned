import {
  buildClearSessionCookie,
  isRequestSecure,
  isSameOrigin,
} from "../../server/auth.js";

export async function POST(request) {
  try {
    if (!isSameOrigin(request.headers)) {
      return Response.json({ error: "Invalid request origin." }, { status: 403 });
    }
    const secure = isRequestSecure(request.headers, new URL(request.url).protocol);
    return Response.json(
      { authenticated: false },
      {
        status: 200,
        headers: {
          "Set-Cookie": buildClearSessionCookie(secure),
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    console.error("Admin logout error:", err);
    return Response.json({ error: "Logout failed." }, { status: 500 });
  }
}
