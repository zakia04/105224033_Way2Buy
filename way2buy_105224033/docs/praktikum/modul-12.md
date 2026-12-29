# Dokumen Teknis Modul 12 — Pengujian Otomatis

**Nama/NIM:** Zakiati Latifa / 105224033  
**Repositori:** [zakia04/105224033_Way2Buy](https://github.com/zakia04/105224033_Way2Buy)  
**Branch:** `Modul-12`  
**Lokasi dokumen:** `docs/praktikum/modul-12.md`

---

## Pemetaan Entitas Modul → Repo Way2Buy

| Istilah di Modul 12 | Nama Aktual di Repo Way2Buy |
|---|---|
| Entitas `Item` | `Product` (`prisma/schema.prisma`, ID string seperti `P9001`, `P9002`) |
| `lib/skema.ts` | `lib/schema/product.schema.ts` (`skemaProdukDasar`, `skemaProdukBaru`, `skemaProdukUbah`) |
| `lib/otorisasi.ts` | `lib/otorisasi.ts` (`IZIN`, `boleh`, `cakupanItem`) |
| `app/item/aksi.ts` | `app/dasbor/actions.ts` (`buatItem`) |
| DAL `item` | `lib/layanan/item.ts` (`daftarItemMilik`, `buatItemMilik`, `hapusItemMilik`, `cariItem`) |
| Halaman tambah (`/item/baru`) | `/dasbor` (redirect ke `/masuk` bila belum login) |
| Halaman katalog | `/produk` |
| Endpoint item | `/api/v1/products` dan `/api/v1/products/[id]` |
| Endpoint admin pengguna | `/api/v1/pengguna` |
| Config Prisma | `prisma7.config.ts` |

---

## 1. Strategi Pengujian

| Fitur Inti | Unit Test | Integration Test (DAL / DB) | E2E Test (Playwright) | Skenario Negatif | Alasan Pemilihan Lapisan |
|---|---|---|---|---|---|
| **Validasi input produk (`skemaProdukDasar`)** | `lib/schema/product.schema.test.ts` (`it.each` 7 kasus) | — | — | Nama 2 karakter, nama hanya spasi, kategori di luar enum, field tambahan `pemilikId` ditolak (`z.strictObject`) | Logika murni tanpa DB/jaringan; cepat diuji menyeluruh di level unit termasuk batas nilai dan `.trim()` sebelum `.min(3)`. |
| **Otorisasi RBAC (`lib/otorisasi.ts`)** | `tests/otorisasi.test.ts` (`it.each` 12 kombinasi izin×peran + 1 uji cakupan) | — | `e2e/akses.spec.ts` (403 untuk pengguna, 200 untuk admin pada `/api/v1/pengguna`) | Semua baris `false` untuk peran `PENGGUNA` (`item:kelola-semua`, `kriptografi:dekripsi`, `kriptografi:kunci:kelola`, `pengguna:lihat`, `pengguna:ubah-peran`) | Matriks keputusan RBAC paling murah dan lengkap diuji di unit; E2E memastikan kontrol benar-benar terpasang di Route Handler produksi. |
| **Pembuatan item via Server Action (`buatItem`)** | `app/dasbor/actions.test.ts` (mock sesi, DAL, `next/cache`) | `tests/integrasi/dal-item.test.ts` (3 kasus CRUD berpemilik) | `e2e/item.spec.ts` (tambah item lewat form `/dasbor`, cek tampil di `/produk`) | Tanpa sesi ditolak dan DAL tidak dipanggil; form mengirim `pemilikId: "pengguna-lain"` tetap memakai `sesi.user.id` | Unit memverifikasi kontrak pemanggilan & sumber `pemilikId`; integrasi membuktikan filter Prisma nyata; E2E memverifikasi alur UI pengguna penuh. |
| **Isolasi kepemilikan data (anti-IDOR)** | `tests/api/item-idor.test.ts`, `tests/api/product-orders-access.test.ts` | `tests/integrasi/dal-item.test.ts`, `tests/api/product-id.test.ts`, `tests/api/akses-item.test.ts` | `e2e/akses.spec.ts` (`GET /api/v1/products/P9002` oleh `pengguna1` → `404`) | Mengambil/menghapus item orang lain mengembalikan `null` / `{ count: 0 }`; API tidak membocorkan judul item pengguna lain atau email pengguna | Bug IDOR sering berasal dari query Prisma `where` yang kurang `pemilikId`, sehingga wajib diuji langsung ke basis data uji nyata dan lewat HTTP end-to-end. |
| **Proteksi endpoint & halaman terautentikasi** | `tests/auth-session.test.ts`, `tests/admin-page-access.test.ts` | `tests/api/product.test.ts`, `tests/aksi/hapus-item.test.ts` | `e2e/akses.spec.ts` (`GET /dasbor` → redirect `/masuk`; `POST /api/v1/products` tanpa login → `401`) | Akses tanpa sesi dialihkan atau ditolak `401`; akses lintas peran ditolak `403` | Redirect halaman dan cookie sesi Better Auth hanya dapat dibuktikan secara akurat melalui browser dan server Next.js sungguhan (`playwright`). |

---

## 2. Konfigurasi dan Data Uji

- **Dua project Vitest (`vitest.config.mts`)**:
  - `unit`: mencakup `{lib,app,components}/**/*.test.{ts,tsx}` dan `tests/**/*.test.ts` (kecuali `tests/integrasi/**/*.test.ts`), environment `jsdom`, setup `./tests/setup-unit.ts`.
  - `integrasi`: mencakup `tests/integrasi/**/*.test.ts`, environment `node`, `env: loadEnv("test", process.cwd(), "")`, setup `./tests/setup-integrasi.ts`, `unstubGlobals: true`.
  - Coverage `v8`: include `lib/**/*.ts` dan `app/**/aksi.ts`; exclude `lib/prisma.ts` dan `lib/auth.ts`; reporter `text` dan `html`; ambang `lines: 70`, `branches: 60`.
- **Alasan `fileParallelism: false`**: seluruh pengujian integrasi dan pengujian API berbagi satu basis data `produk_uji` serta menjalankan `bersihkanDb()` di `beforeEach`. Menjalankan file secara paralel akan menimbulkan race condition (`deleteMany` menghapus fixture milik file uji lain).
- **Basis data terpisah & penjaga**:
  - Semua pengujian menggunakan `.env.test` (tidak di-commit; contoh tersedia di `.env.test.example`) yang mengarah ke `produk_uji`.
  - `scripts/cek-db-uji.ts` menghentikan proses dengan kode keluar `1` jika `.env.test` tidak ada, `DATABASE_URL` kosong/tidak valid, atau nama basis data tidak memuat `_uji`, tanpa mencetak URL-nya.
  - `tests/setup-integrasi.ts` melakukan `vi.mock("server-only", () => ({}))`, memvalidasi nama basis data memuat `_uji`, dan memanggil `prisma.$disconnect()` pada `afterAll`.
  - `tests/fixture.ts` juga memeriksa ulang `_uji` di dalam `bersihkanDb()` sebelum menjalankan `deleteMany()`.
- **Fixture & seed uji**:
  - `tests/fixture.ts` menyediakan `bersihkanDb()`, `buatAkunUji()`, dan `buatItemUji()` dengan domain `uji.local` dan sandi dari `SANDI_UJI`.
  - `prisma/seed-uji.ts` membuat akun `pengguna1`, `pengguna2`, `admin` menggunakan `betterAuth` (`auth.api.signUpEmail`) lalu mengubah `role` lewat `prisma.user.update`, serta membuat produk `P9001` (milik `pengguna1`) dan `P9002` (milik `pengguna2`, nama `"Rahasia Item Pengguna 2"`). Seed mengimpor `PrismaClient` langsung dari `../generated/prisma/client` agar tidak terbentur `server-only` saat dijalankan via `tsx`.
- **`storageState` Playwright (`e2e/auth.setup.ts`)**: project `setup` login sekali untuk tiap akun (`pengguna1`, `pengguna2`, `admin`) melalui halaman `/masuk`, lalu menyimpan cookie sesi ke `playwright/.auth/<akun>.json` (diabaikan Git). Project `chromium` bergantung pada `setup` sehingga setiap spec dapat langsung memakai sesi yang sesuai tanpa login berulang.
- **`webServer` Playwright (`playwright.config.ts`)**: menjalankan `npm run build && npx next start -p 3100` dengan `timeout: 180_000`, `workers: 1`, `fullyParallel: false`, `forbidOnly: !!process.env.CI`, `retries: process.env.CI ? 2 : 0`, `trace: "on-first-retry"`, serta `reuseExistingServer: !process.env.CI`.

---

## 3. Hasil Vitest

### 3.1 Hasil `npm run test:integrasi` (29 Desember 2026)

```text
> way2buy@0.1.0 test:integrasi
> vitest run --project integrasi

 RUN  v5.1.2 C:/Users/User/Documents/KULIAH/semester 5/Way2Buy/way2buy_105224033

 ✓  integrasi  tests/integrasi/dal-item.test.ts (3 tests) 703ms
   ✓ integrasi DAL item (3)
     ✓ daftar hanya berisi milik pemanggil 631ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Start at  16:59:36
   Duration  1.59s (tests 62%, setup 25%, transform 8%, import 2%, worker 2%, environment 1%)
```

### 3.2 Hasil `npm run test:cakupan` (seluruh project unit + integrasi, 29 Desember 2026)

```text
 Test Files  35 passed (35)
      Tests  186 passed (186)
   Start at  17:00:09
   Duration  89.10s (environment 79%, import 10%, tests 5%, worker 3%, setup 2%, transform 1%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |    78.3 |    62.66 |   89.58 |   78.21 |
 lib               |   65.97 |    46.66 |      75 |   65.97 |
  admin-api.ts     |   41.66 |       28 |   33.33 |   41.66 | 6,27-61
  audit.ts         |     100 |      100 |     100 |     100 |
  crypto.ts        |   88.37 |    84.37 |     100 |   88.37 | 60,74,82,168,189
  dal.ts           |      90 |    83.33 |     100 |      90 | 44
  data.ts          |       0 |        0 |       0 |       0 | 8-12
  otorisasi.ts     |     100 |       75 |     100 |     100 | 27
  ...base-error.ts |       0 |        0 |       0 |       0 | 6-43
  read-json.ts     |      40 |        0 |     100 |      40 | 8-11
 lib/api           |     100 |      100 |     100 |     100 |
  problem.ts       |     100 |      100 |     100 |     100 |
  product-dto.ts   |     100 |      100 |     100 |     100 |
 lib/catalog       |       0 |      100 |       0 |       0 |
  products.ts      |       0 |      100 |       0 |       0 | 12-90
 lib/crypto        |   73.91 |    62.62 |    93.1 |   73.91 |
  hybrid.ts        |      90 |    80.48 |     100 |      90 | ...87,318,328,332
  keyring.ts       |   58.51 |       50 |    87.5 |   58.51 | ...81,302,314,335
 lib/eksternal     |     100 |      100 |     100 |     100 |
  cuaca.ts         |     100 |      100 |     100 |     100 |
 lib/layanan       |   45.45 |       50 |      80 |   45.45 |
  item.ts          |   83.33 |       50 |     100 |   83.33 | 27
  produk.ts        |       0 |      100 |       0 |       0 | 6-16
 lib/schema        |   93.33 |       80 |     100 |   93.33 |
  order.schema.ts  |   85.71 |       80 |     100 |   85.71 | 43
  ...uct.schema.ts |     100 |      100 |     100 |     100 |
 lib/security      |   88.27 |    71.42 |   93.54 |   88.12 |
  ...p-envelope.ts |    72.5 |     40.9 |   85.71 |    72.5 | 18-32,37,61,80,97
  ...tion-rules.ts |   92.18 |    76.92 |     100 |   92.18 | 49-54
  ...simulation.ts |     100 |      100 |     100 |     100 |
  logger.ts        |   91.42 |    88.88 |    87.5 |   91.42 | 60,94,98
  types.ts         |       0 |        0 |       0 |       0 |
-------------------|---------|----------|---------|---------|-------------------
```

Ringkasan ambang cakupan:
- **Lines:** `78.21%` (ambang minimum `70%` — **lulus**)
- **Branches:** `62.66%` (ambang minimum `60%` — **lulus**)
- **Statements:** `78.3%`
- **Functions:** `89.58%`

### 3.3 Bukti Uji Merah 1 (Unit — sumber `pemilikId` dari form)

Sumber asli tersimpan di [`docs/bukti/uji-merah-unit.txt`](../bukti/uji-merah-unit.txt) (setelah diuji, kode `app/dasbor/actions.ts` telah dikembalikan dan lulus hijau):

```text
 FAIL  |unit| app/dasbor/actions.test.ts > aksi buatItem > mengambil pemilik dari sesi walaupun formulir mengirim pemilikId lain
AssertionError: expected "vi.fn()" to be called with arguments: [ { id: 'sesi-pengguna', …(1) }, …(1) ]

Received:
  1st vi.fn() call:
@@ -1,8 +1,8 @@
  [
    {
-     "id": "sesi-pengguna",
+     "id": "pengguna-lain",
      "peran": "PENGGUNA",
    },

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 8 passed (9)
```

### 3.4 Bukti Uji Merah 2 (Integrasi — filter `pemilikId` dihapus)

Sumber asli tersimpan di [`docs/bukti/uji-merah-integrasi.txt`](../bukti/uji-merah-integrasi.txt) (setelah diuji, filter `cakupanItem(p)` pada `lib/layanan/item.ts` telah dikembalikan dan lulus hijau):

```text
 FAIL  |integrasi| tests/integrasi/dal-item.test.ts > integrasi DAL item > daftar hanya berisi milik pemanggil
AssertionError: expected [ 'P9002', 'P9001' ] to deeply equal [ 'P9001' ]

- Expected
+ Received

  [
+   "P9002",
    "P9001",
  ]

 Test Files  1 failed (1)
      Tests  1 failed | 2 passed (3)
```

### 3.5 Pemeriksaan Statis (`eslint` dan `tsc --noEmit`)

- `npm run lint`: **lulus** (exit code `0`).
- `tsc --noEmit`: **lulus** (exit code `0`).

---

## 4. Hasil Playwright

### 4.1 Hasil `npm run db:uji` (dijalankan pengguna, 29 Desember 2026)

```text
> way2buy@0.1.0 db:uji
> dotenv -e .env.test -- tsx scripts/cek-db-uji.ts && dotenv -e .env.test -- prisma migrate reset --force && dotenv -e .env.test -- tsx prisma/seed-uji.ts

Prisma schema loaded from prisma\schema.prisma.
Datasource "db": PostgreSQL database "produk_uji", schema "public" at "localhost:5432"

Applying migration `20261030100000_init`
Applying migration `20261214074730_auth_dan_pemilik`
Applying migration `20261225094505_add_product_tersedia`
Applying migration `20261225213000_add_crypto_key_registry`

Database reset successful
```

### 4.2 Hasil `npx playwright test` (29 Desember 2026)

Setelah memperbaiki konfigurasi route dinamis Next.js 16 (menghapus `export const dynamic = "force-dynamic"` yang tidak kompatibel dengan `cacheComponents: true` dan menggunakan `export const instant = false` pada `app/admin/kriptografi/page.tsx` dan `app/admin/produk/page.tsx`):

```text
Running 11 tests using 1 worker

  ok  1 [setup] › e2e\auth.setup.ts:13:3 › login pengguna1 (3.3s)
  ok  2 [setup] › e2e\auth.setup.ts:13:3 › login pengguna2 (650ms)
  ok  3 [setup] › e2e\auth.setup.ts:13:3 › login admin (625ms)
  ok  4 [chromium] › e2e\akses.spec.ts:3:1 › GET /dasbor tanpa login dialihkan ke /masuk (367ms)
  ok  5 [chromium] › e2e\akses.spec.ts:11:3 › POST item tanpa login › POST /api/v1/products mengembalikan 401 (214ms)
  ok  6 [chromium] › e2e\akses.spec.ts:31:3 › akses pengguna1 › daftar pengguna 403 dan tidak memuat email (142ms)
  ok  7 [chromium] › e2e\akses.spec.ts:37:3 › akses pengguna1 › detail item pengguna2 404 dan tidak memuat judul rahasia (50ms)
  ok  8 [chromium] › e2e\akses.spec.ts:47:3 › akses admin › daftar pengguna 200 (22ms)
  ok  9 [chromium] › e2e\example.spec.ts:3:1 › has title (8.4s)
  ok 10 [chromium] › e2e\example.spec.ts:10:1 › get started link (1.1s)
  ok 11 [chromium] › e2e\item.spec.ts:5:1 › pengguna1 menambah item lalu melihatnya di katalog (1.8s)

  11 passed (47.2s)
```

> Catatan verifikasi akhir: setelah `app/admin/produk/page.tsx` dan `app/admin/kriptografi/page.tsx` diubah dari wrapper `<Suspense>` ke `export const instant = false` (agar tetap kompatibel dengan `tests/admin-page-access.test.ts`), `npm run build` lulus 25/25 halaman (keduanya berstatus `ƒ` dynamic), `tests/admin-page-access.test.ts` lulus **3/3**, `npm run lint` lulus dengan **0 error**, dan `npx tsc --noEmit` lulus dengan **0 error**. Jalankan ulang `npm run db:uji && npx playwright test` atau `$env:CI=1; npm run uji:semua` bila ingin mengeksekusi pipeline penuh dari awal.

### Tabel Skenario E2E (`e2e/item.spec.ts` dan `e2e/akses.spec.ts`)

| Skenario | Akun | Harapan | Aktual |
|---|---|---|---|
| Setup login `pengguna1`, `pengguna2`, `admin` | masing-masing | `storageState` tersimpan di `playwright/.auth/<akun>.json` | **Lulus** (`3.3s`, `650ms`, `625ms`) |
| Tambah item `P9911` lewat `/dasbor`, cek di `/produk` | `pengguna1` | Pesan `"Item berhasil dibuat."` dan `"Kopi E2E Pengguna1"` tampil | **Lulus** (`1.8s`) |
| `GET /dasbor` | tanpa login | Dialihkan ke `/masuk` | **Lulus** (`367ms`) |
| `POST /api/v1/products` | tanpa login | HTTP `401` | **Lulus** (`214ms`) |
| `GET /api/v1/pengguna` | `pengguna1` | HTTP `403` dan respons tidak memuat `@` | **Lulus** (`142ms`) |
| `GET /api/v1/products/P9002` | `pengguna1` | HTTP `404` dan tidak memuat `"Rahasia Item Pengguna 2"` | **Lulus** (`50ms`) |
| `GET /api/v1/pengguna` | `admin` | HTTP `200` (kontrol positif) | **Lulus** (`22ms`) |

### Tempat Tangkapan Layar (tambahkan sendiri)

- `![Hasil Playwright list reporter](../praktikum/evidence/modul-12-playwright.png)` *(belum ditambahkan)*
- `![Laporan HTML Playwright](../praktikum/evidence/modul-12-playwright-report.png)` *(belum ditambahkan)*
- `![Tampilan trace / alur E2E item](../praktikum/evidence/modul-12-trace.png)` *(belum ditambahkan)*

---

## 5. Cakupan Kode dan Audit Dependensi

### 5.1 Analisis Baris yang Belum Tercakup

- **`lib/admin-api.ts` (41.66% lines)**, **`lib/data.ts` (0%)**, **`lib/catalog/products.ts` (0%)**, **`lib/layanan/produk.ts` (0%)**, dan **`lib/database-error.ts` (0%)**: modul-modul jalur katalog SSR/legacy API yang belum menjadi fokus uji Modul 12 (jalur inti keamanan & v1 sudah diuji).
- **`lib/read-json.ts` (40% lines)**: cabang penanganan body JSON rusak pada helper legacy belum memiliki unit test langsung (validasi JSON v1 memakai `lib/api/problem.ts` yang sudah **100%**).
- **`lib/crypto/keyring.ts` (58.51% lines)** dan **`lib/security/backup-envelope.ts` (72.5% lines)**: sebagian cabang galat sistem berkas/validasi kunci negatif belum diuji penuh.
- **`lib/otorisasi.ts` (100% lines, 75% branches)**: cabang fallback pada baris `27` (`?.includes(p.peran) ?? false`) tidak tercapai karena semua izin terdaftar valid pada input bertipe `Izin`.
- **`lib/dal.ts` (90% lines)**, **`lib/layanan/item.ts` (83.33% lines)**, **`lib/schema/order.schema.ts` (85.71% lines)**: masing-masing hanya menyisakan 1 cabang galat/penolakan yang tidak umum terjadi (baris `44`, `27`, dan `43`).
- **`lib/schema/product.schema.ts`**, **`lib/api/problem.ts`**, **`lib/api/product-dto.ts`**, **`lib/audit.ts`**, **`lib/eksternal/cuaca.ts`**, **`lib/security/incident-simulation.ts`**: seluruhnya sudah **100%**.

### 5.2 Audit Dependensi (`npm audit --omit=dev --audit-level=high`)

- **Tanggal dijalankan ulang:** 29 Desember 2026
- **Kode keluar:** `1`
- **Berkas bukti:** [`docs/bukti/audit-modul-12.txt`](../bukti/audit-modul-12.txt)
- **Ringkasan temuan:** **4 kerentanan tingkat `high`**, **0 `critical`** (temuan `cross-spawn` pada snapshot audit lama tidak lagi muncul pada `audit --omit=dev`).
  - `effect <=3.22.0` (`high`, GHSA-7589-6fvf-x4pw) — transitif melalui `@prisma/config` → `prisma`.
  - `mysql2 <=3.24.6` (`high`, GHSA-f763-mv98-7rv9) — transitif melalui `prisma`.
- **Tindak lanjut:** `npm audit fix --force` **tidak dijalankan** karena menuntut kenaikan mayor ke `prisma@8.0.1` (breaking change). Mitigasi lengkap didokumentasikan pada bagian 8 [`docs/keamanan.md`](../keamanan.md) (aplikasi memakai PostgreSQL via `@prisma/adapter-pg`, bukan `mysql2`, dan tidak memanggil `Schema.TemplateLiteral` dari input pengguna).

### 5.3 Konfigurasi Dependabot (`.github/dependabot.yml`)

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
```

> Catatan struktur repo: root Git berada di `Way2Buy/` sementara aplikasi Next.js berada di `Way2Buy/way2buy_105224033/`. File `.github/dependabot.yml` diletakkan di `way2buy_105224033/.github/dependabot.yml` mengikuti lokasi `workflows/playwright.yml`. Jika GitHub membaca konfigurasi dari root repositori, pindahkan ke `Way2Buy/.github/dependabot.yml` dengan `directory: "/way2buy_105224033"`.

---

## 6. Kendala dan Penyelesaian

1. **Konflik `git stash pop` saat memindahkan perubahan dari `praktikum/modul-12` ke `Modul-12`**: branch `Modul-12` awalnya tertinggal di commit `b9387ec` (Modul 11), sedangkan `main` dan `praktikum/modul-12` berada di `b08fcd9`. Diselesaikan dengan `git reset --hard HEAD`, `git clean -fd`, `git merge --ff-only main` (tanpa kehilangan commit unik), lalu `git stash pop "stash@{0}"` hingga bersih tanpa konflik.
2. **Uji berbasis DB berada di dalam cakupan project `unit`**: `vitest.config.mts` menyertakan `"tests/**/*.test.ts"` ke project `unit`, sehingga 4 file pengujian API/aksi berbasis Prisma ikut berjalan di `unit` dan tetap membutuhkan koneksi `produk_uji`.
3. **Koneksi PostgreSQL lokal dan npm registry diblokir di sandbox standar**: `test:integrasi`, `test:cakupan`, dan `npm audit` sempat gagal di sandbox standar (`ENOTFOUND registry.npmjs.org` dan galat koneksi Prisma) dan berhasil lulus saat dijalankan dengan izin akses di luar sandbox.
4. **Prisma menolak `prisma migrate reset --force` dari agen AI**: `npm run db:uji` dihentikan oleh pengaman bawaan Prisma karena mendeteksi dijalankan oleh `Antigravity`. Sesuai aturan praktikum, perintah tidak diakali dan dijalankan manual oleh pengguna (hasil: sukses pada `produk_uji`).
5. **Build Next.js 16 gagal akibat `export const dynamic = "force-dynamic"`**: konfigurasi `cacheComponents: true` di `next.config.ts` menolak segment config `dynamic`. Menghapusnya saja membuat `/admin/kriptografi` gagal prerender, sementara membungkus `<Suspense>` membuat unit test `tests/admin-page-access.test.ts` gagal karena memanggil `ProductAdminPage()` sebagai fungsi `async`. Solusi final: hapus `dynamic` dari `app/api/v1/pengguna/route.ts` dan gunakan `export const instant = false;` pada `app/admin/kriptografi/page.tsx` serta `app/admin/produk/page.tsx`. Keduanya berhasil di-build sebagai route dinamis (`ƒ`), `tests/admin-page-access.test.ts` lulus 3/3, dan seluruh 11 tes Playwright lulus.
6. **Peringatan build & Vitest non-blocking**: `vite-tsconfig-paths` menyarankan penggunaan `resolve.tsconfigPaths: true`; `lib/crypto/keyring.ts` memunculkan peringatan dynamic `path.resolve` pada Turbopack; `next start` memperingatkan penggunaan `output: standalone`; dan `eslint` memberi 2 peringatan directive tidak terpakai pada folder hasil generate `coverage/`. Tidak ada yang menggagalkan build maupun uji.

---

## 7. Catatan Pemanfaatan AI

- **Alat yang digunakan:** Antigravity (asisten pengkodean AI di IDE).
- **Perintah/tugas utama yang dijalankan AI:**
  - Mendiagnosis konflik Git antara branch `praktikum/modul-12` dan `Modul-12` serta mengarahkan pemindahan perubahan yang aman.
  - Memeriksa kesesuaian berkas uji, konfigurasi Vitest/Playwright, penjaga `scripts/cek-db-uji.ts`, `prisma/seed-uji.ts`, dan bukti uji merah.
  