import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const ENV_PATH = path.join(ROOT_DIR, ".env");

const args = process.argv.slice(2);
const updateEnv = args.includes("--write-env");
const force = args.includes("--force");
const customUserArg = args.find((a) => a.startsWith("--user="));
const customPassArg = args.find((a) => a.startsWith("--pass="));

const username = customUserArg ? customUserArg.slice("--user=".length).trim() : "hfa_admin";

function generateStrongPassword(length = 18) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const password = customPassArg ? customPassArg.slice("--pass=".length) : generateStrongPassword();
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(password, salt, 64).toString("hex");
const passwordHash = `${salt}:${hash}`;
const sessionSecret = crypto.randomBytes(32).toString("hex");

if (updateEnv) {
  let env = fs.existsSync(ENV_PATH) ? fs.readFileSync(ENV_PATH, "utf8") : "";
  const hasUser = /^ADMIN_USERNAME=/m.test(env);
  const hasHash = /^ADMIN_PASSWORD_HASH=/m.test(env);
  const hasSecret = /^ADMIN_SESSION_SECRET=/m.test(env);

  if (force || !hasUser || !hasHash || !hasSecret) {
    const replaceOrAppend = (content, key, value) => {
      const re = new RegExp(`^${key}=.*$`, "m");
      if (re.test(content)) return content.replace(re, `${key}=${value}`);
      const sep = content.length && !content.endsWith("\n") ? "\n" : "";
      return `${content}${sep}${key}=${value}\n`;
    };

    if (!env.includes("# Admin Panel Authentication")) {
      const sep = env.length && !env.endsWith("\n") ? "\n" : "";
      env = `${env}${sep}\n# Admin Panel Authentication (DO NOT COMMIT)\n`;
    }
    if (force || !hasUser) env = replaceOrAppend(env, "ADMIN_USERNAME", username);
    if (force || !hasHash) env = replaceOrAppend(env, "ADMIN_PASSWORD_HASH", passwordHash);
    if (force || !hasSecret) env = replaceOrAppend(env, "ADMIN_SESSION_SECRET", sessionSecret);

    fs.writeFileSync(ENV_PATH, env, "utf8");
    console.log("ADMIN_ENV_WRITTEN=true");
  } else {
    console.log("ADMIN_ENV_WRITTEN=false (already configured; pass --force to rotate)");
  }
}

console.log(`ADMIN_USERNAME=${username}`);
if (!customPassArg) {
  console.log(`ADMIN_PASSWORD=${password}`);
}
console.log(`ADMIN_PASSWORD_HASH=${passwordHash}`);
console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`);
