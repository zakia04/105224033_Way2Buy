# Dokumen Teknis Modul 13 — Container, Deployment, dan CI/CD

- **Nama:** Zakiati Latifa
- **NIM:** 105224033
- **Repository:** https://github.com/zakia04/105224033_Way2Buy
- **Branch kerja:** `Modul-13`

---

## 1. Konfigurasi dan Secrets

### 1.1 Tabel Environment Variables

Seluruh variabel berikut diaudit dari penggunaan aktual `process.env.*` di kode sumber, Better Auth, Prisma 7, Docker Compose, dan skrip operasional. File [`.env.example`](../../.env.example) hanya berisi dokumentasi dan nilai kosong untuk seluruh variabel rahasia.

| Variabel | Fungsi | Rahasia? | Development | CI GitHub Actions | Preview / Produksi |
|---|---|---|---|---|---|
| `DATABASE_URL` | Koneksi runtime PostgreSQL (pooled pada Neon) | Ya | `.env.local` / `.env` | `postgres:18` service (`way2buy_uji`) | Environment variable platform (terpisah per env) |
| `DATABASE_URL_UNPOOLED` | Koneksi langsung untuk `prisma migrate deploy` | Ya | Opsional | Opsional (fallback ke `DATABASE_URL`) | Direkomendasikan pada Neon |
| `POSTGRES_USER` | Nama user container PostgreSQL lokal | Tidak | `.env.docker` / default `way2buy` | Service env `ci_user` | Tidak dipakai (managed DB) |
| `POSTGRES_PASSWORD` | Sandi container PostgreSQL lokal | Ya | `.env.docker` / shell (wajib diisi) | Service env sintetis `ci_password_only` | Tidak dipakai (managed DB) |
| `POSTGRES_DB` | Nama DB container PostgreSQL lokal | Tidak | `.env.docker` / default `way2buy` | Service env `way2buy_uji` | Tidak dipakai (managed DB) |
| `BETTER_AUTH_SECRET` | Secret signing sesi Better Auth (min. 32 karakter acak) | Ya | `.env.local` | Secret `BETTER_AUTH_SECRET_CI` | Secret baru di platform |
| `BETTER_AUTH_URL` | URL origin publik aplikasi | Tidak | `http://127.0.0.1:3000` | `http://127.0.0.1:3100` | Domain HTTPS produksi |
| `WAY2BUY_LOG_IDENTITY_SECRET` | Kunci HMAC pseudonimisasi log keamanan | Ya | `.env.local` | Secret `WAY2BUY_LOG_IDENTITY_SECRET_CI` | Secret baru di platform |
| `WAY2BUY_ENCRYPTION_KEY` | Kunci AES-256-GCM alamat pesanan legacy | Ya | `.env.local` | Tidak diperlukan bila tidak dipakai | Secret baru di platform |
| `WAY2BUY_BACKUP_ENCRYPTION_KEY` | Kunci enkripsi amplop backup database | Ya | `.env.local` | Tidak dipakai | Secret operasional terpisah |
| `WAY2BUY_X25519_KEYRING_DIR` | Direktori keyring private key X25519 | Tidak (isinya rahasia) | `.lab/crypto-keys` | Tidak dipakai | Mount/secret read-only di luar image |
| `ADMIN_API_TOKEN` | Bearer token endpoint admin legacy | Ya | `.env.local` | Tidak dipakai | Secret baru di platform |
| `WAY2BUY_BACKUP_DATABASE_URL` | URL DB sumber skrip backup | Ya | Skrip lokal | Tidak dipakai | Operasional terpisah |
| `WAY2BUY_RESTORE_DATABASE_URL` | URL DB target restore uji | Ya | Skrip lokal (`_uji`) | Tidak dipakai | Jangan pernah ke produksi |
| `WAY2BUY_RESTORE_CONFIRM` | Konfirmasi eksplisit skrip restore | Tidak | Skrip lokal | Tidak dipakai | Tidak dipakai |
| `CUACA_API_URL` | Endpoint API cuaca Open-Meteo | Tidak | `.env.local` | `https://api.open-meteo.invalid/v1/forecast` | `https://api.open-meteo.com/v1/forecast` |
| `SANDI_UJI` | Sandi akun sintetis pengujian otomatis | Ya (khusus uji) | `.env.test` | Secret `SANDI_UJI_CI` | Jangan dipakai di produksi |
| `BUILD_STANDALONE` | Mengaktifkan `output: "standalone"` saat build Docker | Tidak | Tidak diset | Tidak diset | Diset `1` di `Dockerfile` |
| `PORT` / `HOSTNAME` | Port dan bind host server Next.js | Tidak | Default `3000` | `3100` (Playwright) | Diatur platform / container |

