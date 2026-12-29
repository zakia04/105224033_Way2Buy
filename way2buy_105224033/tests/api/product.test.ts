import { NextRequest } from "next/server";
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
import { POST, GET } from "@/app/api/v1/products/route";
import { prisma } from "@/lib/prisma";

const produkUji = {
  id: "P9001",
  name: "Produk Uji Vitest 9001",
  category: "Makanan",
  origin: "Bandung",
  price: 15000,
  rating: 4.5,
  illustration: "🍊",
  description: "Produk sintetis untuk pengujian API.",
};

const payloadBaru = {
  ...produkUji,
  id: "P9002",
  name: "Produk Baru Uji Vitest",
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
  await prisma.user.deleteMany({ where: { id: "admin-uji" } });
}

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
  await prisma.user.create({
    data: {
      id: "admin-uji",
      name: "Admin Uji",
      email: "admin-uji@contoh.test",
      role: "ADMIN",
    },
  });
  await prisma.product.create({ data: produkUji });
});

afterEach(clearTestData);
afterAll(async () => {
  await prisma.$disconnect();
});

describe("GET /api/v1/products", () => {
  it("mengembalikan satu produk beserta metadata paginasi", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/products?halaman=1&batas=10",
    );

    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(body.data).toHaveLength(1);
    expect(body.data[0].id).toBe(produkUji.id);
    expect(body.data[0]).not.toHaveProperty("pemilikId");
    expect(body.meta).toEqual({ halaman: 1, batas: 10, total: 1 });
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("mengembalikan Problem Details untuk parameter query yang tidak valid", async () => {
    const request = new NextRequest(
      "http://localhost/api/v1/products?halaman=abc",
    );

    const response = await GET(request);

    expect(response.status).toBe(400);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
  });
});

describe("POST /api/v1/products", () => {
  it("menolak mutasi tanpa sesi", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(null);
    const request = new Request("http://localhost/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadBaru),
    });

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("membuat produk dan mengembalikan Location", async () => {
    const request = new Request("http://localhost/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadBaru),
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("location")).toBe(
      "/api/v1/products/P9002",
    );
    expect(revalidateTag).toHaveBeenCalledWith("produk", "max");
    const savedProduct = await prisma.product.findUnique({
      where: { id: "P9002" },
    });
    expect(savedProduct?.pemilikId).toBe("admin-uji");
  });

  it.each([
    ["JSON rusak", "{", 400],
    ["field wajib kosong", "{}", 422],
    [
      "kategori di luar enum",
      JSON.stringify({ ...payloadBaru, category: "Lainnya" }),
      422,
    ],
  ])("menolak %s tanpa menginvalidasi cache", async (_case, body, status) => {
    const request = new Request("http://localhost/api/v1/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const response = await POST(request);

    expect(response.status).toBe(status);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
