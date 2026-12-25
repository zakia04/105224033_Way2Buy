import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findMany: mocks.findMany },
  },
}));

import { GET } from "@/app/api/products/route";

const productWithInternalFields = {
  id: "P9001",
  name: "Produk Sintetis",
  category: "Makanan",
  origin: "Bandung",
  price: 1000,
  rating: 4.5,
  illustration: "🍊",
  description: "Produk untuk tes proyeksi.",
  pemilikId: "private-owner-id",
  tersedia: false,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-02T00:00:00.000Z"),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/products legacy catalog", () => {
  it("returns only catalog fields and explicitly selects the public projection", async () => {
    mocks.findMany.mockResolvedValue([productWithInternalFields]);

    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      products: [
        {
          id: "P9001",
          name: "Produk Sintetis",
          category: "Makanan",
          origin: "Bandung",
          price: 1000,
          rating: 4.5,
          illustration: "🍊",
          description: "Produk untuk tes proyeksi.",
        },
      ],
    });
    expect(mocks.findMany).toHaveBeenCalledWith({
      orderBy: { id: "asc" },
      select: {
        id: true,
        name: true,
        category: true,
        origin: true,
        price: true,
        rating: true,
        illustration: true,
        description: true,
      },
    });
  });
});
