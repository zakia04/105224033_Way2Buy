# Catatan Penggunaan AI (AI_LOG.md)

Dokumen ini mencatat penggunaan asisten kecerdasan buatan (AI) selama proses perancangan, implementasi, dokumentasi, dan pengujian komponen kriptografi pada produk **Way2Buy**. Penggunaan AI dilakukan sebagai alat bantu, sedangkan keputusan akhir dan validasi implementasi dilakukan oleh pengembang.

## 1. Alat AI yang Digunakan

- **Google Antigravity:** Gemini 3.8 Flash / Claude Opus Thinking.
- **ChatGPT:** GPT-6.

## 2. Tujuan Penggunaan AI

AI digunakan untuk membantu:

1. Meninjau pemilihan algoritma enkripsi AES-256-GCM.
2. Memeriksa implementasi enkripsi dan dekripsi menggunakan modul `node:crypto`.
3. Meninjau validasi input, pengelolaan kunci, nonce/IV, dan authentication tag.
4. Menyusun serta memperbaiki dokumentasi keputusan kriptografi.
5. Mengembangkan skenario pengujian untuk memastikan data yang dimodifikasi atau menggunakan kunci yang salah ditolak.
6. Memeriksa kesesuaian dokumentasi dan implementasi dengan ketentuan Tugas 2.

## 3. Ringkasan Prompt

Beberapa instruksi yang diberikan kepada AI meliputi:

- Meninjau implementasi AES-256-GCM pada aplikasi Way2Buy.
- Memeriksa keamanan proses enkripsi dan dekripsi serta validasi input.
- Menambahkan pengujian untuk ciphertext yang dimodifikasi, authentication tag yang tidak valid, IV yang tidak sesuai, dan penggunaan kunci yang salah.
- Memperbaiki dokumentasi keputusan kriptografi agar menjelaskan mekanisme, parameter, alasan pemilihan, serta pengelolaan kunci.
- Memastikan dokumentasi pengujian sesuai dengan hasil pengujian aktual.

## 4. Bagian yang Digunakan dan Dimodifikasi

| Bagian | Bantuan AI | Tindakan Pengembang |
|---|---|---|
| `lib/crypto.ts` | Tinjauan validasi input, Base64, kunci, IV, dan authentication tag | Memeriksa dan menyesuaikan implementasi |
| `tests/crypto.test.ts` | Saran penambahan skenario pengujian | Menambahkan dan menjalankan pengujian |
| `KEPUTUSAN.md` | Penyusunan dan perbaikan dokumentasi keputusan | Meninjau serta menyesuaikan isi dokumen |
| Dokumentasi keamanan | Saran konsistensi parameter dan hasil pengujian | Memeriksa kesesuaian dengan implementasi |

## 5. Tindakan dan Validasi

Setiap hasil yang disarankan oleh AI diperiksa dan divalidasi dengan kriteria berikut:

1. **Keamanan Tanpa Secret:** Memastikan tidak ada kunci enkripsi asli, token produksi, password, atau credential yang ditulis langsung ke dalam source code maupun diunggah ke repositori.
2. **Kesesuaian Aset:** Memeriksa konsistensi pemetaan aset D-05, D-06, dan D-01 dengan dokumentasi inventarisasi keamanan.
3. **Pustaka Terpelihara:** Memastikan implementasi menggunakan modul resmi `node:crypto`, bukan algoritma kriptografi buatan sendiri atau sandi klasik seperti Caesar, Vigenere, dan XOR.
4. **Data Sintetis:** Memastikan data yang digunakan dalam pengujian merupakan data dummy dan bukan data pribadi pengguna.
5. **Kesesuaian Rubrik:** Memeriksa kelengkapan pekerjaan berdasarkan komponen penilaian Tugas 2:
   - K1: Pemilihan mekanisme (20%).
   - K2: Implementasi dan parameter (30%).
   - K3: Validasi input dan pengelolaan kunci (15%).
   - K4: Pengujian dan penolakan data tidak valid (25%).
   - K5: Dokumentasi, demonstrasi, dan AI Log (10%).

## 6. Verifikasi Hasil

Hasil implementasi diperiksa melalui pengujian otomatis menggunakan perintah `npm test`. Pada pengujian terakhir, diperoleh hasil:

- Total skenario pengujian: 12.
- Total assertion: 17.
- Pengujian berhasil: 17.
- Pengujian gagal: 0.

Pemeriksaan tambahan terhadap tipe data dilakukan menggunakan perintah `npx tsc --noEmit`. Hasil pengujian dan pemeriksaan tersebut digunakan sebagai dasar validasi implementasi.

