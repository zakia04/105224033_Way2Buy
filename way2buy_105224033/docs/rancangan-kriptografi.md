# Rancangan Komponen Kriptografi Way2Buy

Dokumen ini menjelaskan perlindungan alamat pengiriman (Aset D-05), format
ciphertext pesanan, pengelolaan kunci, dan kompatibilitas dengan pesanan AES
yang sudah tersimpan.

## 1. Tujuan dan batas perlindungan

Alamat tujuan pesanan dienkripsi sebelum disimpan. Nama, email, telepon,
catatan, status, dan data produk bukan bagian dari ciphertext alamat dan tetap
mengikuti perlindungan akses aplikasi. Enkripsi at-rest tidak menggantikan
TLS, otorisasi server-side, kontrol akses database, maupun pengelolaan backup.

## 2. Algoritma hybrid

Pesanan baru memakai alur berikut:

```text
Alamat (1–500 karakter)
  -> validasi server
  -> X25519: ephemeral private key + public key penerima
  -> rahasia bersama sementara
  -> HKDF-SHA-256 (salt 32 byte, info domain + key ID)
  -> kunci AES-256
  -> AES-256-GCM (nonce 12 byte, tag 16 byte, AAD metadata)
  -> ciphertext + tag + metadata envelope v2
```

AAD mengikat versi, nama algoritma, key ID, ephemeral public key, salt, dan
nonce ke authentication tag. Perubahan metadata maupun ciphertext menggagalkan
autentikasi. Kunci turunan dan rahasia bersama dibersihkan dari Buffer setelah
operasi selesai.

Implementasi berada di `lib/crypto/hybrid.ts`; seluruh primitive berasal dari
`node:crypto`. Envelope menggunakan versi `2` dan algoritma
`X25519-HKDF-SHA256-AES-256-GCM`.

## 3. Penyimpanan dan kompatibilitas

Schema Order tidak berubah. Adapter menyimpan metadata envelope JSON
Base64URL dengan prefix `W2B2:` pada `destinationIv`. Ciphertext dan
authentication tag tetap berada di kolom `destinationCiphertext` dan
`destinationAuthTag`.

```text
destinationCiphertext = ciphertext hybrid Base64URL
destinationIv          = "W2B2:" + metadata envelope Base64URL
destinationAuthTag     = tag AES-GCM Base64URL
```

Jika `destinationIv` tidak memiliki prefix tersebut, pembaca menggunakan
format lama AES-256-GCM/Base64. Dekripsi legacy memerlukan
`WAY2BUY_ENCRYPTION_KEY`. Tidak ada proses rewrite otomatis atas pesanan
terdahulu.

## 4. Registry dan lifecycle kunci

Tabel aditif `CryptoKeyVersion` menyimpan ID, public key, status, dan waktu
lifecycle. Status:

| Status | Enkripsi baru | Dekripsi lama | Dicabut |
|---|---:|---:|---:|
| `ACTIVE` | Ya | Ya | Tidak |
| `DECRYPT_ONLY` | Tidak | Ya | Dapat dicabut |
| `REVOKED` | Tidak | Tidak | Sudah |

Indeks unik parsial pada migration mempertahankan maksimal satu key `ACTIVE`.
Transaksi aktivasi menurunkan kunci aktif sebelumnya menjadi `DECRYPT_ONLY`.
Admin tidak dapat mencabut kunci aktif; kunci tersebut harus dirotasi terlebih
dahulu.

Pasangan kunci dibuat dengan:

```powershell
npm run crypto:keygen
```

Secara default private/public key file ditempatkan di `.lab/crypto-keys/`;
folder `.lab/` tercatat pada `.gitignore`. `WAY2BUY_X25519_KEYRING_DIR` dapat
menunjuk secret volume server. File private `<keyId>.pem` tidak ditampilkan,
tidak disimpan di database, dan tidak dikirim ke browser. Public key hanya
disimpan dalam registry ketika admin mengaktifkan key.

Fitur admin tersedia di `/admin/kriptografi`. Page dan Server Action memeriksa
sesi dan permission `kriptografi:kunci:kelola` milik role `ADMIN`. Endpoint
dekripsi demo `/api/crypto` juga mensyaratkan permission
`kriptografi:dekripsi`.

## 5. Migration dan operasi deployment

Migration registry tersedia pada
`prisma/migrations/20261225213000_add_crypto_key_registry/migration.sql`.
Migration ini belum diterapkan oleh pekerjaan implementasi. Sebelum
menggunakan alur hybrid, deployment harus menerapkan migration yang ditinjau,
memasang key file dengan akses terbatas, kemudian mengaktifkan key dari panel
admin. Tanpa key aktif, jalur pesanan gagal tertutup; konfigurasi yang tidak
tersedia tidak menyebabkan fallback ke enkripsi legacy untuk pesanan baru.

Private key harus dicadangkan dan dipulihkan dengan kontrol akses yang sama
ketatnya seperti secret produksi. Kehilangan file private dapat menghilangkan
akses ke alamat pesanan yang dienkripsi menggunakan key tersebut. Revocation
menyebabkan dekripsi key tersebut ditolak, sehingga tindakan ini harus
dipertimbangkan setelah kebutuhan retensi dan backup dinilai.

## 6. Validasi dan tes

Alamat divalidasi sebelum enkripsi. Parser memvalidasi versi, algoritma, key
ID, canonical Base64URL, tipe kunci X25519, ukuran salt/nonce/tag, dan batas
ciphertext.

Tes unit terkait:

- `tests/crypto-hybrid.test.ts`: round-trip hybrid, integritas metadata dan
  ciphertext, key mismatch, adapter kolom Order, dan metadata rusak.
- `tests/crypto-keyring.test.ts`: key aktif, rotasi, revocation, dekripsi
  legacy AES, dan error input; Prisma di-mock serta filesystem memakai
  direktori sementara.
- `tests/api/crypto-route.test.ts`: session ADMIN, penolakan role PENGGUNA,
  validasi, format hybrid/legacy, dan error layanan generik.
- `tests/api/orders-crypto.test.ts`: Server Action dan route pesanan
  menyimpan hasil keyring serta gagal tertutup jika enkripsi tidak tersedia.
- `tests/admin/crypto-actions.test.ts`: akses lifecycle key hanya untuk
  session ADMIN.

Tes tidak boleh mengandalkan database development atau memuat file `.env`.
Perubahan status dan hasil tes harus dicatat berdasarkan eksekusi aktual.
