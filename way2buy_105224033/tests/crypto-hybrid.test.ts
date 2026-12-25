import { describe, expect, it } from "vitest";
import {
  decryptAddressHybrid,
  encryptAddressHybrid,
  fromOrderCryptoFields,
  generateX25519KeyPair,
  parseHybridEncryptedData,
  toOrderCryptoFields,
} from "@/lib/crypto/hybrid";

const keyId = "x25519-0123456789abcdef01234567";
const address = "Jl. Contoh No. 10, Kota Sintetis";

describe("enkripsi hybrid alamat pesanan", () => {
  it("mengenkripsi dan mendekripsi dengan pasangan X25519", () => {
    const pair = generateX25519KeyPair();
    const encrypted = encryptAddressHybrid(address, keyId, pair.publicKeyPem);

    expect(encrypted.ciphertext).not.toContain(address);
    expect(decryptAddressHybrid(encrypted, pair.privateKeyPem)).toBe(address);
  });

  it("mengautentikasi metadata dan ciphertext", () => {
    const pair = generateX25519KeyPair();
    const encrypted = encryptAddressHybrid(address, keyId, pair.publicKeyPem);

    expect(() =>
      decryptAddressHybrid(
        { ...encrypted, keyId: "x25519-abcdef0123456789abcdef01" },
        pair.privateKeyPem,
      ),
    ).toThrow();

    const tampered = Buffer.from(encrypted.ciphertext, "base64url");
    tampered[0] ^= 0xff;
    expect(() =>
      decryptAddressHybrid(
        { ...encrypted, ciphertext: tampered.toString("base64url") },
        pair.privateKeyPem,
      ),
    ).toThrow();
  });

  it("menolak private key yang bukan pasangan penerima", () => {
    const recipient = generateX25519KeyPair();
    const unrelated = generateX25519KeyPair();
    const encrypted = encryptAddressHybrid(
      address,
      keyId,
      recipient.publicKeyPem,
    );

    expect(() =>
      decryptAddressHybrid(encrypted, unrelated.privateKeyPem),
    ).toThrow();
  });

  it("menyimpan dan memulihkan metadata envelope pada kolom Order lama", () => {
    const pair = generateX25519KeyPair();
    const encrypted = encryptAddressHybrid(address, keyId, pair.publicKeyPem);
    const fields = toOrderCryptoFields(encrypted);

    expect(fields.destinationIv.startsWith("W2B2:")).toBe(true);
    expect(decryptAddressHybrid(fromOrderCryptoFields(fields), pair.privateKeyPem))
      .toBe(address);
  });

  it("menolak envelope metadata yang rusak", () => {
    expect(() =>
      parseHybridEncryptedData({
        version: 2,
        algorithm: "X25519-HKDF-SHA256-AES-256-GCM",
        keyId,
        ephemeralPublicKey: "not-base64url!",
        salt: "AQID",
        iv: "AQID",
        ciphertext: "AQID",
        authTag: "AQID",
      }),
    ).toThrow();
  });
});
