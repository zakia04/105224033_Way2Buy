import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ambilSesi: vi.fn(),
  buatItemMilik: vi.fn(),
  hapusItemMilik: vi.fn(),
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));
vi.mock("@/lib/layanan/item", () => ({
  buatItemMilik: mocks.buatItemMilik,
  hapusItemMilik: mocks.hapusItemMilik,
}));

import { buatItem, hapusItem } from "@/app/dasbor/actions";

function formItem() {
  const formData = new FormData();
  formData.set("id", "P9001");
  formData.set("name", "Produk Uji");
  formData.set("category", "Makanan");
  formData.set("origin", "Bandung");
  formData.set("price", "15000");
  formData.set("rating", "4.5");
  formData.set("illustration", "🍊");
  formData.set("description", "Item untuk uji aksi.");
  return formData;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ambilSesi.mockResolvedValue({
    user: {
      id: "pengguna-1",
      name: "Pengguna",
      email: "pengguna@contoh.test",
      role: "PENGGUNA",
    },
  });
  mocks.buatItemMilik.mockResolvedValue({});
  mocks.hapusItemMilik.mockResolvedValue({ count: 1 });
});

describe("aksi mutasi dasbor", () => {
  it("mengabaikan pemilikId dari FormData dan menggunakan sesi", async () => {
    const formData = formItem();
    formData.set("pemilikId", "admin-1");

    const result = await buatItem({}, formData);

    expect(result.success).toBe("Item berhasil dibuat.");
    expect(mocks.buatItemMilik).toHaveBeenCalledWith(
      { id: "pengguna-1", peran: "PENGGUNA" },
      expect.objectContaining({ id: "P9001", price: 15000 }),
    );
    expect(mocks.buatItemMilik.mock.calls[0][1]).not.toHaveProperty(
      "pemilikId",
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dasbor");
    expect(mocks.revalidateTag).toHaveBeenCalledWith("produk", "max");
  });

  it("menolak aksi hapus tanpa sesi", async () => {
    mocks.ambilSesi.mockResolvedValue(null);
    const formData = new FormData();
    formData.set("id", "P9001");

    const result = await hapusItem({}, formData);

    expect(result.error).toBe("Sesi masuk diperlukan untuk menghapus item.");
    expect(mocks.hapusItemMilik).not.toHaveBeenCalled();
  });

  it("memberi pesan 404 aksi saat item tidak berada dalam cakupan", async () => {
    mocks.hapusItemMilik.mockResolvedValue({ count: 0 });
    const formData = new FormData();
    formData.set("id", "P9001");

    const result = await hapusItem({}, formData);

    expect(result.error).toBe("Item tidak ditemukan.");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
