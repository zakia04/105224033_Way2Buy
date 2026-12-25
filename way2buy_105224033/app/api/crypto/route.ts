import { NextResponse } from "next/server";
import { z } from "zod";
import { ambilSesi } from "@/lib/dal";
import {
  CryptoKeyError,
  decryptManagedAddress,
  encryptAddressWithActiveKey,
} from "@/lib/crypto/keyring";
import {
  HYBRID_ALGORITHM,
  HYBRID_KEY_ID_PATTERN,
  parseHybridEncryptedData,
} from "@/lib/crypto/hybrid";
import { boleh } from "@/lib/otorisasi";

const base64 = z
  .string()
  .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/);
const base64Url = z.string().regex(/^[A-Za-z0-9_-]+$/);

const skemaDataLegacy = z.strictObject({
  ciphertext: base64.min(4).max(2000),
  iv: base64.length(16),
  authTag: base64.length(24),
});

const skemaDataHybrid = z.strictObject({
  version: z.literal(2),
  algorithm: z.literal(HYBRID_ALGORITHM),
  keyId: z.string().regex(HYBRID_KEY_ID_PATTERN),
  ephemeralPublicKey: base64Url.max(256),
  salt: base64Url.max(64),
  iv: base64Url.max(32),
  ciphertext: base64Url.max(2000),
  authTag: base64Url.max(32),
});
const skemaDataEnkripsi = z.union([skemaDataLegacy, skemaDataHybrid]);

const skemaPermintaan = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("encrypt"),
    address: z
      .string()
      .min(1)
      .max(500)
      .refine((value) => value.trim().length > 0),
  }),
  z.strictObject({
    action: z.literal("decrypt"),
    data: skemaDataEnkripsi,
  }),
  z.strictObject({
    action: z.literal("simulate_tamper"),
    data: skemaDataEnkripsi,
  }),
]);

const invalidRequest = () =>
  NextResponse.json(
    { error: "Permintaan kriptografi tidak valid." },
    { status: 400 },
  );

const serviceUnavailable = () =>
  NextResponse.json(
    { error: "Layanan kriptografi sedang tidak tersedia." },
    { status: 503 },
  );

const internalError = () =>
  NextResponse.json(
    { error: "Layanan kriptografi tidak dapat memproses permintaan." },
    { status: 500 },
  );

function keyErrorResponse(error: unknown) {
  if (!(error instanceof CryptoKeyError)) {
    return null;
  }

  if (
    error.code === "NO_ACTIVE_KEY" ||
    error.code === "KEY_MATERIAL_UNAVAILABLE" ||
    error.code === "KEY_MATERIAL_INVALID" ||
    error.code === "KEY_PUBLIC_MISMATCH"
  ) {
    return serviceUnavailable();
  }

  return invalidRequest();
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRequest();
  }

  const parsed = skemaPermintaan.safeParse(body);
  if (!parsed.success) {
    return invalidRequest();
  }
  if (
    parsed.data.action !== "encrypt" &&
    "version" in parsed.data.data
  ) {
    try {
      parseHybridEncryptedData(parsed.data.data);
    } catch {
      return invalidRequest();
    }
  }

  if (parsed.data.action === "decrypt") {
    let sesi;
    try {
      sesi = await ambilSesi();
    } catch {
      console.error("Sesi tidak dapat diverifikasi untuk operasi dekripsi.");
      return internalError();
    }

    if (!sesi) {
      return NextResponse.json(
        { error: "Sesi masuk diperlukan untuk mendekripsi alamat." },
        { status: 401 },
      );
    }

    if (
      !boleh(
        { id: sesi.user.id, peran: sesi.user.role },
        "kriptografi:dekripsi",
      )
    ) {
      return NextResponse.json(
        { error: "Kamu tidak memiliki izin untuk mendekripsi alamat." },
        { status: 403 },
      );
    }
  }

  if (parsed.data.action === "encrypt") {
    try {
      const data = await encryptAddressWithActiveKey(parsed.data.address);
      return NextResponse.json({
        success: true,
        action: "encrypt",
        data,
        algorithm: HYBRID_ALGORITHM,
        keyLengthBits: 256,
        ivLengthBytes: 12,
        authTagLengthBytes: 16,
      });
    } catch (error) {
      const knownError = keyErrorResponse(error);
      if (knownError) {
        console.error("Kunci aktif tidak tersedia untuk enkripsi.");
        return knownError;
      }
      console.error("Operasi enkripsi alamat gagal.");
      return internalError();
    }
  }

  if (parsed.data.action === "decrypt") {
    try {
      const address = await decryptManagedAddress(parsed.data.data);
      return NextResponse.json({ success: true, action: "decrypt", address });
    } catch (error) {
      const knownError = keyErrorResponse(error);
      if (knownError) {
        if (knownError.status === 503) {
          console.error("Kunci tidak tersedia untuk operasi dekripsi.");
        }
        return knownError;
      }
      console.error("Operasi dekripsi alamat gagal.");
      return internalError();
    }
  }

  const isHybrid = "version" in parsed.data.data;
  const encoding = isHybrid ? "base64url" : "base64";
  const tamperedBuffer = Buffer.from(
    parsed.data.data.ciphertext,
    encoding,
  );

  const firstByte = tamperedBuffer.at(0);
  if (firstByte === undefined) {
    return invalidRequest();
  }
  tamperedBuffer[0] = firstByte ^ 0xff;
  const tamperedData = {
    ...parsed.data.data,
    ciphertext: tamperedBuffer.toString(encoding),
  };

  try {
    await decryptManagedAddress(tamperedData);
    return NextResponse.json({
      tamperDetected: false,
      message: "Verifikasi integritas tidak mendeteksi perubahan.",
    });
  } catch (error) {
    if (error instanceof CryptoKeyError) {
      if (error.code === "CIPHERTEXT_INVALID") {
        return NextResponse.json({
          tamperDetected: true,
          tamperedCiphertext: tamperedData.ciphertext,
          message:
            "Verifikasi GCM menggagalkan dekripsi karena integritas data terlanggar.",
        });
      }
      const knownError = keyErrorResponse(error);
      if (knownError?.status === 503) {
        console.error("Kunci tidak tersedia untuk simulasi integritas.");
      }
      return knownError ?? invalidRequest();
    }

    console.error("Simulasi integritas tidak dapat dijalankan.");
    return internalError();
  }
}
