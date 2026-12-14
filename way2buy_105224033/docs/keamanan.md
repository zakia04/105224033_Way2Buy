# Matriks Akses Way2Buy

Matriks ini adalah sumber ringkas otorisasi berbasis peran. Nilai `Tidak`
berarti akses ditolak secara default.

| Izin (`resource:aksi`) | Tamu | PENGGUNA | ADMIN |
|---|:---:|:---:|:---:|
| `item:buat` | Tidak | Ya | Ya |
| `item:kelola-semua` | Tidak | Tidak | Ya |
| `pengguna:lihat` | Tidak | Tidak | Ya |
| `pengguna:ubah-peran` | Tidak | Tidak | Ya |

| Aturan penegakan | Perilaku |
|---|---|
| Kepemilikan item | `Product.pemilikId` diisi dari sesi saat membuat item; daftar, perubahan, dan penghapusan pengguna dibatasi dengan `{ pemilikId: sesi.user.id }`. ADMIN mendapat cakupan semua item. |
| Tanpa sesi | `401 Unauthorized` untuk API yang memerlukan login. |
| Sesi ada, izin tidak ada | `403 Forbidden`, misalnya PENGGUNA meminta daftar pengguna. |
| Objek di luar cakupan | `404 Not Found` agar keberadaan objek pengguna lain tidak dapat dienumerasi. |

Implementasi dan bukti pengujian lebih lengkap ada di
[`praktikum/modul-10.md`](./praktikum/modul-10.md).
