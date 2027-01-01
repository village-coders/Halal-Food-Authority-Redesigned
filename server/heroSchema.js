export const HERO_REDIS_KEY = "hfa:hero:content";
export const STAT_KEYS = ["clients", "products", "certificates", "recognition"];

const MAX_LENGTHS = {
  title: 120,
  description: 700,
  statNumber: 24,
  statText: 220,
};

function sanitizeString(value, maxLen, fieldLabel) {
  if (typeof value !== "string") {
    return { error: `${fieldLabel} must be text.` };
  }
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { error: `${fieldLabel} is required.` };
  }
  if (cleaned.length > maxLen) {
    return { error: `${fieldLabel} must be ${maxLen} characters or fewer.` };
  }
  return { value: cleaned };
}

export function validateHeroInput(body) {
  if (!body || typeof body !== "object") {
    return { error: "Invalid request payload." };
  }

  const titleRes = sanitizeString(body.title, MAX_LENGTHS.title, "Headline");
  if (titleRes.error) return { error: titleRes.error };

  const descRes = sanitizeString(body.description, MAX_LENGTHS.description, "Description");
  if (descRes.error) return { error: descRes.error };

  if (!body.stats || typeof body.stats !== "object") {
    return { error: "Stats object is required." };
  }

  const stats = {};
  for (const key of STAT_KEYS) {
    const item = body.stats[key];
    if (!item || typeof item !== "object") {
      return { error: `Stat "${key}" is required.` };
    }
    const numRes = sanitizeString(item.number, MAX_LENGTHS.statNumber, `${key} number`);
    if (numRes.error) return { error: numRes.error };
    const textRes = sanitizeString(item.text, MAX_LENGTHS.statText, `${key} caption`);
    if (textRes.error) return { error: textRes.error };
    stats[key] = {
      number: numRes.value,
      text: textRes.value,
    };
  }

  return {
    data: {
      title: titleRes.value,
      description: descRes.value,
      stats,
    },
    applyToAllLanguages: Boolean(body.applyToAllLanguages),
  };
}

export function getUpstashConfig(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim().replace(/\/+$/, "");
  const token = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || "").trim();
  return { url, token, configured: Boolean(url && token) };
}

export async function redisGetHero(env = process.env) {
  const cfg = getUpstashConfig(env);
  if (!cfg.configured) return null;

  const res = await fetch(`${cfg.url}/get/${encodeURIComponent(HERO_REDIS_KEY)}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
  });
  if (!res.ok) {
    throw new Error(`Redis read failed (${res.status})`);
  }
  const json = await res.json();
  if (!json?.result) return null;
  try {
    return typeof json.result === "string" ? JSON.parse(json.result) : json.result;
  } catch {
    return null;
  }
}

export async function redisSetHero(record, env = process.env) {
  const cfg = getUpstashConfig(env);
  if (!cfg.configured) {
    throw new Error("UPSTASH_NOT_CONFIGURED");
  }

  const res = await fetch(`${cfg.url}/set/${encodeURIComponent(HERO_REDIS_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(JSON.stringify(record)),
  });
  if (!res.ok) {
    throw new Error(`Redis write failed (${res.status})`);
  }
  return record;
}

export async function translateHeroWithGemini(heroData, env = process.env) {
  const apiKey = (env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return { en: heroData };

  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const targets = { fr: "French", de: "German", es: "Spanish", it: "Italian" };
  const result = { en: heroData };

  const strings = [
    heroData.title,
    heroData.description,
    ...STAT_KEYS.map((k) => heroData.stats[k].text),
  ];

  await Promise.all(
    Object.entries(targets).map(async ([code, langName]) => {
      try {
        const prompt = [
          `You are an official translator for the Halal Food Authority (HFA), a leading international Halal certification body.`,
          `Translate this JSON array of English hero section strings into formal, accurate ${langName}.`,
          `Return ONLY a valid JSON array of strings with the exact same length and order. Keep "HFA" intact.`,
          JSON.stringify(strings),
        ].join("\n");

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.1,
              },
            }),
            signal: AbortSignal.timeout(8000),
          }
        );

        if (!res.ok) return;
        const data = await res.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = JSON.parse(rawText);
        if (!Array.isArray(parsed) || parsed.length !== strings.length) return;

        const stats = {};
        STAT_KEYS.forEach((k, idx) => {
          stats[k] = {
            number: heroData.stats[k].number,
            text: parsed[idx + 2],
          };
        });

        result[code] = {
          title: parsed[0],
          description: parsed[1],
          stats,
        };
      } catch {
        // Non-fatal: keep English fallback for this language
      }
    })
  );

  return result;
}
