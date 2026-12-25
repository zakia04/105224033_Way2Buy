import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateMany: vi.fn(),
  findFirst: vi.fn(),
  catatKejadian: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: {
      updateMany: mocks.updateMany,
      findFirst: mocks.findFirst,
    },
  },
}));
vi.mock("@/lib/audit", () => ({
  catatKejadian: mocks.catatKejadian,
}));

import { PATCH } from "@/app/api/v1/items/[id]/route";
import { ambilSesi } from "@/lib/dal";

const id = "P9001";
const itemAni = {
  id,
  name: "Item Ani",
  category: "Makanan",
  origin: "Lab lokal",
  price: 1000,
  rating: 5,
  illustration: "Item",
  description: "Item sintetis untuk pengujian.",
  tersedia: true,
  pemilikId: "u-ani",
};

const context = (itemId: string) => ({
  params: Promise.resolve({ id: itemId }),
});

const request = (itemId = id, body: unknown = { name: "Item diperbarui" }) =>
  new Request(`http://localhost/api/v1/items/${itemId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ambilSesi).mockResolvedValue({
    user: {
      id: "u-budi",
      name: "Budi",
      email: "budi@contoh.test",
      role: "PENGGUNA",
    },
  });
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.findFirst.mockResolvedValue(itemAni);
});

describe("PATCH /api/v1/items/{id}", () => {
  it("mengembalikan 401 tanpa sesi", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(null);

    const response = await PATCH(request(), context(id));

    expect(response.status).toBe(401);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 dan membatasi pengguna biasa ke item miliknya", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });

    const response = await PATCH(request(), context(id));

    expect(response.status).toBe(404);
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id, pemilikId: "u-budi" },
      data: { name: "Item diperbarui" },
    });
    expect(mocks.catatKejadian).toHaveBeenCalledWith("akses_ditolak", {
      userId: "u-budi",
      itemId: id,
      rute: "PATCH /api/v1/items/[id]",
    });
  });

  it("mengizinkan ADMIN memperbarui item tanpa filter pemilik", async () => {
    vi.mocked(ambilSesi).mockResolvedValue({
      user: {
        id: "u-admin",
        name: "Admin",
        email: "admin@contoh.test",
        role: "ADMIN",
      },
    });

    const response = await PATCH(request(), context(id));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id },
      data: { name: "Item diperbarui" },
    });
    const body = await response.json();
    expect(body).toMatchObject({ id, name: "Item Ani", tersedia: true });
    expect(body).not.toHaveProperty("pemilikId");
  });

  it("membedakan ID/body JSON invalid 400 dari field tambahan 422", async () => {
    const invalidId = await PATCH(request("invalid"), context("invalid"));
    const unknownField = await PATCH(
      request(id, { name: "Item diperbarui", pemilikId: "u-budi" }),
      context(id),
    );
    const invalidJson = await PATCH(
      new Request(`http://localhost/api/v1/items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: "{",
      }),
      context(id),
    );

    expect(invalidId.status).toBe(400);
    expect(invalidId.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(invalidJson.status).toBe(400);
    expect(invalidJson.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(unknownField.status).toBe(422);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
