# Panduan Hosting Produksi (Domain Baru)

Checklist dan langkah menaruh Sopinsya di hosting dengan domain baru dari klien.
Ganti `DOMAIN` dengan domain baru (contoh: `sopinsya.co.id`).

## 1. Kebutuhan aplikasi

Satu-satunya proses Node.js yang wajib jalan di production adalah **web** (`apps/web`).
Server web sudah melayani halaman EJS **dan** endpoint `/api/*` (termasuk `/api/health`), jadi server API terpisah (`apps/api`) tidak perlu dijalankan.

| Kebutuhan | Keterangan |
|---|---|
| Node.js | Versi 20 atau lebih baru |
| Database | MySQL 8 (atau MariaDB yang kompatibel), 1 database + 1 user |
| Satu aplikasi Node.js | Start: `node apps/web/dist/web/src/server.js` (cwd boleh root repo atau `apps/web`) |
| Port | Diisi panel hosting lewat variabel `PORT` (aplikasi juga menerima `WEB_PORT`) |
| HTTPS | Wajib. Cookie login memakai flag `Secure` saat `NODE_ENV=production` |
| Penyimpanan | Berkas unggahan tersimpan di database (LONGBLOB). Backup database = backup semua data |
| Terminal/SSH | Dibutuhkan untuk `npm ci`, build, `prisma generate`, dan migrasi |

## 2. Spesifikasi hosting yang perlu dibeli

Sebelum membeli, pastikan panel hosting menyediakan:

- [ ] **Node.js 20+** (di cPanel: menu *Setup Node.js App* / *Aplikasi Node.js*)
- [ ] **MySQL 8** dan phpMyAdmin
- [ ] **SSL gratis** (Let's Encrypt) untuk domain baru
- [ ] **Akses SSH/terminal** atau fitur *Run NPM Install* / *Run JS Script* di panel
- [ ] **Custom domain** (domain utama atau addon domain)
- [ ] RAM minimal 1 GB (disarankan 2 GB) karena build Prisma + TypeScript butuh memori cukup

Jika hosting yang dipilih tidak punya Node.js 20 atau terminal, pilih paket lain (VPS kecil atau PaaS) sebelum checkout.
Shared hosting cPanel yang mendukung Node.js 20 sudah cukup untuk aplikasi ini karena hanya butuh satu proses.

## 3. Membeli dan menghubungkan domain baru

1. Beli domain persis seperti yang diberikan klien (cek ejaan dan ekstensi, mis. `.com` vs `.co.id`).
2. Saat checkout hosting, pilih **"sudah punya domain" / *I already have a domain***, lalu isi domain baru tersebut.
3. Jika hosting memberi **nameserver** (mis. `ns1.hosting.com`, `ns2.hosting.com`):
   - Buka pengaturan domain di registrar, ganti nameserver ke nameserver hosting, lalu tunggu propagasi (bisa 1–24 jam).
4. Jika domain tetap di registrar dengan **DNS sendiri**, arahkan:
   - `A` record `@` → IP server hosting
   - `CNAME` record `www` → `DOMAIN`
5. Di panel hosting, pastikan domain ada di **Domains / Addon Domains** dan document root mengarah ke folder aplikasi.
6. Aktifkan **SSL (Let's Encrypt)** untuk `DOMAIN` dan `www.DOMAIN`. Tunggu sampai HTTPS aktif.
7. Jangan pakai temporary URL (`https://server-xxx.hosting.com`) untuk `APP_ORIGIN` — login/CSRF akan gagal.

## 4. Menyiapkan aplikasi di server

Jalankan dari folder aplikasi di server (mis. `~/sopinsya`): 

```bash
# 1) Ambil kode (atau upload lewat Git/File Manager)
git clone https://github.com/buleyyy/capstone-sopinsya.git sopinsya
cd sopinsya

# 2) Install semua dependency (dev dependency dibutuhkan untuk build & migrasi)
npm ci

# 3) Buat database di panel hosting, lalu buat file .env dari template
cp apps/api/.env.production.example apps/api/.env

# 4) Isi domain (APP_ORIGIN dan CORS_ORIGINS terisi otomatis, termasuk www)
npm run set:domain -- DOMAIN

# 5) Lengkapi nilai rahasia secara manual
nano apps/api/.env   # isi DATABASE_URL, CSRF_SECRET, BOOTSTRAP_ADMIN_*
```

Nilai penting di `apps/api/.env`:

| Variabel | Nilai |
|---|---|
| `NODE_ENV` | `production` |
| `APP_ORIGIN` | `https://DOMAIN` |
| `CORS_ORIGINS` | `https://DOMAIN` |
| `CSRF_SECRET` | hasil `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/NAMA_DB` (karakter khusus di password di-URL-encode) |
| `LEGACY_ENV_LOGIN` | `false` |
| `BOOTSTRAP_ADMIN_*` | akun Admin pertama, diisi sementara |

Lalu siapkan database, build, dan akun Admin:

```bash
# 6) Generate Prisma Client untuk OS server (WAJIB di server, jangan upload node_modules dari Windows)
npm run db:generate

# 7) Build TypeScript (API + web)
npm run build

# 8) Terapkan semua migrasi database (aman diulang; jangan pakai db:migrate di production)
npm run db:deploy

# 9) Buat akun Admin pertama (sekali saja)
npm run db:bootstrap-admin -w @sopinsya/api

# 10) Setelah berhasil: KOSONGKAN BOOTSTRAP_ADMIN_PASSWORD di apps/api/.env
```

## 5. Menjalankan di panel hosting (cPanel *Setup Node.js App*)

Isi formulir aplikasi Node.js:

| Field | Nilai |
|---|---|
| Node.js version | 20 atau lebih baru |
| Application root | folder repo, mis. `sopinsya` |
| Application startup file | `apps/web/dist/web/src/server.js` |
| Environment variables | Opsional bila `apps/api/.env` sudah ada. Boleh juga diisi di panel |

Setelah disimpan, klik **Restart**. Panel akan mengisi `PORT` otomatis; pastikan nilai `PORT` di `.env` tidak bentrok — paling aman kosongkan atau samakan dengan port dari panel, karena panel menimpa variabel environment yang sudah diisi di sana.

Jika memakai VPS/systemd, jalankan dari root repo:

```bash
NODE_ENV=production PORT=4000 npm start
```

`npm start` menjalankan `node dist/web/src/server.js` dengan cwd `apps/web`; lokasi `views/` dan `public/` ditemukan otomatis.

## 6. Cek setelah online

- [ ] `https://DOMAIN/` tampil normal (gambar, CSS, logo muncul)
- [ ] `https://DOMAIN/peserta` terbuka
- [ ] `https://DOMAIN/api/health` → status sehat
- [ ] `https://DOMAIN/api/health/db` → database terhubung
- [ ] `https://DOMAIN/masuk` bisa login dengan akun Admin hasil bootstrap
- [ ] Halaman `/admin` menampilkan data, unggah satu berkas untuk menguji penyimpanan
- [ ] Sertifikat HTTPS aktif untuk `DOMAIN` dan `www.DOMAIN` (tanpa peringatan browser)
- [ ] `BOOTSTRAP_ADMIN_PASSWORD` sudah dikosongkan dari `.env`

## 7. Catatan keamanan & operasional

- Jangan commit `apps/api/.env`; file itu sudah diabaikan Git.
- Dengan `NODE_ENV=production`, aplikasi menolak boot bila `APP_ORIGIN` atau `CSRF_SECRET` kosong, dan menolak `LEGACY_ENV_LOGIN=true`.
- Pakai HTTPS sebelum menguji login; cookie `Secure` tidak dikirim browser lewat HTTP.
- Setelah update kode di server: `npm ci` → `npm run db:generate` → `npm run build` → `npm run db:deploy` → restart aplikasi dari panel.
- Backup rutin database dari panel hosting.
