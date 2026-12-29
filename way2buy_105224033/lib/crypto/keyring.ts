import "server-only";

import { createPrivateKey, createPublicKey } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { CryptoKeyStatus } from "@/generated/prisma/client";
import {
  decryptAddress,
  getEncryptionKey,
  type EncryptedData,
} from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  decryptAddressHybrid,
  encryptAddressHybrid,
  fromOrderCryptoFields,
  HYBRID_KEY_ID_PATTERN,
  isHybridStoredIv,
  parseHybridEncryptedData,
  toOrderCryptoFields,
  type HybridEncryptedData,
  type OrderCryptoFields,
} from "@/lib/crypto/hybrid";

export type CryptoKeyErrorCode =
  | "KEY_ID_INVALID"
  | "KEY_NOT_FOUND"
  | "KEY_MATERIAL_UNAVAILABLE"
  | "KEY_MATERIAL_INVALID"
  | "KEY_PUBLIC_MISMATCH"
  | "KEY_REVOKED"
  | "ACTIVE_KEY_CANNOT_BE_REVOKED"
  | "NO_ACTIVE_KEY"
  | "CIPHERTEXT_INVALID";

export class CryptoKeyError extends Error {
  constructor(readonly code: CryptoKeyErrorCode) {
    super(code);
    this.name = "CryptoKeyError";
  }
}

export interface CryptoKeyMetadata {
  id: string;
  publicKey: string;
  status: CryptoKeyStatus;
  createdAt: Date;
  activatedAt: Date | null;
  revokedAt: Date | null;
}

function assertKeyId(keyId: string) {
  if (!HYBRID_KEY_ID_PATTERN.test(keyId)) {
    throw new CryptoKeyError("KEY_ID_INVALID");
  }
}

function keyDirectory() {
  const configured = process.env.WAY2BUY_X25519_KEYRING_DIR?.trim();
  return path.resolve(/*turbopackIgnore: true*/ configured || ".lab/crypto-keys");
}

async function readPrivateKey(keyId: string): Promise<string> {
  assertKeyId(keyId);
  try {
    return await readFile(
      path.join(keyDirectory(), `${keyId}.pem`),
      "utf8",
    );
  } catch {
    throw new CryptoKeyError("KEY_MATERIAL_UNAVAILABLE");
  }
}

function publicKeyFromPrivate(privateKeyPem: string): string {
  try {
    const privateKey = createPrivateKey(privateKeyPem);
    if (privateKey.asymmetricKeyType !== "x25519") {
      throw new Error();
    }
    const publicKey = createPublicKey(privateKey).export({
      type: "spki",
      format: "pem",
    });
    if (typeof publicKey !== "string") {
      throw new Error();
    }
    return publicKey;
  } catch {
    throw new CryptoKeyError("KEY_MATERIAL_INVALID");
  }
}

async function privateKeyForRegisteredVersion(
  record: CryptoKeyMetadata,
): Promise<string> {
  if (record.status === "REVOKED") {
    throw new CryptoKeyError("KEY_REVOKED");
  }
  const privateKeyPem = await readPrivateKey(record.id);
  if (publicKeyFromPrivate(privateKeyPem) !== record.publicKey) {
    throw new CryptoKeyError("KEY_PUBLIC_MISMATCH");
  }
  return privateKeyPem;
}

