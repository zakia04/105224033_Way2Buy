# Laporan Pengujian API — Tugas 3 Milestone 3

Branch: `main`

## 1. Tujuan

Memverifikasi Route Handler API v1 Way2Buy, validasi request, status dan format
respons, DTO yang dikirim ke client, serta integrasi cuaca tanpa mengakses
database nyata atau layanan eksternal.

## 2. Lingkup endpoint

Pengujian bermock mencakup seluruh 11 operasi yang didokumentasikan di
`docs/api/openapi.yaml`:

- `GET`, `POST /api/v1/products`
- `GET`, `PATCH`, `DELETE /api/v1/products/{id}`
- `GET /api/v1/products/{id}/orders`
- `GET /api/v1/items`
- `PATCH`, `DELETE /api/v1/items/{id}`
- `GET /api/v1/pengguna`
- `GET /api/v1/cuaca`

Pengujian memanggil fungsi Route Handler langsung dengan objek `Request` atau
`NextRequest`; tidak ada server development atau HTTP eksternal yang digunakan.

## 3. Metode dan perintah

Vitest 5.1.2, mock Prisma dan session, stub `fetch`, serta render server-side
untuk komponen cuaca. Kontrak JSON sukses dibandingkan langsung dengan field
DTO pada OpenAPI; tidak digunakan validator OpenAPI otomatis.

Perintah yang dijalankan:

```text
npx vitest run tests/api/v1-route-errors.test.ts tests/api/item-search.test.ts tests/api/item-idor.test.ts tests/api/items.test.ts tests/api/product-orders-access.test.ts tests/api/cuaca.test.ts tests/eksternal/cuaca.test.ts tests/components/kartu-cuaca.test.ts
npx eslint tests/api/v1-route-errors.test.ts tests/api/item-search.test.ts tests/api/item-idor.test.ts tests/api/items.test.ts tests/api/product-orders-access.test.ts tests/api/cuaca.test.ts tests/eksternal/cuaca.test.ts tests/components/kartu-cuaca.test.ts
npx tsc --noEmit
```

## 4. Hasil skenario

| Endpoint | Skenario | Expected result | Actual result | Status |
|---|---|---|---|---|
| `GET /api/v1/products` | Paginasi dan kategori valid | `200`, JSON `{data, meta}`, DTO tanpa field internal | Status, metadata, field DTO, dan parameter query sesuai mock | PASS |
| `GET /api/v1/products` | `batas=51` | `400`, `application/problem+json`; query DB tidak dipanggil | `400` Problem Details; transaksi tidak dipanggil | PASS |
| `GET /api/v1/products` | Prisma gagal | `500`, pesan generik Problem Details | `500`; detail mock internal tidak ada pada body | PASS |
| `POST /api/v1/products` | Produk valid | `201`, JSON DTO, header `Location` | `201`; header dan field DTO diperiksa; `pemilikId` dan `tersedia` tidak terkirim | PASS |
| `POST /api/v1/products` | Tanpa sesi | `401` Problem Details | `401`; layanan pembuatan tidak dipanggil | PASS |
| `POST /api/v1/products` | Body JSON valid tetapi tidak lolos Zod | `422` Problem Details | `422`; layanan pembuatan tidak dipanggil | PASS |
| `POST /api/v1/products` | Kegagalan internal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `GET /api/v1/products/{id}` | Produk ada | `200`, DTO produk sesuai schema | `200`; `pemilikId` dan `tersedia` tidak terkirim | PASS |
| `GET /api/v1/products/{id}` | ID tidak valid / produk tidak ada | `400` / `404` Problem Details | Kedua status dan content type sesuai | PASS |
| `GET /api/v1/products/{id}` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `PATCH /api/v1/products/{id}` | Perubahan valid | `200`, DTO produk | `200`; field internal tidak terkirim | PASS |
| `PATCH /api/v1/products/{id}` | Tanpa sesi / body kosong | `401` / `422` Problem Details | Kedua status sesuai; Prisma tidak dipanggil sebelum validasi/autentikasi | PASS |
| `PATCH /api/v1/products/{id}` | Item di luar kepemilikan | `404`; query dibatasi `pemilikId` sesi | `404`; mock memverifikasi filter `pemilikId: "u-budi"` | PASS |
| `PATCH /api/v1/products/{id}` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `DELETE /api/v1/products/{id}` | Hapus berhasil | `204`, body kosong | `204`, body kosong | PASS |
| `DELETE /api/v1/products/{id}` | Tanpa sesi / bukan pemilik / ada pesanan | `401` / `404` / `409` Problem Details | Status dan content type sesuai; penghapusan tidak dipanggil pada konflik/non-pemilik | PASS |
| `DELETE /api/v1/products/{id}` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `GET /api/v1/products/{id}/orders` | Pemilik atau ADMIN | `200`, hanya lima field DTO | `200`; field sensitif/internal tidak terdapat di JSON | PASS |
| `GET /api/v1/products/{id}/orders` | Tanpa sesi / bukan pemilik / produk hilang | `401` / `403` / `404` Problem Details | Status dan content type sesuai; query pesanan tidak dipanggil saat ditolak | PASS |
| `GET /api/v1/products/{id}/orders` | Prisma gagal | `500` generik | `500` Problem Details; pesan DB tidak bocor | PASS |
| `GET /api/v1/items?q=` | Payload sintaks SQL sebagai teks | `200`, array JSON | `200`; teks dipakai sebagai nilai `contains`, bukan SQL | PASS |
| `GET /api/v1/items?q=` | Query lebih dari 50 karakter | `400` Problem Details | `400`; query Prisma tidak dipanggil | PASS |
| `GET /api/v1/items?q=` | Layanan DB gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `PATCH /api/v1/items/{id}` | Perubahan valid | `200`, DTO pencarian item | `200`; hanya `id`, `name`, `description`, `tersedia` dikembalikan | PASS |
| `PATCH /api/v1/items/{id}` | Tanpa sesi / ID atau JSON invalid | `401` / `400` Problem Details | Status dan content type sesuai | PASS |
| `PATCH /api/v1/items/{id}` | Field tambahan / item di luar cakupan | `422` / `404` Problem Details | Status sesuai; mock memastikan cakupan pemilik/Admin | PASS |
| `PATCH /api/v1/items/{id}` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `DELETE /api/v1/items/{id}` | Hapus berhasil | `204`, body kosong | `204`, body kosong | PASS |
| `DELETE /api/v1/items/{id}` | Tanpa sesi / ID invalid / di luar cakupan | `401` / `400` / `404` Problem Details | Status sesuai; layanan hapus tidak dipanggil saat ditolak | PASS |
| `DELETE /api/v1/items/{id}` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `GET /api/v1/pengguna` | ADMIN | `200`, DTO pengguna terbatas | `200`; hanya `id`, `name`, `email`, `role` dikirim | PASS |
| `GET /api/v1/pengguna` | Tanpa sesi / PENGGUNA | `401` / `403` Problem Details | Status sesuai; query pengguna tidak dijalankan | PASS |
| `GET /api/v1/pengguna` | Prisma gagal | `500` generik | `500` Problem Details; detail internal tidak dikirim | PASS |
| `GET /api/v1/cuaca` | Helper mengembalikan data | `200` JSON, `Cache-Control: no-store` | Status, content type, header, dan body sesuai fixture | PASS |
| `GET /api/v1/cuaca` | Helper gagal | `503` Problem Details | `503` dan body Problem Details sesuai | PASS |

