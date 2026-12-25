import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  encryptAddressHybrid,
  generateX25519KeyPair,
} from "@/lib/crypto/hybrid";

const mocks = vi.hoisted(() => {
  class MockCryptoKeyError extends Error {
    constructor(readonly code: string) {
      super(code);
    }
  }

  return {
    ambilSesi: vi.fn(),
    encryptAddressWithActiveKey: vi.fn(),
    decryptManagedAddress: vi.fn(),
    CryptoKeyError: MockCryptoKeyError,
  };
});

vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));
vi.mock("@/lib/crypto/keyring", () => ({
  CryptoKeyError: mocks.CryptoKeyError,
  encryptAddressWithActiveKey: mocks.encryptAddressWithActiveKey,
  decryptManagedAddress: mocks.decryptManagedAddress,
}));

import { POST } from "@/app/api/crypto/route";

const dataLegacy = {
  ciphertext: "YQ==",
  iv: "AAAAAAAAAAAAAAAA",
  authTag: "AAAAAAAAAAAAAAAAAAAAAA==",
};
const hybridPair = generateX25519KeyPair();
const dataHybrid = encryptAddressHybrid(
  "Alamat sintetis",
  "x25519-0123456789abcdef01234567",
  hybridPair.publicKeyPem,
);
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
  mocks.encryptAddressWithActiveKey.mockResolvedValue(dataHybrid);
  mocks.decryptManagedAddress.mockResolvedValue("Alamat sintetis");
});

describe("POST /api/crypto", () => {
  it("allows hybrid encryption without a session", async () => {
    const response = await POST(
      request({ action: "encrypt", address: "Alamat sintetis" }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toMatchObject({
      success: true,
      action: "encrypt",
      data: dataHybrid,
      algorithm: "X25519-HKDF-SHA256-AES-256-GCM",
    });
    expect(mocks.ambilSesi).not.toHaveBeenCalled();
  });

  it("requires a verified session before decrypting legacy data", async () => {
    const response = await POST(
      request({ action: "decrypt", data: dataLegacy }),
    );

    expect(response.status).toBe(401);
    expect(mocks.decryptManagedAddress).not.toHaveBeenCalled();
  });

  it("denies decrypt access to PENGGUNA", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("PENGGUNA"));

    const response = await POST(
      request({ action: "decrypt", data: dataLegacy }),
    );

    expect(response.status).toBe(403);
    expect(mocks.decryptManagedAddress).not.toHaveBeenCalled();
  });

  it("allows an ADMIN to decrypt legacy data", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));

    const response = await POST(
      request({ action: "decrypt", data: dataLegacy }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      action: "decrypt",
      address: "Alamat sintetis",
    });
    expect(mocks.decryptManagedAddress).toHaveBeenCalledWith(dataLegacy);
  });

  it("validates and accepts hybrid envelopes for decryption", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));

    const response = await POST(
      request({ action: "decrypt", data: dataHybrid }),
    );

    expect(response.status).toBe(200);
    expect(mocks.decryptManagedAddress).toHaveBeenCalledWith(dataHybrid);
  });

  it("rejects malformed JSON and invalid payloads without calling crypto", async () => {
    const malformedJson = await POST(
      new Request("http://localhost/api/crypto", {
        method: "POST",
        body: "{",
      }),
    );
    const invalidPayload = await POST(
      request({
        action: "decrypt",
        data: { ...dataLegacy, ciphertext: "!" },
      }),
    );

    expect(malformedJson.status).toBe(400);
    expect(invalidPayload.status).toBe(400);
    expect(mocks.decryptManagedAddress).not.toHaveBeenCalled();
  });

  it("does not echo decryption errors to the client", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));
    mocks.decryptManagedAddress.mockRejectedValue(
      new mocks.CryptoKeyError("CIPHERTEXT_INVALID"),
    );

    const response = await POST(
      request({ action: "decrypt", data: dataLegacy }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body).toEqual({ error: "Permintaan kriptografi tidak valid." });
    expect(JSON.stringify(body)).not.toContain("CIPHERTEXT_INVALID");
  });

  it("returns a generic service error when no active key is available", async () => {
    mocks.encryptAddressWithActiveKey.mockRejectedValue(
      new mocks.CryptoKeyError("NO_ACTIVE_KEY"),
    );
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await POST(
      request({ action: "encrypt", address: "Alamat sintetis" }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      error: "Layanan kriptografi sedang tidak tersedia.",
    });
    expect(JSON.stringify(body)).not.toContain("NO_ACTIVE_KEY");
    expect(logError).toHaveBeenCalled();
  });

  it("reports tampering for invalid legacy ciphertext without exposing crypto errors", async () => {
    mocks.decryptManagedAddress.mockRejectedValue(
      new mocks.CryptoKeyError("CIPHERTEXT_INVALID"),
    );

    const response = await POST(
      request({ action: "simulate_tamper", data: dataLegacy }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ tamperDetected: true });
    expect(JSON.stringify(body)).not.toContain("CIPHERTEXT_INVALID");
  });
});
