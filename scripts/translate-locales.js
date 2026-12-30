import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const LOCALES_DIR = path.join(ROOT_DIR, "src", "locales");
const SOURCE_FILE = path.join(LOCALES_DIR, "en.json");
const SNAPSHOT_FILE = path.join(LOCALES_DIR, ".en-snapshot.json");

const TARGET_LANGUAGES = {
  fr: { name: "French", deepl: "FR" },
  de: { name: "German", deepl: "DE" },
  es: { name: "Spanish", deepl: "ES" },
  it: { name: "Italian", deepl: "IT" },
};

// Lightweight .env loader (no external dependency required)
async function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, ".env");
  try {
    const content = await fs.readFile(envPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env is optional
  }
}

function hashValue(str) {
  return crypto.createHash("sha256").update(str).digest("hex").slice(0, 12);
}

// Flatten nested objects & arrays into dot/bracket paths of string leaves
function flattenStrings(node, prefix = "", out = new Map()) {
  if (typeof node === "string") {
    out.set(prefix, node);
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((item, idx) => flattenStrings(item, `${prefix}[${idx}]`, out));
    return out;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      const next = prefix ? `${prefix}.${k}` : k;
      flattenStrings(v, next, out);
    }
  }
  return out;
}

// Rebuild target structure from source schema + translated leaf map
function rebuildFromSchema(sourceNode, leafMap, prefix = "") {
  if (typeof sourceNode === "string") {
    return leafMap.has(prefix) ? leafMap.get(prefix) : sourceNode;
  }
  if (Array.isArray(sourceNode)) {
    return sourceNode.map((item, idx) =>
      rebuildFromSchema(item, leafMap, `${prefix}[${idx}]`)
    );
  }
  if (sourceNode && typeof sourceNode === "object") {
    const result = {};
    for (const [k, v] of Object.entries(sourceNode)) {
      const next = prefix ? `${prefix}.${k}` : k;
      result[k] = rebuildFromSchema(v, leafMap, next);
    }
    return result;
  }
  return sourceNode;
}

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

async function translateWithDeepL(strings, langCode) {
  const apiKey = process.env.DEEPL_API_KEY;
  const isFree = apiKey.endsWith(":fx");
  const endpoint = isFree
    ? "https://api-free.deepl.com/v2/translate"
    : "https://api.deepl.com/v2/translate";

  // Protect {{var}} interpolation tokens using XML-like tags
  const protectedStrings = strings.map((s) =>
    s.replace(/\{\{([^}]+)\}\}/g, "<x>$&</x>")
  );

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `DeepL-Auth-Key ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: protectedStrings,
      source_lang: "EN",
      target_lang: TARGET_LANGUAGES[langCode].deepl,
      tag_handling: "xml",
      ignore_tags: ["x"],
    }),
  });

  if (!res.ok) {
    throw new Error(`DeepL API error (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  return data.translations.map((t) => t.text.replace(/<\/?x>/g, ""));
}

async function translateWithGemini(strings, langCode) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const langName = TARGET_LANGUAGES[langCode].name;

  const prompt = [
    `You are an official translator for the Halal Food Authority (HFA), a leading international Halal certification body.`,
    `Translate the following JSON array of English UI/website strings into formal, accurate ${langName}.`,
    `Rules:`,
    `- Return ONLY a valid JSON array of strings of the exact same length and order.`,
    `- Keep brand names ("HFA", "Halal Food Authority", "UKAS", "OIC/SMIIC", "GSO", "EIAC", "SFDA", "BPJPH") and URLs/emails intact.`,
    `- Preserve all template placeholders like {{year}} verbatim.`,
    `- Keep tone authoritative, institutional, and accurate for Halal certification.`,
    ``,
    JSON.stringify(strings),
  ].join("\n");

  let res;
  for (let attempt = 1; attempt <= 3; attempt++) {
    res = await fetch(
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
      }
    );
    if (res.ok || (res.status !== 503 && res.status !== 429) || attempt === 3) {
      break;
    }
    await new Promise((r) => setTimeout(r, attempt * 1500));
  }

  if (!res.ok) {
    throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(rawText);
  if (!Array.isArray(parsed) || parsed.length !== strings.length) {
    throw new Error(`Gemini returned ${parsed?.length} items, expected ${strings.length}`);
  }
  return parsed;
}