### 1.2 Pemisahan Environment dan Perlindungan Secret

- `.env.local`/`.env` khusus development lokal, `.env.test` khusus pengujian lokal (`_uji`), `.env.docker` khusus Compose lokal, sedangkan CI memakai database service sementara (`way2buy_uji`) dan secret khusus `*_CI`.
- Preview dan produksi wajib memakai database serta secret yang berbeda agar pengujian/PR tidak pernah menyentuh data pengguna produksi.
- Private key X25519 (`.lab/crypto-keys/`) dan kunci backup tidak pernah dimasukkan ke Git maupun Docker image; pada Docker Compose keyring di-mount `read_only: true` ke `/run/secrets/way2buy-keyring`.

### 1.3 Hasil Audit `git ls-files` dan `git check-ignore`

```text
> git ls-files | Select-String -Pattern "^\.?env"
.env.example
.env.test.example

> git check-ignore -v .env .env.local .env.test .env.docker .env.example .env.test.example .lab/crypto-keys/test.pem
way2buy_105224033/.gitignore:40:.env*    .env
way2buy_105224033/.gitignore:40:.env*    .env.local
way2buy_105224033/.gitignore:40:.env*    .env.test
way2buy_105224033/.gitignore:40:.env*    .env.docker
way2buy_105224033/.gitignore:61:.lab/    .lab/crypto-keys/test.pem
```

Hanya `.env.example` dan `.env.test.example` yang terlacak Git. Seluruh file rahasia terabaikan oleh `.gitignore`.

---

## 2. Container

### 2.1 Endpoint Health Check (`app/api/health/route.ts`)

- Handler `GET /api/health` memanggil `await connection()` dari `next/server` agar selalu dievaluasi dinamis (sesuai `cacheComponents: true` di Next.js 16).
- Tidak memerlukan autentikasi dan tidak tercakup `matcher` pada `proxy.ts` (yang hanya mencakup `/dasbor/:path*`, `/admin/:path*`, `/produk/:path*`).
- Menjalankan query ringan ``prisma.$queryRaw`SELECT 1` `` dengan header `Cache-Control: no-store`.
- Saat DB sehat: HTTP `200`, `{"status":"ok","waktu":"<ISO-8601>"}`.
- Saat DB gagal: HTTP `503`, `{"status":"gagal","komponen":"database"}`, mencatat log JSON terstruktur di server hanya dengan `errorName` (tanpa URL, sandi, atau stack trace).

Hasil pengujian langsung terhadap `.next/standalone/server.js` 

```text
HEALTH_OK_STATUS=200
HEALTH_OK_CC=no-store
HEALTH_OK_BODY={"status":"ok","waktu":"2026-12-29T11:18:35.861Z"}

HEALTH_FAIL_STATUS=503
HEALTH_FAIL_CC=no-store
HEALTH_FAIL_BODY={"status":"gagal","komponen":"database"}

PROTECTED_STATUS=401
```

Unit test `tests/api/health.test.ts` lulus **2/2** (`PASS`).

### 2.2 Next.js Standalone & Perbaikan Kebocoran Tracing

