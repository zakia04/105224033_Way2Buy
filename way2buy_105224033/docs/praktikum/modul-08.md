# Dokumen Teknis Modul 8: RESTful API dengan Route Handlers

* **Nama / NIM:** Zakiati Latifa / 105224033
* **Repositori:** https://github.com/zakia04/105224033_way2buy
---

## 1. Daftar Endpoint

API versi `v1` ditempatkan di bawah `app/api/v1/` untuk melayani pengelolaan katalog produk (`Product`) dan pesanan jastip terkait (`Order`) pada aplikasi **Way2Buy**:

| No | Metode | Path | Kebutuhan Sistem | Kode Status yang Mungkin |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/products` | Menampilkan daftar produk (`P001`–`P006`) beserta paginasi dan filter kategori | `200`, `400` |
| 2 | `POST` | `/api/v1/products` | Menambahkan produk jastip baru ke dalam katalog | `201`, `400`, `409`, `422` |
| 3 | `GET` | `/api/v1/products/{id}` | Mengambil detail lengkap satu produk berdasarkan ID (contoh: `P001`) | `200`, `400`, `404` |
| 4 | `PATCH` | `/api/v1/products/{id}` | Memperbarui sebagian atribut produk (nama, harga, asal, deskripsi) | `200`, `400`, `404`, `422` |
| 5 | `DELETE` | `/api/v1/products/{id}` | Menghapus produk apabila tidak memiliki relasi pesanan (`Order`) | `204`, `400`, `404`, `409` |
| 6 | `GET` | `/api/v1/products/{id}/orders` | Mengambil daftar pesanan (`Order`) yang terhubung dengan produk tertentu | `200`, `400`, `404` |

*(Metode yang tidak diekspor seperti `PUT` otomatis dijawab `405 Method Not Allowed` oleh Next.js, sedangkan `OPTIONS` menghasilkan `204 No Content` dengan header `Allow`)*

---

## 2. Implementasi Route Handler dan Validasi

### 2.1 Struktur Folder `app/api/v1` dan Helper
```text
way2buy_105224033/
├── app/
│   └── api/
│       └── v1/
│           └── products/
│               ├── route.ts              # Handler GET (koleksi) & POST
│               └── [id]/
│                   ├── route.ts          # Handler GET (detail), PATCH, & DELETE
│                   └── orders/
│                       └── route.ts      # Handler GET (resource bersarang/relasi)
├── lib/
│   ├── api/
│   │   └── problem.ts                    # Helper RFC 9457, parser JSON aman, & validasi ID
│   └── schema/
│       └── product.schema.ts             # Skema Zod bersama (body, path, & query)
├── docs/
│   └── api/
│       ├── openapi.yaml                  # Kontrak OpenAPI 3.1.0
│       └── index.html                    # Dokumentasi statis hasil build Redocly CLI
└── redocly.yaml                          # Konfigurasi aturan lint Redocly
```

### 2.2 Helper Problem Details (`lib/api/problem.ts`)
```ts
import { z } from "zod";
import { skemaIdProduk } from "@/lib/schema/product.schema";

export function problem(
  status: number,
  title: string,
  extra: Record<string, unknown> = {},
) {
  return Response.json(
    { type: "about:blank", title, status, ...extra },
    { status, headers: { "Content-Type": "application/problem+json" } },
  );
}

export function galatValidasi(error: z.ZodError) {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return problem(422, "Unprocessable Content", {
    detail: formErrors[0] ?? "Data tidak lolos validasi.",
    errors: fieldErrors,
  });
}

export async function bacaJson(request: Request) {
  try {
    return { ok: true as const, data: (await request.json()) as unknown };
  } catch {
    const res = problem(400, "Bad Request", {
      detail: "Body harus JSON yang valid.",
    });
    return { ok: false as const, res };
  }
}

export async function bacaId(params: Promise<{ id: string }>) {
  const hasil = skemaIdProduk.safeParse((await params).id);
  return hasil.success ? hasil.data : null;
}
```

### 2.3 Skema Validasi Zod (`lib/schema/product.schema.ts`)
```ts
import { z } from "zod";

export const KATEGORI_PRODUK = [
  "Makanan",
  "Oleh-oleh",
  "Minuman",
  "Fashion",
] as const;

