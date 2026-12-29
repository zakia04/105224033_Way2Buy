import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));

import { revalidateTag } from "next/cache";
import { ambilSesi } from "@/lib/dal";
import {
  DELETE,
  GET,
  PATCH,
} from "@/app/api/v1/products/[id]/route";
import { prisma } from "@/lib/prisma";

const id = "P9001";
const produkUji = {
  id,
  name: "Produk Uji Vitest 9001",
  category: "Makanan",
  origin: "Bandung",
  price: 15000,
  rating: 4.5,
  illustration: "🍊",
  description: "Produk sintetis untuk pengujian API.",
};

function assertTestDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL wajib tersedia untuk pengujian API.");
  }

  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.includes("_uji")) {
    throw new Error("Pengujian API hanya boleh memakai database yang namanya memuat _uji.");
  }
}

async function clearTestData() {
  assertTestDatabase();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
}

const ctx = (productId: string) => ({
  params: Promise.resolve({ id: productId }),
});

beforeEach(async () => {
  vi.clearAllMocks();
  vi.mocked(ambilSesi).mockResolvedValue({
    user: {
      id: "admin-uji",
      name: "Admin Uji",
      email: "admin@contoh.test",
      role: "ADMIN",
    },
  });
  await clearTestData();
  await prisma.product.create({ data: produkUji });
});

afterEach(clearTestData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("rute /api/v1/products/{id}", () => {
  it("GET mengembalikan produk yang ada", async () => {
    const response = await GET(
      new Request(`http://localhost/api/v1/products/${id}`),
      ctx(id),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body = await response.json();
    expect(body.id).toBe(id);
    expect(body).not.toHaveProperty("pemilikId");
  });

  it("GET mengembalikan 404 untuk produk yang tidak ada", async () => {
    const response = await GET(
      new Request("http://localhost/api/v1/products/P9999"),
      ctx("P9999"),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });

  it("PATCH mengubah produk dan menginvalidasi tag cache", async () => {
    const request = new Request(`http://localhost/api/v1/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "Deskripsi produk diperbarui." }),
    });

    const response = await PATCH(request, ctx(id));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect((await response.json()).description).toBe(
      "Deskripsi produk diperbarui.",
    );
    expect(revalidateTag).toHaveBeenCalledWith("produk", "max");
  });

  it("PATCH menyembunyikan item di luar cakupan pengguna", async () => {
    vi.mocked(ambilSesi).mockResolvedValue({
      user: {
        id: "pengguna-lain",
        name: "Pengguna",
        email: "user@contoh.test",
        role: "PENGGUNA",
      },
    });
    const request = new Request(`http://localhost/api/v1/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "Tidak boleh diubah." }),
    });

    const response = await PATCH(request, ctx(id));

    expect(response.status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("PATCH menolak nilai tidak valid tanpa menginvalidasi cache", async () => {
    const request = new Request(`http://localhost/api/v1/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "ab" }),
    });

    const response = await PATCH(request, ctx(id));

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("DELETE menghapus produk, menginvalidasi cache, lalu GET menghasilkan 404", async () => {
    const response = await DELETE(
      new Request(`http://localhost/api/v1/products/${id}`),
      ctx(id),
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    expect(revalidateTag).toHaveBeenCalledWith("produk", "max");

    const getResponse = await GET(
      new Request(`http://localhost/api/v1/products/${id}`),
      ctx(id),
    );
    expect(getResponse.status).toBe(404);
  });

  it("DELETE mengembalikan 401 tanpa sesi", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(null);

    const response = await DELETE(
      new Request(`http://localhost/api/v1/products/${id}`),
      ctx(id),
    );

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(await prisma.product.findUnique({ where: { id } })).not.toBeNull();
  });

  it("DELETE mengembalikan 404 jika item bukan milik pengguna", async () => {
    vi.mocked(ambilSesi).mockResolvedValue({
      user: {
        id: "pengguna-lain",
        name: "Pengguna",
        email: "user@contoh.test",
        role: "PENGGUNA",
      },
    });

    const response = await DELETE(
      new Request(`http://localhost/api/v1/products/${id}`),
      ctx(id),
    );

    expect(response.status).toBe(404);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(await prisma.product.findUnique({ where: { id } })).not.toBeNull();
  });

  it("DELETE mengembalikan 404 untuk produk yang tidak ada", async () => {
    const response = await DELETE(
      new Request("http://localhost/api/v1/products/P9999"),
      ctx("P9999"),
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
