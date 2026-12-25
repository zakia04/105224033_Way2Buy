import { NextResponse } from "next/server";
import { z } from "zod";
import { ambilSesi } from "@/lib/dal";
import {
  decryptAddress,
  encryptAddress,
  getEncryptionKey,
  type EncryptedData,
} from "@/lib/crypto";
import { boleh } from "@/lib/otorisasi";

const base64 = z
  .string()
  .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/);

const skemaDataEnkripsi = z.strictObject({
  ciphertext: base64.min(4).max(2000),
  iv: base64.length(16),
  authTag: base64.length(24),
});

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

const internalError = () =>
  NextResponse.json(
    { error: "Layanan kriptografi tidak dapat memproses permintaan." },
    { status: 500 },
  );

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

  try {
    getEncryptionKey();
  } catch {
    console.error("Konfigurasi kunci kriptografi tidak tersedia.");
    return NextResponse.json(
      { error: "Layanan kriptografi sedang tidak tersedia." },
      { status: 503 },
    );
  }

  if (parsed.data.action === "encrypt") {
    try {
      const data = encryptAddress(parsed.data.address);
      return NextResponse.json({
        success: true,
        action: "encrypt",
        data,
        algorithm: "aes-256-gcm",
        keyLengthBits: 256,
        ivLengthBytes: 12,
        authTagLengthBytes: 16,
      });
    } catch {
      console.error("Operasi enkripsi alamat gagal.");
      return internalError();
    }
  }

  if (parsed.data.action === "decrypt") {
    try {
      const address = decryptAddress(parsed.data.data);
      return NextResponse.json({ success: true, action: "decrypt", address });
    } catch {
      return invalidRequest();
    }
  }

  const tamperedBuffer = Buffer.from(parsed.data.data.ciphertext, "base64");
  const firstByte = tamperedBuffer.at(0);
  if (firstByte === undefined) {
    return invalidRequest();
  }
  tamperedBuffer[0] = firstByte ^ 0xff;
  const tamperedData: EncryptedData = {
    ...parsed.data.data,
    ciphertext: tamperedBuffer.toString("base64"),
  };

  try {
    decryptAddress(tamperedData);
    return NextResponse.json({
      tamperDetected: false,
      message: "Verifikasi integritas tidak mendeteksi perubahan.",
    });
  } catch {
    return NextResponse.json({
      tamperDetected: true,
      tamperedCiphertext: tamperedData.ciphertext,
      message:
        "Verifikasi GCM menggagalkan dekripsi karena integritas data terlanggar.",
    });
  }
}
