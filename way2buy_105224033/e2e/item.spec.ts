import { test, expect } from "@playwright/test";

test.use({ storageState: "playwright/.auth/pengguna1.json" });

test("pengguna1 menambah item lalu melihatnya di katalog", async ({ page }) => {
  await page.goto("/dasbor");
  await page.getByLabel("ID item").fill("P9911");
  await page.getByLabel("Nama").fill("Kopi E2E Pengguna1");
  await page.getByLabel("Kategori").selectOption("Minuman");
  await page.getByLabel("Asal").fill("Aceh");
  await page.getByLabel("Harga").fill("55000");
  await page.getByLabel("Rating").fill("4.7");
  await page.getByLabel("Ilustrasi").fill("☕");
  await page.getByLabel("Deskripsi").fill("Item hasil pengujian E2E pengguna1");
  await page.getByRole("button", { name: "Tambah item" }).click();

  await expect(page.getByText("Item berhasil dibuat.")).toBeVisible();
  await page.goto("/produk");
  await expect(page.getByText("Kopi E2E Pengguna1")).toBeVisible();
});
