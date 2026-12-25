# Laporan Pengujian Keamanan Akses

Tanggal: 25 Desember 2026  
Branch: `main`

## 1. Ringkasan audit

Audit menemukan halaman `/admin/produk` hanya mengandalkan pemeriksaan cookie
optimistik proxy, bukan validasi sesi/role server-side. Endpoint demo
`POST /api/crypto` menerima operasi dekripsi anonim dan memantulkan pesan
exception. API katalog legacy serta beberapa Server Component juga
mengirim field internal produk seperti `pemilikId` karena memakai objek
Prisma lengkap.

Koreksi terarah: halaman admin memanggil DAL dan mewajibkan ADMIN; dekripsi
memerlukan session dan permission `kriptografi:dekripsi` (ADMIN), payload
divalidasi, error dibuat generik; API legacy dan halaman publik menggunakan
proyeksi DTO produk. Matriks detail dan residual risk ada di
[`../keamanan.md`](../keamanan.md).

## 2. Metode

- Vitest memakai mock Prisma, Better Auth/session, dan kripto; nilai akun/token
  di tes adalah data sintetis.
- Tidak ada akses database, server development, koneksi eksternal, migrasi,
  atau operasi destruktif.
- Tes yang dijalankan:

```text
npx vitest run tests/otorisasi.test.ts tests/auth-session.test.ts tests/auth-actions.test.ts tests/admin-page-access.test.ts tests/api/admin-orders-access.test.ts tests/api/crypto-route.test.ts tests/api/legacy-products-access.test.ts tests/api/v1-route-errors.test.ts tests/api/item-search.test.ts tests/api/item-idor.test.ts tests/api/items.test.ts tests/api/product-orders-access.test.ts tests/api/cuaca.test.ts tests/eksternal/cuaca.test.ts tests/components/kartu-cuaca.test.ts tests/dasbor-actions.test.ts tests/layanan/item.test.ts tests/crypto.test.ts
```

## 3. Matriks akses yang diverifikasi

| Fitur | PENGGUNA | ADMIN |
|---|---|---|
| `item:buat` | Diizinkan | Diizinkan |
| `item:kelola-semua` | Ditolak | Diizinkan |
| `pengguna:lihat` | Ditolak | Diizinkan |
| `kriptografi:dekripsi` | Ditolak | Diizinkan |
| Mutasi produk/item milik sendiri | Diizinkan | Diizinkan |
| Mutasi produk/item milik pengguna lain | `404` | Diizinkan sesuai cakupan admin |
| `/admin/produk` | Redirect `/dasbor` | Boleh render; mutasi legacy juga perlu token |

`/api/admin/orders` dan API legacy terkait tetap menggunakan
`ADMIN_API_TOKEN`, bukan role Better Auth.

## 4. Tabel skenario