- `next.config.ts` mengaktifkan `output: "standalone"` hanya saat `BUILD_STANDALONE=1` sehingga deployment non-Docker (misalnya Vercel) tetap kompatibel.
- Saat audit `.next/standalone/`, ditemukan temuan keamanan penting: ekspresi `path.resolve(configured || ".lab/crypto-keys")` di `lib/crypto/keyring.ts:60` memicu peringatan Turbopack dan menyebabkan **seluruh proyek** (termasuk `.env`, `app/`, `docs/`, `e2e/`, `tests/`, `security/`) ikut tersalin ke `.next/standalone/`.
- Perbaikan: menambahkan komentar `/*turbopackIgnore: true*/` pada `path.resolve` di `lib/crypto/keyring.ts` dan menambahkan `outputFileTracingExcludes` di `next.config.ts`. Setelah rebuild (`BUILD_STANDALONE=1`), peringatan Turbopack hilang dan isi `.next/standalone/` menyusut dari 35 entri menjadi hanya `.next`, `node_modules`, `package.json`, `server.js`, serta `.env` (perilaku salin default Next.js lokal, yang diblokir `.dockerignore` dan dihapus eksplisit `rm -f /app/.next/standalone/.env*` di `Dockerfile`).

### 2.3 Struktur Multi-Stage `Dockerfile`

| Tahap | Base Image | Fungsi Utama | Alasan Keamanan / Efisiensi |
|---|---|---|---|
| `deps` | `node:24-slim` | `COPY package.json package-lock.json` lalu `npm ci --ignore-scripts` | Memaksimalkan cache layer dan mencegah `postinstall` berjalan sebelum config Prisma tersedia |
| `builder` | `node:24-slim` | Salin source & `node_modules`, `DATABASE_URL` tiruan, `BUILD_STANDALONE=1`, `npm run db:generate`, `npm run build`, `rm -f /app/.next/standalone/.env*` | Tidak memakai secret atau DB produksi saat build; sekaligus menjadi target service `migrate` (memiliki Prisma CLI) |
| `runner` | `node:24-slim` | Salin `.next/standalone`, `.next/static`, `generated/prisma` dengan `--chown=node:node`, `USER node`, `HEALTHCHECK` HTTP ke `/api/health` | Tanpa source code/devDependencies/secret; berjalan non-root (`node`); repositori tidak memiliki direktori `public/` sehingga tidak disalin |

### 2.4 `.dockerignore`

Mengecualikan `node_modules`, `.next`, `.git`, `.github`, `.env`, `.env.*` (dengan pengecualian `!.env.example`), `*.log`, `coverage`, `.vitest`, `test-results`, `playwright-report`, `blob-report`, `playwright`, `e2e`, `tests`, `docs`, `notes`, `security`, `security~`, `.agents`, `.lab`, `.vscode`, `.DS_Store`, `*.tsbuildinfo`, `*.pem`, dan `README.md`.

### 2.5 Arsitektur `compose.yaml` (PostgreSQL 18 + Migrasi + Aplikasi)

| Service | Konfigurasi Utama | Kondisi Startup & Keamanan |
|---|---|---|
| `db` | `image: postgres:18-alpine`, volume `way2buy_pgdata:/var/lib/postgresql`, health check `pg_isready` | Port database **tidak** dipublikasikan ke host; password wajib via `${POSTGRES_PASSWORD:?...}` |
| `migrate` | Build target `builder`, command `npx prisma migrate deploy`, `restart: "no"` | Menunggu `db` berstatus `service_healthy` |
| `app` | Build target `runner`, port `127.0.0.1:3000:3000`, `env_file` `.env.docker` (`required: false`), health check `/api/health` | Menunggu `db` (`service_healthy`) **dan** `migrate` (`service_completed_successfully`); `no-new-privileges`, `cap_drop: [ALL]`, `read_only: true`, `tmpfs`, `init: true`, keyring bind mount `read_only: true` (`create_host_path: true`), rotasi log lokal |

