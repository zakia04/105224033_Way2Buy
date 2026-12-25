# Laporan Final Verifikasi Milestone 3 — Way2Buy

Tanggal: 25 Desember 2026  
Branch: `main`  
HEAD saat pemeriksaan: `db66dd2`  
Keputusan: **BELUM SIAP TAG v0.3**

## 1. Ringkasan status

**Status keseluruhan: PARTIAL.** Pemeriksaan source, kontrak API, dokumentasi
OWASP, tes mock/unit, lint, TypeScript, dan kebersihan diff berhasil. Namun
Redocly lint tidak tersedia, integrasi live dan deployment belum diverifikasi,
dan bukti screenshot untuk alur Milestone 3 belum lengkap. Tidak ada tag yang
dibuat.

Pemeriksaan tidak membaca `.env`, tidak menjalankan migrasi, tidak mengakses
database development, dan tidak menjalankan suite yang menyentuh database.

## 2. Hasil evaluasi Part A — REST API dan OpenAPI

**Status: PARTIAL**

Dokumentasi mencakup 11 operasi API v1 berikut:

| Method dan path | Hasil perbandingan source |
|---|---|
| `GET /api/v1/products` | Paginasi `halaman`/`batas`, filter `category`, 200 DTO halaman, 400 validasi, 500 internal. |
| `POST /api/v1/products` | Body `ProdukBaru`; sesi dan izin `item:buat`; 201 DTO dan `Location`; error 400/401/403/409/422/500. |
| `GET /api/v1/products/{id}` | DTO produk; 200, 400 ID, 404 tidak ditemukan, 500. |
| `PATCH /api/v1/products/{id}` | Body parsial `ProdukUbah`; owner/Admin; 200 DTO; 400/401/404/409/422/500. |
| `DELETE /api/v1/products/{id}` | Owner/Admin; 204 tanpa body; 400/401/404/409/500. |
| `GET /api/v1/products/{id}/orders` | Owner atau ADMIN; 200 hanya lima field pesanan; 400/401/403/404/500. |
| `GET /api/v1/items` | Query `q`, maksimum 50 karakter; 200 array DTO, 400 dan 500. |
| `PATCH /api/v1/items/{id}` | Body `ItemUbah`; owner/Admin; 200 DTO item; 400/401/404/409/422/500. |
| `DELETE /api/v1/items/{id}` | Owner/Admin; 204 tanpa body; 400/401/404/409/500. |
| `GET /api/v1/pengguna` | ADMIN `pengguna:lihat`; DTO terbatas; 200/401/403/500. |
| `GET /api/v1/cuaca` | Publik; 200 JSON dan `Cache-Control: no-store`, atau 503 Problem Details. |

Status tersebut dicocokkan dengan handler yang sebenarnya. Error API v1
menggunakan `application/problem+json`; respons sukses memakai JSON kecuali
respons 204 yang tidak memiliki body. Schema produk, item, pengguna, cuaca,
dan pesanan sesuai proyeksi DTO pada source. Security diterapkan per operasi:
operasi publik memiliki `security: []`, operasi terlindungi menerima cookie
sesi Better Auth lokal atau nama ber-prefix `__Secure-` yang dapat aktif pada
HTTPS/produksi.

Validasi lokal alternatif berhasil: `js-yaml` memuat YAML OpenAPI 3.1,
terhitung 11 operasi, tidak ditemukan referensi lokal yang putus, dan objek
OpenAPI tertanam dalam `docs/api/index.html` identik dengan YAML. **Redocly
formal lint berstatus NOT VERIFIED** karena CLI tidak terpasang. Tidak ada
dependency baru yang dipasang. Parsing dan pemeriksaan referensi bukan
pengganti validator semantik penuh.

Open-Meteo terhubung dengan halaman katalog melalui kartu cuaca. Helper
memiliki timeout 3 detik, validasi respons Zod, penanganan kegagalan, dan
fallback UI yang menyatakan katalog tetap dapat digunakan. Pengujian memakai
mock untuk sukses, kegagalan, timeout/jaringan, respons tidak valid, dan URL
konfigurasi kosong; layanan live tidak dihubungi.

## 3. Hasil evaluasi Part B — autentikasi, otorisasi, dan keamanan

**Status: PARTIAL**

- `ambilSesi()` meminta header server dan memanggil
  `auth.api.getSession()`. Sesi invalid menjadi `null`; role tidak dikenal
  diturunkan ke `PENGGUNA`. Tes mock memverifikasi kontrak pemanggilan dan
  pemetaan role, bukan validasi cookie Better Auth live.
- `item:buat` tersedia untuk PENGGUNA dan ADMIN; pengelolaan lintas pemilik,
  `pengguna:lihat`, dan `kriptografi:dekripsi` hanya ADMIN.
- Mutasi produk/item mengikat owner ke sesi, dan tes mock mencakup akses lintas
  pemilik serta produk tanpa pemilik. Ringkasan pesanan memeriksa kepemilikan
  sebelum query pesanan.