## 5. Integrasi Open-Meteo

| Bagian | Hasil yang diverifikasi |
|---|---|
| Pemakaian dalam alur aplikasi | Halaman `/produk` merender `KartuCuaca` di dalam `Suspense`; komponen memanggil helper cuaca. |
| Respons valid | `tests/eksternal/cuaca.test.ts` memstub `fetch`; suhu dan waktu dipetakan menjadi `suhuC` dan `waktu`. |
| Upstream gagal | Respons upstream 503 membuat helper mengembalikan `null`; Route Handler memetakan hasil tersebut ke 503 Problem Details. |
| Timeout/jaringan | Timeout dan penolakan fetch karena jaringan diuji dengan mock; helper mengembalikan `null`. |
| Respons tidak valid | Respons yang tidak lolos skema Zod diuji; helper mengembalikan `null`. |
| URL konfigurasi kosong | Fallback ke endpoint Open-Meteo default | Tes helper memverifikasi origin default saat `CUACA_API_URL` kosong. |
| Pesan pengguna | Tes `KartuCuaca` memverifikasi pesan status “Data suhu kampus belum tersedia. Katalog tetap dapat digunakan.” |
| Credential | Kode menggunakan endpoint publik Open-Meteo dan tidak menambahkan API key. Isi `.env` tidak diperiksa. |

Tidak ada koneksi langsung ke Open-Meteo selama tes.

## 6. Pemeriksaan keamanan tes

Vitest dikonfigurasi dengan `include: ["tests/**/*.test.ts"]` dan memuat variabel
environment melalui Vite. Karena itu, menjalankan seluruh suite tanpa seleksi
tidak dianggap aman.

Tes yang **tidak dijalankan**:

- `tests/api/product.test.ts` dan `tests/api/product-id.test.ts` memanggil
  `deleteMany()` tanpa filter untuk seluruh `Order` dan `Product`. Ada guard nama
  database `produk_test`, tetapi target koneksi tidak diverifikasi karena `.env`
  tidak dibaca.
- `tests/api/akses-item.test.ts` dan `tests/aksi/hapus-item.test.ts` memakai
  `tests/data-uji.ts`; helper itu memeriksa nama database `produk_test`, membuat
  fixture, lalu menghapus fixture melalui `deleteMany()`. Tes tersebut tetap
  mengakses dan mengubah database nyata.

Delapan file yang dijalankan memock Prisma/session/layanan atau men-stub `fetch`;
tidak ada koneksi database atau jaringan eksternal.

## 7. Ringkasan hasil dan keterbatasan

- Vitest: **8 file lulus, 52 tes lulus**.
- Revalidasi mock/unit yang lebih luas setelah Tahap 7: **18 file lulus,
  101 tes lulus**, termasuk suite API dan cuaca Tahap 6 beserta tes akses baru.
- ESLint pada file tes yang berubah: lulus.
- `npx tsc --noEmit`: lulus.
- `git diff --check`: lulus tanpa whitespace error. Git menampilkan peringatan
  bahwa line ending pada `docs/api/index.html` dapat dikonversi dari LF ke CRLF.
- Kontrak OpenAPI dicocokkan dengan DTO melalui assertion JSON; tidak ada
  validator OpenAPI yang dijalankan sebagai bagian tes.
- Tes tidak menguji deployment, cookie Better Auth sungguhan, query terhadap
  PostgreSQL, race condition transaksi, maupun ketersediaan Open-Meteo live.
- Jalur konflik Prisma `P2002`/`P2003` tidak semuanya diuji dengan instance error
  Prisma; konflik penghapusan karena pesanan (`409`) diuji melalui mock jumlah
  pesanan.