Perintah operasional lokal:

```powershell
docker compose up -d --build
docker compose ps -a
docker compose logs -f app
docker compose stop          # menghentikan tanpa menghapus volume/data
docker compose down          # menghapus container/network; JANGAN tambah -v
```

### 2.6 Hasil Verifikasi Aktual Docker & Compose 

- **Validasi sintaks `docker compose config --quiet`:** **`PASS`** (`COMPOSE_EXIT=0`).
- **Build image `docker build --target runner -t way2buy:modul13 .`:** **`PASS`** (exit code `0`).
- **Ukuran & metadata image (`docker images` / `docker image inspect`):**
  ```text
  IMAGE             ID             DISK USAGE   CONTENT SIZE   EXTRA
  way2buy:modul13   2f98d811dbef        395MB         95.6MB
  User=node Size=95591676 WorkDir=/app
  ```
- **Audit isi `/app` dan pengguna non-root di dalam image:**
  ```text
  uid=1000(node) gid=1000(node) groups=1000(node)
  .next
  generated
  node_modules
  package.json
  server.js
  ```
  Tidak ditemukan file `.env*`, `*.pem`, `src`, `app`, `docs`, `tests`, `e2e`, maupun `.lab` di dalam image `runner`.
- **Status container `docker compose ps -a` (setelah `docker compose up -d --build` dengan `POSTGRES_PASSWORD` acak khusus runtime shell):**
  ```text
  NAME                          IMAGE                       COMMAND                  SERVICE   CREATED          STATUS                     PORTS
  way2buy-app                   way2buy_105224033-app       "docker-entrypoint.s…"   app       22 seconds ago   Up 8 seconds (healthy)     127.0.0.1:3000->3000/tcp
  way2buy_105224033-db-1        postgres:18-alpine          "docker-entrypoint.s…"   db        23 seconds ago   Up 21 seconds (healthy)    5432/tcp
  way2buy_105224033-migrate-1   way2buy_105224033-migrate   "docker-entrypoint.s…"   migrate   22 seconds ago   Exited (0) 9 seconds ago
  ```
- **Log service `migrate` (`prisma migrate deploy` ke `db:5432/way2buy`):**
  ```text
  4 migrations found in prisma/migrations
  Applying migration `20261030100000_init`
  Applying migration `20261214074730_auth_dan_pemilik`
  Applying migration `20261225094505_add_product_tersedia`
  Applying migration `20261225213000_add_crypto_key_registry`
  All migrations have been successfully applied.
  ```
- **Uji `/api/health` langsung pada container `app` (DB hidup → DB berhenti → DB hidup lagi):**
  ```text
  HEALTH UP    : HTTP=200 CC=no-store BODY={"status":"ok","waktu":"2026-12-29T12:36:50.614Z"}
  USER IN APP  : uid=1000(node) gid=1000(node) groups=1000(node)
  DB STOPPED   : HTTP_DB_DOWN=503 CC=no-store BODY={"status":"gagal","komponen":"database"}
  DB RESTARTED : HTTP_DB_BACK=200 BODY={"status":"ok","waktu":"2026-12-29T12:37:06.037Z"}
  ```
  Setelah verifikasi, stack dihentikan dengan `docker compose stop` (volume `way2buy_pgdata` tetap dipertahankan; tidak memakai `-v`).

---

## 3. Migrasi Basis Data

- **Konfigurasi Prisma (`prisma7.config.ts`)**: diperbarui minimal menjadi:
  ```ts
  url: process.env["DATABASE_URL_UNPOOLED"] || process.env["DATABASE_URL"],
  ```
  Sehingga pada Neon/serverless PostgreSQL, `prisma migrate deploy` otomatis memakai koneksi langsung/unpooled saat `DATABASE_URL_UNPOOLED` tersedia, sementara runtime aplikasi tetap dapat memakai `DATABASE_URL` pooled.
