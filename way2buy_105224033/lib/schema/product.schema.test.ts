import { describe, expect, it } from "vitest";
import { skemaProdukDasar } from "./product.schema";

const sah = {
  name: "Kopi Aceh",
  category: "Minuman",
  origin: "Aceh",
  price: 50000,
  rating: 4.5,
  illustration: "☕",
  description: "Kopi lokal berkualitas",
};

describe("skemaProdukDasar", () => {
  it.each([
    ["data sah", sah, true],
    ["batas nama tepat 3 karakter", { ...sah, name: "abc" }, true],
    ["batas nama kurang 3 karakter", { ...sah, name: "ab" }, false],
    ["nama hanya spasi", { ...sah, name: "   " }, false],
    ["kategori di luar pilihan", { ...sah, category: "Elektronik" }, false],
    ["field pemilikId ditolak", { ...sah, pemilikId: "pengguna-lain" }, false],
  ])("%s", (_label, data, valid) => {
    expect(skemaProdukDasar.safeParse(data).success).toBe(valid);
  });

  it("menerapkan trim sebelum min", () => {
    expect(skemaProdukDasar.safeParse({ ...sah, name: "  Kopi  " }).data?.name).toBe("Kopi");
  });
});
