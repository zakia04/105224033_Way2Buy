# Dokumen Teknis Modul 9 — Konsumsi Layanan dan Pengujian API

Nama/NIM : Zakiati Latifa/105224033

## 1. Layanan Eksternal

Layanan yang dikonsumsi adalah **Open-Meteo Weather Forecast API**. Dokumentasi:
[open-meteo.com/en/docs](https://open-meteo.com/en/docs).

- Endpoint upstream: `https://api.open-meteo.com/v1/forecast`.
- Data yang diminta: kondisi saat ini `temperature_2m` dan `time`, untuk koordinat default `latitude=-6.23`, `longitude=106.78`, dengan `timezone=Asia/Jakarta`.
- Variabel konfigurasi: `CUACA_API_URL` dan `CUACA_API_KEY`. Helper saat ini memakai URL publik melalui `CUACA_API_URL`; `CUACA_API_KEY` disediakan sebagai placeholder untuk layanan yang memerlukan kunci, tetapi tidak dibaca oleh implementasi Open-Meteo saat ini.
- Isi `.env.example` (tanpa nilai rahasia):

  ```dotenv
  DATABASE_URL=
  CUACA_API_URL=
  CUACA_API_KEY=
  ```

- Ketentuan penggunaan yang tercantum di [Terms & Privacy](https://open-meteo.com/en/terms) dan [Pricing](https://open-meteo.com/en/pricing), diperiksa 2026-12-14: free API ditujukan untuk penggunaan non-komersial dan membatasi penggunaan hingga kurang dari 10.000 panggilan/hari, 5.000/jam, dan 600/menit. Data berada di bawah CC BY 4.0 sehingga atribusi diperlukan; untuk penggunaan komersial Open-Meteo meminta langganan/customer API. Klasifikasi penggunaan sebelum deployment perlu dipastikan.
- `ambilCuaca()` memakai `AbortSignal.timeout(3000)`, memvalidasi respons dengan Zod `safeParse`, dan menangani status upstream non-2xx, format respons yang berubah, serta galat jaringan/timeout dengan mengembalikan `null`. Route `/api/v1/cuaca` meneruskan kegagalan itu sebagai `503 application/problem+json`; katalog tetap dapat digunakan dan menampilkan status cuaca yang tidak tersedia. Respons berhasil dari route diberi `Cache-Control: no-store`.

Keluaran `curl.exe -i` yang tersimpan di [catatan bukti Modul 9](../../notes/modul-09-bukti.md):

**Berhasil (200):**

```http
HTTP/1.1 200 OK
cache-control: no-store
content-type: application/json

{"suhuC":26.1,"waktu":"2026-12-13T22:45"}
```

**Upstream tidak tersedia (503, diuji dengan domain `.invalid`):**

```http
HTTP/1.1 503 Service Unavailable
content-type: application/problem+json

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat."}
```

Log server yang dicatat untuk kegagalan tersebut: `cuaca: gagal TypeError`.

## 2. Strategi Cache

`next.config.ts` mengaktifkan `cacheComponents: true` dan `partialPrefetching: true`; konfigurasi `output: "standalone"`, `experimental.agentFeedback`, `experimental.agentUpgrade`, dan aturan Turbopack tetap dipertahankan.

| Cakupan data | Profil `cacheLife` | Tag | Fungsi data | Pembatalan |
|---|---|---|---|---|
| Katalog produk publik (data bersama) | `"hours"` | `"produk"` | `daftarProdukPublik()` mengambil semua `Product`, urut `id`, dan mengembalikan `items` serta `diambilPada`. | `revalidateTag("produk", "max")` setelah mutasi berhasil pada route API dan Server Actions terkait. |
| Data khusus per pengguna | Tidak ditemukan fungsi Cache Components khusus pengguna di kode yang diperiksa. | Tidak ada. | Tidak ada fungsi cache per pengguna yang tercatat. | Tidak ada tag/fungsi pembatalan per pengguna yang tercatat. |

Empat waktu pengamatan teks **“Data diambil pukul”** belum tercatat sebagai rangkaian observasi; isi setelah melakukan pengamatan manual:

1. Muat awal: [ISI: waktu yang ditampilkan]
2. Muat ulang pertama: [ISI: waktu yang ditampilkan]
3. Muat ulang kedua: [ISI: waktu yang ditampilkan]
4. Setelah mutasi produk dan muat ulang: [ISI: waktu yang ditampilkan]

## 3. Kondisi Antarmuka

`app/produk/loading.tsx` menyediakan skeleton katalog. `components/KartuCuaca.tsx` berada dalam `<Suspense>` tersendiri, sehingga cuaca tidak menahan katalog; ketika data cuaca gagal, kartu menampilkan pesan status parsial. `app/produk/error.tsx` menyediakan error boundary katalog dengan tombol coba lagi.

Tangkapan layar diambil dari halaman katalog. Untuk kondisi loading, penundaan empat detik dipasang sementara hanya selama pengambilan gambar, lalu dihapus.

- Katalog normal: ![Katalog normal dengan data cuaca tersedia](./evidence/modul-09-berhasil.png)
- Memuat: ![Skeleton loading katalog](./evidence/modul-09-loading.png)
- Sebagian (katalog tetap tampil saat cuaca tidak tersedia): ![Katalog dengan status cuaca tidak tersedia](./evidence/modul-09-sebagian.png)
- Galat katalog: ![Error boundary katalog](./evidence/modul-09-galat.png)

## 4. Pengujian API

Kontrak diambil dari OpenAPI aktual di repo, [`docs/api/openapi.yaml`](../api/openapi.yaml). Berkas yang diminta sebagai `docs/openapi.yaml` tidak ada pada lokasi itu. Jalur berikut menggunakan server base `/api/v1` dari spesifikasi.

| Endpoint | Skenario | Status harapan dari OpenAPI | Hasil pengujian |
|---|---|---:|---|
| `GET /api/v1/products` | Daftar produk dan metadata paginasi | 200 | Lulus; satu data uji dan metadata dikembalikan. |
| `GET /api/v1/products` | Parameter query tidak valid | 400 | Lulus; `application/problem+json`. |
| `POST /api/v1/products` | Produk valid | 201 | Lulus; `Location: /api/v1/products/P9002`. |
| `POST /api/v1/products` | JSON rusak | 400 | Lulus; `application/problem+json`; cache tidak diinvalidasi. |
| `POST /api/v1/products` | Field wajib kosong | 422 | Lulus; `application/problem+json`; cache tidak diinvalidasi. |
| `POST /api/v1/products` | Kategori di luar enum | 422 | Lulus; `application/problem+json`; cache tidak diinvalidasi. |
| `POST /api/v1/products` | ID duplikat | 409 | Belum ada skenario dalam tes Modul 9 saat ini. |
| `GET /api/v1/products/{id}` | ID ditemukan | 200 | Lulus. |
| `GET /api/v1/products/{id}` | ID tidak ditemukan | 404 | Lulus; `application/problem+json`. |
| `GET /api/v1/products/{id}` | Format ID tidak valid | 400 | Belum ada skenario dalam tes Modul 9 saat ini. |
| `PATCH /api/v1/products/{id}` | Perubahan valid | 200 | Lulus; perubahan dikembalikan dan tag `"produk"` diinvalidasi dengan profil `"max"`. |
| `PATCH /api/v1/products/{id}` | Nilai tidak valid | 422 | Lulus; `application/problem+json`; cache tidak diinvalidasi. |
| `PATCH /api/v1/products/{id}` | ID/body tidak valid atau produk tidak ditemukan | 400 / 404 | Belum ada skenario dalam tes Modul 9 saat ini. |
| `DELETE /api/v1/products/{id}` | Hapus produk tanpa pesanan terkait | 204 | Lulus; body kosong, tag diinvalidasi, lalu GET menghasilkan 404. |
| `DELETE /api/v1/products/{id}` | ID tidak ditemukan | 404 | Lulus; `application/problem+json`. |
| `DELETE /api/v1/products/{id}` | ID tidak valid / produk masih memiliki pesanan | 400 / 409 | Belum ada skenario dalam tes Modul 9 saat ini. |
| `GET /api/v1/products/{id}/orders` | Daftar pesanan produk | 200 / 400 / 404 | Belum ada skenario dalam tes Modul 9 saat ini. |
| `GET /api/v1/cuaca` | Data cuaca tersedia | 200 | Lulus; body sesuai mock dan `Cache-Control: no-store`. |
| `GET /api/v1/cuaca` | Helper tidak memperoleh data | 503 | Lulus; `application/problem+json`. |
| Helper `ambilCuaca()` (bukan endpoint) | Respons valid, status 503, format berubah, dan timeout | — | Keempat skenario lulus; hasilnya data terpetakan atau `null` sesuai kondisi. |

Keluaran terbaru `npm run test:run` (2026-12-14, mulai 00:08:57):

```text
Test Files  5 passed (5)
     Tests  35 passed (35)
  Duration  4.18s
```

Jumlah data `Product` yang tercatat sebelum dan sesudah pengujian: database pengembangan `way2buy_db` tetap 6; database uji `produk_test` tetap 0 setelah cleanup. Total 35 tes juga mencakup berkas tes yang sudah ada di luar tes API/cuaca Modul 9.

Vitest juga menampilkan pemberitahuan bahwa Vite mendukung resolusi path `tsconfig` secara native; konfigurasi `vite-tsconfig-paths` tetap digunakan sesuai konfigurasi praktikum. Keluaran terbaru `npx @redocly/cli lint docs/api/openapi.yaml` menyatakan spesifikasi valid dan exit code 0, dengan satu warning rekomendasi: operasi `GET /cuaca` belum memiliki respons 4xx.

Koleksi Postman tidak ditemukan di repositori:

- Tautan koleksi: [ISI: tautan koleksi Postman]

Bukti uji mutasi status validasi POST tersedia di [catatan bukti Modul 9](../../notes/modul-09-bukti.md). Saat status sementara diubah dari 422 menjadi 400, dua skenario validasi gagal dengan pesan `expected 400 to be 422` (33 lulus, 2 gagal). Setelah status handler dipulihkan ke 422, verifikasi kembali menghasilkan 5 file dan 35 tes lulus.

## 5. Keputusan Teknis

- **`cacheLife("hours")`** digunakan untuk katalog publik yang dapat dipakai bersama dan tidak harus berubah pada setiap permintaan. Perubahan data tetap menandai cache melalui tag yang sama.
- **`revalidateTag("produk", "max")`** memakai profil stale-while-revalidate: data bertag ditandai stale dan dapat disajikan sambil diperbarui. Karena itu, muat pertama setelah mutasi dapat menampilkan data lama sebelum hasil pembaruan tersedia. Profil `"max"` dipilih untuk perilaku ini, bukan `{ expire: 0 }` yang memaksa kedaluwarsa segera dan mengubah pola refresh yang dikehendaki. `updateTag` tidak digunakan.
- **`vi.mock("next/cache", ...)`** mengganti modul Next.js untuk mengamati pemanggilan invalidasi tanpa menjalankan cache framework dalam unit tes. Route cuaca memakai `vi.mock("@/lib/eksternal/cuaca", ...)` agar pengujian handler tidak memanggil layanan eksternal. Tes helper menggunakan `vi.stubGlobal("fetch", vi.fn(...))` untuk menyimulasikan respons HTTP, format yang berubah, status 503, dan timeout. `server-only` dimock dalam tes yang mengimpor helper server.
- Tes API memakai database `produk_test` dan guard memeriksa nama database sebelum pembersihan data; data sintetis dibuat sebelum tiap skenario.

## 6. Kendala dan Penyelesaian

- Jalur OpenAPI aktual adalah `docs/api/openapi.yaml`, bukan `docs/openapi.yaml`; perintah lint dijalankan terhadap berkas aktual.
- Redocly selesai dengan exit code 0. Satu warning 4xx pada `/cuaca` bersifat rekomendasi lint; kontrak endpoint ini mendokumentasikan 200 dan 503.
- Proses lama yang memakai Next.js 16.4.1 pernah dihentikan oleh rekomendasi keamanan. Dependensi repo sekarang menunjukkan Next.js 16.5.1 dan server dev berhasil berjalan.
- Kendala pribadi/lingkungan yang perlu ditambahkan bila ada: [ISI: kendala pribadi, atau tulis “Tidak ada”]

## 7. Catatan Pemanfaatan AI

Agent yang digunakan: **AI assistant using Copilot SDK in VS Code**.

Alat dan perintah utama yang digunakan/verifikasi: pembacaan dan pencarian berkas repo, Git (`git remote`, `git log`, `git status`), PowerShell, browser terintegrasi, `curl.exe -i` (keluarannya tersimpan pada catatan bukti), `npm run test:run`, `npx tsc --noEmit`, `npm run lint`, dan `npx @redocly/cli lint docs/api/openapi.yaml`.


