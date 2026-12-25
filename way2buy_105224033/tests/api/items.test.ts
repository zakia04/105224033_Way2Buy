import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  hapusItemMilik: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));
vi.mock("@/lib/layanan/item", () => ({
  hapusItemMilik: mocks.hapusItemMilik,
}));

import { DELETE } from "@/app/api/v1/items/[id]/route";
import { ambilSesi } from "@/lib/dal";

const context = (id: string) => ({
  params: Promise.resolve({ id }),
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ambilSesi).mockResolvedValue({
    user: {
      id: "pengguna-1",
      name: "Pengguna",
      email: "pengguna@contoh.test",
      role: "PENGGUNA",
    },
  });
  mocks.hapusItemMilik.mockResolvedValue({ count: 1 });
});

describe("DELETE /api/v1/items/{id}", () => {
  it("mengembalikan 401 sebelum memproses id jika tanpa sesi", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(null);

    const response = await DELETE(
      new Request("http://localhost/api/v1/items/P001", { method: "DELETE" }),
      context("P001"),
    );

    expect(response.status).toBe(401);
    expect(mocks.hapusItemMilik).not.toHaveBeenCalled();
  });

  it("menolak id yang tidak sesuai format", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/v1/items/invalid", {
        method: "DELETE",
      }),
      context("invalid"),
    );

    expect(response.status).toBe(400);
    expect(mocks.hapusItemMilik).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 jika pengguna tidak memiliki item", async () => {
    mocks.hapusItemMilik.mockResolvedValue({ count: 0 });

    const response = await DELETE(
      new Request("http://localhost/api/v1/items/P001", { method: "DELETE" }),
      context("P001"),
    );

    expect(response.status).toBe(404);
    expect(mocks.hapusItemMilik).toHaveBeenCalledWith(
      { id: "pengguna-1", peran: "PENGGUNA" },
      "P001",
    );
  });

  it("mengembalikan 204 saat item berhasil dihapus", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/v1/items/P001", { method: "DELETE" }),
      context("P001"),
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(mocks.revalidateTag).toHaveBeenCalledWith("produk", "max");
  });
});
