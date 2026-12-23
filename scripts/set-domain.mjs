// Mengisi domain publik di apps/api/.env (APP_ORIGIN dan CORS_ORIGINS).
// Pemakaian: npm run set:domain -- sopinsya.co.id
// Opsional: npm run set:domain -- sopinsya.co.id --file path/ke/.env
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const fileIndex = args.indexOf("--file");
const fileArg = fileIndex >= 0 ? args[fileIndex + 1] : undefined;
const rawDomain = args.find((a, i) => !a.startsWith("--") && i !== fileIndex + 1);

if (!rawDomain) {
  console.error("Pemakaian: npm run set:domain -- <domain>   (contoh: sopinsya.co.id)");
  process.exit(1);
}

// Terima "sopinsya.co.id", "https://sopinsya.co.id/", atau "www.sopinsya.co.id".
const domain = rawDomain
  .trim()
  .toLowerCase()
  .replace(/^https?:\/\//, "")
  .replace(/\/.*$/, "")
  .replace(/^www\./, "");

const domainPattern = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
if (!domainPattern.test(domain)) {
  console.error(`Domain tidak valid: "${rawDomain}". Contoh yang benar: sopinsya.co.id`);
  process.exit(1);
}

const envPath = fileArg ? path.resolve(process.cwd(), fileArg) : path.join(root, "apps/api/.env");
const templatePath = path.join(root, "apps/api/.env.production.example");

if (!fs.existsSync(envPath)) {
  if (!fs.existsSync(templatePath)) {
    console.error(`File tidak ditemukan: ${envPath}`);
    process.exit(1);
  }
  fs.copyFileSync(templatePath, envPath);
  console.log(`Membuat ${path.relative(root, envPath)} dari template production.`);
}

const origin = `https://${domain}`;
const cors = `${origin},https://www.${domain}`;
const content = fs.readFileSync(envPath, "utf8").replace(/\r\n/g, "\n");

function setValue(text, key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, "m");
  if (re.test(text)) return text.replace(re, line);
  const suffix = text.endsWith("\n") || text === "" ? "" : "\n";
  return `${text}${suffix}${line}\n`;
}

let next = setValue(content, "APP_ORIGIN", origin);
next = setValue(next, "CORS_ORIGINS", cors);
fs.writeFileSync(envPath, next, "utf8");

console.log(`APP_ORIGIN=${origin}`);
console.log(`CORS_ORIGINS=${cors}`);
console.log(`Tersimpan di ${envPath}`);