export async function listCryptoKeyVersions(): Promise<CryptoKeyMetadata[]> {
  return prisma.cryptoKeyVersion.findMany({
    select: {
      id: true,
      publicKey: true,
      status: true,
      createdAt: true,
      activatedAt: true,
      revokedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function activateCryptoKey(
  keyId: string,
): Promise<CryptoKeyMetadata> {
  assertKeyId(keyId);
  const privateKeyPem = await readPrivateKey(keyId);
  const publicKey = publicKeyFromPrivate(privateKeyPem);

  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.cryptoKeyVersion.findUnique({
      where: { id: keyId },
    });
    if (existing?.status === "REVOKED") {
      throw new CryptoKeyError("KEY_REVOKED");
    }
    if (existing && existing.publicKey !== publicKey) {
      throw new CryptoKeyError("KEY_PUBLIC_MISMATCH");
    }

    await transaction.cryptoKeyVersion.updateMany({
      where: { status: "ACTIVE" },
      data: { status: "DECRYPT_ONLY" },
    });

    return transaction.cryptoKeyVersion.upsert({
      where: { id: keyId },
      create: {
        id: keyId,
        publicKey,
        status: "ACTIVE",
        activatedAt: new Date(),
      },
      update: {
        publicKey,
        status: "ACTIVE",
        activatedAt: new Date(),
        revokedAt: null,
      },
      select: {
        id: true,
        publicKey: true,
        status: true,
        createdAt: true,
        activatedAt: true,
        revokedAt: true,
      },
    });
  });
}

export async function revokeCryptoKey(
  keyId: string,
): Promise<CryptoKeyMetadata> {
  assertKeyId(keyId);
  const existing = await prisma.cryptoKeyVersion.findUnique({
    where: { id: keyId },
  });
  if (!existing) {
    throw new CryptoKeyError("KEY_NOT_FOUND");
  }
  if (existing.status === "ACTIVE") {
    throw new CryptoKeyError("ACTIVE_KEY_CANNOT_BE_REVOKED");
  }
  if (existing.status === "REVOKED") {
    return existing;
  }

  const updated = await prisma.cryptoKeyVersion.updateMany({
    where: { id: keyId, status: "DECRYPT_ONLY" },
    data: { status: "REVOKED", revokedAt: new Date() },
  });
  if (updated.count === 0) {
    const current = await prisma.cryptoKeyVersion.findUnique({
      where: { id: keyId },
    });
    if (!current) {
      throw new CryptoKeyError("KEY_NOT_FOUND");
    }
    if (current.status === "ACTIVE") {
      throw new CryptoKeyError("ACTIVE_KEY_CANNOT_BE_REVOKED");
    }
    return current;
  }

  const revoked = await prisma.cryptoKeyVersion.findUnique({
    where: { id: keyId },
  });
  if (!revoked) {
    throw new CryptoKeyError("KEY_NOT_FOUND");
  }
  return revoked;
}

async function activeCryptoKey(): Promise<CryptoKeyMetadata> {
  const active = await prisma.cryptoKeyVersion.findFirst({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      publicKey: true,
      status: true,
      createdAt: true,
      activatedAt: true,
      revokedAt: true,
    },
  });
  if (!active) {
    throw new CryptoKeyError("NO_ACTIVE_KEY");
  }

  const privateKeyPem = await privateKeyForRegisteredVersion(active);
  return { ...active, publicKey: publicKeyFromPrivate(privateKeyPem) };
}

export async function encryptAddressWithActiveKey(
  address: string,
): Promise<HybridEncryptedData> {
  const active = await activeCryptoKey();
  return encryptAddressHybrid(address, active.id, active.publicKey);
}

export async function encryptOrderAddress(
  address: string,
): Promise<OrderCryptoFields> {
  return toOrderCryptoFields(await encryptAddressWithActiveKey(address));
}

async function decryptWithRegisteredKey(
  data: HybridEncryptedData,
): Promise<string> {
  const record = await prisma.cryptoKeyVersion.findUnique({
    where: { id: data.keyId },
    select: {
      id: true,
      publicKey: true,
      status: true,
      createdAt: true,
      activatedAt: true,
      revokedAt: true,
    },
  });
  if (!record) {
    throw new CryptoKeyError("KEY_NOT_FOUND");
  }

  const privateKeyPem = await privateKeyForRegisteredVersion(record);
  return decryptAddressHybrid(data, privateKeyPem);
}

export async function decryptManagedAddress(input: unknown): Promise<string> {
  if (
    input &&
    typeof input === "object" &&
    "version" in input &&
    input.version === 2
  ) {
    try {
      return await decryptWithRegisteredKey(parseHybridEncryptedData(input));
    } catch (error) {
      if (error instanceof CryptoKeyError) {
        throw error;
      }
      throw new CryptoKeyError("CIPHERTEXT_INVALID");
    }
  }

  if (
    !input ||
    typeof input !== "object" ||
    !("ciphertext" in input) ||
    !("iv" in input) ||
    !("authTag" in input) ||
    typeof input.ciphertext !== "string" ||
    typeof input.iv !== "string" ||
    typeof input.authTag !== "string"
  ) {
    throw new CryptoKeyError("CIPHERTEXT_INVALID");
  }

  let legacyKey: Buffer;
  try {
    legacyKey = getEncryptionKey();
  } catch {
    throw new CryptoKeyError("KEY_MATERIAL_UNAVAILABLE");
  }
  legacyKey.fill(0);

  const legacyData: EncryptedData = {
    ciphertext: input.ciphertext,
    iv: input.iv,
    authTag: input.authTag,
  };
  try {
    return decryptAddress(legacyData);
  } catch {
    throw new CryptoKeyError("CIPHERTEXT_INVALID");
  }
}

export async function decryptOrderAddress(
  fields: OrderCryptoFields,
): Promise<string> {
  if (!isHybridStoredIv(fields.destinationIv)) {
    return decryptManagedAddress({
      ciphertext: fields.destinationCiphertext,
      iv: fields.destinationIv,
      authTag: fields.destinationAuthTag,
    });
  }

  try {
    return await decryptWithRegisteredKey(fromOrderCryptoFields(fields));
  } catch (error) {
    if (error instanceof CryptoKeyError) {
      throw error;
    }
    throw new CryptoKeyError("CIPHERTEXT_INVALID");
  }
}
