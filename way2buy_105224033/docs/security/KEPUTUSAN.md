# Keputusan Desain Kriptografi (KEPUTUSAN.md)

Dokumen ini menetapkan perlindungan alamat pengiriman (Aset D-05) pada
Way2Buy. Implementasi baru memakai enkripsi hybrid; format AES lama hanya
dipertahankan untuk membaca pesanan yang sudah tersimpan.

## 1. Keputusan algoritma

Pesanan baru menggunakan:

1. X25519 untuk kesepakatan rahasia ephemeral dengan public key penerima.
2. HKDF-SHA-256 untuk memperoleh kunci AES-256 dari rahasia bersama.
3. AES-256-GCM untuk kerahasiaan dan autentikasi ciphertext.
4. Additional Authenticated Data (AAD) yang mengikat metadata versi,
   algoritma, key ID, ephemeral public key, salt, dan nonce.

Primitive menggunakan `node:crypto` dari Node.js. Private key X25519 tidak
disimpan di database dan tidak dikirim ke browser. Public key dan status versi
kunci disimpan pada registry `CryptoKeyVersion`.

## 2. Format dan kompatibilitas data

Envelope hybrid memiliki versi `2` dan algoritma
`X25519-HKDF-SHA256-AES-256-GCM`. Parameter yang digunakan:

| Parameter | Nilai |
|---|---|
| Kesepakatan kunci | X25519; pasangan ephemeral per enkripsi |
| KDF | HKDF-SHA-256 |
| Kunci AES turunan | 256 bit |
| Salt | 32 byte acak |
| Nonce AES-GCM | 12 byte acak |
| Authentication tag | 16 byte |
| Batas alamat | 1–500 karakter |

Untuk menghindari perubahan kolom dan penulisan ulang data lama, metadata
hybrid disimpan dengan prefix `W2B2:` pada `Order.destinationIv`;
ciphertext dan tag tetap berada di `destinationCiphertext` dan
`destinationAuthTag`. Parser memvalidasi format dan panjang data sebelum
dekripsi. AAD mengautentikasi metadata tersebut.

Nilai `destinationIv` tanpa prefix `W2B2:` diperlakukan sebagai ciphertext
legacy AES-256-GCM. Pembacaan format itu tetap memerlukan
`WAY2BUY_ENCRYPTION_KEY`. Pesanan lama tidak dimigrasikan atau dienkripsi ulang
secara otomatis.

## 3. Siklus hidup kunci

- Keypair dibangkitkan dengan `npm run crypto:keygen`. Secara default, file
  dibuat di `.lab/crypto-keys/`, yang diabaikan Git; deployment dapat
  mengarahkan `WAY2BUY_X25519_KEYRING_DIR` ke secret volume dengan akses
  terbatas.
- File private dinamai `<keyId>.pem`; public key disimpan sebagai
  `<keyId>.public.pem`. Isi private key tidak ditampilkan oleh perintah.
- Sebelum aktivasi, private key harus tersedia pada filesystem server.
  Aktivasi memverifikasi bahwa public key turunannya cocok dan menyimpan public
  key ke registry.
- Aktivasi kunci baru mengubah key `ACTIVE` sebelumnya menjadi
  `DECRYPT_ONLY`. Key `DECRYPT_ONLY` masih dapat membuka pesanan lamanya.
- Key aktif tidak dapat dicabut. Pencabutan hanya tersedia setelah rotasi;
  key `REVOKED` tidak dapat digunakan untuk dekripsi.
- Aktivasi dan pencabutan dikelola melalui `/admin/kriptografi` oleh sesi
  ADMIN dengan izin `kriptografi:kunci:kelola`.

Private key harus dicadangkan dan dipelihara di secret manager atau volume
server yang terlindungi. Menghapus atau kehilangan private key akan membuat
pesanan yang terkait tidak dapat didekripsi. Pencabutan tidak menghapus
ciphertext, tetapi secara sengaja membuat dekripsi dengan key tersebut gagal.

## 4. Migration dan kesiapan deployment

Model registry dan migration aditif tersedia di Prisma. Migration
`20261225213000_add_crypto_key_registry` belum dijalankan dalam pekerjaan ini.
Sebelum fitur hybrid digunakan pada deployment, operator harus meninjau dan
menerapkan migration melalui prosedur deployment yang disetujui, memasang
private key di keyring server, lalu mendaftarkan dan mengaktifkan key.
Tanpa registry/key aktif, pembuatan pesanan gagal secara aman dan API demo
mengembalikan status layanan tidak tersedia.

## 5. Batas keamanan

- Perlindungan ini mengenkripsi alamat tujuan, bukan seluruh data pesanan.
  Nama, email, telepon, catatan, status, dan relasi produk tetap tersimpan
  sesuai model aplikasi.
- Akses plaintext pada endpoint demonstrasi `/api/crypto` memerlukan sesi
  ADMIN dan izin `kriptografi:dekripsi`. Endpoint demo bukan pengganti alur
  operasional pengiriman yang memerlukan audit akses.
- Keselamatan data hybrid bergantung pada kerahasiaan private key dan
  ketersediaannya untuk pemulihan/rotasi.
- Format legacy AES tidak memperoleh envelope versioning/AAD. Format tersebut
  dipertahankan hanya untuk kompatibilitas dan harus dienkripsi ulang melalui
  rencana migrasi data tersendiri sebelum legacy key dapat dihentikan.

## 6. Pengujian

Tes unit hybrid dan keyring menggunakan data sintetis. Tes keyring mem-mock
Prisma dan menggunakan direktori sementara; tes tersebut tidak terhubung ke
database. Cakupan mencakup round-trip, perubahan ciphertext/metadata,
key mismatch, serialisasi kolom lama, status revocation, aktivasi dan fallback
AES legacy. Hasil hanya boleh dicatat sebagai lulus setelah perintah tes
terkait benar-benar dijalankan.
