# Bukti Checkpoint 1: API cuaca

## Respons berhasil

Perintah: `curl.exe -i http://localhost:3000/api/v1/cuaca`

```http
HTTP/1.1 200 OK
cache-control: no-store
content-type: application/json

{"suhuC":26.1,"waktu":"2026-12-13T22:45"}
```

## Layanan upstream tidak tersedia

Pengujian dilakukan sementara dengan `CUACA_API_URL=https://api.open-meteo.invalid/v1/forecast`.

Perintah: `curl.exe -i http://localhost:3000/api/v1/cuaca`

```http
HTTP/1.1 503 Service Unavailable
content-type: application/problem+json

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat."}
```

Log server: `cuaca: gagal TypeError`

Setelah pengujian, `CUACA_API_URL` dikembalikan ke `https://api.open-meteo.com/v1/forecast`; endpoint kembali menghasilkan 200 dengan `Cache-Control: no-store`.

Setelah upgrade Next.js ke 16.5.1, endpoint kembali diverifikasi dan menghasilkan 200 dengan `Cache-Control: no-store`.

## Keluaran `npm run test:run` — Checkpoint 4

```text
> way2buy@0.1.0 test:run
> vitest run

The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.

 RUN  v5.1.2 C:/Users/User/Documents/KULIAH/semester 5/Way2Buy/way2buy_105224033

 Test Files  3 passed (3)
      Tests  29 passed (29)
   Start at  23:49:53
   Duration  3.04s (import 46%, tests 42%, transform 10%, worker 2%, environment 1%)

    Isolate  3 workers spawned · ~282ms startup each (spawn + environment, per file)
             at least ~564ms faster with isolate: false — reuses workers across files instead of one per file
```

Jumlah baris `Product` sebelum pengujian: database pengembangan `way2buy_db` = 6, database uji `produk_test` = 0. Setelah pengujian: `way2buy_db` = 6 dan `produk_test` = 0.

## Uji mutasi status validasi POST (perubahan sementara, dikembalikan)

Status cabang validasi POST sementara diubah dari 422 menjadi 400, lalu dijalankan `npm run test:run`. Uji mendeteksi penyimpangan kontrak OpenAPI:

```text
❯ tests/api/product.test.ts (6 tests | 2 failed)
   × menolak field wajib kosong tanpa menginvalidasi cache
   × menolak kategori di luar enum tanpa menginvalidasi cache

AssertionError: expected 400 to be 422 // Object.is equality

- Expected
+ Received

- 422
+ 400

Test Files  1 failed | 4 passed (5)
     Tests  2 failed | 33 passed (35)
```

## Verifikasi akhir setelah mengembalikan handler

```text
> way2buy@0.1.0 test:run
> vitest run

The plugin "vite-tsconfig-paths" is detected. Vite now supports tsconfig paths resolution natively via the resolve.tsconfigPaths option. You can remove the plugin and set resolve.tsconfigPaths: true in your Vite config instead.

 RUN  v5.1.2 C:/Users/User/Documents/KULIAH/semester 5/Way2Buy/way2buy_105224033

 Test Files  5 passed (5)
      Tests  35 passed (35)
   Start at  23:56:34
   Duration  5.10s (import 50%, tests 43%, transform 4%, worker 2%, environment 1%)

    Isolate  5 workers spawned · ~343ms startup each (spawn + environment, per file)
             at least ~1.37s faster with isolate: false — reuses workers across files instead of one per file
```

`npx tsc --noEmit` dan `npm run lint` lulus. `npx @redocly/cli lint docs/api/openapi.yaml` exit code 0; satu warning rekomendasi 4xx untuk operasi cuaca dicatat, tetapi spesifikasi valid dan endpoint memang hanya mendokumentasikan 200/503.
