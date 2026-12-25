import {
  createCipheriv,
  createDecipheriv,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
  type KeyObject,
} from "node:crypto";
import { validateAddress } from "@/lib/crypto";

export const HYBRID_VERSION = 2 as const;
export const HYBRID_ALGORITHM =
  "X25519-HKDF-SHA256-AES-256-GCM" as const;
export const HYBRID_KEY_ID_PATTERN = /^x25519-[0-9a-f]{24}$/;

const KEY_LENGTH = 32;
const SALT_LENGTH = 32;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const MAX_CIPHERTEXT_LENGTH = 2000;
const INFO = Buffer.from("way2buy:order-address:v2", "utf8");
const STORAGE_PREFIX = "W2B2:";

export interface HybridEncryptedData {
  version: typeof HYBRID_VERSION;
  algorithm: typeof HYBRID_ALGORITHM;
  keyId: string;
  ephemeralPublicKey: string;
  salt: string;
  iv: string;
  ciphertext: string;
  authTag: string;
}

export interface OrderCryptoFields {
  destinationCiphertext: string;
  destinationIv: string;
  destinationAuthTag: string;
}

export class CiphertextAuthenticationError extends Error {
  constructor() {
    super("Autentikasi ciphertext gagal.");
    this.name = "CiphertextAuthenticationError";
  }
}

export function generateX25519KeyPair(): {
  privateKeyPem: string;
  publicKeyPem: string;
} {
  const pair = generateKeyPairSync("x25519", {
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });

  return {
    privateKeyPem: pair.privateKey,
    publicKeyPem: pair.publicKey,
  };
}

function decodeBase64Url(value: unknown, field: string): Buffer {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new Error(`Format ${field} tidak valid.`);
  }

  const decoded = Buffer.from(value, "base64url");
  if (decoded.toString("base64url") !== value) {
    throw new Error(`Format ${field} tidak valid.`);
  }
  return decoded;
}

function assertKeyType(key: KeyObject, type: "public" | "private") {
  if (
    key.asymmetricKeyType !== "x25519" ||
    (type === "public" && key.type !== "public") ||
    (type === "private" && key.type !== "private")
  ) {
    throw new Error("Kunci X25519 tidak valid.");
  }
}

function aadFor(envelope: Pick<
  HybridEncryptedData,
  "version" | "algorithm" | "keyId" | "ephemeralPublicKey" | "salt" | "iv"
>): Buffer {
  return Buffer.from(
    JSON.stringify([
      envelope.version,
      envelope.algorithm,
      envelope.keyId,
      envelope.ephemeralPublicKey,
      envelope.salt,
      envelope.iv,
    ]),
    "utf8",
  );
}

function derivedKey(
  sharedSecret: Buffer,
  salt: Buffer,
  keyId: string,
): Buffer {
  return Buffer.from(
    hkdfSync(
      "sha256",
      sharedSecret,
      salt,
      Buffer.concat([INFO, Buffer.from(`:${keyId}`, "utf8")]),
      KEY_LENGTH,
    ),
  );
}

export function parseHybridEncryptedData(
  value: unknown,
): HybridEncryptedData {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Envelope ciphertext tidak valid.");
  }

  const data = value as Record<string, unknown>;
  if (
    data.version !== HYBRID_VERSION ||
    data.algorithm !== HYBRID_ALGORITHM ||
    typeof data.keyId !== "string" ||
    !HYBRID_KEY_ID_PATTERN.test(data.keyId)
  ) {
    throw new Error("Metadata enkripsi tidak valid.");
  }

  const ephemeralPublicKey = decodeBase64Url(
    data.ephemeralPublicKey,
    "ephemeral public key",
  );
  const salt = decodeBase64Url(data.salt, "salt");
  const iv = decodeBase64Url(data.iv, "IV");
  const ciphertext = decodeBase64Url(data.ciphertext, "ciphertext");
  const authTag = decodeBase64Url(data.authTag, "authentication tag");

  if (
    salt.length !== SALT_LENGTH ||
    iv.length !== IV_LENGTH ||
    ciphertext.length === 0 ||
    ciphertext.length > MAX_CIPHERTEXT_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH
  ) {
    throw new Error("Panjang metadata enkripsi tidak valid.");
  }

  const publicKey = createPublicKey({
    key: ephemeralPublicKey,
    type: "spki",
    format: "der",
  });
  assertKeyType(publicKey, "public");

  return {
    version: HYBRID_VERSION,
    algorithm: HYBRID_ALGORITHM,
    keyId: data.keyId,
    ephemeralPublicKey: ephemeralPublicKey.toString("base64url"),
    salt: salt.toString("base64url"),
    iv: iv.toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
    authTag: authTag.toString("base64url"),
  };
}

