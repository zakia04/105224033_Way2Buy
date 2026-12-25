import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const MAGIC = Buffer.from("W2BB1", "ascii");
const AAD = Buffer.from("way2buy:postgres-backup:v1", "utf8");
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
export const BACKUP_HEADER_LENGTH = MAGIC.length + IV_LENGTH;
export const BACKUP_TAG_LENGTH = TAG_LENGTH;

export function readBackupEncryptionKey(
  configured = process.env.WAY2BUY_BACKUP_ENCRYPTION_KEY,
): Buffer {
  if (
    typeof configured !== "string" ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      configured,
    )
  ) {
    throw new Error("Backup encryption key is unavailable or invalid.");
  }

  const key = Buffer.from(configured, "base64");
  if (key.length !== KEY_LENGTH || key.toString("base64") !== configured) {
    key.fill(0);
    throw new Error("Backup encryption key is unavailable or invalid.");
  }
  return key;
}

export function createBackupCipher(key: Buffer) {
  if (key.length !== KEY_LENGTH) {
    throw new Error("Backup encryption key length is invalid.");
  }
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", key, iv, {
    authTagLength: TAG_LENGTH,
  });
  cipher.setAAD(AAD);
  return {
    cipher,
    header: Buffer.concat([MAGIC, iv]),
    getTag: () => cipher.getAuthTag(),
  };
}

export function createBackupDecipher(
  iv: Buffer,
  tag: Buffer,
  key: Buffer,
) {
  if (
    key.length !== KEY_LENGTH ||
    iv.length !== IV_LENGTH ||
    tag.length !== TAG_LENGTH
  ) {
    throw new Error("Backup envelope metadata is invalid.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, iv, {
    authTagLength: TAG_LENGTH,
  });
  decipher.setAAD(AAD);
  decipher.setAuthTag(tag);
  return decipher;
}

export function createBackupDecipherFromEnvelope(
  header: Buffer,
  tag: Buffer,
  key: Buffer,
) {
  if (
    header.length !== BACKUP_HEADER_LENGTH ||
    !header.subarray(0, MAGIC.length).equals(MAGIC)
  ) {
    throw new Error("Backup envelope version is unsupported.");
  }
  return createBackupDecipher(
    header.subarray(MAGIC.length),
    tag,
    key,
  );
}

export function encryptBackup(input: Buffer, key: Buffer): Buffer {
  const { cipher, header, getTag } = createBackupCipher(key);
  const ciphertext = Buffer.concat([cipher.update(input), cipher.final()]);
  return Buffer.concat([header, ciphertext, getTag()]);
}

export function decryptBackup(input: Buffer, key: Buffer): Buffer {
  if (input.length < BACKUP_HEADER_LENGTH + BACKUP_TAG_LENGTH) {
    throw new Error("Backup envelope is truncated.");
  }
  const header = input.subarray(0, BACKUP_HEADER_LENGTH);
  const tag = input.subarray(-BACKUP_TAG_LENGTH);
  const ciphertext = input.subarray(
    BACKUP_HEADER_LENGTH,
    input.length - BACKUP_TAG_LENGTH,
  );
  const decipher = createBackupDecipherFromEnvelope(header, tag, key);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}