- **PostgreSQL 18**: `compose.yaml` menggunakan `image: postgres:18-alpine` dan `ci.yml` menggunakan `image: postgres:18`, keduanya dengan mount point volume `/var/lib/postgresql` sesuai ketentuan image resmi PostgreSQL 18.
- **Tidak ada perubahan schema**: 4 migrasi yang sudah ada dipertahankan tanpa membuat migrasi baru.

Hasil `npx dotenv -e .env.test -- npx prisma migrate status` pada `produk_uji` 

```text
Loaded Prisma config from prisma7.config.ts.
Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "produk_uji", schema "public" at "localhost:5432"

4 migrations found in prisma/migrations

Database schema is up to date!
MIGRATE_STATUS_EXIT=0
```

### Perbedaan Perintah Migrasi Prisma

| Perintah | Kegunaan | Membuat File Migrasi? | Risiko Data | Boleh di Produksi? |
|---|---|---|---|---|
| `prisma migrate dev` | Pengembangan lokal | Ya | Dapat memicu reset saat drift | **Tidak** |
| `prisma migrate deploy` | CI, container `migrate`, dan produksi | Tidak | Hanya menerapkan migrasi yang sudah ditinjau/di-commit | **Ya** |
| `prisma db push` | Prototipe cepat tanpa riwayat migrasi | Tidak | Dapat menghapus kolom/tabel secara diam-diam tanpa audit | **Tidak** |

Migrasi produksi harus terkontrol (berbasis berkas migrasi di Git, dijalankan melalui `migrate deploy` menggunakan koneksi langsung/unpooled sebelum atau secara terkoordinasi dengan rilis aplikasi, dan tidak dijalankan dari komputer pengembang tanpa persetujuan).

---

## 4. Continuous Integration

### 4.1 Arsitektur `.github/workflows/ci.yml`

