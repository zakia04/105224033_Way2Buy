# Way2Buy — Marketplace Jasa Titip Produk Lokal

[![Version](https://img.shields.io/badge/released-v0.2-blue.svg)](https://github.com/zakia04/105224033_Way2Buy)
[![Framework](https://img.shields.io/badge/Next.js-16%20%7C%20React%2019-black.svg)](https://nextjs.org/)
[![Styling](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8.svg)](https://tailwindcss.com/)
[![Crypto](https://img.shields.io/badge/encryption-X25519%20%2B%20AES--256--GCM-green.svg)](https://nodejs.org/api/crypto.html)
[![Tests](https://img.shields.io/badge/tests-Vitest%20mocked-success.svg)](./docs/testing/laporan-pengujian-api.md)

Way2Buy adalah platform marketplace jasa titip (jastip) produk lokal dari berbagai daerah di Indonesia yang menghubungkan konsumen dengan jastiper lokal terpercaya. Melalui platform ini, konsumen dapat mencari dan memesan kuliner, kriya, fashion, serta oleh-oleh khas nusantara tanpa harus mendatangi kota asal secara fisik.

Dokumen teknis Modul 4 (App Router): [`docs/praktikum/modul-04.md`](./docs/praktikum/modul-04.md).
Dokumen teknis Modul 10 (Autentikasi dan Otorisasi): [`docs/praktikum/modul-10.md`](./docs/praktikum/modul-10.md).

> **Status rilis:** `v0.2` adalah rilis terakhir. Pekerjaan Milestone 3 di
> branch `main` masih dalam tahap verifikasi dan belum diberi tag `v0.3`.

---

## DAFTAR ISI

1. [Bagian I: Konsep Produk & Pengembangan Web (Milestone 1)](#bagian-i-konsep-produk--pengembangan-web-milestone-1)
   - [1.1 Konsep & Nama Produk](#11-konsep--nama-produk)
   - [1.2 Permasalahan yang Diselesaikan](#12-permasalahan-yang-diselesaikan)
   - [1.3 Sasaran Pengguna](#13-sasaran-pengguna)
   - [1.4 Fungsi Utama & Fitur Awal](#14-fungsi-utama--fitur-awal)
   - [1.5 Halaman Aplikasi](#15-halaman-aplikasi)
   - [1.6 Komponen Antarmuka Reusable](#16-komponen-antarmuka-reusable)
   - [1.7 Mock Data Produk](#17-mock-data-produk)
   - [1.8 Formulir & Validasi Sisi Klien](#18-formulir--validasi-sisi-klien)
   - [1.9 Desain Responsif](#19-desain-responsif)
   - [1.10 Aksesibilitas Web](#110-aksesibilitas-web)
   - [1.11 Struktur Direktori Proyek](#111-struktur-direktori-proyek)
2. [Bagian II: Kebutuhan & Rancangan Komponen Kriptografi (Rubrik R1)](#bagian-ii-kebutuhan--rancangan-komponen-kriptografi-rubrik-r1)
   - [2.1 Kebutuhan Kriptografi Produk (K1)](#21-kebutuhan-kriptografi-produk-k1)
   - [2.2 Justifikasi Pemilihan Komponen & Pustaka](#22-justifikasi-pemilihan-komponen--pustaka)
   - [2.3 Rancangan Komponen Kriptografi (K2)](#23-rancangan-komponen-kriptografi-k2)
   - [2.4 Implementasi Komponen (K3)](#24-implementasi-komponen-k3)
   - [2.5 Skenario Uji Otomatis dan Hasil (K4)](#25-skenario-uji-otomatis-dan-hasil-k4)
   - [2.6 Kepatuhan Keamanan & Data Sintetis](#26-kepatuhan-keamanan--data-sintetis)
   - [2.7 Panduan Demonstrasi Pekan 3 (±3 Menit) (K5)](#27-panduan-demonstrasi-pekan-3-3-menit-k5)
3. [Bagian III: Integrasi Logika Server dan Database (Milestone 2)](#bagian-iii-integrasi-logika-server-dan-database-milestone-2)
4. [Bagian IV: Cara Menjalankan Aplikasi & Pengujian](#bagian-iv-cara-menjalankan-aplikasi--pengujian)
5. [Bagian V: API, Autentikasi, dan Keamanan (Milestone 3)](#bagian-v-api-autentikasi-dan-keamanan-milestone-3)
6. [Bagian VI: Bukti Pengerjaan (Evidence)](#bagian-vi-bukti-pengerjaan-evidence)
7. [Bagian VII: Riwayat Rilis dan Pengumpulan](#bagian-vii-riwayat-rilis-dan-pengumpulan)

---

## BAGIAN I: KONSEP PRODUK & PENGEMBANGAN WEB (MILESTONE 1)

### 1.1 Konsep & Nama Produk

- **Nama Produk:** **Way2Buy** (_Way to Buy Local Goods_)
- **Deskripsi:** Platform penghubung konsumen dengan jastiper terpercaya untuk memesan dan membeli produk lokal khas daerah di seluruh Indonesia secara aman dan terstruktur.
- **Visi:** Mendekatkan kekayaan produk lokal nusantara ke tangan konsumen di mana pun mereka berada, sekaligus memberdayakan pelaku UMKM daerah dan komunitas jastiper lokal.

### 1.2 Permasalahan yang Diselesaikan

1. **Keterbatasan Akses Geografis:** Banyak kuliner legendaris dan kerajinan khas daerah yang tidak tersedia di e-commerce nasional konvensional karena masa simpan, kendala distribusi langsung, atau ketiadaan toko daring dari perajin aslinya.
2. **Risiko Penipuan Jastip Informal:** Praktik jastip yang marak melalui media sosial (Instagram/Twitter/WhatsApp) rentan terhadap penipuan transfer dana, barang tidak sesuai, dan pembatalan sepihak tanpa jaminan.
3. **Ketiadaan Perlindungan Privasi Alamat:** Praktik informal mengekspos alamat pengiriman dan kontak konsumen dalam percakapan terbuka tanpa enkripsi.

### 1.3 Sasaran Pengguna

- **Konsumen (Pembeli):**
  - Perantau yang merindukan makanan atau barang khas kampung halaman.
  - Wisatawan yang ingin membeli oleh-oleh tanpa repot membawa bagasi berlebih.
  - Penikmat kuliner, kriya, fesyen lokal yang mencari keaslian produk.
- **Jastiper Lokal (Penyedia Jasa):**
  - Individu atau kurir yang sedang atau sering berada di kota destinasi tertentu dan ingin memperoleh penghasilan tambahan melalui jasa pembelian dan pengiriman barang.

### 1.4 Fungsi Utama & Fitur Awal

- **Jelajahi Katalog Produk:** Melihat kurasi produk khas daerah berdasarkan kategori (_Makanan_, _Minuman_, _Fashion_, _Oleh-oleh_) dan kota asal.
- **Pencarian Produk Cepat:** Filter nama produk dan daerah secara _real-time_ di sisi klien.
- **Pengajuan Permintaan Titip:** Formulir pemesanan produk titipan dengan validasi data masukan secara _real-time_.
- **Integrasi Keamanan Kriptografi:** Alamat pesanan baru dienkripsi di server menggunakan X25519, HKDF-SHA-256, dan AES-256-GCM; ciphertext AES lama tetap dapat dibaca.

---

### 1.5 Halaman Aplikasi

Aplikasi terdiri dari halaman beranda, katalog, detail produk, informasi tentang Way2Buy, dan formulir permintaan titip yang saling terhubung melalui navigasi header dan footer:

| No  | Rute Halaman                         | File Sumber                                    | Fungsi dan Keterkaitan Alur Penggunaan                                                                                                                      |
| :-: | :----------------------------------- | :--------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- |
|  1  | **Beranda** (`/`)                    | [`app/page.tsx`](./app/page.tsx), [`components/features/home/HomePage.tsx`](./components/features/home/HomePage.tsx) | _Landing page_ yang menyajikan _hero banner_, nilai keunggulan produk (tiga langkah cara titip), kurasi produk populer, dan ajakan aksi (_Call-to-Action_). |
|  2  | **Jelajahi Produk** (`/produk`)      | [`app/produk/page.tsx`](./app/produk/page.tsx), [`components/features/products/ProductsPage.tsx`](./components/features/products/ProductsPage.tsx) | Katalog interaktif dengan filter kategori dan pencarian produk berdasarkan nama/kota. |
|  3  | **Detail Produk** (`/produk/[id]`)   | [`app/produk/[id]/page.tsx`](./app/produk/[id]/page.tsx), [`components/features/products/ProductDetail.tsx`](./components/features/products/ProductDetail.tsx) | Halaman detail produk yang dipilih menggunakan ID dari [`lib/catalog/products.ts`](./lib/catalog/products.ts), misalnya `/produk/P001`. |
|  4  | **Tentang Way2Buy** (`/tentang`)     | [`app/tentang/page.tsx`](./app/tentang/page.tsx), [`components/features/about/AboutPage.tsx`](./components/features/about/AboutPage.tsx) | Menjelaskan tujuan, masalah yang diselesaikan, dan fitur utama Way2Buy. |
|  5  | **Cara Titip & Formulir** (`/titip`) | [`app/titip/page.tsx`](./app/titip/page.tsx), [`components/features/requests/RequestPage.tsx`](./components/features/requests/RequestPage.tsx) | Halaman transaksional dengan formulir permintaan titip, validasi klien, dan proteksi kriptografi. |

---

### 1.6 Komponen Antarmuka Reusable

Struktur antarmuka dikelompokkan berdasarkan fitur di folder `components/features` dan `components/layout`. Setiap halaman utama memiliki komponen fiturnya sendiri:

- Beranda: [`components/features/home/HomePage.tsx`](./components/features/home/HomePage.tsx)
- Katalog dan detail produk: [`components/features/products`](./components/features/products)
- Formulir permintaan titip: [`components/features/requests`](./components/features/requests)

1. **`SiteHeader`** ([`components/layout/SiteHeader.tsx`](./components/layout/SiteHeader.tsx)):
   - Navigasi utama dengan penanda status aktif (_active indicator_), tautan rute dinamis, tombol **Daftar / Masuk**, dan status login pengguna.
2. **`SiteFooter`** ([`components/layout/SiteFooter.tsx`](./components/layout/SiteFooter.tsx)):
   - Komponen kaki halaman yang memuat identitas merek, slogan, dan hak cipta platform.
3. **`ProductCard`** ([`components/features/products/ProductCard.tsx`](./components/features/products/ProductCard.tsx)):
   - Kartu produk yang menampilkan ikon ilustrasi khas, kategori, nama produk, kota asal, harga terformat rupiah, rating bintang, dan tombol aksi pemesanan langsung.
4. **`ProductArtwork`** ([`components/features/products/ProductArtwork.tsx`](./components/features/products/ProductArtwork.tsx)):
   - Komponen presentasi visual dan _badge_ ilustrasi produk dengan latar belakang warna pastel tematik.
5. **`ProductCatalog`** ([`components/features/products/ProductCatalog.tsx`](./components/features/products/ProductCatalog.tsx)):
   - Komponen pengelola katalog yang mengintegrasikan bilah pencarian teks dan tombol pil filter kategori secara reaktif di sisi klien.
6. **`RequestForm`** ([`components/features/requests/RequestForm.tsx`](./components/features/requests/RequestForm.tsx)):
   - Formulir pemesanan lengkap dengan validasi komprehensif, umpan balik pesan kesalahan, pengiriman API, serta verifikasi dekripsi kriptografi interaktif.
7. **Autentikasi Better Auth** ([`app/(auth)`](./app/%28auth%29)):
   - Halaman daftar/masuk menggunakan Server Actions dan sesi Better Auth; tombol keluar tersedia sebagai [`TombolKeluar`](./components/TombolKeluar.tsx).
8. **`ProductDetail`** ([`components/features/products/ProductDetail.tsx`](./components/features/products/ProductDetail.tsx)):
   - Menampilkan detail produk berdasarkan ID pada URL `/produk/[id]`.

---

### 1.7 Mock Data Produk

Data produk tiruan disimpan secara terstruktur pada [`lib/catalog/products.ts`](./lib/catalog/products.ts) untuk mempersiapkan integrasi basis data pada Milestone 2:

```typescript
export interface Product {
  id: string;
  name: string;
  category: "Makanan" | "Fashion" | "Minuman" | "Oleh-oleh";
  origin: string;
  price: number;
  rating: number;
  illustration: string;
  description: string;
}
```

Daftar produk mencakup representasi ragam daerah nusantara:

- **P001:** Keripik Sanjai Balado (Bukittinggi, Sumatera Barat) — Rp35.000
- **P002:** Bakpia Pathok 25 (Yogyakarta) — Rp45.000
- **P003:** Kopi Arabika Gayo (Takengon, Aceh) — Rp85.000
- **P004:** Batik Tulis Motif Parang (Yogyakarta) — Rp275.000
- **P005:** Pempek Kapal Selam (Palembang, Sumatera Selatan) — Rp60.000
- **P006:** Kaos Lokal Braga (Bandung, Jawa Barat) — Rp110.000

---

### 1.8 Formulir & Validasi

Formulir permintaan titip pada [`components/features/requests/RequestForm.tsx`](./components/features/requests/RequestForm.tsx) menggunakan schema Zod bersama dari [`lib/schema/order.schema.ts`](./lib/schema/order.schema.ts). Schema yang sama memvalidasi input di sisi klien sebelum dikirimkan dan di API server sebelum pesanan diproses:

| Kolom Input              | Aturan Validasi                                    | Pesan Kesalahan                                                 |
| ------------------------ | -------------------------------------------------- | --------------------------------------------------------------- |
| **Nama Lengkap**         | Minimal 2 karakter non-spasi                       | _"Nama minimal terdiri dari 2 karakter."_                       |
| **Email**                | Format alamat email valid (RFC regex)              | _"Masukkan alamat email yang valid, misalnya nama@email.com."_  |
| **Nomor WhatsApp**       | Format angka/tanda plus, 9–16 digit                | _"Masukkan nomor WhatsApp yang valid (9–16 digit)."_            |
| **Pilihan Produk**       | Wajib memilih salah satu opsi dari katalog         | _"Pilih produk yang ingin dititipkan."_                         |
| **Jumlah Barang**        | Bilangan bulat positif &ge; 1                      | _"Jumlah minimal 1."_                                           |
| **Kota Tujuan / Alamat** | Minimal 3 karakter                                 | _"Masukkan kota tujuan pengiriman."_                            |
| **Catatan Khusus**       | Minimal 4 karakter jika memilih opsi produk kustom | _"Jelaskan produk yang ingin dititipkan (minimal 4 karakter)."_ |

- **Aksesibilitas Formulir:** Menggunakan atribut `aria-describedby` yang mengaitkan input dengan elemen pesan error `<p id="...-error">`, serta atribut `aria-invalid="true"` ketika terdapat kesalahan masukan.
- **Validasi Server:** Endpoint `POST /api/orders` memakai schema yang sama, sehingga validasi tetap berjalan meskipun pemeriksaan sisi klien dilewati. Pilihan produk diperiksa terhadap katalog statis saat ini; aplikasi belum menggunakan database.

---

### 1.9 Desain Responsif

Antarmuka Way2Buy dirancang menggunakan sistem utilitas Tailwind CSS dan CSS Media Queries yang diuji pada tiga titik henti (_breakpoints_):

- **Ponsel (&le; 640 px):** Navigasi ringkas dengan label pendek, _single-column layout_, _padding_ adaptif, dan ukuran tombol yang ramah sentuhan (_touch-friendly_).
- **Tablet (768 px):** Tata letak dua kolom pada katalog produk dan formulir permintaan, penyesuaian visual kartu produk.
- **Desktop (&ge; 1024 px):** Tata letak penuh tiga kolom pada katalog, _split layout_ pada formulir pemesanan, serta navigasi lengkap dengan tombol CTA header.

Tangkapan layar desktop, tablet, dan ponsel dari milestone sebelumnya tersedia
di [`docs/praktikum/evidence/`](./docs/praktikum/evidence/). Ambil ulang setelah
perubahan Milestone 3 untuk membuktikan tampilan versi terkini.

---

### 1.10 Aksesibilitas Web

Aplikasi menggunakan praktik aksesibilitas berikut. Laporan dan tangkapan
Lighthouse dari milestone sebelumnya tersedia di
[`docs/praktikum/evidence/LIGHTHOUSE.md`](./docs/praktikum/evidence/LIGHTHOUSE.md)
beserta tangkapan skornya; hasil tersebut belum dijalankan ulang untuk versi
Milestone 3 ini:

- Struktur semantik HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`).
- Skip link aksesibel di setiap halaman: `<a className="skip-link" href="#main-content">`.
- Pasangan `<label htmlFor="...">` pada seluruh input formulir.
- Kontras warna teks memenuhi WCAG 2.1 AA (&ge; 4.5:1; teks utama menghasilkan kontras 11.2:1).
- Ikon dekoratif ditandai dengan `aria-hidden="true"`.

---

## BAGIAN II: KEBUTUHAN & RANCANGAN KOMPONEN KRIPTOGRAFI (RUBRIK R1)

### 2.1 Kebutuhan Kriptografi Produk (K1)

Berdasarkan inventarisasi aset informasi (`../security/asset-inventory.md`) dan penilaian risiko (`../security/risk-register.md`), berikut adalah 3 data utama produk yang memerlukan perlindungan keamanan kriptografi:

| No  | ID Aset  | Data yang Dilindungi                                   |                    Tujuan Keamanan (CIA)                     | Prioritas  | Alasan & Mitigasi Ancaman                                                                                                                                                                               |
| :-: | :------: | :----------------------------------------------------- | :----------------------------------------------------------: | :--------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|  1  | **D-05** | **Alamat Pengiriman Konsumen** _(Fokus Implementasi)_  | **Kerahasiaan & Integritas** _(Confidentiality & Integrity)_ | **Tinggi** | Merupakan data pribadi sensitif (PII). Melindungi dari kebocoran saat penyimpanan/backup (**T-09**, **T-10**) dan manipulasi parameter pengiriman (**T-03**). Pesanan baru memakai X25519 + HKDF-SHA-256 + AES-256-GCM; format AES lama dipertahankan untuk dekripsi. |
|  2  | **D-06** | Data Transaksi (Nominal, status, referensi pembayaran) | **Integritas & Kerahasiaan** _(Integrity & Confidentiality)_ | **Tinggi** | Mencegah manipulasi jumlah tagihan (**T-03**) dan pemalsuan respons _payment gateway_ (**T-08**). Dilindungi oleh HMAC/tanda tangan digital dan enkripsi _in-transit_ (TLS).                            |
|  3  | **D-01** | Data Akun Konsumen (Kredensial & kontak)               |             **Kerahasiaan** _(Confidentiality)_              | **Tinggi** | Mencegah akses akun tidak sah dan _credential stuffing_ (**T-01**). Password dilindungi menggunakan algoritma _password hashing_ adaptif (Argon2id/bcrypt).                                             |

### 2.2 Justifikasi Pemilihan Komponen & Pustaka

Komponen kriptografi dasar difokuskan pada **Alamat Pengiriman Konsumen (Aset D-05)**:

- **Algoritma Terpilih:** Enkripsi hybrid **X25519 + HKDF-SHA-256 + AES-256-GCM**; AES-GCM tetap menjadi AEAD yang mengenkripsi alamat.
- **Pustaka Kriptografi:** Pustaka resmi dan terpelihara **`node:crypto`** bawaan _Node.js_ (didukung oleh _engine_ OpenSSL).
- **Kesesuaian Standar:** Memenuhi standar **NIST SP 800-38D**. Sandi klasik (seperti Caesar, Vigenère, atau XOR sederhana) **tidak digunakan** karena tidak memberikan jaminan keamanan modern.
- **Kerahasiaan + Autentikasi Data (AEAD):** Selain mengenkripsi plaintext menjadi ciphertext, algoritma GCM menghasilkan _Authentication Tag_ 128-bit untuk memvalidasi bahwa ciphertext tidak mengalami _tampering_ (perubahan) selama transit atau penyimpanan.

---

### 2.3 Rancangan Komponen Kriptografi (K2)

#### Alur Enkripsi (Encryption Flow)

```text
Alamat -> validasi 1–500 karakter
  -> pasangan X25519 ephemeral dan public key penerima
  -> rahasia bersama -> HKDF-SHA-256 (salt 32 byte)
  -> kunci AES-256 -> AES-256-GCM (nonce 12 byte, tag 16 byte)
  -> AAD mengikat versi, algoritma, key ID, public key ephemeral, salt, nonce
  -> envelope v2 yang disimpan server-side
```

#### Alur Dekripsi (Decryption Flow)

```text
Envelope v2 -> validasi field + status key registry
  -> X25519 shared secret -> HKDF-SHA-256 -> kunci AES-256
  -> verifikasi AAD/tag AES-GCM -> plaintext hanya jika autentikasi berhasil
```

#### Representasi Data

Struktur data didefinisikan menggunakan antarmuka TypeScript pada [`lib/crypto.ts`](./lib/crypto.ts):

```typescript
export interface EncryptedData {
  ciphertext: string; // Base64
  iv: string; // Base64 (12 byte)
  authTag: string; // Base64 (16 byte)
}
```

#### Sumber Keacakan (Randomness)

| Elemen Kriptografi             |      Ukuran       | Sumber Entropi & Fungsi                     | Standar         |
| :----------------------------- | :---------------: | :------------------------------------------ | :-------------- |
| **Initialization Vector (IV)** | 12 byte (96 bit)  | `crypto.randomBytes(12)` via OpenSSL CSPRNG | NIST SP 800-38D |
| **Kunci Enkripsi (Key)**       | 32 byte (256 bit) | `crypto.randomBytes(32)` via OpenSSL CSPRNG | FIPS 197        |

---

### 2.4 Implementasi Komponen (K3)

Komponen kriptografi diimplementasikan dan diintegrasikan secara fungsional ke dalam repositori:

1. **Modul Kriptografi Inti:** [`lib/crypto.ts`](./lib/crypto.ts) — Implementasi `encryptAddress()`, `decryptAddress()`, `validateAddress()`, dan `getEncryptionKey()`.
2. **API Endpoint Server:**
   - [`app/api/orders/route.ts`](./app/api/orders/route.ts): Endpoint pesanan yang secara otomatis mengenkripsi alamat konsumen sebelum disimpan.
   - [`app/api/crypto/route.ts`](./app/api/crypto/route.ts): Endpoint pendukung enkripsi, dekripsi, dan verifikasi integritas.
3. **Integrasi Antarmuka:** [`components/features/requests/RequestForm.tsx`](./components/features/requests/RequestForm.tsx) mengirim formulir ke Server Action; enkripsi dilakukan server-side. Formulir tidak menerima atau menampilkan plaintext hasil dekripsi.
4. **Dokumentasi Evaluasi:** [`docs/evaluasi-keamanan-kripto.md`](./docs/evaluasi-keamanan-kripto.md) — Dokumen evaluasi teknis dan simulasi deteksi _tampering_.

---

### 2.5 Skenario Uji Otomatis dan Hasil (K4)

Pengujian otomatis pada [`tests/crypto.test.ts`](./tests/crypto.test.ts) mencakup **8 skenario uji otomatis (13 assertions)**, melebihi ketentuan minimum 4 skenario. Seluruh skenario berhasil dijalankan (**100% Pass**):

| No  | Skenario Pengujian                        |      Jenis Pengujian      | Nilai Masukan Uji (Sintetis)                                 | Hasil yang Diharapkan                                                                                |    Status    |
| :-: | :---------------------------------------- | :-----------------------: | :----------------------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :----------: |
|  1  | Enkripsi alamat valid                     |        **Positif**        | Alamat sintetis (string 81 karakter)                         | Menghasilkan objek `EncryptedData` dengan ciphertext ≠ plaintext, IV 12 byte, dan auth tag 16 byte.  | ✅ **Lulus** |
|  2  | Dekripsi ciphertext valid                 |        **Positif**        | Objek terenkripsi dari Skenario 1 & string Unicode nusantara | Berhasil didekripsi menjadi string yang identik dengan plaintext awal tanpa karakter korup.          | ✅ **Lulus** |
|  3  | Input kosong dan spasi ditolak            |        **Negatif**        | `""` dan `"   "`                                             | Melempar error validasi _"tidak boleh kosong"_.                                                      | ✅ **Lulus** |
|  4  | Input bertipe non-string ditolak          |        **Negatif**        | `12345`, `null`, `undefined`                                 | Melempar error validasi _"harus berupa string"_.                                                     | ✅ **Lulus** |
|  5  | Uji batas panjang alamat                  |         **Batas**         | String 501 karakter & string 500 karakter                    | 501 karakter ditolak (_melebihi batas_); tepat 500 karakter berhasil dienkripsi dan didekripsi.      | ✅ **Lulus** |
|  6  | Ciphertext hasil modifikasi ditolak       |      **Integritas**       | Ciphertext valid dengan 1 bit di-flip (`buf[0] ^ 0xFF`)      | Dekripsi ditolak oleh OpenSSL GCM (_authentication failure_), mencegah manipulasi data.              | ✅ **Lulus** |
|  7  | Auth tag palsu ditolak                    |      **Integritas**       | Ciphertext valid dengan auth tag acak palsu                  | Dekripsi ditolak karena verifikasi tanda autentikasi gagal.                                          | ✅ **Lulus** |
|  8  | Dua kali enkripsi menghasilkan IV berbeda | **Keacakan (Randomness)** | Plaintext yang sama dienkripsi 2 kali                        | Menghasilkan IV dan ciphertext yang berbeda, namun keduanya dapat didekripsi ke plaintext yang sama. | ✅ **Lulus** |

_Dokumentasi komponen kriptografi tersedia pada
[`docs/evaluasi-keamanan-kripto.md`](./docs/evaluasi-keamanan-kripto.md);
hasil tes aktual berasal dari eksekusi Vitest._

---

### 2.6 Kepatuhan Keamanan & Data Sintetis

- **Kerahasiaan Kunci:** Kunci enkripsi tidak pernah di-hardcode di repositori. Template variabel lingkungan publik disediakan di [`.env.example`](./.env.example).
- **Data Sintetis:** Seluruh data pada unit test dan mock data menggunakan data sintetis (dummy) dan bukan data pribadi asli.

---

### 2.7 Panduan Demonstrasi Pekan 3 (±3 Menit) (K5)

Panduan alur demonstrasi individual pada pertemuan pekan 3:

1. **Menit 0:00 – 0:45 (Latar Belakang & Kebutuhan Kriptografi - K1 & K2):**
   - Buka dokumen evaluasi kriptografi: [`docs/evaluasi-keamanan-kripto.md`](./docs/evaluasi-keamanan-kripto.md).
   - Jelaskan konsep Way2Buy dan tabel kebutuhan data: **D-05 Alamat Pengiriman Konsumen** dipilih sebagai fokus implementasi kriptografi karena memuat informasi pribadi (PII) yang rentan terhadap kebocoran basis data (**T-09/T-10**) dan manipulasi (**T-03**).
   - Jelaskan alur hybrid: **X25519 + HKDF-SHA-256 + AES-256-GCM**, salt 32 byte, nonce 12 byte, auth tag 16 byte, serta AAD metadata.
2. **Menit 0:45 – 1:45 (Demonstrasi Implementasi & Alur Produk - K3):**
   - Buka halaman `/titip` dan gunakan hanya data sintetis. Setelah submit, halaman menampilkan nomor pesanan; alamat dienkripsi server sebelum disimpan dan ciphertext tidak ditampilkan pada UI.
   - Untuk bukti teknis hybrid, integrasi pesanan, kompatibilitas AES legacy, dan lifecycle key, lihat tes di `tests/crypto-hybrid.test.ts`, `tests/crypto-keyring.test.ts`, `tests/api/orders-crypto.test.ts`, dan `tests/api/crypto-route.test.ts`. Endpoint demonstrasi `/api/crypto` tidak memiliki tombol dekripsi pada UI; operasi dekripsi melalui endpoint memerlukan sesi ADMIN terverifikasi.
3. **Menit 1:45 – 2:30 (Pengujian Otomatis - K4):**
   - Jalankan `npm run test:run -- tests/crypto.test.ts tests/crypto-hybrid.test.ts tests/crypto-keyring.test.ts tests/api/orders-crypto.test.ts tests/api/crypto-route.test.ts tests/admin/crypto-actions.test.ts`.
   - Tunjukkan hasil eksekusi aktual; tes keyring memakai mock Prisma dan direktori sementara, bukan database.
4. **Menit 2:30 – 3:00 (Kepatuhan Repositori & Penutupan - K5):**
   - Tunjukkan template [`.env.example`](./.env.example); jangan membuka atau menampilkan `.env` maupun kunci aktif.
   - Tunjukkan dokumentasi yang tersedia: [`docs/evaluasi-keamanan-kripto.md`](./docs/evaluasi-keamanan-kripto.md), [`docs/keamanan.md`](./docs/keamanan.md), dan [`docs/testing/laporan-keamanan-akses.md`](./docs/testing/laporan-keamanan-akses.md).

---

## BAGIAN III: INTEGRASI LOGIKA SERVER DAN DATABASE (MILESTONE 2)

### 3.1 Teknologi yang Digunakan

Pengembangan Milestone 2 menggunakan teknologi berikut:

- **Next.js 16.5.1** sebagai framework aplikasi web.
- **React 19.3.0** untuk membangun antarmuka pengguna.
- **TypeScript** sebagai bahasa pemrograman.
- **Tailwind CSS v4** untuk desain antarmuka.
- **PostgreSQL** sebagai sistem manajemen basis data.
- **Prisma ORM 7.10.1** untuk pengelolaan database.
- **Zod 4.6.7** untuk validasi data.
- **better-auth 1.7.30** untuk autentikasi dan otorisasi.
- **Server Actions** untuk menangani proses pengelolaan data di sisi server.

### 3.2 Perancangan Database

Way2Buy menggunakan PostgreSQL dengan Prisma ORM 7.10.1. Database memiliki dua entitas utama, yaitu `Product` dan `Order`.

**Entitas Product**

Menyimpan informasi produk lokal yang tersedia pada platform Way2Buy.

Atribut utama:
- `id`: Identitas produk.
- `name`: Nama produk.
- `category`: Kategori produk.
- `origin`: Daerah asal produk.
- `price`: Harga produk.
- `rating`: Penilaian produk.
- `illustration`: Ilustrasi produk.
- `description`: Deskripsi produk.
- `createdAt`: Waktu pembuatan data.
- `updatedAt`: Waktu pembaruan data.

**Entitas Order**

Menyimpan informasi permintaan jasa titip dari konsumen.

Atribut utama:
- `id`: Identitas pesanan.
- `customerName`: Nama pelanggan.
- `email`: Email pelanggan.
- `phone`: Nomor WhatsApp pelanggan.
- `productName`: Nama produk yang dipesan.
- `productId`: Relasi ke entitas Product.
- `quantity`: Jumlah produk.
- `notes`: Catatan pesanan.
- `destinationCiphertext`: Alamat tujuan terenkripsi.
- `destinationIv`: Initialization Vector.
- `destinationAuthTag`: Authentication Tag.
- `status`: Status pesanan.
- `createdAt`: Waktu pembuatan pesanan.
- `updatedAt`: Waktu pembaruan pesanan.

Kedua entitas memiliki relasi satu-ke-banyak (one-to-many), yaitu satu produk dapat memiliki beberapa pesanan. Relasi tersebut menggunakan `productId` sebagai foreign key dengan aturan `onDelete: Restrict`.

File skema database tersedia pada `prisma/schema.prisma`.

### 3.3 Implementasi Server Actions

Server Actions digunakan untuk menangani operasi pengelolaan data secara langsung di sisi server.

**Product Server Actions**

File: `app/actions/product.ts`

Fungsi yang tersedia:
- Create Product: Menambahkan produk baru.
- Update Product: Memperbarui informasi produk.
- Delete Product: Menghapus produk.

Pengelolaan produk dilakukan melalui antarmuka admin Way2Buy.

**Order Server Actions**

File: `app/actions/order.ts`

Fungsi yang tersedia:
- Create Order: Membuat pesanan baru.
- Validasi data pesanan menggunakan Zod.
- Memeriksa keberadaan produk melalui Prisma.
- Mengenkripsi alamat pesanan baru melalui keyring hybrid; pembacaan data AES legacy memerlukan kunci lama.
- Menyimpan data pesanan ke PostgreSQL.

Formulir permintaan titip pada `components/features/requests/RequestForm.tsx` telah diintegrasikan dengan fungsi `createOrder()`.

Pengelolaan daftar pesanan, perubahan status, dan penghapusan pesanan juga tersedia melalui antarmuka admin.

### 3.4 Validasi Sisi Server

Validasi data menggunakan Zod melalui schema yang tersedia pada `lib/schema/order.schema.ts`.

Validasi dilakukan sebelum data diproses atau disimpan ke database.

Validasi mencakup:
- Nama pelanggan.
- Format alamat email.
- Nomor WhatsApp.
- Pilihan produk.
- Jumlah barang.
- Kota tujuan atau alamat pengiriman.
- Catatan khusus.

Apabila masukan tidak memenuhi ketentuan, sistem menolak pemrosesan data dan mengembalikan pesan kesalahan untuk ditampilkan pada formulir.

### 3.5 Migration dan Seed Data

Struktur database dikelola menggunakan Prisma Migration.

Lokasi file:
- `prisma/schema.prisma`
- `prisma/migrations/`
- `prisma/seed.ts`
- `prisma7.config.ts`

Seed menggunakan data sintetis dari katalog produk Way2Buy. Proses seeding menggunakan operasi `upsert` untuk menyinkronkan data produk berdasarkan ID.

Perintah yang digunakan:

```bash
npm run db:generate
npx prisma migrate status
npm run db:seed
```

Hasil pengujian:
- Prisma Schema berhasil divalidasi.
- Prisma Client 7.10.1 berhasil dibuat.
- Migration database berstatus up to date.
- Seed berhasil menyinkronkan enam produk.

### 3.6 Hasil Pengujian Milestone 2

Pengujian dilakukan terhadap fungsi CRUD, relasi database, validasi, dan proses integrasi aplikasi.

| No. | Skenario Pengujian | Hasil |
|---|---|---|
| 1 | Menambahkan produk | Berhasil |
| 2 | Melihat daftar produk | Berhasil |
| 3 | Memperbarui produk | Berhasil |
| 4 | Menghapus produk | Berhasil |
| 5 | Membuat pesanan | Berhasil |
| 6 | Melihat daftar pesanan | Berhasil |
| 7 | Memperbarui status pesanan | Berhasil |
| 8 | Menghapus pesanan | Berhasil |
| 9 | Memeriksa relasi Product dan Order | Perlu verifikasi |
| 10 | Menguji proteksi penghapusan produk yang masih memiliki pesanan | Perlu verifikasi |

**Hasil pengujian teknis:**

| Pengujian | Hasil |
|---|---|
| Prisma Validate | Lulus |
| Prisma Generate | Lulus |
| Prisma Migration Status | Lulus |
| Prisma Seed | Lulus |
| ESLint | Lulus |
| TypeScript Check | Lulus |
| Production Build | Lulus |
| Pengiriman pesanan valid | Lulus |
| Validasi input formulir | Lulus |

Pengujian otomatis pada `tests/crypto.test.ts` menghasilkan 13 pengujian berhasil. Pengujian tersebut berfokus pada modul kriptografi dan bukan pengujian integrasi otomatis CRUD.

**Catatan:** Pengujian relasi dan tiga skenario penolakan validasi secara langsung pada Server Actions masih perlu diverifikasi sebelum dinyatakan lulus.

## BAGIAN IV: CARA MENJALANKAN APLIKASI & PENGUJIAN

### 4.1 Prasyarat

- **Node.js** versi ≥ 20.9 (persyaratan Next.js 16)
- **npm** dan PostgreSQL yang dapat diakses melalui `DATABASE_URL`

### 4.2 Instalasi Dependensi

Jalankan perintah berikut di dalam direktori `way2buy`:

```bash
npm ci
```

### 4.3 Menyiapkan Variabel Lingkungan

Bangkitkan pasangan kunci X25519 lokal tanpa menampilkan private key:

```powershell
npm run crypto:keygen
```

Perintah menyimpan file keypair di `.lab/crypto-keys/` (folder ignored oleh
Git) dan menampilkan ID key saja. Deployment dapat menetapkan
`WAY2BUY_X25519_KEYRING_DIR` ke secret volume server-side. Setelah migration
registry diterapkan dan keyfile tersedia pada server, admin mengaktifkan key
melalui `/admin/kriptografi`. Migration belum dijalankan otomatis.

Salin contoh konfigurasi lingkungan ke file `.env.local` (PowerShell):

```powershell
Copy-Item .env.example .env.local
```

Isi nilai lokal yang sesuai pada `.env.local`; jangan commit file ini:

```dotenv
DATABASE_URL=URL_POSTGRESQL_LOKAL
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=SECRET_ACAK_MINIMAL_32_KARAKTER
WAY2BUY_X25519_KEYRING_DIR=.lab/crypto-keys
WAY2BUY_ENCRYPTION_KEY=
WAY2BUY_BACKUP_ENCRYPTION_KEY=
ADMIN_API_TOKEN=TOKEN_ADMIN_ACAK_UNTUK_ENDPOINT_LEGACY
```

`WAY2BUY_ENCRYPTION_KEY` hanya diperlukan untuk mendekripsi pesanan AES lama;
nilai kosong tidak mengaktifkan fallback AES untuk pesanan baru.
Migration registry `20261225213000_add_crypto_key_registry` harus diterapkan
oleh operator sebelum fitur hybrid dipakai; langkah setup ini tidak
menjalankannya otomatis.
`CUACA_API_URL` bersifat opsional; aplikasi memakai endpoint publik Open-Meteo
jika tidak ditetapkan. Open-Meteo tidak memerlukan API key. `ADMIN_API_TOKEN`
digunakan oleh jalur administrasi lama (`/api/products`, `/api/admin/orders`,
dan Server Actions produk); token ini berbeda dari sesi Better Auth dan harus
diisi dengan nilai acak yang kuat jika jalur tersebut dipakai.
`WAY2BUY_BACKUP_ENCRYPTION_KEY` adalah key Base64 terpisah sepanjang 32 byte
yang hanya diperlukan untuk utilitas backup terenkripsi; jangan gunakan ulang
key enkripsi alamat atau secret aplikasi.

### 4.4 Menjalankan Pengujian Otomatis

Jangan menjalankan seluruh suite tanpa database tes terisolasi. Beberapa tes
lama menghapus fixture database dan sebagian melakukan `deleteMany()` tanpa
filter. Untuk verifikasi aman, jalankan tes mock/unit yang ditinjau:

```bash

Script development mengikat listener ke `127.0.0.1`; ini membatasi akses ke
mesin lokal dan tidak menggantikan konfigurasi ingress/TLS deployment.bash
npm run test:run -- tests/otorisasi.test.ts tests/auth-session.test.ts tests/auth-actions.test.ts tests/admin-page-access.test.ts tests/api/admin-orders-access.test.ts tests/api/crypto-route.test.ts tests/api/legacy-products-access.test.ts tests/api/v1-route-errors.test.ts tests/api/item-search.test.ts tests/api/item-idor.test.ts tests/api/items.test.ts tests/api/product-orders-access.test.ts tests/api/cuaca.test.ts tests/eksternal/cuaca.test.ts tests/components/kartu-cuaca.test.ts tests/dasbor-actions.test.ts tests/layanan/item.test.ts tests/crypto.test.ts
npm run lint
npx tsc --noEmit
```

### 4.5 Menjalankan Aplikasi Web

```bash
npm run dev
```

Buka peramban (_browser_) pada alamat:

- **Beranda:** `http://localhost:3000`
- **Katalog Produk:** `http://localhost:3000/produk`
- **Formulir Permintaan Titip:** `http://localhost:3000/titip`

---

## BAGIAN V: API, AUTENTIKASI, DAN KEAMANAN (MILESTONE 3)

### 6.1 Teknologi dan arsitektur

Way2Buy menggunakan Next.js 16 App Router, React 19, TypeScript, Zod,
Better Auth, Prisma 7 dengan adapter PostgreSQL, serta Vitest. Route Handler
v1 berada di `app/api/v1/`; Prisma diakses dari server melalui helper dan
layanan di `lib/`. Halaman publik merender katalog; mutasi terikat pada sesi,
permission, kepemilikan, atau token admin legacy sesuai jalur yang dipanggil.

### 6.2 REST API v1

OpenAPI 3.1 adalah kontrak untuk operasi v1 di
[`docs/api/openapi.yaml`](./docs/api/openapi.yaml); dokumentasi keamanan dan
pengujian tersedia di [`docs/keamanan.md`](./docs/keamanan.md) dan
[`docs/testing/laporan-pengujian-api.md`](./docs/testing/laporan-pengujian-api.md).
Endpoint yang didokumentasikan:

| Method dan path | Kegunaan | Akses |
|---|---|---|
| `GET /api/v1/products` | Katalog dengan pagination dan filter kategori | Publik |
| `POST /api/v1/products` | Membuat produk | Sesi; izin `item:buat`; pemilik dari sesi |
| `GET /api/v1/products/{id}` | Detail produk | Publik |
| `PATCH /api/v1/products/{id}` | Memperbarui produk | Sesi; pemilik atau ADMIN |
| `DELETE /api/v1/products/{id}` | Menghapus produk | Sesi; pemilik atau ADMIN; menolak produk berpesanan |
| `GET /api/v1/products/{id}/orders` | Ringkasan pesanan produk | Sesi; pemilik atau ADMIN |
| `GET /api/v1/items?q=` | Pencarian item | Publik |
| `PATCH /api/v1/items/{id}` | Memperbarui item | Sesi; pemilik atau ADMIN |
| `DELETE /api/v1/items/{id}` | Menghapus item | Sesi; pemilik atau ADMIN |
| `GET /api/v1/pengguna` | Daftar DTO pengguna terbatas | Sesi dan izin `pengguna:lihat` (ADMIN) |
| `GET /api/v1/cuaca` | Data cuaca eksternal | Publik |

Error pada API v1 menggunakan `application/problem+json` (Problem Details
RFC 9457). Validasi request menggunakan Zod; response sukses memakai DTO untuk
mencegah field internal atau sensitif ikut terkirim.

### 6.3 Endpoint legacy

Di luar kontrak utama v1 masih ada:

- `POST /api/orders` untuk permintaan titip publik; alamat dienkripsi sebelum
  disimpan.
- `GET /api/products` untuk katalog lama; mutasi produk lama memerlukan
  `ADMIN_API_TOKEN`.
- `/api/admin/orders` untuk operasi pesanan berbasis Bearer `ADMIN_API_TOKEN`.
- `POST /api/crypto` untuk enkripsi dan simulasi integritas publik; operasi
  dekripsi memerlukan sesi ADMIN dan izin `kriptografi:dekripsi`.
- `/api/auth/[...all]` untuk Better Auth.

Route legacy tidak semuanya memakai Problem Details dan tidak tercakup dalam
kontrak OpenAPI v1. Integrasi baru sebaiknya menggunakan API v1.

### 6.4 Autentikasi dan otorisasi

Better Auth memverifikasi session di server melalui
[`lib/dal.ts`](./lib/dal.ts). Cookie default memakai prefix
`better-auth`; cookie `httpOnly` dan `SameSite=Lax`, serta secure/prefix
`__Secure-` ketika protokol atau konfigurasi deployment mengaktifkan HTTPS.
`proxy.ts` hanya melakukan pemeriksaan cookie optimistik—DAL dan Route Handler
tetap memverifikasi sesi.

| Izin | PENGGUNA | ADMIN |
|---|:---:|:---:|
| `item:buat` | Ya | Ya |
| `item:kelola-semua` | Tidak | Ya |
| `pengguna:lihat` | Tidak | Ya |
| `pengguna:ubah-peran` | Tidak | Ya |
| `kriptografi:dekripsi` | Tidak | Ya |

Produk yang dibuat melalui jalur v1 memperoleh `pemilikId` dari session.
Pengguna biasa dibatasi ke item miliknya; ADMIN dapat mengelola lintas pemilik.
Pendaftaran tidak menerima role dari client dan role default adalah
`PENGGUNA`. Promosi ADMIN dilakukan oleh operator, bukan endpoint pendaftaran.

### 6.5 Layanan eksternal dan penanganan kegagalan

Kartu cuaca Open-Meteo tampil di katalog `/produk`. Helper memvalidasi payload,
memberi batas timeout, dan mengembalikan status gagal yang dipetakan route ke
503; katalog tetap dapat dipakai ketika cuaca tidak tersedia. Tidak diperlukan
API key.

### 6.6 Pengujian aman dan bukti

Tes API/keamanan yang dijalankan dalam verifikasi menggunakan mock Prisma,
session, dan layanan eksternal. Laporan mencatat command, jumlah hasil aktual,
serta batasan. Empat tes berbasis database nyata tidak dijalankan karena
melakukan cleanup fixture, termasuk `deleteMany()`. Hasil tes mock tidak
menggantikan pengujian deployment, PostgreSQL, maupun layanan live.

Screenshot baru untuk autentikasi, penolakan akses, dan respons katalog cuaca
belum disertakan; ambil secara manual saat demonstrasi jika diminta dosen.

Dokumentasi keamanan operasional mencakup
[`docs/security/network-security.md`](./docs/security/network-security.md),
[`docs/security/tls-configuration.md`](./docs/security/tls-configuration.md),
[`docs/security/secrets-management.md`](./docs/security/secrets-management.md),
[`docs/security/backup-recovery.md`](./docs/security/backup-recovery.md),
[`docs/security/logging-and-monitoring.md`](./docs/security/logging-and-monitoring.md),
[`docs/security/alert-analysis.md`](./docs/security/alert-analysis.md), dan
[`docs/security/incident-response-playbook.md`](./docs/security/incident-response-playbook.md).
Jalankan `npm run security:simulate` untuk simulasi insiden sintetis; perintah
tersebut tidak melakukan containment jaringan sungguhan.

---

## BAGIAN VI: BUKTI PENGERJAAN (EVIDENCE)

Direktori `evidence/` pada root tidak tersedia. Screenshot milestone
sebelumnya ada di `docs/praktikum/evidence/`, tetapi tidak otomatis menjadi
bukti untuk semua perilaku Milestone 3. Dokumen Lighthouse dan gambar skor
merupakan hasil terdahulu, bukan pengukuran ulang Milestone 3. Dokumentasi dan
hasil tes yang tersedia:

| Bukti | Lokasi |
|---|---|
| Kontrak REST API v1 | [`docs/api/openapi.yaml`](./docs/api/openapi.yaml) |
| Hasil tes API mock | [`docs/testing/laporan-pengujian-api.md`](./docs/testing/laporan-pengujian-api.md) |
| Evaluasi keamanan dan matriks akses | [`docs/keamanan.md`](./docs/keamanan.md) |
| Hasil tes autentikasi/otorisasi | [`docs/testing/laporan-keamanan-akses.md`](./docs/testing/laporan-keamanan-akses.md) |
| Tangkapan respons error API v1 terdahulu | [`docs/praktikum/evidence/curl-products.png`](./docs/praktikum/evidence/curl-products.png) |
| Screenshot tampilan dan responsif milestone sebelumnya | [`docs/praktikum/evidence/`](./docs/praktikum/evidence/) |

Screenshot yang perlu diperbarui atau diambil manual sebelum pengumpulan:

1. Beranda/katalog versi terkini pada desktop, tablet, dan ponsel.
2. Katalog versi terkini dengan kartu cuaca Open-Meteo tampil serta kondisi
   fallback yang tetap membiarkan katalog digunakan.
3. PENGGUNA ditolak dari `/admin/produk` dan ADMIN dapat membuka halaman
   tersebut. Jangan tampilkan token pada screenshot.
4. Respons API tanpa sesi (`401`), role tidak berizin (`403`), dan kasus
   ownership (`404`) pada API v1 menggunakan data sintetis; jangan tampilkan
   cookie/token. Screenshot `curl-products.png` yang ada hanya menunjukkan
   respons `422`, bukan pengganti skenario tersebut.
5. Output 18 suite tes aman dan hasil lint/typecheck terbaru.
6. Hasil Lighthouse terkini jika rubrik membutuhkan skor aksesibilitas; skor
   terdahulu tidak diklaim sebagai hasil Milestone 3.

---

## BAGIAN VII: RIWAYAT RILIS DAN PENGUMPULAN

### Tag v0.1

- **Versi Tag:** `v0.1`
- **Perintah Pembuatan Tag:**
  ```bash
  git tag -a v0.1 -m "Release v0.1: Milestone 1 Web Antarmuka & Komponen Kriptografi Dasar Way2Buy"
  git push origin v0.1
  ```
- **Catatan Pengumpulan:** Tautan repositori GitHub dan tag `v0.1` diserahkan melalui kolom teks daring sesuai instruksi. Komit yang dinilai adalah komit yang ditunjuk oleh tag `v0.1`.

### Tag v0.2

### Versi Produk

- **Versi sebelumnya:** `v0.1` — Milestone 1: Pengembangan antarmuka web dan komponen kriptografi dasar.
- **Versi saat ini:** `v0.2` — Milestone 2: Integrasi logika server dan database produk web.

### Ringkasan Pembaruan v0.2

1. Implementasi Product Server Actions.
2. Implementasi Order Server Actions.
3. Integrasi PostgreSQL menggunakan Prisma ORM 7.10.1.
4. Implementasi relasi database Product dan Order.
5. Implementasi validasi sisi server menggunakan Zod.
6. Implementasi migration dan seed data sintetis.
7. Integrasi penyimpanan pesanan secara persisten.
8. Integrasi enkripsi hybrid alamat pesanan dengan kompatibilitas dekripsi AES legacy.

### Perintah Pembuatan Tag

Setelah seluruh perubahan selesai di-commit dan di-push ke branch `main`, jalankan:

```bash
git tag -a v0.2 -m "Release v0.2: Milestone 2 Server and Database Integration"
git push origin v0.2
```

Tag `v0.1` tetap dipertahankan sebagai versi Milestone 1.

### Catatan Pengumpulan

Repository GitHub dan tag `v0.2` digunakan sebagai bukti pengumpulan Milestone 2 melalui Moodle.