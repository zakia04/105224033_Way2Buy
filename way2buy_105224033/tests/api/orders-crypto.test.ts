import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  encryptOrderAddress: vi.fn(),
  prismaErrorCode: vi.fn(),
  revalidatePath: vi.fn(),
  prisma: {
    product: { findUnique: vi.fn() },
    order: { create: vi.fn() },
  },
}));

vi.mock("@/lib/crypto/keyring", () => ({
  encryptOrderAddress: mocks.encryptOrderAddress,
}));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/admin-api", () => ({
  prismaErrorCode: mocks.prismaErrorCode,
}));
vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

import { createOrder } from "@/app/actions/order";
import { POST } from "@/app/api/orders/route";

const encrypted = {
  destinationCiphertext: "ciphertext-hybrid",
  destinationIv: "W2B2:metadata",
  destinationAuthTag: "tag-hybrid",
};
const validOrder = {
  name: "Ani Sintetis",
  email: "ani@contoh.test",
  phone: "08123456789",
  product: "custom",
  quantity: "1",
  destination: "Jl. Contoh No. 1",
  notes: "Barang sintetis",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.encryptOrderAddress.mockResolvedValue(encrypted);
  mocks.prismaErrorCode.mockReturnValue(null);
  mocks.prisma.order.create.mockResolvedValue({
    quantity: 1,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
  });
});

describe("integrasi hybrid encryption pada alur pesanan", () => {
  it("menyimpan field hybrid dari Server Action tanpa menyimpan plaintext alamat", async () => {
    const result = await createOrder(validOrder);

    expect(result.success).toBe(true);
    expect(mocks.encryptOrderAddress).toHaveBeenCalledWith(validOrder.destination);
    expect(mocks.prisma.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          destinationCiphertext: encrypted.destinationCiphertext,
          destinationIv: encrypted.destinationIv,
          destinationAuthTag: encrypted.destinationAuthTag,
        }),
      }),
    );
    const createData = mocks.prisma.order.create.mock.calls[0][0].data;
    expect(createData).not.toHaveProperty("destination");
    expect(createData.destinationCiphertext).not.toBe(validOrder.destination);
  });

  it("menyimpan dan mengembalikan field hybrid pada endpoint legacy order", async () => {
    const request = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validOrder),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(mocks.encryptOrderAddress).toHaveBeenCalledWith(validOrder.destination);
    expect(mocks.prisma.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          destinationCiphertext: encrypted.destinationCiphertext,
          destinationIv: encrypted.destinationIv,
          destinationAuthTag: encrypted.destinationAuthTag,
        }),
      }),
    );
    expect(body.order.encryptedDestination).toEqual({
      ciphertext: encrypted.destinationCiphertext,
      iv: encrypted.destinationIv,
      authTag: encrypted.destinationAuthTag,
    });
    expect(body.order.protection.algorithm).toBe(
      "X25519-HKDF-SHA256-AES-256-GCM",
    );
  });

  it("gagal tertutup saat keyring tidak tersedia dan tidak menyimpan pesanan", async () => {
    mocks.encryptOrderAddress.mockRejectedValue(new Error("key unavailable"));

    const actionResult = await createOrder(validOrder);
    expect(actionResult.success).toBe(false);
    expect(mocks.prisma.order.create).not.toHaveBeenCalled();

    mocks.prisma.order.create.mockClear();
    const request = new NextRequest("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validOrder),
    });
    const response = await POST(request);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: "Gagal menyimpan pesanan; silakan coba lagi.",
    });
    expect(mocks.prisma.order.create).not.toHaveBeenCalled();
  });
});