- Trigger: `pull_request` dan `push` ke branch `main`.
- `permissions: contents: read`, `concurrency` dengan `cancel-in-progress: true`, `timeout-minutes: 25`.
- Runner: `ubuntu-latest`, Node.js `24` dengan cache `npm`.
- Service container: `postgres:18` (`way2buy_uji`) dengan health check `pg_isready`.
- Versi action stabil yang digunakan: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`. *(Pinning ke commit SHA penuh belum dilakukan agar tidak menuliskan SHA tanpa verifikasi GitHub API.)*

Urutan pipeline:
1. Checkout repository.
2. Setup Node.js 24 (`cache: "npm"`).
3. `npm ci` (dengan `DATABASE_URL` CI sudah tersedia di level job).
4. `npm run db:generate`.
5. `npm run lint` (ESLint).
6. `npx tsc --noEmit` (TypeScript typecheck).
7. `npx prisma migrate deploy` pada database CI `way2buy_uji`.
8. `npm run test:cakupan` (seluruh suite Vitest unit + integrasi + ambang cakupan).
9. `npx tsx prisma/seed-uji.ts` (setelah `bersihkanDb()` dari Vitest selesai).
10. `npm run build` (Next.js production build).
11. `npx playwright install --with-deps chromium`.
12. `npx playwright test`.
13. Upload artifact `playwright-report/` dan `test-results/` (`if: ${{ !cancelled() }}`, retensi 14 hari).

### 4.2 GitHub Secrets yang Harus Dibuat Manual

Konfigurasi di **GitHub → Settings → Secrets and variables → Actions**:
- `BETTER_AUTH_SECRET_CI` (string acak khusus CI, bukan secret produksi)
- `WAY2BUY_LOG_IDENTITY_SECRET_CI` (string acak khusus CI)
- `SANDI_UJI_CI` (sandi akun sintetis pengujian, min. 8 karakter)

### 4.3 Lokasi Workflow pada Struktur Repositori

Root Git berada di `Way2Buy/`, sedangkan aplikasi Next.js berada di `Way2Buy/way2buy_105224033/`. Karena GitHub Actions dan Dependabot hanya membaca konfigurasi di `.github/` pada root repositori, workflow CI dan Dependabot ditempatkan di `Way2Buy/.github/workflows/ci.yml` (dengan `defaults.run.working-directory: way2buy_105224033`, `cache-dependency-path: way2buy_105224033/package-lock.json`, dan path artifact yang sesuai) serta `Way2Buy/.github/dependabot.yml` (`directory: "/way2buy_105224033"`). Salinan di `way2buy_105224033/.github/workflows/ci.yml` tetap dipertahankan sebagai referensi lokal proyek.

### 4.4 Status Bukti CI GitHub

- Tautan run CI hijau: **BELUM DIVERIFIKASI** (belum di-push/dijalankan di GitHub).
- Tautan satu run CI merah yang disengaja dan perbaikannya: **BELUM DIVERIFIKASI**.
- Branch protection / status check wajib pada branch `main`: **BELUM DIVERIFIKASI** (perlu diatur manual di GitHub → Settings → Branches).

---

## 5. Deployment dan Uji Asap

### 5.1 Evaluasi Jalur Deployment

| Kriteria | Opsi A: Vercel + Neon | Opsi B: Render Docker + Neon |
|---|---|---|
| Kompatibilitas Next.js 16 & Turbopack | Sangat tinggi (native platform) | Baik (memakai `Dockerfile` standalone) |
| HTTPS otomatis & security headers | Ya, otomatis per deployment | Ya, otomatis |
| Isolasi Preview DB | Sangat baik (integrasi branching Neon) | Terbatas pada free tier |
| Prisma 7 & `migrate deploy` | Build command + `DATABASE_URL_UNPOOLED` | Pre-deploy command / container `migrate` |
| Batas keyring X25519 file-based | Perlu adaptasi (tidak ada persistent volume/bind mount file `.pem`) | Mendukung secret files / disk |
| Free tier | Hobby gratis (perhatikan kuota fungsi & bandwidth; non-komersial) | Free web service mengalami cold start / sleep |

**Rekomendasi:** **Vercel + Neon** paling praktis untuk operasional Way2Buy (Next.js 16 + HTTPS otomatis + pemisahan preview/produksi via branch Neon). Namun, karena fitur enkripsi hibrida X25519 saat ini membaca private key `.pem` dari filesystem (`WAY2BUY_X25519_KEYRING_DIR`), **Render Docker + Neon** (dengan secret file read-only) lebih cocok apabila fitur X25519 filesystem dipertahankan tanpa refactoring ke env/KMS. Untuk saat ini **belum ada deployment live** yang dilakukan.

### 5.2 Langkah Manual Deployment (Vercel + Neon)

1. Buat project Neon dengan dua branch database terpisah: `production` dan `preview` (jangan pernah memakai `produk_uji` atau DB lokal).
2. Salin `DATABASE_URL` (pooled) dan `DATABASE_URL_UNPOOLED` (direct) untuk masing-masing environment.
3. Hubungkan repository GitHub ke Vercel dan atur **Root Directory** ke `way2buy_105224033`.
4. Isi Environment Variables terpisah antara **Production** dan **Preview** (jangan isi `BUILD_STANDALONE=1` di Vercel): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET` (baru), `BETTER_AUTH_URL` (URL HTTPS), `WAY2BUY_LOG_IDENTITY_SECRET`, `WAY2BUY_ENCRYPTION_KEY`, `ADMIN_API_TOKEN`, `CUACA_API_URL`.
5. Jalankan `npx prisma migrate deploy` (menggunakan `DATABASE_URL_UNPOOLED`) secara terkontrol setelah meninjau migrasi.
6. Verifikasi atribut cookie `Secure`, `HttpOnly`, header `Strict-Transport-Security`, CSP, dan `X-Content-Type-Options` setelah HTTPS aktif.

