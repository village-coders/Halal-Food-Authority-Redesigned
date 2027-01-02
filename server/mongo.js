import { MongoClient } from "mongodb";

export function getMongoConfig(env = process.env) {
  const uri = (env.MONGODB_URI || env.MONGO_URI || "").trim().replace(/^["']|["']$/g, "");
  const explicitDb = (env.MONGODB_DB || env.MONGO_DB || "").trim();
  return {
    uri,
    dbName: explicitDb || extractDbNameFromUri(uri) || "hfa_website",
    configured: Boolean(uri),
  };
}

function extractDbNameFromUri(uri) {
  if (!uri) return "";
  try {
    const parsed = new URL(uri);
    const pathname = (parsed.pathname || "").replace(/^\/+/, "").trim();
    return pathname || "";
  } catch {
    return "";
  }
}

export function isMongoConfigured(env = process.env) {
  return getMongoConfig(env).configured;
}

export function logMongoError(context, err) {
  const name = err?.name || "Error";
  const message = err?.message || String(err);
  const code = err?.code || "";
  let hint = "Check MONGODB_URI and Vercel server logs.";

  if (/auth|AuthenticationFailed|bad auth/i.test(message) || code === 8000 || code === 18) {
    hint = "MongoDB authentication failed — double-check username/password and URL-encode special characters.";
  } else if (/ENOTFOUND|querySrv|EAI_AGAIN/i.test(message)) {
    hint = "MongoDB DNS lookup failed — double-check the cluster hostname in MONGODB_URI.";
  } else if (/ServerSelection|timed out|SSL|TLS|ECONNREFUSED|whitelist/i.test(name + " " + message)) {
    hint = "MongoDB connection blocked or timed out — ensure Atlas Network Access allows 0.0.0.0/0.";
  }

  console.error(`[MongoDB] ${context}: ${name} (${code || "no-code"}) - ${message} | Hint: ${hint}`);
}

const GLOBAL_KEY = "__hfaMongoClientPromise";
const GLOBAL_URI_KEY = "__hfaMongoClientUri";

export async function getMongoDb(env = process.env) {
  const cfg = getMongoConfig(env);
  if (!cfg.configured) {
    throw new Error("MONGODB_NOT_CONFIGURED");
  }

  // Reconnect if URI rotated dynamically (e.g., during local dev)
  if (!globalThis[GLOBAL_KEY] || globalThis[GLOBAL_URI_KEY] !== cfg.uri) {
    const client = new MongoClient(cfg.uri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 15000,
    });
    globalThis[GLOBAL_URI_KEY] = cfg.uri;
    globalThis[GLOBAL_KEY] = client.connect().catch((err) => {
      // Clear cached promise on failed connect so next request retries cleanly
      globalThis[GLOBAL_KEY] = null;
      globalThis[GLOBAL_URI_KEY] = null;
      throw err;
    });
  }

  const client = await globalThis[GLOBAL_KEY];
  return client.db(cfg.dbName);
}
