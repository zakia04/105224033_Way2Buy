import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findProduct: vi.fn(),
  findOrders: vi.fn(),
  recordSecurityEvent: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findUnique: mocks.findProduct },
    order: { findMany: mocks.findOrders },
  },
}));
vi.mock("@/lib/security/logger", () => ({
  recordSecurityEvent: mocks.recordSecurityEvent,
}));

import { GET } from "@/app/api/v1/products/[id]/orders/route";
import { ambilSesi } from "@/lib/dal";

const id = "P9001";
const waktuPembuatan = new Date("2026-12-25T10:00:00.000Z");
const orderUji = {
  id: "order-1",
  productName: "Produk uji",
  quantity: 2,
  status: "PENDING",
  createdAt: waktuPembuatan,
  customerName: "Pelanggan Uji",
  email: "pelanggan@contoh.test",
  phone: "081234567890",
  notes: "Catatan pribadi",
  destinationCiphertext: "ciphertext-rahasia",
  destinationIv: "iv-rahasia",
  destinationAuthTag: "tag-rahasia",
  password: "password-rahasia",
  sessionToken: "token-rahasia",
};

const sesiUntuk = (userId: string, role: "PENGGUNA" | "ADMIN") => ({
  user: {
    id: userId,
    name: role === "ADMIN" ? "Admin" : "Pemilik",
    email: `${userId}@contoh.test`,
    role,
  },
});

const context = {
  params: Promise.resolve({ id }),
};

async function requestOrders() {
  return GET(
    new Request(`http://localhost/api/v1/products/${id}/orders`),
    context,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(ambilSesi).mockResolvedValue(sesiUntuk("u-owner", "PENGGUNA"));
  mocks.findProduct.mockResolvedValue({ id, pemilikId: "u-owner" });
  mocks.findOrders.mockResolvedValue([orderUji]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/v1/products/{id}/orders", () => {
  it("menolak request tanpa sesi dengan Problem Details 401", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(null);

    const response = await requestOrders();

    expect(response.status).toBe(401);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findProduct).not.toHaveBeenCalled();
    expect(mocks.findOrders).not.toHaveBeenCalled();
  });

  it("mengizinkan pengguna biasa membaca pesanan produk miliknya", async () => {
    const response = await requestOrders();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(mocks.findProduct).toHaveBeenCalledWith({
      where: { id },
      select: { id: true, pemilikId: true },
    });
    expect(mocks.findOrders).toHaveBeenCalledWith({
      where: { productId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        productName: true,
        quantity: true,
        status: true,
        createdAt: true,
      },
    });
    await expect(response.json()).resolves.toEqual({
      data: [
        {
          id: "order-1",
          productName: "Produk uji",
          quantity: 2,
          status: "PENDING",
          createdAt: waktuPembuatan.toISOString(),
        },
      ],
    });
  });

  it("menolak pengguna biasa yang bukan pemilik dengan Problem Details 403", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(sesiUntuk("u-lain", "PENGGUNA"));

    const response = await requestOrders();

    expect(response.status).toBe(403);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findOrders).not.toHaveBeenCalled();
  });

  it("menolak pengguna biasa jika produk tidak memiliki pemilik", async () => {
    mocks.findProduct.mockResolvedValue({ id, pemilikId: null });

    const response = await requestOrders();

    expect(response.status).toBe(403);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findOrders).not.toHaveBeenCalled();
  });

  it("mengizinkan ADMIN membaca pesanan lintas pemilik", async () => {
    vi.mocked(ambilSesi).mockResolvedValue(sesiUntuk("u-admin", "ADMIN"));

    const response = await requestOrders();

    expect(response.status).toBe(200);
    expect(mocks.findOrders).toHaveBeenCalledWith(
      expect.objectContaining({ where: { productId: id } }),
    );
  });

  it("mengembalikan Problem Details 404 jika produk tidak ditemukan", async () => {
    mocks.findProduct.mockResolvedValue(null);

    const response = await requestOrders();

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(mocks.findOrders).not.toHaveBeenCalled();
  });

  it("tidak menyertakan field pribadi atau internal di respons", async () => {
    const response = await requestOrders();
    const body = await response.json();
    const responseText = JSON.stringify(body);

    expect(body.data[0]).toEqual({
      id: "order-1",
      productName: "Produk uji",
      quantity: 2,
      status: "PENDING",
      createdAt: waktuPembuatan.toISOString(),
    });
    expect(responseText).not.toMatch(
      /customerName|email|phone|notes|destination|password|session|token|credential/i,
    );
  });

  it("mengembalikan 500 generik tanpa membocorkan galat database", async () => {
    mocks.findOrders.mockRejectedValue(
      new Error("private database connection details"),
    );
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await requestOrders();
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json",
    );
    expect(body).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
      detail: "Terjadi kesalahan internal.",
    });
    expect(JSON.stringify(body)).not.toContain(
      "private database connection details",
    );
    expect(logError).toHaveBeenCalled();
  });
});
