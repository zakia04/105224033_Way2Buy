# Checkpoint 5 — Uji Regresi IDOR

Untuk membuktikan pengujian mendeteksi akses lintas-pemilik, `cakupanItem`
sementara diubah agar selalu mengembalikan `{}` lalu seluruh suite dijalankan
dengan `npx vitest run`. Perintah keluar dengan status 1, sebagaimana
diharapkan; implementasi `cakupanItem` kemudian dipulihkan.

Cuplikan output:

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

Kegagalan ini menunjukkan bahwa penghapusan tanpa cakupan pemilik memberi
pengguna B respons sukses `204` alih-alih menyembunyikan item milik A dengan
respons `404`.