export function encryptAddressHybrid(
  address: string,
  keyId: string,
  recipientPublicKeyPem: string,
): HybridEncryptedData {
  validateAddress(address);
  if (!HYBRID_KEY_ID_PATTERN.test(keyId)) {
    throw new Error("ID kunci tidak valid.");
  }

  const recipientPublicKey = createPublicKey(recipientPublicKeyPem);
  assertKeyType(recipientPublicKey, "public");
  const ephemeral = generateKeyPairSync("x25519");
  const ephemeralPublicKey = ephemeral.publicKey
    .export({ type: "spki", format: "der" })
    .toString("base64url");
  const salt = randomBytes(SALT_LENGTH).toString("base64url");
  const iv = randomBytes(IV_LENGTH).toString("base64url");
  const metadata = {
    version: HYBRID_VERSION,
    algorithm: HYBRID_ALGORITHM,
    keyId,
    ephemeralPublicKey,
    salt,
    iv,
  };

  const sharedSecret = diffieHellman({
    privateKey: ephemeral.privateKey,
    publicKey: recipientPublicKey,
  });
  const saltBuffer = Buffer.from(salt, "base64url");
  const encryptionKey = derivedKey(sharedSecret, saltBuffer, keyId);

  try {
    const cipher = createCipheriv(
      "aes-256-gcm",
      encryptionKey,
      Buffer.from(iv, "base64url"),
      { authTagLength: AUTH_TAG_LENGTH },
    );
    cipher.setAAD(aadFor(metadata));
    const ciphertext = Buffer.concat([
      cipher.update(address, "utf8"),
      cipher.final(),
    ]);

    return {
      ...metadata,
      ciphertext: ciphertext.toString("base64url"),
      authTag: cipher.getAuthTag().toString("base64url"),
    };
  } finally {
    sharedSecret.fill(0);
    encryptionKey.fill(0);
  }
}

export function decryptAddressHybrid(
  input: unknown,
  recipientPrivateKeyPem: string,
): string {
  const data = parseHybridEncryptedData(input);
  const recipientPrivateKey = createPrivateKey(recipientPrivateKeyPem);
  assertKeyType(recipientPrivateKey, "private");
  const ephemeralPublicKey = createPublicKey({
    key: Buffer.from(data.ephemeralPublicKey, "base64url"),
    type: "spki",
    format: "der",
  });
  const sharedSecret = diffieHellman({
    privateKey: recipientPrivateKey,
    publicKey: ephemeralPublicKey,
  });
  const salt = Buffer.from(data.salt, "base64url");
  const encryptionKey = derivedKey(sharedSecret, salt, data.keyId);

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey,
      Buffer.from(data.iv, "base64url"),
      { authTagLength: AUTH_TAG_LENGTH },
    );
    decipher.setAAD(Buffer.from(JSON.stringify([
      data.version,
      data.algorithm,
      data.keyId,
      data.ephemeralPublicKey,
      data.salt,
      data.iv,
    ]), "utf8"));
    decipher.setAuthTag(Buffer.from(data.authTag, "base64url"));

    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(data.ciphertext, "base64url")),
      (() => {
        try {
          return decipher.final();
        } catch {
          throw new CiphertextAuthenticationError();
        }
      })(),
    ]);
    return plaintext.toString("utf8");
  } finally {
    sharedSecret.fill(0);
    encryptionKey.fill(0);
  }
}

export function toOrderCryptoFields(
  input: HybridEncryptedData,
): OrderCryptoFields {
  const data = parseHybridEncryptedData(input);
  const metadata = Buffer.from(
    JSON.stringify({
      version: data.version,
      algorithm: data.algorithm,
      keyId: data.keyId,
      ephemeralPublicKey: data.ephemeralPublicKey,
      salt: data.salt,
      iv: data.iv,
    }),
    "utf8",
  ).toString("base64url");

  return {
    destinationCiphertext: data.ciphertext,
    destinationIv: `${STORAGE_PREFIX}${metadata}`,
    destinationAuthTag: data.authTag,
  };
}

export function fromOrderCryptoFields(
  fields: OrderCryptoFields,
): HybridEncryptedData {
  if (!fields.destinationIv.startsWith(STORAGE_PREFIX)) {
    throw new Error("Metadata ciphertext hybrid tidak ditemukan.");
  }

  const encoded = fields.destinationIv.slice(STORAGE_PREFIX.length);
  let metadata: unknown;
  try {
    metadata = JSON.parse(
      decodeBase64Url(encoded, "metadata").toString("utf8"),
    );
  } catch {
    throw new Error("Metadata ciphertext hybrid tidak valid.");
  }

  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    throw new Error("Metadata ciphertext hybrid tidak valid.");
  }

  return parseHybridEncryptedData({
    ...(metadata as Record<string, unknown>),
    ciphertext: fields.destinationCiphertext,
    authTag: fields.destinationAuthTag,
  });
}

export function isHybridStoredIv(iv: string): boolean {
  return iv.startsWith(STORAGE_PREFIX);
}