| No. | Skenario | Expected result | Actual result | Status |
|---:|---|---|---|---|
| 1 | Better Auth tidak mengembalikan sesi (mis. invalid/tidak ditemukan) | DAL `null`; operasi wajib sesi menolak/redirect | Mock `getSession` menghasilkan `null`; `ambilSesi()` null dan `sesiWajib()` redirect `/masuk` | PASS |
| 2 | Tidak ada sesi ke `GET /api/v1/pengguna` | `401` Problem Details | Test route menerima `401`; query pengguna tidak dipanggil | PASS |
| 3 | PENGGUNA membuka `/admin/produk` | Redirect `/dasbor`, tanpa render UI admin | Server Page mengarahkan role PENGGUNA ke `/dasbor` | PASS |
| 4 | ADMIN membuka `/admin/produk` | UI admin dapat dirender | Page menerima ADMIN dan merender komponen | PASS |
| 5 | PENGGUNA meminta daftar pengguna | `403` Problem Details | `403`; query pengguna tidak dipanggil | PASS |
| 6 | ADMIN meminta daftar pengguna | `200`; DTO terbatas | `200`; body hanya `id`, `name`, `email`, `role` | PASS |
| 7 | PENGGUNA mengubah produk miliknya | `200`; query membatasi `pemilikId` ke session | Mock memverifikasi `where: {id, pemilikId: "u-budi"}` dan status `200` | PASS |
| 8 | PENGGUNA mengubah produk pengguna lain | Ditolak `404`; tidak ada perubahan lintas pemilik | `404`; filter mutasi mengikat ID dan pemilik dari session | PASS |
| 9 | PENGGUNA menghapus produk miliknya | `204`; layanan menerima principal pemilik | `204`; layanan menerima ID dan role PENGGUNA yang sesuai | PASS |
| 10 | PENGGUNA menghapus produk/item pengguna lain | `404`; penghapusan tidak dijalankan | Tes produk dan item memverifikasi hasil di luar cakupan ditolak | PASS |
| 11 | PENGGUNA membaca pesanan produk orang lain/produk tanpa pemilik | `403`; query pesanan tidak dijalankan | Kedua kasus menghasilkan `403`; `findOrders` tidak dipanggil | PASS |
| 12 | Pemilik atau ADMIN membaca ringkasan pesanan | `200`; hanya lima field yang diizinkan | Body hanya `id`, `productName`, `quantity`, `status`, `createdAt` | PASS |
| 13 | Admin API tanpa token atau token salah | `401`; Prisma tidak dipanggil | GET/PATCH/DELETE tanpa token dan GET token salah ditolak sebelum Prisma | PASS |
| 14 | Admin API dengan token sintetis | Akses diizinkan; alamat terenkripsi tidak dikembalikan | GET memberi `200`; query tidak memilih kolom ciphertext/IV/tag | PASS |
| 15 | Dekripsi alamat tanpa sesi | `401`; crypto tidak dipanggil | `401`; `decryptAddress` tidak dipanggil | PASS |
| 16 | Dekripsi alamat oleh PENGGUNA | `403`; crypto tidak dipanggil | `403`; permission `kriptografi:dekripsi` menolak | PASS |
| 17 | Dekripsi alamat oleh ADMIN | Diizinkan setelah permission | `200`; fungsi dekripsi mock dipanggil dengan DTO encrypted | PASS |
| 18 | Form pendaftaran menyertakan `role=ADMIN` | Role tidak diteruskan dari client | `signUpEmail` menerima hanya name/email/password; role tidak ada | PASS |
| 19 | JSON/payload kripto malformed atau data Zod invalid | `400`; detail internal tidak dikirim | `400` generik; fungsi dekripsi tidak dipanggil | PASS |
| 20 | Konfigurasi kunci kripto gagal | `503` generik; nilai konfigurasi tidak bocor | `503` dengan pesan generik; detail mock tidak ada pada body | PASS |
| 21 | Error internal pada API v1 | `500` Problem Details generik | Tes lintas route mendapat Problem Details tanpa detail mock database | PASS |
| 22 | Katalog publik memuat data Prisma dengan field internal | API/halaman publik hanya memakai field katalog | Tes API memverifikasi DTO tanpa `pemilikId`, `tersedia`, timestamp; halaman berbagi `productPublicSelect` yang sama | PASS |

## 5. Perbaikan, tes, dan pemeriksaan

- Tes: **18 file lulus, 101 tes lulus**.
- ESLint pada source dan tes yang diubah: lulus.
- `npx tsc --noEmit`: lulus.
- `git diff --check`: hasil akhir dilaporkan pada laporan final.
- Referensi tes tambahan: [`tests/auth-session.test.ts`](../../tests/auth-session.test.ts),
  [`tests/auth-actions.test.ts`](../../tests/auth-actions.test.ts),
  [`tests/admin-page-access.test.ts`](../../tests/admin-page-access.test.ts),
  [`tests/api/crypto-route.test.ts`](../../tests/api/crypto-route.test.ts),
  [`tests/api/admin-orders-access.test.ts`](../../tests/api/admin-orders-access.test.ts),
  dan [`tests/api/legacy-products-access.test.ts`](../../tests/api/legacy-products-access.test.ts).

## 6. Tes yang tidak dijalankan dan keterbatasan

Empat tes yang memakai database nyata tidak dijalankan:

- `tests/api/product.test.ts` dan `tests/api/product-id.test.ts` memanggil
  `deleteMany()` tanpa filter untuk seluruh `Order` dan `Product`.
- `tests/api/akses-item.test.ts` dan `tests/aksi/hapus-item.test.ts` memakai
  helper yang menulis fixture dan menjalankan cleanup DB. Guard nama database
  saja tidak dianggap bukti isolasi target.

Tes session memock hasil `auth.api.getSession()`, bukan menggunakan token atau
cookie sesi deployment. Tes token admin memakai nilai sintetis, tidak membaca
`.env`. Tes kripto tidak menggunakan kunci produksi. Header `Set-Cookie`, TLS,
rate limiting, dan konfigurasi database belum diuji di browser/hosting nyata.
Karena itu, PASS pada tabel membuktikan perilaku kode di bawah mock yang
ditetapkan, bukan keamanan seluruh deployment.

## 7. Risiko yang masih tersisa

- Endpoint admin legacy masih mengandalkan bearer token statis; rotasi,
expiry, rate limiting, dan pemantauan belum tersedia/dibuktikan.
- Endpoint legacy belum seluruhnya memakai Problem Details dan beberapa
  response masih memakai format error lama.
- Rate limiting/MFA/verifikasi email serta monitoring login belum dievaluasi.
- Pengelolaan dan rotasi kunci AES-256-GCM produksi belum didesain.
- Tes integrasi terhadap PostgreSQL terisolasi dan pengujian cookie HTTPS
  masih diperlukan sebelum rilis.
