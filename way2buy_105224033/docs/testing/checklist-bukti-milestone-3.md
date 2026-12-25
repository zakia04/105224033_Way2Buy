# Checklist Bukti Milestone 3 — Way2Buy

Tanggal pemeriksaan: 25 Desember 2026  
Branch: `main`

Status hanya menyatakan bukti yang benar-benar tersedia atau pemeriksaan yang
telah dilakukan. Screenshot terdahulu tidak dianggap sebagai bukti visual
versi Milestone 3 tanpa pengambilan ulang.

| Bukti yang diminta | Status | Lokasi/bukti yang diperiksa | Catatan |
|---|---|---|---|
| Implementasi dan tes endpoint API v1 | TERSEDIA | `docs/testing/laporan-pengujian-api.md`; suite mock `tests/api/v1-route-errors.test.ts`, `tests/api/product-orders-access.test.ts`, `tests/api/item-search.test.ts`, `tests/api/item-idor.test.ts`, `tests/api/items.test.ts`, `tests/api/cuaca.test.ts` | Tes terpilih lulus; bukti berasal dari handler dan mock, bukan transaksi database nyata. |
| Screenshot demonstrasi API v1 success dan error/auth | PERLU SCREENSHOT | `docs/praktikum/evidence/curl-products.png` | Screenshot yang ada hanya menunjukkan `PATCH /api/v1/products/P001` menghasilkan 422; belum mencakup success, 401, 403, dan ownership 404. |
| Kontrak OpenAPI dan dokumentasi HTML | TERSEDIA | `docs/api/openapi.yaml`, `docs/api/index.html` | YAML terbaca, 11 operasi terhitung, referensi lokal lengkap, dan definisi JSON tertanam di HTML identik dengan YAML. |
| Lint OpenAPI formal (Redocly atau setara) | BELUM DIVERIFIKASI | CLI Redocly tidak tersedia dalam dependency lokal | Tidak memasang dependency; parser `js-yaml` dan pemeriksaan referensi bukan pengganti lint semantik OpenAPI. |
| Integrasi Open-Meteo di alur produk dan tes mock | TERSEDIA | `lib/eksternal/cuaca.ts`, `app/api/v1/cuaca/route.ts`, `components/KartuCuaca.tsx`, `app/produk/page.tsx`, `tests/eksternal/cuaca.test.ts`, `tests/api/cuaca.test.ts`, `tests/components/kartu-cuaca.test.ts` | Sukses, gagal, timeout/jaringan, respons invalid, dan fallback diuji dengan mock. Tidak ada panggilan layanan live. |
| Screenshot cuaca berhasil dan fallback pada UI saat ini | PERLU SCREENSHOT | Screenshot lama `docs/praktikum/evidence/modul-09-berhasil.png` | Screenshot lama memperlihatkan katalog dan cuaca, tetapi tidak membuktikan fallback atau keadaan UI versi sekarang. |
| Autentikasi Better Auth dan pemeriksaan sesi | TERSEDIA | `lib/dal.ts`, `lib/auth.ts`, `tests/auth-session.test.ts`, `tests/auth-actions.test.ts` | Tes memakai mock `auth.api.getSession`; cookie dan sesi deployment tidak diuji langsung. |
| Screenshot alur daftar/masuk/keluar versi saat ini | PERLU SCREENSHOT | Tidak ditemukan screenshot Milestone 3 yang membuktikan alur ini | Implementasi sign-out diperiksa di source; tidak ada screenshot atau tes mock khusus logout dalam suite final. |
| Otorisasi PENGGUNA dan ADMIN | TERSEDIA | `lib/otorisasi.ts`, `app/admin/produk/page.tsx`, `tests/admin-page-access.test.ts`, `tests/api/admin-orders-access.test.ts` | Perilaku role diuji dengan principal/token sintetis dan mock. |
| Screenshot pembuktian akses dua role | PERLU SCREENSHOT | Tidak ditemukan screenshot Milestone 3 untuk kedua role | Ambil tanpa menampilkan cookie atau token. |
| Pengujian ownership/IDOR | TERSEDIA | `tests/api/product-orders-access.test.ts`, `tests/api/item-idor.test.ts`, `tests/api/v1-route-errors.test.ts`; laporan akses | Termasuk akses lintas pemilik dan `pemilikId: null`; tes menggunakan mock. |
| Screenshot demonstrasi penolakan IDOR | PERLU SCREENSHOT | Tidak ditemukan screenshot Milestone 3 yang menunjukkan respons penolakan | Screenshot lama 422 bukan bukti skenario ownership. |
| Laporan pengujian keamanan akses | TERSEDIA | `docs/testing/laporan-keamanan-akses.md` | Melaporkan 18 suite/101 tes pada eksekusi final mock/unit. |
| Uji penetrasi atau verifikasi keamanan deployment | BELUM DIVERIFIKASI | Tidak dilakukan | TLS, cookie aktual, database deployment, rate limit, dan konfigurasi hosting tidak diuji. |
| Dokumentasi OWASP Top 10:2025 | TERSEDIA | `docs/keamanan.md` | Memuat sepuluh nama/kode kategori resmi, risiko, kontrol yang diterapkan, bukti, dan residual risk. Nama kategori dicocokkan dengan OWASP resmi. |
| Screenshot aplikasi versi Milestone 3 | PERLU SCREENSHOT | `docs/praktikum/evidence/` berisi screenshot dari milestone sebelumnya | Ambil ulang layar beranda, katalog, detail, formulir, dashboard, dan admin setelah perubahan Milestone 3. |
| Screenshot uji responsif versi Milestone 3 | PERLU SCREENSHOT | `beranda-desktop.png`, `beranda-tablet.png`, `beranda-mobile.png` tersedia di `docs/praktikum/evidence/` | Bukti yang tersedia berasal dari tampilan terdahulu; perlu validasi ulang terhadap UI terkini. |
| Lighthouse Milestone 3 | BELUM DIVERIFIKASI | `docs/praktikum/evidence/LIGHTHOUSE.md` dan gambar skor terdahulu tersedia | Laporan terdahulu mengklaim skor 100; tidak dijalankan ulang untuk build terkini dan tidak boleh diperlakukan sebagai skor Milestone 3. |

## Bukti yang jangan disalahartikan

- Screenshot formulir `form-berhasil.png` adalah bukti UI lama yang menyatakan
  data belum dikirim ke server; bukan bukti order berhasil tersimpan pada versi
  sekarang.
- Screenshot `Issue.png` menampilkan overlay error React/Next.js development;
  jangan dipakai sebagai bukti keberhasilan.
- `curl-products.png` membuktikan satu respons validasi 422, bukan seluruh
  kontrak endpoint.
- Tes mock membuktikan perilaku kode pada dependency yang dimock; tes tersebut
  bukan bukti integrasi dengan PostgreSQL, Better Auth, Open-Meteo, atau hosting
  produksi.