- `/admin/produk` memeriksa sesi dan permission ADMIN server-side. Jalur
  administrasi legacy tetap memakai `ADMIN_API_TOKEN`, terpisah dari role
  Better Auth; token tidak ditampilkan atau dibaca selama audit.
- Enkripsi alamat memakai AES-256-GCM. Endpoint dekripsi memerlukan sesi ADMIN;
  error internal tidak dipantulkan. Tes route dan unit crypto menggunakan
  mock/kunci sintetis.
- DTO halaman/API publik membatasi field produk; pesanan dan pengguna juga
  memakai proyeksi field terpilih. API legacy masih memiliki format error
  berbeda dari Problem Details v1.
- Kode logout `auth.api.signOut()` diperiksa. Tidak ada screenshot logout dan
  tidak ada tes khusus logout di suite final.

Cookie `httpOnly`, `SameSite`, `Secure`, dan kemungkinan prefix secure
ditinjau berdasarkan konfigurasi Better Auth/default library yang terpasang.
Header `Set-Cookie` pada HTTPS, TLS/reverse proxy, dan sesi di deployment
**belum diverifikasi**. Proxy cookie-check bersifat optimistik; otorisasi yang
penting ada di DAL, page, action, atau Route Handler server-side.

## 4. Hasil audit OWASP Top 10:2025

**Status: PASS untuk kelengkapan dan penamaan dokumentasi; bukan pernyataan
bahwa aplikasi bebas kerentanan.**

