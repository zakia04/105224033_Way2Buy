import { test, expect } from "@playwright/test";

test("GET /dasbor tanpa login dialihkan ke /masuk", async ({ page }) => {
  await page.goto("/dasbor");
  await expect(page).toHaveURL(/\/masuk$/);
});

test.describe("POST item tanpa login", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("POST /api/v1/products mengembalikan 401", async ({ request }) => {
    const response = await request.post("/api/v1/products", {
      data: {
        id: "P9922",
        name: "Item Tanpa Login",
        category: "Makanan",
        origin: "Bandung",
        price: 10000,
        rating: 5,
        illustration: "🛍️",
        description: "Item ilegal pengujian",
      },
    });
    expect(response.status()).toBe(401);
  });
});

test.describe("akses pengguna1", () => {
  test.use({ storageState: "playwright/.auth/pengguna1.json" });

  test("daftar pengguna 403 dan tidak memuat email", async ({ request }) => {
    const response = await request.get("/api/v1/pengguna");
    expect(response.status()).toBe(403);
    expect(await response.text()).not.toContain("@");
  });

  test("detail item pengguna2 404 dan tidak memuat judul rahasia", async ({ request }) => {
    const response = await request.get("/api/v1/products/P9002");
    expect(response.status()).toBe(404);
    expect(await response.text()).not.toContain("Rahasia Item Pengguna 2");
  });
});

test.describe("akses admin", () => {
  test.use({ storageState: "playwright/.auth/admin.json" });

  test("daftar pengguna 200", async ({ request }) => {
    const response = await request.get("/api/v1/pengguna");
    expect(response.status()).toBe(200);
  });
});
