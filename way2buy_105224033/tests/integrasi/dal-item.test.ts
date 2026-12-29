import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { daftarItemMilik, hapusItemMilik } from "@/lib/layanan/item";
import { bersihkanDb, buatAkunUji, buatItemUji } from "../fixture";

beforeEach(async () => {
  await bersihkanDb();
});

describe("integrasi DAL item", () => {
  it("daftar hanya berisi milik pemanggil", async () => {
    await buatAkunUji("pengguna1", "Pengguna 1");
    await buatAkunUji("pengguna2", "Pengguna 2");
    await buatItemUji("P9001", "pengguna1", "Item milik pengguna1");
    await buatItemUji("P9002", "pengguna2", "Item milik pengguna2");

    const items = await daftarItemMilik({ id: "pengguna1", peran: "PENGGUNA" });

    expect(items.map((item) => item.id)).toEqual(["P9001"]);
  });

  it("mengambil milik orang lain menghasilkan null", async () => {
    await buatAkunUji("pengguna1", "Pengguna 1");
    await buatAkunUji("pengguna2", "Pengguna 2");
    await buatItemUji("P9002", "pengguna2", "Item milik pengguna2");

    const item = await prisma.product.findFirst({
      where: { id: "P9002", pemilikId: "pengguna1" },
    });

    expect(item).toBeNull();
  });

  it("menghapus milik orang lain tidak menghapus apa pun", async () => {
    await buatAkunUji("pengguna1", "Pengguna 1");
    await buatAkunUji("pengguna2", "Pengguna 2");
    await buatItemUji("P9002", "pengguna2", "Item milik pengguna2");

    const hasil = await hapusItemMilik(
      { id: "pengguna1", peran: "PENGGUNA" },
      "P9002",
    );

    expect(hasil).toEqual({ count: 0 });
    expect(await prisma.product.count({ where: { id: "P9002" } })).toBe(1);
  });
});