export const skemaProdukDasar = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama produk minimal 3 karakter")
    .max(80, "Nama produk maksimal 80 karakter"),
  category: z.enum(KATEGORI_PRODUK, {
    error: "Kategori harus salah satu dari: Makanan, Oleh-oleh, Minuman, Fashion",
  }),
  origin: z
    .string()
    .trim()
    .min(2, "Asal daerah minimal 2 karakter")
    .max(80, "Asal daerah maksimal 80 karakter"),
  price: z.number().int("Harga harus bilangan bulat").positive("Harga harus lebih dari 0"),
  rating: z.number().min(0, "Rating minimal 0").max(5, "Rating maksimal 5").default(5),
  illustration: z.string().trim().min(1, "Ilustrasi wajib diisi").max(10).default("🛍️"),
  description: z
    .string()
    .trim()
    .min(5, "Deskripsi minimal 5 karakter")
    .max(500, "Deskripsi maksimal 500 karakter"),
});

export const skemaProdukBaru = skemaProdukDasar.extend({
  id: z
    .string()
    .trim()
    .regex(
      /^P\d{3,}$/,
      "Format ID harus diawali huruf P diikuti minimal 3 digit angka (contoh: P007)",
    ),
});

// PATCH /api/v1/products/{id}: tanpa .default() agar {} terdeteksi kosong (422)
export const skemaProdukUbah = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, "Nama produk minimal 3 karakter")
      .max(80, "Nama produk maksimal 80 karakter"),
    category: z.enum(KATEGORI_PRODUK, {
      error: "Kategori harus salah satu dari: Makanan, Oleh-oleh, Minuman, Fashion",
    }),
    origin: z
      .string()
      .trim()
      .min(2, "Asal daerah minimal 2 karakter")
      .max(80, "Asal daerah maksimal 80 karakter"),
    price: z.number().int("Harga harus bilangan bulat").positive("Harga harus lebih dari 0"),
    rating: z.number().min(0, "Rating minimal 0").max(5, "Rating maksimal 5"),
    illustration: z.string().trim().min(1, "Ilustrasi wajib diisi").max(10),
    description: z
      .string()
      .trim()
      .min(5, "Deskripsi minimal 5 karakter")
      .max(500, "Deskripsi maksimal 500 karakter"),
  })
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    error: "Kirim minimal satu field yang diubah.",
  });

export const skemaKueriProduk = z.object({
  halaman: z.coerce.number().int().min(1).default(1),
  batas: z.coerce.number().int().min(1).max(50).default(10),
  category: z.enum(KATEGORI_PRODUK).optional(),
});

export const skemaIdProduk = z
  .string()
  .trim()
  .regex(/^P\d{3,}$/, "ID produk tidak valid");
```

### 2.4 Aturan Pemetaan Hasil ke Kode Status HTTP
* **`200 OK`:** Permintaan `GET` (koleksi atau detail) dan `PATCH` berhasil diproses serta mengembalikan body JSON.
* **`201 Created`:** Permintaan `POST /api/v1/products` berhasil menyimpan produk baru ke basis data, disertai header `Location: /api/v1/products/{id}`.
* **`204 No Content`:** Permintaan `DELETE /api/v1/products/{id}` berhasil menghapus data tanpa mengembalikan body.
* **`400 Bad Request`:** Bentuk sintaks permintaan rusak—meliputi body yang gagal diparsing JSON oleh `bacaJson()`, parameter path `id` tidak sesuai pola `^P\d{3,}$` (misalnya `abc`), atau parameter query di luar batas (`batas=500`).
* **`404 Not Found`:** Parameter `id` valid secara format, tetapi rekaman tidak ditemukan di database (`findUnique` bernilai `null` atau galat Prisma `P2025`).
* **`409 Conflict`:** Permintaan bertentangan dengan keadaan data saat ini, baik karena duplikasi primary key saat `POST` (`P2002`) maupun saat `DELETE` pada produk yang masih direferensikan oleh tabel `Order`.
* **`422 Unprocessable Content`:** Body JSON valid secara sintaks, tetapi nilainya melanggar aturan domain Zod (misalnya `price` negatif, `category` di luar enum, atau body `{}` pada `PATCH`).

---

## 3. Format Galat Problem Details (RFC 9457)

### 3.1 Contoh Respons `400 Bad Request`
```http
HTTP/1.1 400 Bad Request
content-type: application/problem+json

