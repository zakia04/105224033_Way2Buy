import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ambilSesi: vi.fn(),
  buatItemMilik: vi.fn(),
  hapusItemMilik: vi.fn(),
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
  revalidatePath: mocks.revalidatePath,
}));
vi.mock("@/lib/dal", () => ({ ambilSesi: mocks.ambilSesi }));
vi.mock("@/lib/layanan/item", () => ({
  buatItemMilik: mocks.buatItemMilik,
  hapusItemMilik: mocks.hapusItemMilik,
}));

import { buatItem } from "./actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.buatItemMilik.mockResolvedValue({});
});

describe("aksi buatItem", () => {
  it("menolak tanpa sesi dan tidak memanggil DAL layanan", async () => {
    mocks.ambilSesi.mockResolvedValue(null);
    const form = new FormData();
    form.set("id", "P9001");

    const hasil = await buatItem({}, form);

    expect(hasil.error).toBe("Sesi masuk diperlukan untuk membuat item.");
    expect(mocks.buatItemMilik).not.toHaveBeenCalled();
  });

  it("mengambil pemilik dari sesi walaupun formulir mengirim pemilikId lain", async () => {
    mocks.ambilSesi.mockResolvedValue({
      user: { id: "sesi-pengguna", name: "Pengguna", email: "pengguna@uji.local", role: "PENGGUNA" },
    });
    const form = new FormData();
    form.set("id", "P9001");
    form.set("name", "Kopi Uji");
    form.set("category", "Minuman");
    form.set("origin", "Aceh");
    form.set("price", "50000");
    form.set("rating", "4.5");
    form.set("illustration", "☕");
    form.set("description", "Kopi hasil pengujian");
    form.set("pemilikId", "pengguna-lain");

    const hasil = await buatItem({}, form);

    expect(hasil.success).toBe("Item berhasil dibuat.");
    expect(mocks.buatItemMilik).toHaveBeenCalledWith(
      { id: "sesi-pengguna", peran: "PENGGUNA" },
      expect.objectContaining({ id: "P9001", name: "Kopi Uji" }),
    );
  });
});
