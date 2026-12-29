import { z } from "zod";

export const KATEGORI_PRODUK = [
  "Makanan",
  "Oleh-oleh",
  "Minuman",
  "Fashion",
] as const;

// Aturan field dasar untuk Product Way2Buy
export const skemaProdukDasar = z.strictObject({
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

// POST /api/v1/products
export const skemaProdukBaru = skemaProdukDasar.extend({
  id: z
    .string()
    .trim()
    .regex(
      /^P\d{3,}$/,
      "Format ID harus diawali huruf P diikuti minimal 3 digit angka (contoh: P007)",
    ),
});

// --- BAGIAN YANG DIREVISI ---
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
// --- AKHIR BAGIAN YANG DIREVISI ---

// Query GET /api/v1/products?halaman=1&batas=10&category=Makanan
export const skemaKueriProduk = z.object({
  halaman: z.coerce.number().int().min(1).default(1),
  batas: z.coerce.number().int().min(1).max(50).default(10),
  category: z.enum(KATEGORI_PRODUK).optional(),
});

// Parameter path {id} (contoh: "P001")
export const skemaIdProduk = z
  .string()
  .trim()
  .regex(/^P\d{3,}$/, "ID produk tidak valid");

// Alias kompatibilitas untuk app/actions/product.ts dan app/api/products/route.ts
export const productSchema = skemaProdukDasar.extend({
  id: z.string().trim().min(1, "ID produk wajib diisi"),
  price: z.coerce
    .number()
    .int("Harga harus bilangan bulat")
    .positive("Harga harus lebih dari 0"),
  rating: z.coerce.number().min(0).max(5).default(5),
});