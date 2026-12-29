import { test as setup } from "@playwright/test";

const sandi = process.env.SANDI_UJI;
if (!sandi) throw new Error("SANDI_UJI wajib tersedia.");

const akun = [
  ["pengguna1", "pengguna1@uji.local"],
  ["pengguna2", "pengguna2@uji.local"],
  ["admin", "admin@uji.local"],
] as const;

for (const [nama, email] of akun) {
  setup(`login ${nama}`, async ({ page }) => {
    await page.goto("/masuk");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Kata sandi").fill(sandi);
    await page.getByRole("button", { name: "Masuk" }).click();
    await page.waitForURL("**/dasbor");
    await page.context().storageState({
      path: `playwright/.auth/${nama}.json`,
    });
  });
}
