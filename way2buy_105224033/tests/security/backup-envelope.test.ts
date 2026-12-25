import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  decryptBackup,
  encryptBackup,
} from "@/lib/security/backup-envelope";

describe("envelope backup PostgreSQL", () => {
  it("mengenkripsi dan memulihkan bytes dengan key yang sama", () => {
    const key = randomBytes(32);
    const dump = Buffer.from("synthetic PostgreSQL archive");
    const encrypted = encryptBackup(dump, key);

    expect(encrypted).not.toContain(dump);
    expect(decryptBackup(encrypted, key)).toEqual(dump);
    key.fill(0);
  });

  it("menolak ciphertext yang dimodifikasi atau key yang salah", () => {
    const key = randomBytes(32);
    const wrongKey = randomBytes(32);
    const encrypted = encryptBackup(Buffer.from("synthetic archive"), key);
    encrypted[encrypted.length - 17] ^= 1;

    expect(() => decryptBackup(encrypted, key)).toThrow();
    expect(() =>
      decryptBackup(encryptBackup(Buffer.from("synthetic"), key), wrongKey),
    ).toThrow();
    key.fill(0);
    wrongKey.fill(0);
  });
});