{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Body harus JSON yang valid."
}
```

### 3.2 Contoh Respons `404 Not Found`
```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "Produk P999 tidak ditemukan."
}
```

### 3.3 Contoh Respons `409 Conflict`
```http
HTTP/1.1 409 Conflict
content-type: application/problem+json

{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "Produk P001 masih memiliki 1 pesanan terkait."
}
```

### 3.4 Contoh Respons `422 Unprocessable Content`
```http
HTTP/1.1 422 Unprocessable Content
content-type: application/problem+json

{
  "type": "about:blank",
  "title": "Unprocessable Content",
  "status": 422,
  "detail": "Data tidak lolos validasi.",
  "errors": {
    "name": ["Nama produk minimal 3 karakter"],
    "category": ["Kategori harus salah satu dari: Makanan, Oleh-oleh, Minuman, Fashion"],
    "price": ["Harga harus lebih dari 0"]
  }
}
```

---

## 4. Spesifikasi OpenAPI

* **Berkas Spesifikasi:** [`docs/api/openapi.yaml`](../api/openapi.yaml) (OpenAPI `3.1.0`)
* **Dokumentasi HTML Hasil Build:** [`docs/api/index.html`](../api/index.html)

### 4.1 Keluaran `npx @redocly/cli lint`
```text
$ npx @redocly/cli lint docs/api/openapi.yaml
validating docs/api/openapi.yaml...
Woohoo! Your API description is valid.
```

### 4.2 Selisih Spesifikasi dan Implementasi yang Ditemukan & Perbaikannya
1. **Tipe Parameter Path `id` (`string` vs `integer`):** Skema awal mengasumsikan `id` bertipe bilangan bulat, sedangkan database Way2Buy memakai kode string (`P001`–`P006`). Diperbaiki dengan mendefinisikan `IdProduk` bertipe `string` dengan pola `^P\d{3,}$` pada `components/parameters` dan menyelaraskannya dengan `skemaIdProduk`.
2. **Deklarasi `security` Tingkat Akar:** Aturan `security-defined` pada Redocly `recommended` mewajibkan deklarasi `security`. Ditambahkan `security: []` di tingkat akar dokumen untuk menandai bahwa autentikasi belum diterapkan pada tahap Modul 8.
3. **Kode Status `409` pada `POST`:** Karena kolom `id` dikirim eksplisit oleh klien pada `POST /api/v1/products`, ditambahkan respons `409` pada spesifikasi `POST` untuk mencerminkan penanganan kode galat Prisma `P2002`.

---

## 5. Hasil Pengujian Manual

| No | Metode & Endpoint | Skenario Uji | Status Harapan | Status Aktual | Hasil |
| :--- | :--- | :--- | :---: | :---: | :---: |
| 1 | `GET /api/v1/products?batas=2` | Mengambil halaman 1 dengan batas 2 produk | `200` | `200` | Lulus |
| 2 | `GET /api/v1/products?category=Makanan` | Filter daftar produk kategori `Makanan` | `200` | `200` | Lulus |
| 3 | `GET /api/v1/products?batas=500` | Parameter `batas` melebihi maksimum 50 | `400` | `400` | Lulus |
| 4 | `POST /api/v1/products` | Membuat produk baru `P007` valid (`Location` header) | `201` | `201` | Lulus |
| 5 | `POST /api/v1/products` | Mengirim ID duplikat `P001` | `409` | `409` | Lulus |
| 6 | `POST /api/v1/products` | Body JSON rusak (`{"name":`) | `400` | `400` | Lulus |
| 7 | `POST /api/v1/products` | JSON valid tetapi kategori tidak dikenal & harga negatif | `422` | `422` | Lulus |
| 8 | `GET /api/v1/products/P001` | Mengambil detail produk `P001` | `200` | `200` | Lulus |
| 9 | `GET /api/v1/products/abc` | Format ID path tidak valid | `400` | `400` | Lulus |
| 10 | `GET /api/v1/products/P999` | ID valid tetapi data tidak ditemukan | `404` | `404` | Lulus |
| 11 | `PATCH /api/v1/products/P007` | Memperbarui harga produk `P007` | `200` | `200` | Lulus |
| 12 | `PATCH /api/v1/products/P001` | Mengirim body kosong `{}` pada PATCH | `422` | `422` | Lulus |
| 13 | `DELETE /api/v1/products/P007` | Menghapus produk tanpa relasi (`204`), diulang (`404`) | `204` | `204` | Lulus |
| 14 | `DELETE /api/v1/products/P001` | Menghapus produk yang masih memiliki relasi pesanan | `409` | `409` | Lulus |
| 15 | `GET /api/v1/products/P001/orders` | Mengambil daftar pesanan terkait produk `P001` | `200` | `200` | Lulus |

* **Persentase Kelulusan:** **15 dari 15 kasus uji lulus (100%)** (melampaui target minimal 90%).

### Bukti Pengujian (`curl.exe` & Bruno)
![Bukti Output Terminal curl](evidence/curl-products.png)

---

## 6. Keputusan Teknis dan Kendala

### 6.1 Keputusan Teknis
1. **Pemisahan `400 Bad Request` vs `422 Unprocessable Content` (RFC 9110 & RFC 9457):**
   Kode `400` dipakai saat struktur sintaks protokol rusak (body bukan JSON valid, format ID path salah, atau query `batas > 50`) sebelum masuk ke logika domain. Kode `422` dipakai saat struktur JSON sah tetapi nilai atribut melanggar aturan domain Zod.
2. **Penolakan `DELETE` Produk Berelasi dengan `409 Conflict`:**
   Berdasarkan RFC 9110, penghapusan resource induk (`Product`) yang masih direferensikan oleh `Order` ditolak dengan `409 Conflict` setelah memeriksa jumlah relasi di database agar riwayat pesanan pengguna tidak hilang secara tidak sengaja.
3. **Pembatasan `batas` Maksimum Paginasi (`max(50)`) dan Transaksi:**
   `batas` dibatasi maksimal 50 item per permintaan untuk mencegah beban berlebih pada basis data, dan `findMany` serta `count` dijalankan dalam `prisma.$transaction([...])` agar metadata `total` selalu konsisten dengan `data`.
4. **Penanganan `params` Asinkron pada Next.js 16:**
   Karena `params` bertipe `Promise<{ id: string }>`, seluruh ekstraksi ID dipusatkan pada `bacaId(params)` yang melakukan `await` dan validasi regex sebelum query Prisma dijalankan.

### 6.2 Kendala dan Penyelesaian
* **Kendala 1 (`curl` di Windows PowerShell):** Alias `curl` pada PowerShell merujuk ke `Invoke-WebRequest` dan gagal mengirim body JSON terformat yang mengandung spasi. **Penyelesaian:** Menggunakan `curl.exe` secara eksplisit dengan argumen `--data "@item.json"` saat menguji payload JSON di PowerShell.
* **Kendala 2 (Encoding `redocly.yaml` di Windows):** Berkas `redocly.yaml` yang dibuat dengan pengalihan standar PowerShell terbaca kosong oleh Redocly CLI akibat encoding UTF-16LE. **Penyelesaian:** Menulis ulang berkas menggunakan `Set-Content -Encoding utf8`.
* **Kendala 3 (`PATCH {}` Mengembalikan `200 OK`):** Pemanggilan `.partial()` pada `skemaProdukDasar` mewarisi nilai `.default(5)` pada `rating` dan `.default("🛍️")` pada `illustration`, sehingga objek kosong `{}` tetap terisi 2 properti dan lolos pengecekan `.refine()`. **Penyelesaian:** Mendefinisikan field `skemaProdukUbah` secara eksplisit tanpa `.default()` sebelum `.partial().refine(...)` sehingga body `{}` ditolak dengan status `422 Unprocessable Content`.

---

## 7. Catatan Pemanfaatan AI

* **Alat yang Digunakan:** Asisten AI (LLM) digunakan untuk membantu menyusun struktur spesifikasi OpenAPI 3.1 (`docs/api/openapi.yaml`)
* **Penyesuaian & Verifikasi:** Seluruh skema disesuaikan dengan model `Product` (`P001`–`P006`) dan `Order` pada proyek `way2buy_105224033`, diverifikasi dengan `npx tsc --noEmit`, `npm run lint`, `npx @redocly/cli lint docs/api/openapi.yaml`, serta diuji langsung pada 15 skenario menggunakan `curl.exe` dan Bruno.