### 5.3 Skrip Uji Asap Read-Only (`scripts/smoke-test.mjs`)

Skrip hanya melakukan request `GET` read-only (tidak membuat/mengubah/menghapus data):
1. Redirect `HTTP → HTTPS` (`301/302/307/308` dengan `Location: https://...`).
2. Respons HTTPS halaman utama (`200`).
3. Keberadaan header keamanan (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `CSP`, `Referrer-Policy`).
4. Atribut cookie `Secure` & `HttpOnly` (bila `Set-Cookie` dikirim).
5. `GET /api/health` mengembalikan `200`, `status: "ok"`, dan `Cache-Control: no-store`.
6. `GET /api/v1/pengguna` tanpa sesi mengembalikan `401`.

Penggunaan setelah deploy:
```powershell
node scripts/smoke-test.mjs https://<domain-produksi-anda>
```

### 5.4 Ringkasan Status Pengujian Tahap 9

| No | Pengujian | Status | Hasil Aktual |
|---|---|---|---|
| 1 | `npm run lint` | **PASS** | `LINT_EXIT=0` (0 error, 0 warning setelah perbaikan `eslint.config.mjs`) |
| 2 | `npx tsc --noEmit` | **PASS** | `TSC_EXIT=0` |
| 3 | Vitest seluruh suite (`npm run test:cakupan`) | **PASS** | **36/36 file, 188/188 tes**; Lines `78.21%`, Branches `62.66%` |
| 4 | Next.js production build (`BUILD_STANDALONE=1`) | **PASS** | `BUILD_EXIT=0`, 26/26 halaman, `/api/health` berstatus `ƒ` dynamic |
| 5 | Validasi `compose.yaml` (`docker compose config --quiet`) | **PASS** | `COMPOSE_EXIT=0` |
| 6 | Build Docker image & inspeksi layer/non-root | **PASS** | `way2buy:modul13` (`395MB` disk / `95.6MB` content), `User=node`, tanpa `.env*`/source/`*.pem` |
| 7 | `docker compose up -d --build` & `ps -a` | **PASS** | `db` healthy, `migrate` `Exited (0)` (4 migrasi), `app` healthy di `127.0.0.1:3000` |
| 8 | `prisma migrate status` / `deploy` | **PASS** | `produk_uji` up to date (4 migrasi); `way2buy` Compose berhasil menerapkan 4 migrasi |
| 9 | `/api/health` live saat DB hidup | **PASS** | HTTP `200`, `Cache-Control: no-store`, `{"status":"ok","waktu":"..."}` (standalone & container) |
| 10 | `/api/health` live saat DB mati | **PASS** | HTTP `503`, `Cache-Control: no-store`, `{"status":"gagal","komponen":"database"}` (standalone & container) |
| 11 | `/api/v1/pengguna` tanpa sesi (standalone server) | **PASS** | HTTP `401` |
| 12 | Playwright E2E pada build Modul 13 terbaru | **PASS** | `npm run db:uji` sukses + `npx playwright test`: **11 passed (59.4s)** |
| 13 | Audit file `.env*` terlacak Git | **PASS** | Hanya `.env.example` dan `.env.test.example` |
| 14 | Run CI GitHub (hijau, merah, branch protection) | **NOT_RUN** | Memerlukan push ke GitHub & pengaturan Secrets/Branch |
| 15 | Uji asap produksi HTTPS (`scripts/smoke-test.mjs`) | **NOT_RUN** | URL produksi belum tersedia |

---

## 6. Kendala dan Penyelesaian