`docs/keamanan.md` memiliki seluruh sepuluh kode dan nama resmi. Nama
diverifikasi terhadap [daftar resmi OWASP Top 10:2025](https://top10.owasp.org/2025/).
Setiap kategori mencatat risiko Way2Buy, komponen terkait, kontrol yang benar
benar terlihat/diterapkan, bukti tes bila tersedia, serta residual risk.
Dokumen membedakan mitigasi yang sudah ada dari rekomendasi yang belum
diterapkan.

Residual utama yang dicatat: konfigurasi deployment/cookie belum diuji,
rate limiting dan deteksi abuse belum dibuktikan, rotasi kunci/token belum
tersedia sebagai alur, evaluasi supply-chain (`npm audit`/SCA) tidak dijalankan,
dan API legacy belum sepenuhnya memakai Problem Details.

## 5. Hasil regression audit

**Status: PARTIAL**

| Fitur | Status dan bukti |
|---|---|
| Beranda, katalog, detail produk | Source menggunakan `productPublicSelect`; TypeScript dan lint lulus. Tes mock memeriksa DTO, tidak ada browser E2E. |
| Formulir titip | Form memakai daftar produk publik; Server Action memvalidasi dan mengenkripsi alamat sebelum menyimpan serta mengembalikan nomor pesanan. Alur database tidak dijalankan atau diuji end-to-end. |
| Dashboard pengguna | `sesiWajib()` dan cakupan item diperiksa; mock Server Action menguji ownership. |
| Halaman admin | Sesi dan role diperiksa di Server Component; tes mock menolak PENGGUNA dan mengizinkan ADMIN. Mutasi legacy memerlukan token terpisah. |
| Pemesanan produk | Kode form, Server Action, dan penyimpanan ciphertext ditinjau. Tidak ada transaksi database sungguhan dan tidak ada tes langsung untuk order dalam suite final. |
| Cuaca | Route/helper/komponen ditinjau; tes mock sukses, gagal, fallback, dan validasi lulus. Tidak ada panggilan Open-Meteo live. |
| Autentikasi dan logout | Better Auth actions dan sign-out ditinjau; tes sesi/registrasi mock lulus. Cookie dan logout browser tidak diuji langsung. |

Screenshot lama pada `docs/praktikum/evidence/` berasal dari milestone
sebelumnya. Beberapa tidak mewakili UI sekarang; `form-berhasil.png` secara
eksplisit menyebut data belum dikirim ke server. Checklist terpisah
menandai bukti yang perlu diperbarui.

## 6. Hasil pengujian

| Pemeriksaan | Hasil |
|---|---|
| Vitest mock/unit yang dipilih | **PASS** — 18 file, 101 tes lulus. |
| `npm run lint` | **PASS**. |
| `npx tsc --noEmit` | **PASS**. |
| `git diff --check` | **PASS**; hanya peringatan line-ending LF/CRLF pada file tertentu. |
| Parsing YAML, jumlah operasi, referensi lokal, kesamaan HTML/YAML | **PASS** — 11 operasi, tanpa referensi lokal putus, HTML identik dengan YAML. |
| Redocly OpenAPI lint | **NOT VERIFIED** — tool tidak tersedia; dependency tidak dipasang. |

Tes yang aman dijalankan menggunakan mock Prisma/session/fetch atau data
sintetis. Vitest memberi peringatan nonfatal bahwa plugin
`vite-tsconfig-paths` dapat digantikan fitur resolver Vite; seluruh tes tetap
lulus.

Tes berikut tidak dijalankan karena terhubung ke database dan melakukan
cleanup/operasi tulis:

- `tests/api/product.test.ts`
- `tests/api/product-id.test.ts`
- `tests/api/akses-item.test.ts`
- `tests/aksi/hapus-item.test.ts`

Dua tes produk memanggil `deleteMany()` tanpa filter untuk tabel Order/Product.
Dua tes item menggunakan helper fixture yang menulis dan menghapus data.
Guard nama database tidak dianggap bukti isolasi. Tidak ada migrasi, reset,
seed, atau akses database dalam verifikasi ini.

## 7. Bukti yang masih diperlukan

Status rinci tersedia di
[`checklist-bukti-milestone-3.md`](./checklist-bukti-milestone-3.md).
Kesenjangan utama:

1. Screenshot terkini untuk autentikasi/logout, akses dua role, respons
   ownership/IDOR, serta halaman utama pada desktop/tablet/ponsel.
2. Screenshot alur cuaca sukses dan fallback pada UI terbaru.
3. Screenshot respons API v1 yang menunjukkan success dan error autentikasi/
   otorisasi; screenshot yang ada hanya respons 422.
4. Lighthouse terkini bila rubrik mewajibkan; laporan dan skor 100 terdahulu
   tidak dianggap hasil Milestone 3.
5. OpenAPI lint formal yang tidak memerlukan dependency baru (jika tool telah
   tersedia di lingkungan validasi).

## 8. Risiko residual

- Tidak ada verifikasi PostgreSQL terisolasi atau transaksi order live.
- Cookie HTTPS, reverse proxy/TLS, konfigurasi deployment, dan sesi Better Auth
  nyata belum diuji.
- Open-Meteo live belum dihubungi; tes eksternal hanya memakai mock.
- Rate limiting, MFA/verifikasi email, logging terpusat/alert, lifecycle token
  admin legacy, dan rotasi kunci enkripsi belum dibuktikan.
- Sebagian endpoint legacy menggunakan format error berbeda dan butuh
  standardisasi terpisah.
- Audit ini bukan penetration test; tes mock tidak membuktikan keamanan
  deployment.

## 9. Daftar file yang berubah

Daftar berikut mencerminkan perubahan lokal yang terlihat pada worktree saat
laporan dibuat, termasuk pekerjaan Tahap 1–9 yang sudah ada sebelumnya; tidak
semuanya diperkenalkan pada verifikasi final ini.

```text
.env.example
README.md
app/admin/produk/page.tsx
app/api/crypto/route.ts
app/api/products/route.ts
app/api/v1/items/[id]/route.ts
app/api/v1/items/route.ts
app/api/v1/pengguna/route.ts
app/api/v1/products/[id]/orders/route.ts
app/api/v1/products/[id]/route.ts
app/api/v1/products/route.ts
app/page.tsx
app/titip/page.tsx
docs/api/index.html
docs/api/openapi.yaml
docs/keamanan.md
docs/praktikum/evidence/LIGHTHOUSE.md
docs/praktikum/modul-08.md
docs/praktikum/modul-10.md
docs/praktikum/modul-11.md
docs/testing/checklist-bukti-milestone-3.md
docs/testing/laporan-final-milestone-3.md
docs/testing/laporan-pengujian-api.md
docs/testing/laporan-keamanan-akses.md
lib/api/problem.ts
lib/api/product-dto.ts
lib/data.ts
lib/eksternal/cuaca.ts
lib/layanan/produk.ts
lib/otorisasi.ts
security/access-tests.md
tests/admin-page-access.test.ts
tests/api/admin-orders-access.test.ts
tests/api/crypto-route.test.ts
tests/api/cuaca.test.ts
tests/api/item-idor.test.ts
tests/api/item-search.test.ts
tests/api/items.test.ts
tests/api/legacy-products-access.test.ts
tests/api/product-orders-access.test.ts
tests/api/v1-route-errors.test.ts
tests/auth-actions.test.ts
tests/auth-session.test.ts
tests/components/kartu-cuaca.test.ts
tests/eksternal/cuaca.test.ts
tests/otorisasi.test.ts
```

## 10. Status kesiapan tag v0.3

**BELUM SIAP TAG v0.3.**

Alasan: formal OpenAPI lint belum dilakukan, bukti visual alur Milestone 3 belum
lengkap/terkini, dan pengujian live terhadap database, cookie HTTPS, serta
layanan eksternal sengaja tidak dilakukan. Tes mock, lint, TypeScript, dan
pemeriksaan Git lulus, tetapi belum cukup untuk menyatakan semua rubrik dan
deployment siap.

Branch tetap `main`. Tidak ada commit, push, merge, reset, atau tag yang
dibuat. `git tag --list v0.3` tidak menemukan tag lokal; tag remote tidak
diperiksa.
