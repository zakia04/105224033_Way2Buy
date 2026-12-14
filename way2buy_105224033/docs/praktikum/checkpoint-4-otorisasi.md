# Checkpoint 4 — Verifikasi API Pengguna

Uji dijalankan pada `GET http://localhost:3000/api/v1/pengguna` dengan
`curl -i`. Cookie didapat dari login akun uji dan tidak disimpan di dokumen.
Header tanggal dan koneksi dihilangkan karena nilainya berubah tiap request.

## Tanpa cookie

```text
HTTP/1.1 401 Unauthorized
content-type: application/problem+json

{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Sesi masuk diperlukan."}
```

## Cookie sesi PENGGUNA

```text
HTTP/1.1 403 Forbidden
content-type: application/problem+json

{"type":"about:blank","title":"Forbidden","status":403,"detail":"Kamu tidak memiliki izin untuk melihat daftar pengguna."}
```

## Cookie sesi ADMIN

```text
HTTP/1.1 200 OK
content-type: application/json

[{"id":"31lYy0GwNnoQ3mBjC3cexOE6oBpcXZax","name":"Pengguna A","email":"a@contoh.test","role":"PENGGUNA"},{"id":"B8SCeqPYvjn0Kr8Ctb6KZ5fka3fWFkNM","name":"Pengguna B","email":"b@contoh.test","role":"PENGGUNA"},{"id":"jrGr18JITu644MzNeTXJpCOC55BK6UHj","name":"Admin Uji","email":"admin@contoh.test","role":"ADMIN"},{"id":"LocThzmn60e6as8Ybo0ddn2d3XPomDt3","name":"Injeksi Uji","email":"injeksi@contoh.test","role":"PENGGUNA"}]
```