| Kendala | Penyebab | Solusi | Status | Bukti Verifikasi |
|---|---|---|---|---|
| `npm run lint` gagal dengan 220 error | `eslint.config.mjs` belum mengabaikan folder hasil generate `playwright-report/`, `test-results/`, `coverage/`, dan `generated/` | Menambahkan keempat folder ke `globalIgnores` pada `eslint.config.mjs` | Selesai | `LINT_EXIT=0` (0 error, 0 warning) |
| Seluruh proyek (termasuk `.env`, `docs/`, `tests/`, `security/`) ikut tersalin ke `.next/standalone/` | `path.resolve(configured || ".lab/crypto-keys")` di `lib/crypto/keyring.ts:60` memicu dynamic filesystem tracing Turbopack | Menambahkan `/*turbopackIgnore: true*/` pada `path.resolve`, menambahkan `outputFileTracingExcludes` di `next.config.ts`, dan `rm -f /app/.next/standalone/.env*` di `Dockerfile` | Selesai | Peringatan Turbopack hilang; `.next/standalone/` bersih (tidak ada `app/`, `docs/`, `tests/`, `security/`, `.lab/`) |
| Urutan awal `ci.yml` menjalankan Vitest sebelum `migrate deploy` | Ditulis sebelum meninjau bahwa proyek `unit` ikut menjalankan tes DB | Memindahkan `npx prisma migrate deploy` ke sebelum `npm run test:cakupan`, lalu `seed-uji.ts` sesudahnya | Selesai | Diverifikasi pada `.github/workflows/ci.yml` |
| `docker compose up` gagal karena `POSTGRES_PASSWORD` kosong | Variabel wajib di `compose.yaml` belum diset di `.env.docker` maupun environment shell | Menjalankan verifikasi dengan `POSTGRES_PASSWORD` acak sementara di shell (tanpa menyimpan/mencetak secret); pengguna disarankan mengisi `.env.docker` lokal | Selesai | `COMPOSE_UP_EXIT=0`; `db`, `migrate`, dan `app` berhasil jalan & dihentikan aman (`docker compose stop`) |
| Peringatan Prisma OpenSSL pada `node:24-slim` | Image slim belum menyertakan paket CLI `openssl` | Prisma 7 tetap berhasil generate & `migrate deploy` menggunakan `@prisma/adapter-pg`; catatan disimpan di dokumentasi bila ingin memasang `openssl` nanti | Tercatat (non-blocking) | `All migrations have been successfully applied.` |
| Mount `./.lab/crypto-keys` belum ada di clone baru | Folder `.lab/crypto-keys` diabaikan Git | Menambahkan `bind: { create_host_path: true }` pada `compose.yaml` dan mengganti `db` ke `postgres:18-alpine` (sudah cached lokal) | Selesai | `docker compose up -d --build` lulus |
| Uji live PowerShell `cmd.exe` gagal bind `127.0.0.1 ` | Spasi sebelum `&&` ikut masuk ke nilai variabel `HOSTNAME` | Menjalankan via `System.Diagnostics.ProcessStartInfo` tanpa spasi tambahan | Selesai | `/api/health` → `200` dan `503` terverifikasi |
| Lokasi `.github/workflows/ci.yml` berada di subdirektori | Root Git berada di `Way2Buy/`, sedangkan proyek Next.js di `way2buy_105224033/` | Mengikuti lokasi workflow eksisting dan mendokumentasikan langkah pemindahan ke root bila dijalankan di GitHub | Perlu tindak lanjut manual | Dijelaskan pada Bagian 4.3 |

---

## 7. Catatan Pemanfaatan AI

- **Alat AI yang digunakan:** Antigravity (asisten pengkodean AI di IDE).
- **Bagian yang dibantu AI:** `.env.example`, `prisma7.config.ts`, `next.config.ts`, `lib/crypto/keyring.ts` (`turbopackIgnore`), `eslint.config.mjs`, `app/api/health/route.ts`, `tests/api/health.test.ts`, `.dockerignore`, `Dockerfile`, `compose.yaml`, `.github/workflows/ci.yml`, `scripts/smoke-test.mjs`, dan `docs/praktikum/modul-13.md`.
