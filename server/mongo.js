import { MongoClient } from "mongodb";

export function getMongoConfig(env = process.env) {
  const uri = (env.MONGODB_URI || env.MONGO_URI || "").trim();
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
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 10000,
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
