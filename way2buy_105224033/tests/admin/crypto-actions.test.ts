import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class MockCryptoKeyError extends Error {
    constructor(readonly code: string) {
      super(code);
    }
  }

  return {
    ambilSesi: vi.fn(),
    activateCryptoKey: vi.fn(),
    revokeCryptoKey: vi.fn(),
    revalidatePath: vi.fn(),
    recordSecurityEvent: vi.fn(),
    redirect: vi.fn((path: string) => {
      throw new Error(`REDIRECT:${path}`);
    }),
    CryptoKeyError: MockCryptoKeyError,
  };
});

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));
vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: mocks.ambilSesi,
}));
vi.mock("@/lib/crypto/keyring", () => ({
  activateCryptoKey: mocks.activateCryptoKey,
  revokeCryptoKey: mocks.revokeCryptoKey,
  CryptoKeyError: mocks.CryptoKeyError,
}));
vi.mock("@/lib/security/logger", () => ({
  recordSecurityEvent: mocks.recordSecurityEvent,
}));

import { manageCryptoKey } from "@/app/admin/kriptografi/actions";

const sesi = (role: "PENGGUNA" | "ADMIN") => ({
  user: {
    id: `user-${role.toLowerCase()}`,
    name: role,
    email: `${role.toLowerCase()}@contoh.test`,
    role,
  },
});

function formData(operation = "activate", keyId = "x25519-0123456789abcdef01234567") {
  const form = new FormData();
  form.set("operation", operation);
  form.set("keyId", keyId);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.activateCryptoKey.mockResolvedValue({});
  mocks.revokeCryptoKey.mockResolvedValue({});
});

describe("aksi admin keyring kriptografi", () => {
  it("mengarahkan pengguna tanpa sesi ke halaman masuk", async () => {
    mocks.ambilSesi.mockResolvedValue(null);

    await expect(manageCryptoKey(formData())).rejects.toThrow(
      "REDIRECT:/masuk",
    );
    expect(mocks.activateCryptoKey).not.toHaveBeenCalled();
  });

  it("menolak role PENGGUNA sebelum memanggil layanan keyring", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("PENGGUNA"));

    await expect(manageCryptoKey(formData())).rejects.toThrow(
      "REDIRECT:/dasbor",
    );
    expect(mocks.activateCryptoKey).not.toHaveBeenCalled();
    expect(mocks.revokeCryptoKey).not.toHaveBeenCalled();
  });

  it("mengizinkan ADMIN mengaktifkan key dan merevalidasi halaman", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));

    await expect(manageCryptoKey(formData())).rejects.toThrow(
      "REDIRECT:/admin/kriptografi?status=success",
    );
    expect(mocks.activateCryptoKey).toHaveBeenCalledWith(
      "x25519-0123456789abcdef01234567",
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/admin/kriptografi");
  });

  it("menolak ID key tidak valid tanpa mengubah lifecycle key", async () => {
    mocks.ambilSesi.mockResolvedValue(sesi("ADMIN"));

    await expect(
      manageCryptoKey(formData("activate", "../invalid")),
    ).rejects.toThrow("REDIRECT:/admin/kriptografi?status=invalid");
    expect(mocks.activateCryptoKey).not.toHaveBeenCalled();
  });
});
