# Dokumen Teknis Modul 10 — Autentikasi dan Otorisasi

## Identitas

- **Nama/NIM:** Zakiati Latifa / 105224033
- **Repositori:** [zakia04/105224033_Way2Buy](https://github.com/zakia04/105224033_Way2Buy)
- **Branch pengumpulan:** `Modul-10`
- **better-auth terpasang:** `1.7.30` (hasil `npm ls better-auth`)

## Bagian 1 — Rancangan Autentikasi

Autentikasi menggunakan email dan kata sandi melalui Better Auth, Prisma adapter
PostgreSQL, serta handler Next.js di `/api/auth/[...all]`. Konfigurasi berada di
[`lib/auth.ts`](../../lib/auth.ts).

- Pendaftaran dan masuk memakai `auth.api.signUpEmail` dan
  `auth.api.signInEmail`. Kata sandi harus sepanjang 8–128 karakter.
- Better Auth menyimpan sesi melalui model Prisma `Session` dan menetapkan masa
  berlaku sesi bawaan 7 hari. Cookie sesi pengembangan bernama
  `better-auth.session_token` dengan atribut `httpOnly` bawaan aktif.
- Hash kata sandi menggunakan `scrypt` bawaan Better Auth pada runtime Node.js.
- Peran `role` adalah additional field dengan pilihan `PENGGUNA` atau `ADMIN`
  dan nilai bawaan `PENGGUNA`. `input: false` mencegah nilai ini diterima dari
  formulir pendaftaran. Server Action pendaftaran juga memvalidasi allowlist
  `name`, `email`, dan `password` dengan Zod, yang membuang kunci tambahan.
- Pemberian peran ADMIN adalah operasi operator, bukan alur pendaftaran:

  ```powershell
  npx tsx prisma/jadikan-admin.ts admin@contoh.test
  ```

  Skrip [`prisma/jadikan-admin.ts`](../../prisma/jadikan-admin.ts) mengubah
  peran akun yang sudah ada menggunakan Prisma; email diberikan sebagai argumen
  dan tidak ada endpoint publik untuk promosi.

## Bagian 2 — Matriks Akses

Matriks akses beserta aturan kepemilikan dan kode penolakan disatukan dalam
dokumen ini agar menjadi satu sumber rujukan.

| Izin (`resource:aksi`) | Tamu | PENGGUNA | ADMIN |
|---|:---:|:---:|:---:|
| `item:buat` | Tidak | Ya | Ya |
| `item:kelola-semua` | Tidak | Tidak | Ya |
| `kriptografi:dekripsi` | Tidak | Tidak | Ya |
| `pengguna:lihat` | Tidak | Tidak | Ya |
| `pengguna:ubah-peran` | Tidak | Tidak | Ya |

Otorisasi deny-by-default diterapkan di
[`lib/otorisasi.ts`](../../lib/otorisasi.ts). Model yang disebut “item” di
alur ini adalah `Product` pada Prisma: kolom nullable `pemilikId` menghubungkan
produk ke `User`. Layanan server
[`lib/layanan/item.ts`](../../lib/layanan/item.ts) mengisi `pemilikId` dari
sesi, bukan dari input klien. `cakupanItem` memberi PENGGUNA cakupan
`{ pemilikId: p.id }`; ADMIN mendapat cakupan semua item. Pembacaan, perubahan,
dan penghapusan terikat pada cakupan tersebut.

| Kondisi | Respons API |
|---|---|
| Tidak ada sesi pada endpoint terproteksi | `401 Unauthorized` |
| Sesi ada tetapi izin tidak cukup | `403 Forbidden` |
| ID tidak valid | `400 Bad Request` |
| Objek tidak ada | `404 Not Found` |
| Sesi valid tetapi tidak memiliki izin | `403 Forbidden`; beberapa endpoint mutasi menyamarkan objek di luar cakupan sebagai `404` |

`pengguna:ubah-peran` sudah tercantum di matriks tetapi belum memiliki Route
Handler atau Server Action publik; promosi ADMIN saat ini hanya melalui skrip
operator.

## Bagian 3 — Penegakan di Server

### Halaman

| Rute | Pemeriksaan |
|---|---|
| `/`, `/produk`, `/produk/[id]`, `/tentang`, `/titip` | Halaman publik; tidak memerlukan sesi. |
| `/masuk`, `/daftar` | Halaman publik; validasi dan autentikasi dilakukan Server Action/Better Auth. |
| `/dasbor` | `sesiWajib()` pada DAL memvalidasi sesi sebenarnya dan mengarahkan sesi kosong ke `/masuk`; daftar item memakai cakupan kepemilikan. |
| `/admin/produk` | Proxy memeriksa cookie secara optimistik; halaman juga memanggil `sesiWajib()` dan hanya merender UI untuk ADMIN. Mutasi lama tetap memerlukan `ADMIN_API_TOKEN`. |
| `/uji-layout/a`, `/uji-layout/b`, `/uji-error`, `/uji-loading` | Halaman demonstrasi publik, tidak memuat pemeriksaan role. |

### Server Actions

| Action | Pemeriksaan server |
|---|---|
| `daftar` | Zod allowlist; Better Auth membuat user dengan role bawaan `PENGGUNA`; role dari form tidak diteruskan. |
| `masuk` | Zod untuk email/kata sandi; Better Auth memvalidasi kredensial. Pesan gagal netral: “Email atau kata sandi salah.” |
| `keluar` | Memanggil `auth.api.signOut` dengan header request. |
| `buatItem` | Memeriksa sesi dan `item:buat`, memvalidasi Zod tanpa `pemilikId`, lalu layanan menetapkan pemilik dari sesi. |
| `hapusItem` | Memeriksa sesi dan format ID; layanan menghapus dengan ID serta cakupan pemilik. Item di luar cakupan mengembalikan “Item tidak ditemukan.” |
| `createOrder` | Jalur pemesanan publik yang divalidasi Zod dan mengenkripsi alamat; tidak menggunakan sesi Better Auth. |
| `createProduct`, `updateProduct`, `deleteProduct` | Jalur administrasi lama; memverifikasi `ADMIN_API_TOKEN`, bukan sesi/role Better Auth, dan tidak menggunakan cakupan `pemilikId`. |

### Route Handlers

| Rute dan metode | Pemeriksaan |
|---|---|
| `/api/auth/[...all]` — `GET`, `POST` | Endpoint Better Auth untuk pendaftaran, masuk, sesi, dan keluar. |
| `/api/v1/items/[id]` — `DELETE` | Sesi di awal handler, validasi ID, lalu `deleteMany` dengan ID dan cakupan pemilik; `404` di luar cakupan, `204` jika berhasil. |
| `/api/v1/pengguna` — `GET` | Sesi, izin `pengguna:lihat`, lalu DTO minimal `id`, `name`, `email`, `role`; `401`/`403` jika ditolak. |
| `/api/v1/products` — `GET` | Katalog publik. `POST` memeriksa sesi dan `item:buat`, memvalidasi input, lalu menetapkan pemilik dari sesi. |
| `/api/v1/products/[id]` — `GET` | Detail produk publik. `PATCH` dan `DELETE` memeriksa sesi serta membatasi objek ke pemilik atau ADMIN; objek di luar cakupan menjadi `404`. Penghapusan produk yang masih direferensikan pesanan menjadi `409`. |
| `/api/products` — `GET` | Katalog lama yang publik. `POST`, `PATCH`, `DELETE` memeriksa `ADMIN_API_TOKEN`, bukan Better Auth. |
| `/api/admin/orders` — `GET`, `PATCH`, `DELETE` | Memeriksa `ADMIN_API_TOKEN`; tidak menggunakan sesi/role Better Auth. |
| `/api/orders` — `POST` | Pembuatan pesanan publik, validasi Zod dan enkripsi alamat; tidak memerlukan sesi. |
| `/api/v1/products/[id]/orders` — `GET` | Memverifikasi sesi melalui DAL; PENGGUNA hanya dapat membaca ringkasan pesanan produk miliknya, sedangkan ADMIN diizinkan lintas pemilik melalui `item:kelola-semua`. Respons membatasi field ke `id`, `productName`, `quantity`, `status`, dan `createdAt`; tanpa sesi `401`, bukan pemilik `403`, produk tidak ditemukan `404`, kegagalan internal `500`. |
| `/api/v1/cuaca` — `GET` | Data cuaca publik; bukan endpoint autentikasi. |
| `/api/crypto` — `POST` | Validasi Zod; enkripsi dan simulasi integritas bersifat publik. Dekripsi memerlukan sesi valid dan izin ADMIN `kriptografi:dekripsi`. Respons tidak mengirim pesan error internal. |

Route daftar pesanan produk menggunakan izin ADMIN yang sudah ada,
`item:kelola-semua`, sebagai akses lintas pemilik; tidak ada permission
`order:*` tersendiri pada matriks saat ini. Endpoint admin pesanan lama tetap
menggunakan `ADMIN_API_TOKEN`, sehingga mekanisme akses kedua endpoint itu
berbeda.

### Proxy optimistik dan cookie palsu

[`proxy.ts`](../../proxy.ts) memakai `getSessionCookie` hanya sebagai filter
awal pada `/dasbor/:path*` dan `/admin/:path*`. Proxy tidak memverifikasi
signature, sesi database, atau role; keputusan otorisasi tetap tanggung jawab
DAL dan handler. Hasil uji lokal dengan cookie sintetis yang tidak valid:

| Request uji | Hasil |
|---|---|
| `/dasbor` tanpa cookie | `307` dengan `Location: /masuk`. |
| `/dasbor` dengan cookie palsu | Cookie melewati proxy, tetapi DAL tidak menemukan sesi. Next.js mengirim redirect streaming ke `/masuk` (respons HTTP awal `200`); sapaan dasbor tidak dirender. |
| `GET /api/v1/pengguna` dengan cookie palsu | `401`; sesi diverifikasi lagi oleh DAL. |
| `/admin/produk` tanpa sesi valid | DAL mengarahkan ke `/masuk`; cookie yang hanya ada tetapi sesi tidak valid tidak cukup untuk merender halaman. |
| `/admin/produk` dengan role PENGGUNA | Server Component mengarahkan ke `/dasbor`; UI admin tidak dirender. |
| `/admin/produk` dengan role ADMIN | UI admin dirender; mutasi produk tetap memerlukan `ADMIN_API_TOKEN` pada jalur legacy. |
| `POST /api/crypto` decrypt tanpa sesi / role PENGGUNA | `401` / `403`; fungsi dekripsi tidak dipanggil. |
| `POST /api/crypto` decrypt sebagai ADMIN | `200`; dekripsi diizinkan oleh `kriptografi:dekripsi`. |

Nilai cookie uji tidak dicantumkan. Tidak ada cookie sesi asli atau secret yang
disimpan di dokumen ini.

## Bagian 4 — Bukti Uji Akses Tidak Sah

### Skenario otomatis

| Lapisan | Skenario | Hasil yang diharapkan |
|---|---|---|
| API DELETE item | Tanpa sesi | `401`; item tetap ada |
| API DELETE item | Pengguna B menghapus item A (IDOR) | `404`; item tetap ada |
| API DELETE item | Pemilik A menghapus item sendiri | `204`; item terhapus |
| API DELETE item | ADMIN menghapus item A | `204`; item terhapus |
| API GET pengguna | Tanpa sesi | `401` |
| API GET pengguna | PENGGUNA A | `403` |
| API GET pengguna | ADMIN | `200`; DTO minimal |
| Server Action `hapusItem` | Tanpa sesi | Pesan sesi diperlukan; item tetap ada |
| Server Action `hapusItem` | Pengguna B (IDOR) | “Item tidak ditemukan.”; item tetap ada |
| Server Action `hapusItem` | Pemilik A | Berhasil; jumlah item menjadi nol |

Output fokus dari
`npx vitest run tests/api/akses-item.test.ts tests/aksi/hapus-item.test.ts`:

```text
Test Files  2 passed (2)
     Tests  10 passed (10)
```

Setelah pemulihan cakupan pemilik, regresi penuh terakhir:

```text
Test Files  11 passed (11)
     Tests  61 passed (61)
```

### Regresi IDOR

`cakupanItem` sementara diubah agar selalu mengembalikan `{}`. Seluruh suite
berhenti dengan status gagal dan tes IDOR menangkap penghapusan lintas-pemilik:

```text
FAIL tests/api/akses-item.test.ts > DELETE /api/v1/items/[id] > IDOR dari pengguna B menghasilkan 404 dan menyisakan 1 item
AssertionError: expected 204 to be 404 // Object.is equality

- Expected
+ Received

- 404
+ 204

Test Files  5 failed | 6 passed (11)
     Tests  7 failed | 54 passed (61)
```

Kode `cakupanItem` dipulihkan sebelum regresi penuh yang lulus dijalankan.

### Uji curl API pengguna

Uji `curl -i` dilakukan tanpa menyimpan header cookie. Baris header yang tidak
stabil dihilangkan; data akun di bawah adalah data sintetis.

**Tanpa cookie**

```text
HTTP/1.1 401 Unauthorized
content-type: application/problem+json

{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Sesi masuk diperlukan."}
```

**Cookie sesi PENGGUNA**

```text
HTTP/1.1 403 Forbidden
content-type: application/problem+json

{"type":"about:blank","title":"Forbidden","status":403,"detail":"Kamu tidak memiliki izin untuk melihat daftar pengguna."}
```

**Cookie sesi ADMIN**

```text
HTTP/1.1 200 OK
content-type: application/json

[{"id":"31lYy0GwNnoQ3mBjC3cexOE6oBpcXZax","name":"Pengguna A","email":"a@contoh.test","role":"PENGGUNA"},{"id":"B8SCeqPYvjn0Kr8Ctb6KZ5fka3fWFkNM","name":"Pengguna B","email":"b@contoh.test","role":"PENGGUNA"},{"id":"jrGr18JITu644MzNeTXJpCOC55BK6UHj","name":"Admin Uji","email":"admin@contoh.test","role":"ADMIN"},{"id":"LocThzmn60e6as8Ybo0ddn2d3XPomDt3","name":"Injeksi Uji","email":"injeksi@contoh.test","role":"PENGGUNA"}]
```

Cuplikan ini tidak memuat request `Cookie`, `Set-Cookie`, atau secret.

### Uji injeksi peran

Pendaftaran diuji dengan payload yang menyertakan `"role":"ADMIN"` pada
`POST /api/auth/sign-up/email`. Respons sesi penuh tidak disalin agar cookie
tidak masuk dokumentasi. Pemeriksaan akun hasil pendaftaran melalui daftar ADMIN
menunjukkan:

```text
{"name":"Injeksi Uji","email":"injeksi@contoh.test","role":"PENGGUNA"}
```

Role dari klien tidak diterapkan: Zod hanya meneruskan field pendaftaran yang
diizinkan dan konfigurasi Better Auth menetapkan `input: false`.

## Bagian 5 — Keputusan Teknis

- **Better Auth 1.x dibanding Auth.js v5:** versi `1.7.30` menyediakan alur
  email/kata sandi, Prisma adapter, endpoint Next.js, dan additional fields
  dalam konfigurasi yang sesuai dengan kebutuhan praktikum. Auth.js v5 juga
  merupakan pilihan yang layak, tetapi kebutuhan ini akan memerlukan konfigurasi
  provider/callback dan pemetaan role tersendiri. Pemilihan didasarkan pada
  kecocokan alur dan integrasi proyek, bukan klaim bahwa pustaka lain tidak aman.
- **`404` dibanding `403` untuk objek milik orang lain:** `404` menyamarkan
  apakah ID objek ada sehingga mengurangi enumerasi dan kebocoran keberadaan
  data. `403` tetap dipakai saat identitas dan endpoint diketahui tetapi role
  tidak memiliki izin, misalnya PENGGUNA meminta daftar pengguna.

## Bagian 6 — Kendala dan Penyelesaian

- Skema proyek memakai `Product.id` bertipe `String` (misalnya `P001`), bukan
  ID angka. Validasi ID dan pengujian IDOR menggunakan format string tersebut.
- Prisma 7 menggunakan generator client khusus dan adapter PostgreSQL
  `PrismaPg`; skrip promosi ADMIN dibuat dengan adapter serta jalur output
  client proyek.
- Pada Next.js 16, `params` di Route Handler bersifat asynchronous. Handler
  menunggu parameter sebelum validasi.
- Proxy Next.js bersifat optimistik. Uji cookie palsu membuktikan cookie
  keberadaan saja bukan bukti sesi; DAL/handler harus memverifikasi kembali.
  Halaman `/admin/produk` kini juga memverifikasi sesi serta role ADMIN di
  server. Jalur CRUD katalog legacy tetap memakai `ADMIN_API_TOKEN`.
- Endpoint demonstrasi `/api/crypto` sebelumnya menerima dekripsi anonim dan
  memantulkan pesan exception. Dekripsi kini memerlukan izin ADMIN khusus,
  payload divalidasi, dan error internal tidak dikirim ke client.
- Secret pengembangan hanya berada di `.env`, yang diabaikan Git. `.env.example`
  hanya memuat kunci kosong; nilainya tidak disalin ke dokumentasi atau commit.
- Uji integrasi memakai database `produk_test`, fixture sintetis, dan eksekusi
  file serial agar pembersihan data antartes tidak beradu.

## Bagian 7 — Catatan Pemanfaatan AI dan Verifikasi

AI digunakan untuk membantu menelusuri implementasi, menyusun pengujian
regresi, dan menyiapkan draf dokumentasi. Keputusan akses diverifikasi terhadap
kode aktual, skema Prisma, sumber default Better Auth terpasang, serta output
perintah. AI bukan pengganti pemeriksaan pemilik repositori.

Verifikasi yang dapat diulang:

```powershell
npm ls better-auth
npx vitest run tests/api/akses-item.test.ts tests/aksi/hapus-item.test.ts
npx vitest run
npx tsc --noEmit
npm run lint
git status --short
git diff --cached --name-only
```

Uji runtime cookie palsu dilakukan lokal dengan nilai sintetis; output
dokumentasi hanya mencatat status dan hasil redirect. Sebelum commit, status Git
dan daftar berkas staged diperiksa untuk memastikan `.env` dan kredensial tidak
ikut disertakan.
