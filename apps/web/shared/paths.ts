import fs from "node:fs";
import path from "node:path";

/**
 * Akar apps/web (tempat views/ dan public/ berada).
 * Dari sumber (tsx): apps/web/shared -> satu tingkat di atas.
 * Dari hasil build (dist/web/shared): tiga tingkat di atas.
 * Bila dijalankan dari root repo atau panel hosting, cwd bisa berbeda, jadi dipakai kunci aplikasi
 * (cwd) dan fallback apps/web di bawah cwd. Kandidat pertama yang punya folder views dipakai.
 */
const candidates = [
  path.resolve(__dirname, ".."),
  path.resolve(__dirname, "../../.."),
  process.cwd(),
  path.join(process.cwd(), "apps", "web"),
];
export const WEB_ROOT = candidates.find((dir) => fs.existsSync(path.join(dir, "views"))) ?? process.cwd();
