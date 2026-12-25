# Dokumen Teknis Modul 11 — Laboratorium Keamanan Aplikasi Web

**Nama/NIM:** Zakiati Latifa / 105224033  
**Repositori:** [zakia04/105224033_Way2Buy](https://github.com/zakia04/105224033_Way2Buy)  
**Branch:** `Modul-11`  
**Lokasi dokumen:** `docs/praktikum/modul-11.md`

## 1. Pernyataan Batas Etis dan Lingkungan Uji

Seluruh reproduksi dilakukan pada aplikasi milik proyek ini di `http://localhost:3000`, memakai database pengembangan lokal dan data sintetis. Akun uji yang digunakan adalah `ani@contoh.test` (PENGGUNA), `budi@contoh.test` (PENGGUNA), dan `admin@contoh.test` (ADMIN). Tidak ada pengujian terhadap layanan atau akun pihak ketiga.

Versi yang diperiksa:

| Komponen | Versi |
|---|---:|
| Node.js | `v26.10.0` |
| Next.js | `16.5.1` |
| Better Auth | `1.7.30` |
| Prisma Client | `7.10.1` |

Kata sandi dan nilai cookie sesi tidak dicantumkan. Cookie uji Budi berada di folder lokal `[.lab/](../../../.lab/)`, yang diabaikan Git.

## 2. Matriks Akses dan Uji Akses Tidak Sah

Matriks izin dasar dirujuk dari [dokumen Modul 10](../modul-10.md).

| Aksi PATCH item | Tamu | PENGGUNA pemilik | PENGGUNA bukan pemilik | ADMIN |
|---|---:|---:|---:|---:|
| Hasil yang diharapkan | 401 | 200 | 404 | 200 |
| Hasil uji | 401 | 200 | 404 | 200 |

Uji lintas-akun Budi terhadap item Ani menghasilkan `200` sebelum perbaikan dan `404` sesudah perbaikan. Status `404` tidak membocorkan keberadaan item di luar cakupan pemilik.

- Bukti sebelum: [a01-sebelum.txt](../../bukti/a01-sebelum.txt)
- Bukti sesudah: [a01-sesudah.txt](../../bukti/a01-sesudah.txt)
- Regresi: `npx vitest run tests/api/item-idor.test.ts` — 4 tes lulus. Pengujian gabungan dengan `tests/api/product-id.test.ts` — 13 tes lulus.

## 3. Analisis dan Mitigasi Injection (A05)

### SQL Injection

Endpoint uji aktual adalah `GET /api/v1/items?q=`. Query uji:

```powershell
curl.exe -s -G --data-urlencode "q=%' OR 1=1-- " http://localhost:3000/api/v1/items
```

| Tahap | Hasil |
|---|---|
| Sebelum | Implementasi sementara menginterpolasi input ke `$queryRawUnsafe`; respons `200` mengembalikan seluruh item, termasuk item Ani dengan `tersedia: false`. |
| Sesudah | Query menggunakan Prisma `findMany`, `contains` dengan `mode: "insensitive"`, dan batas `take: 50`. `q` divalidasi dengan Zod `trim().max(50)`. Payload yang sama menghasilkan `[]`; input lebih dari 50 karakter menghasilkan `400 Problem Details`. |

- Bukti sebelum: [a05-sqlsebelum.txt](./a05-sqlsebelum.txt)
- Bukti sesudah: [a05-sql-sesudah.txt](./a05-sql-sesudah.txt)
- Tes otomatis: `npx vitest run tests/api/item-search.test.ts tests/api/item-idor.test.ts` — 6 tes lulus.

### Stored XSS

Payload sintetis yang disimpan sementara pada deskripsi item uji:

```html
<img src=x onerror=alert('A05-XSS')>
```

Saat deskripsi dirender sebagai HTML mentah, dialog alert terpicu dengan pesan `A05-XSS`. Setelah perbaikan, `ProductDetail` merender deskripsi sebagai teks React biasa; payload tampil sebagai teks dan tidak menjalankan JavaScript.

- [Screenshot halaman sebelum](./a05-xss-sebelum.png); pesan dialog diverifikasi melalui event dialog browser.
- [Screenshot sesudah](./a05-xss-sesudah.png), menampilkan payload sebagai teks.

Setelah uji, deskripsi dan kepemilikan produk uji dipulihkan. Pemeriksaan `git grep -n "dangerouslySetInnerHTML\|queryRawUnsafe"` pada `app/`, `lib/`, dan `tests/` tidak menemukan kode rentan. Pencarian seluruh repositori hanya menemukan contoh dalam dokumentasi `.agents/skills/prisma-client-api/references/raw-queries.md`.

## 4. Konfigurasi dan Rantai Pasok (A02, A03)

Pemeriksaan bagian ini belum lengkap; hasil yang belum diambil tidak dianggap lulus.

| Pemeriksaan | Status dan bukti |
|---|---|
| `check-header.mjs` sebelum/sesudah | Skrip tersebut tidak ditemukan di repositori; keluaran belum tersedia. |
| CSP dan alasan konfigurasi | Belum diaudit pada siklus ini. |
| Pemindaian secrets | Pemindaian khusus belum dijalankan. Pemeriksaan manual memastikan `.lab/` diabaikan Git dan cookie uji tidak muncul di status Git. |
| `npm audit` sebelum/sesudah | Belum dijalankan; tidak ada keluaran atau triase temuan yang diklaim. |

## 5. Autentikasi dan Log (A07, A09)

Pengujian terstruktur delapan percobaan login sebelum/sesudah belum dilakukan. Status yang teramati selama setup akun sintetis adalah `200` untuk login berhasil, `401` untuk kredensial salah, dan `403` ketika request tidak menyertakan Origin yang diwajibkan.

Contoh log akses ditolak (identitas disamarkan):

```text
{"kejadian":"akses_ditolak","userId":"[disamarkan]","itemId":"P9001","rute":"PATCH /api/v1/items/[id]","waktu":"[timestamp]"}
```

Better Auth juga menghasilkan peringatan generik `Invalid password` pada uji kredensial salah. Pencatatan login gagal terstruktur, retensi log, dan perlindungan integritas log belum diverifikasi. Password, cookie sesi, token sesi, dan header autentikasi tidak dicatat ke dokumen bukti.

## 6. Ringkasan Risiko

Skor mengacu pada [risk register proyek](../../security/risk-register.md). Penanganan berikut hanya merangkum pengujian Modul 11; status proyek yang lebih luas perlu mengikuti risk register.

| Risiko | Skor | Status setelah uji ini | Risiko yang masih terbuka |
|---|---:|---|---|
| T-01 Credential stuffing / account takeover | 16 | Belum ditangani oleh siklus A05/IDOR ini | Rate limit, lockout, dan pengujian percobaan login masih perlu diverifikasi. |
| T-02 Privilege escalation ke admin | 20 | Parsial | Cakupan PENGGUNA/ADMIN pada PATCH item diuji; permukaan admin lain perlu audit terpisah. |
| T-03 Manipulasi parameter pesanan | 16 | Belum dinilai ulang | Validasi dan otorisasi seluruh alur pesanan perlu diuji khusus. |
| T-04 SQL Injection | 15 | Mitigasi terverifikasi pada pencarian item | Penelusuran query di seluruh aplikasi belum dilakukan. |
| T-06 Flooding / DoS | 16 | Belum ditangani | Rate limit dan kontrol ketersediaan perlu diuji. |
| T-07 Audit log tidak memadai | 9 | Parsial | Penolakan akses dicatat; login gagal terstruktur dan retensi log belum diverifikasi. |
| T-11 Perubahan data item tanpa izin | 9 | Mitigasi terverifikasi pada PATCH item | Endpoint mutasi lain tetap perlu ditinjau. |

## 7. Catatan Pemanfaatan AI

AI yang digunakan adalah AI assistant menggunakan Copilot SDK di VS Code. AI membantu menelusuri jalur kode, menyusun perubahan dan tes regresi. Pengembang memeriksa perubahan dan memverifikasi hasil dengan `curl`, Vitest, ESLint, TypeScript, pemeriksaan Git, dan browser Playwright. 
