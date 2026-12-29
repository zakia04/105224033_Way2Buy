# Evaluasi Keamanan Way2Buy

Audit implementasi dan tes mock: 25 Desember 2026. Branch audit: `main`.
Dokumen ini membedakan kontrol yang terlihat pada source/test dari kontrol
deployment yang belum diverifikasi. Kategori mengikuti [OWASP Top 10:2025](https://top10.owasp.org/2025/).

## 1. Gambaran dan batasan audit

Way2Buy adalah aplikasi Next.js 16 dengan Route Handler, Server Actions,
Better Auth, Prisma 7/PostgreSQL, dan integrasi cuaca Open-Meteo. API v1 yang
dipertahankan didokumentasikan di [`api/openapi.yaml`](./api/openapi.yaml).
API legacy masih ada untuk kompatibilitas dan tidak seluruhnya memakai
Problem Details.

Audit ini meninjau source server-side, permission, ownership, respons data,
tes mock, dan konfigurasi Better Auth yang tersedia lokal. Tes tidak
menggunakan database nyata, kredensial deployment, browser produksi, atau
layanan internet. Pengecekan bukan penetration test atau audit konfigurasi
hosting.

## 2. Arsitektur autentikasi dan session

- [`lib/auth.ts`](../lib/auth.ts) mengonfigurasi Better Auth dengan Prisma
  adapter, email/password, role tambahan `PENGGUNA | ADMIN`, serta
  `input: false` agar pendaftaran client tidak dapat menetapkan role.
- Handler Better Auth berada pada `/api/auth/[...all]`.
- [`lib/dal.ts`](../lib/dal.ts) meminta header request ke
  `auth.api.getSession()` di server. Sesi yang tidak ditemukan/valid menjadi
  `null`; `sesiWajib()` mengarahkan ke `/masuk`. Role yang tidak dikenal
  diturunkan ke `PENGGUNA`, bukan dinaikkan haknya.
- Konfigurasi Better Auth proyek memakai default cookie library terpasang:
  prefix lokal `better-auth`, `httpOnly`, `SameSite=Lax`, dan atribut `Secure`
  serta prefix `__Secure-` ketika protokol/config deployment mengaktifkannya.
  Proxy memakai `getSessionCookie()` hanya untuk pemeriksaan optimistik; itu
  bukan validasi session atau role.
- `/dasbor` memanggil DAL. `/admin/produk` kini juga memanggil `sesiWajib()`
  dan mewajibkan permission admin di Server Component.
- Untuk jalur legacy CRUD, `/api/products`, `/api/admin/orders`, dan Server
  Actions produk memverifikasi `ADMIN_API_TOKEN` dengan perbandingan waktu
  konstan. Ini mekanisme terpisah dari role/session Better Auth.

Cookie flags tersebut berasal dari konfigurasi default versi Better Auth
terpasang; audit ini tidak menangkap header `Set-Cookie` dari deployment
HTTPS. Verifikasi langsung di reverse proxy/hosting masih diperlukan.

## 3. Role, permission, dan matriks akses

Matriks ini merangkum jalur utama dan mencatat bahwa sebagian legacy
menggunakan Bearer token, bukan role Better Auth.

| Fitur | Tamu | PENGGUNA | ADMIN |
|---|---|---|---|
| Membaca katalog/detail dan mencari item | Ya | Ya | Ya |
| Membuat produk pada API v1 (`item:buat`) | Tidak | Ya | Ya |
| Mengubah/menghapus produk atau item v1 milik sendiri | Tidak | Ya | Ya |
| Mengelola produk/item lintas pemilik (`item:kelola-semua`) | Tidak | Tidak | Ya |
| Membaca ringkasan pesanan produk sendiri | Tidak | Jika pemilik produk | Ya |
| Membaca daftar pengguna (`pengguna:lihat`) | Tidak | Tidak | Ya |
| Mendekripsi alamat (`kriptografi:dekripsi`) | Tidak | Tidak | Ya |
| Mengakses halaman `/admin/produk` | Tidak | Tidak | Ya; mutasi legacy tetap memerlukan token admin |
| `/api/admin/orders` dan mutasi legacy `/api/products` | Tidak | Hanya jika memiliki token admin legacy | Hanya jika memiliki token admin legacy |
| Mengirim permintaan titip publik | Ya | Ya | Ya |

Permission didefinisikan secara deny-by-default di
[`lib/otorisasi.ts`](../lib/otorisasi.ts). Pendaftaran menetapkan role bawaan
`PENGGUNA`; promosi ADMIN hanya untuk operator. `pengguna:ubah-peran` tercatat
sebagai izin ADMIN tetapi belum dipakai endpoint atau Server Action publik.

## 4. Ownership dan perlindungan data

- Produk yang dibuat melalui jalur v1 memperoleh `pemilikId` dari sesi server,
  bukan dari request body.
- Filter pemilik diterapkan pada operasi mutasi dan layanan item. Pengguna
  biasa yang tidak memiliki objek menerima `404` untuk mengurangi enumerasi;
  pembacaan daftar pengguna tanpa role yang sesuai menerima `403`.
- `GET /api/v1/products/{id}/orders` memeriksa pemilik produk terlebih dahulu,
  menolak pemilik null untuk PENGGUNA, dan hanya mengirim `id`,
  `productName`, `quantity`, `status`, serta `createdAt`.
- `GET /api/products` legacy kini memilih serta memetakan field katalog yang
  diperlukan saja. Halaman beranda, katalog, detail, dan formulir juga
  memakai proyeksi `productPublicSelect`; `pemilikId`, `tersedia`, dan
  timestamp internal tidak diteruskan ke komponen client.
- Pesanan menyimpan alamat sebagai AES-256-GCM ciphertext/IV/authentication
  tag. Endpoint demo `/api/crypto` dapat mengenkripsi dan menyimulasikan
  tampering secara publik, tetapi dekripsi memerlukan sesi ADMIN dan izin
  `kriptografi:dekripsi`. Error internal tidak dikirim ke client.
- `GET /api/admin/orders` mengembalikan data kontak yang dibutuhkan operator
  setelah validasi Bearer token; field alamat terenkripsi tidak dipilih.

## 5. Evaluasi OWASP Top 10:2025

| Kategori resmi | Risiko Way2Buy, komponen, dan skenario | Mitigasi yang ada/bukti tes | Mitigasi tambahan dan residual risk |
|---|---|---|---|
| **A01:2025 Broken Access Control** | Manipulasi ID produk/item, membuka pesanan produk lain, atau PENGGUNA membuka halaman admin. Berdampak pada Route Handler v1, layanan item, dan `/admin/produk`. | Sesi server, permission, filter `pemilikId`, DTO terbatas; halaman admin kini memeriksa role server-side. Tes IDOR, pemilik null, role pengguna, dan admin tersedia di `tests/api/v1-route-errors.test.ts`, `tests/api/item-idor.test.ts`, `tests/api/product-orders-access.test.ts`, dan `tests/admin-page-access.test.ts`. | Jalur legacy memakai token admin alih-alih permission Better Auth. **Sedang**: kontrol utama diuji mock, belum diuji deployment dan konfigurasi token live. |
| **A02:2025 Security Misconfiguration** | Proxy cookie-check dapat disalahartikan sebagai autentikasi; HTTPS/cookie, secret, atau konfigurasi admin salah pada deployment. | Proxy hanya optimistik; DAL/page/handler memverifikasi sesi. Dev server dan Compose host port dibatasi ke loopback. Container Compose read-only, tanpa capabilities, keyring read-only; `.env.example` tidak berisi secret. | Tidak ada konfigurasi reverse proxy/TLS/security headers dan cookie `Set-Cookie` deployment belum diuji. **Sedang**: kontrol lokal tersedia, deployment belum diverifikasi. |
| **A03:2025 Software Supply Chain Failures** | Dependency atau build artifact rentan dapat memengaruhi autentikasi, API, dan kriptografi. | `package-lock.json` tersedia dan README memakai `npm ci`; versi dependency tercantum di `package.json`. | `npm audit`, SCA, SBOM, provenance, dan kebijakan update tidak dijalankan/dibuktikan dalam audit ini. Tidak ada CVE yang diklaim ditemukan. **Sedang**: kondisi supply-chain belum dinilai, bukan bukti eksploitasi. |
| **A04:2025 Cryptographic Failures** | Kebocoran kunci atau akses dekripsi anonim dapat membatalkan kerahasiaan alamat. Komponen terkait `lib/crypto.ts`, `app/api/orders/route.ts`, `/api/crypto`. | AES-256-GCM, IV acak, Zod/validasi Base64, penyimpanan alamat terenkripsi; akses dekripsi kini butuh ADMIN. Tes library dan `tests/api/crypto-route.test.ts` mencakup akses dan error. | Rotasi/versioning kunci, KMS, dan prosedur backup/pemulihan belum ada. **Sedang**: jalur dekripsi diperketat, tetapi pengelolaan kunci produksi belum dibuktikan. |
| **A05:2025 Injection** | Input pencarian atau body berbahaya dapat mencoba memanipulasi query/operasi. | Zod memvalidasi input dan Prisma memakai query terparameterisasi; tes item memakai teks mirip SQL sebagai data pencarian dan memeriksa validasi. Tidak ditemukan raw SQL pada handler yang ditinjau. | Tambahkan fuzz/property tests untuk semua schema bila API berkembang. **Rendah**: query utama terstruktur dan tes mock terkait lulus; cakupan fuzz terbatas. |
| **A06:2025 Insecure Design** | Pemesanan anonim dapat disalahgunakan; proses admin legacy bergantung secret statis, dan tidak ada pengaitan order ke akun pengguna. | Validasi order di server dan enkripsi alamat; operasi katalog/admin dibatasi permission atau token. | Rate limiting, idempotency, anti-abuse, dan relasi order ke identitas akun belum dibuktikan. **Sedang**: alur publik adalah desain saat ini, dengan mitigasi abuse terbatas. |
| **A07:2025 Authentication Failures** | Credential stuffing, password lemah, sesi dicuri/kedaluwarsa. Komponen Better Auth, Server Actions auth, cookie, dan DAL. | Better Auth memverifikasi sesi server; password min 8/max 128; error login netral; role input tidak diteruskan oleh Server Action. Tes mock mencakup null session, fallback role, redirect, dan penolakan role injection. | Tidak ada konfigurasi MFA atau verifikasi email yang terlihat; rate-limit/auth monitoring deployment belum diverifikasi. **Sedang**: fondasi session baik, pertahanan terhadap serangan kredensial belum lengkap. |
| **A08:2025 Software or Data Integrity Failures** | Client mencoba menetapkan role atau pemilik melalui form/request; token admin dicuri/diputar ulang. | Better Auth `input: false`, Zod allowlist, pemilik dari sesi; tes `auth-actions`, Server Action dashboard, dan token admin memakai data sintetis. | Token admin legacy tidak memiliki rotasi/expiry terkelola dalam aplikasi. **Rendah–sedang**: role/pemilik dijaga server-side, sementara lifecycle token masih tanggung jawab operator. |
| **A09:2025 Security Logging and Alerting Failures** | Akses ditolak, brute force, privilege abuse, atau pola IDOR tidak terdeteksi. | Logger JSON menyanitasi field string dan pseudonim login; login, akses ditolak, kepemilikan, dan lifecycle key dicatat. Tiga rule mendeteksi ambang brute force, akses admin berulang, dan ownership-denial; tes mock dan simulasi sintetis memverifikasi rule. Compose membatasi ukuran log lokal. | Belum ada penyimpanan/alert sink terpusat, retensi aplikasi tahan restart, atau enforcement otomatis. HMAC dan state per proses tidak menggabungkan worker. **Sedang**: deteksi lokal teruji, operasi produksi belum diverifikasi. |
| **A10:2025 Mishandling of Exceptional Conditions** | Kegagalan DB/crypto dapat mengirim detail internal atau format error tidak konsisten. | API v1 memakai Problem Details dan pesan generik; crypto mengembalikan pesan aman. Tes route v1 dan crypto memastikan detail mock tidak bocor. | Route legacy masih menggunakan format error JSON berbeda dan sebagian menyebut kode Prisma. **Sedang**: kontrak utama v1 aman, konsistensi legacy belum selesai. |

## 6. Hasil pengujian keamanan

Pada verifikasi API/otorisasi sebelumnya, 18 file tes aman lulus (101 tes).
Rincian expected, actual, dan nama file tersedia di
[`testing/laporan-keamanan-akses.md`](./testing/laporan-keamanan-akses.md).
Semua pengujian keamanan di sini bermock; tidak ada tes yang membuktikan
koneksi database atau sesi Better Auth aktif pada deployment.

Pemeriksaan keamanan lanjutan menjalankan 9 file dan 57 tes bermock untuk
logger, tiga rule deteksi, simulasi, backup envelope, serta endpoint terkait.
Docker recovery dilaporkan NOT_RUN karena daemon tidak tersedia. Hasil
simulasi aktual dicatat di
[`security/incident-simulation.md`](./security/incident-simulation.md).
Pencatatan JSON ke stdout dan alert ke stderr bukan layanan SIEM/central
logging.

## 7. Risiko tersisa dan tindak lanjut

1. Verifikasi cookie Secure, TLS, secret management, dan konfigurasi proxy di
   lingkungan deployment.
2. Terapkan rate limiting dan pemantauan percobaan autentikasi serta
   pengiriman order publik.
3. Evaluasi MFA/verifikasi email untuk akun ADMIN dan prosedur rotasi
   `ADMIN_API_TOKEN` serta kunci enkripsi.
4. Tetapkan siklus dependency review (SCA/`npm audit`) dan penyimpanan log
   terpusat dengan alert.
5. Tentukan rencana penghentian atau standardisasi API legacy; jangan
   menganggapnya sama dengan kontrak Problem Details v1.
6. Jalankan tes integrasi PostgreSQL pada database tes yang benar-benar
   terisolasi dan uji `Set-Cookie` di HTTPS sebelum rilis.

Karena beberapa kontrol deployment dan operasi belum terverifikasi, dokumen ini
tidak menyatakan sistem bebas kerentanan dan tidak menjadi persetujuan rilis.

## 8. Tindak lanjut audit dependensi Modul 12 (`npm audit`)

Pemeriksaan `npm audit --omit=dev --audit-level=high` dijalankan pada Modul 12
(keluaran lengkap disimpan di [`bukti/audit-modul-12.txt`](./bukti/audit-modul-12.txt),
kode keluar `1`) dan melaporkan **4 kerentanan tingkat `high`** (tidak ada `critical`):

| Paket | Tingkat | Advisory | Asal dependensi | Status / mitigasi |
|---|---|---|---|---|
| `effect` (`<=3.22.0`) | `high` | GHSA-7589-6fvf-x4pw (ReDoS pada `Schema.TemplateLiteral`) | Transitif melalui `@prisma/config` → `prisma` | Perbaikan otomatis memerlukan `npm audit fix --force` ke `prisma@8.0.1` (kenaikan versi mayor/breaking). Aplikasi tidak memakai `Schema.TemplateLiteral` secara langsung; `prisma` CLI tidak diekspos ke input pengguna. |
| `mysql2` (`<=3.24.6`) | `high` | GHSA-f763-mv98-7rv9 (SQL injection pada mode `NO_BACKSLASH_ESCAPES`) | Transitif melalui `prisma` | Perbaikan otomatis memerlukan `prisma@8.0.1` (breaking). Way2Buy menggunakan PostgreSQL (`@prisma/adapter-pg`), bukan MySQL, sehingga jalur kode `mysql2` tidak digunakan di runtime aplikasi. |

`npm audit fix --force` sengaja **tidak dijalankan** agar tidak menaikkan versi
mayor Prisma tanpa pengujian migrasi penuh. Pemantauan pembaruan dependensi
dilakukan secara berkala melalui konfigurasi `.github/dependabot.yml` (mingguan,
maksimal 5 pull request).