async function translateWithGoogle(strings, langCode) {
  const apiKey = process.env.GOOGLE_TRANSLATE_API_KEY;
  const res = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: strings,
        source: "en",
        target: langCode,
        format: "text",
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Google Translate API error (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  return data.data.translations.map((t) => t.translatedText);
}

function detectProvider() {
  if (process.env.DEEPL_API_KEY) return { name: "DeepL", fn: translateWithDeepL, batchSize: 40 };
  if (process.env.GEMINI_API_KEY) return { name: "Gemini", fn: translateWithGemini, batchSize: 35 };
  if (process.env.GOOGLE_TRANSLATE_API_KEY) return { name: "Google Translate", fn: translateWithGoogle, batchSize: 50 };
  return null;
}

async function main() {
  await loadEnvFile();

  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const force = args.includes("--force");
  const optional = args.includes("--optional");
  const langArg = args.find((a) => a.startsWith("--lang="));
  const selectedLangs = langArg
    ? langArg.replace("--lang=", "").split(",").filter((l) => l in TARGET_LANGUAGES)
    : Object.keys(TARGET_LANGUAGES);

  const enJson = JSON.parse(await fs.readFile(SOURCE_FILE, "utf8"));
  const enLeaves = flattenStrings(enJson);

  let prevSnapshot = {};
  try {
    prevSnapshot = JSON.parse(await fs.readFile(SNAPSHOT_FILE, "utf8"));
  } catch {
    // First run: treat existing translated keys as up-to-date unless missing
  }

  const currentSnapshot = {};
  for (const [k, v] of enLeaves.entries()) {
    currentSnapshot[k] = hashValue(v);
  }

  const provider = detectProvider();
  console.log(`\n🌐 HFA Incremental Locale Translator`);
  console.log(`   Source: src/locales/en.json (${enLeaves.size} translatable strings)`);
  console.log(`   Targets: ${selectedLangs.join(", ")}`);
  console.log(`   Mode: ${dryRun ? "DRY RUN (no files modified)" : force ? "FORCE RE-TRANSLATE" : "INCREMENTAL (new & changed keys only)"}\n`);

  let totalPending = 0;

  for (const lang of selectedLangs) {
    const targetPath = path.join(LOCALES_DIR, `${lang}.json`);
    let targetJson = {};
    try {
      targetJson = JSON.parse(await fs.readFile(targetPath, "utf8"));
    } catch {
      targetJson = {};
    }

    const targetLeaves = flattenStrings(targetJson);
    const toTranslate = [];

    for (const [key, enText] of enLeaves.entries()) {
      if (enText.trim() === "") continue;
      const existing = targetLeaves.get(key);
      const isMissing = existing === undefined || existing === "";
      const enChanged = prevSnapshot[key] && prevSnapshot[key] !== currentSnapshot[key];

      if (force || isMissing || enChanged) {
        toTranslate.push({ key, text: enText, reason: force ? "force" : isMissing ? "missing" : "changed" });
      }
    }

    totalPending += toTranslate.length;

    if (toTranslate.length === 0) {
      console.log(`✅ ${lang}.json — up to date (0 keys needed)`);
      continue;
    }

    console.log(`📝 ${lang}.json — ${toTranslate.length} key(s) to translate`);

    if (dryRun) {
      toTranslate.slice(0, 8).forEach((item) => {
        console.log(`   [${item.reason}] ${item.key}`);
      });
      if (toTranslate.length > 8) {
        console.log(`   ... and ${toTranslate.length - 8} more`);
      }
      continue;
    }

    if (!provider) {
      if (optional) {
        console.warn(
          `⚠️  Skipping auto-translate for ${lang}.json (no API key set in .env). Run "npm run translate" locally to sync.`
        );
        continue;
      }
      console.error(
        `\n❌ No translation API key found. Set one of the following in .env or your shell:\n` +
        `   - GEMINI_API_KEY (recommended, domain-aware)\n` +
        `   - DEEPL_API_KEY (Free or Pro)\n` +
        `   - GOOGLE_TRANSLATE_API_KEY\n`
      );
      process.exit(1);
    }

    console.log(`   Using ${provider.name} API...`);
    const batches = chunkArray(toTranslate, provider.batchSize);

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const translated = await provider.fn(
        batch.map((b) => b.text),
        lang
      );
      batch.forEach((item, idx) => {
        targetLeaves.set(item.key, translated[idx]);
      });
      console.log(`   ✓ Batch ${i + 1}/${batches.length} complete`);
    }

    const updatedJson = rebuildFromSchema(enJson, targetLeaves);
    await fs.writeFile(targetPath, JSON.stringify(updatedJson, null, 2) + "\n", "utf8");
    console.log(`💾 Saved src/locales/${lang}.json\n`);
  }

  if (!dryRun) {
    await fs.writeFile(SNAPSHOT_FILE, JSON.stringify(currentSnapshot, null, 2) + "\n", "utf8");
    console.log(`📌 Updated baseline snapshot: src/locales/.en-snapshot.json`);
  } else if (totalPending === 0) {
    // Initialize snapshot even on dry-run if it doesn't exist yet and everything is in sync
    if (Object.keys(prevSnapshot).length === 0) {
      await fs.writeFile(SNAPSHOT_FILE, JSON.stringify(currentSnapshot, null, 2) + "\n", "utf8");
      console.log(`\n📌 Initialized baseline snapshot: src/locales/.en-snapshot.json`);
    }
  }
}

main().catch((err) => {
  console.error("\n❌ Translation failed:", err.message);
  process.exit(1);
});
