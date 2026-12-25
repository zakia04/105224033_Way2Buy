import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { encryptAddress, type EncryptedData } from "@/lib/crypto";
import {
  encryptAddressHybrid,
  generateX25519KeyPair,
  toOrderCryptoFields,
} from "@/lib/crypto/hybrid";

const mocks = vi.hoisted(() => ({
  cryptoKeyVersion: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    upsert: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: mocks }));

import {
  activateCryptoKey,
  CryptoKeyError,
  decryptManagedAddress,
  decryptOrderAddress,
  encryptOrderAddress,
  type CryptoKeyMetadata,
} from "@/lib/crypto/keyring";

const keyId = "x25519-0123456789abcdef01234567";
const address = "Alamat sintetis untuk pengujian keyring";

let directory: string;
let privateKeyPem: string;
let publicKeyPem: string;
let previousKeyDirectory: string | undefined;
let previousLegacyKey: string | undefined;

function metadata(
  status: CryptoKeyMetadata["status"],
  publicKey = publicKeyPem,
): CryptoKeyMetadata {
  return {
    id: keyId,
    publicKey,
    status,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    activatedAt: new Date("2026-01-01T00:00:00.000Z"),
    revokedAt: null,
  };
}

beforeEach(async () => {
  vi.resetAllMocks();
  previousKeyDirectory = process.env.WAY2BUY_X25519_KEYRING_DIR;
  previousLegacyKey = process.env.WAY2BUY_ENCRYPTION_KEY;
  directory = await mkdtemp(path.join(tmpdir(), "way2buy-keyring-"));
  process.env.WAY2BUY_X25519_KEYRING_DIR = directory;

  const pair = generateX25519KeyPair();
  privateKeyPem = pair.privateKeyPem;
  publicKeyPem = pair.publicKeyPem;
  await writeFile(path.join(directory, `${keyId}.pem`), privateKeyPem, {
    mode: 0o600,
  });

  mocks.cryptoKeyVersion.findFirst.mockResolvedValue(metadata("ACTIVE"));
  mocks.cryptoKeyVersion.findUnique.mockResolvedValue(metadata("ACTIVE"));
});

afterEach(async () => {
  if (previousKeyDirectory === undefined) {
    delete process.env.WAY2BUY_X25519_KEYRING_DIR;
  } else {
    process.env.WAY2BUY_X25519_KEYRING_DIR = previousKeyDirectory;
  }
  if (previousLegacyKey === undefined) {
    delete process.env.WAY2BUY_ENCRYPTION_KEY;
  } else {
    process.env.WAY2BUY_ENCRYPTION_KEY = previousLegacyKey;
  }
  await rm(directory, { recursive: true, force: true });
});

describe("keyring kriptografi", () => {
  it("mengenkripsi pesanan dengan kunci aktif dan mendekripsi envelope hybrid", async () => {
    const encrypted = await encryptOrderAddress(address);
    const decrypted = await decryptOrderAddress(encrypted);

    expect(encrypted.destinationIv.startsWith("W2B2:")).toBe(true);
    expect(decrypted).toBe(address);
    expect(mocks.cryptoKeyVersion.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "ACTIVE" } }),
    );
  });

  it("mempertahankan dekripsi ciphertext AES lama tanpa query registry", async () => {
    const legacyKey = randomBytes(32).toString("base64");
    process.env.WAY2BUY_ENCRYPTION_KEY = legacyKey;
    const encrypted: EncryptedData = encryptAddress(address, legacyKey);

    await expect(
      decryptOrderAddress({
        destinationCiphertext: encrypted.ciphertext,
        destinationIv: encrypted.iv,
        destinationAuthTag: encrypted.authTag,
      }),
    ).resolves.toBe(address);
    expect(mocks.cryptoKeyVersion.findUnique).not.toHaveBeenCalled();
  });

  it("menolak dekripsi ketika versi kunci dicabut", async () => {
    const envelope = encryptAddressHybrid(address, keyId, publicKeyPem);
    const stored = toOrderCryptoFields(envelope);
    mocks.cryptoKeyVersion.findUnique.mockResolvedValue(metadata("REVOKED"));

    await expect(decryptOrderAddress(stored)).rejects.toMatchObject({
      code: "KEY_REVOKED",
    });
  });

  it("mengaktifkan kunci melalui transaksi dan menurunkan kunci aktif lama", async () => {
    const replacementId = "x25519-abcdef0123456789abcdef01";
    const replacementPair = generateX25519KeyPair();
    await writeFile(
      path.join(directory, `${replacementId}.pem`),
      replacementPair.privateKeyPem,
      { mode: 0o600 },
    );
    const newKey = { ...metadata("ACTIVE", replacementPair.publicKeyPem), id: replacementId };
    const transaction = {
      cryptoKeyVersion: {
        findUnique: vi.fn().mockResolvedValue(null),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        upsert: vi.fn().mockResolvedValue(newKey),
      },
    };
    mocks.$transaction.mockImplementation(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    );

    await expect(activateCryptoKey(replacementId)).resolves.toMatchObject({
      id: replacementId,
      status: "ACTIVE",
    });
    expect(transaction.cryptoKeyVersion.updateMany).toHaveBeenCalledWith({
      where: { status: "ACTIVE" },
      data: { status: "DECRYPT_ONLY" },
    });
  });

  it("menolak envelope legacy yang tidak lengkap tanpa query ke database", async () => {
    await expect(decryptManagedAddress({ ciphertext: "bad" })).rejects.toBeInstanceOf(
      CryptoKeyError,
    );
    expect(mocks.cryptoKeyVersion.findUnique).not.toHaveBeenCalled();
  });
});