## 7. Pernyataan Penggunaan AI

AI digunakan sebagai alat bantu dalam proses pembelajaran, peninjauan kode, penyusunan dokumentasi, dan pengembangan skenario pengujian. Seluruh saran yang digunakan tetap diperiksa dan disesuaikan dengan kebutuhan aplikasi Way2Buy. Tanggung jawab atas kode akhir, pengujian, dan hasil implementasi berada pada pengembang.

## 8. Pekerjaan hybrid encryption

Pada tahap Tugas 3, AI membantu meninjau dan mengimplementasikan migrasi
bertahap dari enkripsi AES legacy ke X25519 + HKDF-SHA-256 + AES-256-GCM.
Perubahan yang ditinjau meliputi:

- `lib/crypto/hybrid.ts` dan `lib/crypto/keyring.ts`.
- `scripts/crypto/generate-keypair.ts`, registry Prisma, dan migration aditif.
- Integrasi enkripsi pada Server Action dan endpoint pesanan.
- Permission admin, halaman pengelolaan lifecycle key, dan endpoint demo.
- Tes unit dengan data sintetis serta Prisma yang di-mock.
- Pembaruan dokumen keputusan, rancangan, dan README.

Private key tidak dicetak ke terminal atau disimpan di database. Migration
disiapkan tetapi tidak dijalankan. Hasil validasi implementasi tahap ini:

- Tes Vitest mock/unit: 6 file, 28 tes lulus; seluruh akses Prisma pada tes
  keyring di-mock.
- `npm run lint`: lulus.
- `npx tsc --noEmit`: lulus setelah koreksi tipe.
- `git diff --check`: lulus.
- `npm run crypto:keygen` diuji menggunakan direktori sementara; proses hanya
  menampilkan ID key, kedua file dibuat, dan direktori sementara dihapus.
- Tidak ada migration atau operasi database yang dijalankan.

Hasil historis pada bagian 6 hanya merujuk pada pengujian AES sebelumnya.

## 9. Pekerjaan keamanan aplikasi

AI membantu meninjau konfigurasi jaringan, alur session/otorisasi, penanganan
secret, skema data, backup, logging/deteksi, simulasi insiden, dan dokumentasi
OWASP. Perubahan yang dilakukan mencakup listener dev loopback, pembatasan
logging Docker, keyring read-only, backup PostgreSQL terenkripsi, event JSON
yang disanitasi, tiga aturan alert, dan tes bermock. Tidak ada file `.env`
dibuka atau ditampilkan, tidak ada operasi database development, dan tidak
ada commit, push, atau tag yang dibuat.

Verifikasi aktual pada `2026-12-25`:

- Tes Vitest terpilih: **9 file, 57 tes lulus**; semuanya memakai fixture,
  mock session/Prisma/Better Auth, atau mock kriptografi.
- `npm run security:simulate`: lulus; 13 event sintetis memicu tiga alert
  (`AUTH_BRUTE_FORCE`, `PRIVILEGE_ABUSE`, `IDOR_PATTERN`) dan recovery check
  bernilai `true`. Containment ditandai `SIMULATED_ONLY`.
- `npx tsc --noEmit`: lulus.
- `npm run lint` dan `git diff --check`: lulus.
- `npm run security:verify-backup`: **NOT_RUN**, exit code 2; Docker daemon
  tidak tersedia. Tidak ada backup atau restore database nyata.
- Gitleaks dan Nmap tidak tersedia. Pemindaian pola lokal atas 489 blob Git
  yang dapat dijangkau mengecualikan path `.env*`, tidak mencetak nilai, dan
  menemukan empat kandidat assignment generik pada tiga dokumen referensi dan
  satu fixture. Pemindaian working tree atas 272 file teks menemukan tiga
  kandidat generik pada dokumen referensi dan marker private-key sintetis
  yang memang dipakai tes redaksi. Kandidat dokumen tidak diklasifikasikan
  manual; hasil ini bukan pengganti Gitleaks.
- Tidak ada tes database nyata yang dijalankan. Tes lama berisiko yang
  memakai cleanup fixture tetap tidak dijalankan.
- Tidak ada commit, push, merge, atau tag yang dibuat; branch tetap `main`.

Aturan logging hanya mendeteksi dan memberi rekomendasi. Tidak ada rate limit,
lockout, pemblokiran IP, central SIEM, atau tindakan containment otomatis yang
diklaim. Konfigurasi TLS production, pemindaian jaringan eksternal, retensi
log lintas restart/worker, dan recovery PostgreSQL tetap belum diverifikasi.
