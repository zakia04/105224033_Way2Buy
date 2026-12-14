import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DataBuatItem } from "@/lib/layanan/item";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  deleteMany: vi.fn(),
  create: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      findMany: mocks.findMany,
      deleteMany: mocks.deleteMany,
      create: mocks.create,
    },
  },
}));

import {
  buatItemMilik,
  daftarItemMilik,
  hapusItemMilik,
} from "@/lib/layanan/item";
import type { Pengguna } from "@/lib/otorisasi";

describe("layanan item berbasis cakupan pemilik", () => {
  const pengguna: Pengguna = { id: "pengguna-1", peran: "PENGGUNA" };
  const dataItem: DataBuatItem = {
    id: "item-1",
    name: "Kopi",
    category: "Minuman",
    origin: "Aceh",
    price: 50000,
    rating: 4.8,
    illustration: "☕",
    description: "Kopi lokal",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("membatasi daftar item berdasarkan pemilik", async () => {
    mocks.findMany.mockResolvedValue([]);

    await daftarItemMilik(pengguna);

    expect(mocks.findMany).toHaveBeenCalledWith({
      where: { pemilikId: "pengguna-1" },
      orderBy: { createdAt: "desc" },
    });
  });

  it("menghapus item hanya jika id dan pemilik cocok", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 1 });

    await hapusItemMilik(pengguna, "item-1");

    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { id: "item-1", pemilikId: "pengguna-1" },
    });
  });

  it("selalu mengikat item baru ke pengguna dari sesi", async () => {
    mocks.create.mockResolvedValue({});

    await buatItemMilik(pengguna, dataItem);

    expect(mocks.create).toHaveBeenCalledWith({
      data: { ...dataItem, pemilikId: "pengguna-1" },
    });
  });
});
