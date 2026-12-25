import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ambilSesi: vi.fn(),
  getEncryptionKey: vi.fn(),
  encryptAddress: vi.fn(),
  decryptAddress: vi.fn(),
}));

vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));
vi.mock("@/lib/crypto", () => ({
  getEncryptionKey: mocks.getEncryptionKey,
  encryptAddress: mocks.encryptAddress,
  decryptAddress: mocks.decryptAddress,
}));

import { POST } from "@/app/api/crypto/route";

const dataEnkripsi = {
  ciphertext: "YQ==",
  iv: "AAAAAAAAAAAAAAAA",
  authTag: "AAAAAAAAAAAAAAAAAAAAAA==",
};
const sesi = (role: "PENGGUNA" | "ADMIN") => ({
  user: {
    id: `user-${role.toLowerCase()}`,
    name: role,
    email: `${role.toLowerCase()}@contoh.test`,
    role,
  },
});
const request = (body: unknown) =>
  new Request("http://localhost/api/crypto", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.ambilSesi.mockResolvedValue(null);
  mocks.getEncryptionKey.mockReturnValue(Buffer.alloc(32));
  mocks.encryptAddress.mockReturnValue(dataEnkripsi);
  mocks.decryptAddress.mockReturnValue("Alamat sintetis");
});

describe("POST /api/crypto", () => {
  it("allows public encryption but does not require or return a session", async () => {
    const response = await POST(
      request({ action: "encrypt", address: "Alamat sintetis" }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      action: "encrypt",
      data: dataEnkripsi,
    });
    expect(mocks.ambilSesi).not.toHaveBeenCalled();
  });

  it("requires a verified session before decrypting", async () => {
    const response = await POST(
      request({ action: "decrypt", data: dataEnkripsi }),
    );

    expect(response.status).toBe(401);
    expect(mocks.decryptAddress).not.toHaveBeenCalled();
  });

  it("denies decrypt access to PENGGUNA", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("PENGGUNA"));

    const response = await POST(
      request({ action: "decrypt", data: dataEnkripsi }),
    );

    expect(response.status).toBe(403);
    expect(mocks.decryptAddress).not.toHaveBeenCalled();
  });

  it("allows an ADMIN to decrypt and return the plaintext", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));

    const response = await POST(
      request({ action: "decrypt", data: dataEnkripsi }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      action: "decrypt",
      address: "Alamat sintetis",
    });
    expect(mocks.decryptAddress).toHaveBeenCalledWith(dataEnkripsi);
  });

  it("accepts ciphertext up to the UTF-8 size of a 500-character address", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));
    const maximumLengthData = {
      ...dataEnkripsi,
      ciphertext: Buffer.alloc(1500).toString("base64"),
    };

    const response = await POST(
      request({ action: "decrypt", data: maximumLengthData }),
    );

    expect(response.status).toBe(200);
    expect(mocks.decryptAddress).toHaveBeenCalledWith(maximumLengthData);
  });

  it("rejects malformed JSON and invalid payloads without calling crypto", async () => {
    const malformedJson = await POST(
      new Request("http://localhost/api/crypto", {
        method: "POST",
        body: "{",
      }),
    );
    const invalidPayload = await POST(
      request({ action: "decrypt", data: { ...dataEnkripsi, ciphertext: "!" } }),
    );

    expect(malformedJson.status).toBe(400);
    expect(invalidPayload.status).toBe(400);
    expect(mocks.decryptAddress).not.toHaveBeenCalled();
  });

  it("does not echo decryption errors to the client", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));
    mocks.decryptAddress.mockImplementation(() => {
      throw new Error("private crypto implementation detail");
    });

    const response = await POST(
      request({ action: "decrypt", data: dataEnkripsi }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body).toEqual({ error: "Permintaan kriptografi tidak valid." });
    expect(JSON.stringify(body)).not.toContain("private crypto");
  });

  it("returns a generic service error when the key configuration is unavailable", async () => {
    mocks.getEncryptionKey.mockImplementation(() => {
      throw new Error("private key configuration");
    });
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(
      request({ action: "encrypt", address: "Alamat sintetis" }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      error: "Layanan kriptografi sedang tidak tersedia.",
    });
    expect(JSON.stringify(body)).not.toContain("private key");
    expect(logError).toHaveBeenCalled();
  });

  it("reports tampering without exposing the crypto error", async () => {
    mocks.decryptAddress.mockImplementation(() => {
      throw new Error("private authentication-tag detail");
    });

    const response = await POST(
      request({ action: "simulate_tamper", data: dataEnkripsi }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ tamperDetected: true });
    expect(body).not.toHaveProperty("error");
    expect(JSON.stringify(body)).not.toContain("private authentication-tag");
  });
});
