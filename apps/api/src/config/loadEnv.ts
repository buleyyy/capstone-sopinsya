import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";

// Output build adalah CommonJS (package.json tanpa "type": "module"), jadi pakai __dirname,
// bukan import.meta.url. Lokasi .env bisa berbeda antara sumber (tsx) dan hasil build
// (api: dist/config -> apps/api/.env; web: dist/api/src/config -> apps/api/.env),
// jadi cari kandidat pertama yang ada. Variabel environment dari panel hosting tetap diutamakan
// karena dotenv tidak menimpa variabel yang sudah ada.
const candidates = [
  process.env["ENV_FILE"],
  path.resolve(__dirname, "../../.env"), // apps/api/src/config atau dist/config -> apps/api/.env
  path.resolve(__dirname, "../../../../../../apps/api/.env"), // apps/web/dist/api/src/config -> apps/api/.env
  path.resolve(process.cwd(), ".env"), // cwd = apps/api
  path.resolve(process.cwd(), "../api/.env"), // cwd = apps/web
  path.resolve(process.cwd(), "apps/api/.env"), // cwd = root repo
].filter((p): p is string => Boolean(p));

const envFile = candidates.find((p) => fs.existsSync(p));
if (envFile) config({ path: envFile });
