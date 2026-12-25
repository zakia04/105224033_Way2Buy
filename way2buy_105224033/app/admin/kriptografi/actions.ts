"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ambilSesi } from "@/lib/dal";
import {
  activateCryptoKey,
  CryptoKeyError,
  revokeCryptoKey,
} from "@/lib/crypto/keyring";
import { HYBRID_KEY_ID_PATTERN } from "@/lib/crypto/hybrid";
import { boleh } from "@/lib/otorisasi";
import { recordSecurityEvent } from "@/lib/security/logger";

const actionSchema = z.object({
  keyId: z.string().regex(HYBRID_KEY_ID_PATTERN),
  operation: z.enum(["activate", "revoke"]),
});

function redirectWithStatus(status: string): never {
  redirect(`/admin/kriptografi?status=${status}`);
}

export async function manageCryptoKey(formData: FormData) {
  const sesi = await ambilSesi();
  if (!sesi) {
    redirect("/masuk");
  }
  if (
    !boleh(
      { id: sesi.user.id, peran: sesi.user.role },
      "kriptografi:kunci:kelola",
    )
  ) {
    redirect("/dasbor");
  }

  const parsed = actionSchema.safeParse({
    keyId: formData.get("keyId"),
    operation: formData.get("operation"),
  });
  if (!parsed.success) {
    redirectWithStatus("invalid");
  }

  try {
    if (parsed.data.operation === "activate") {
      await activateCryptoKey(parsed.data.keyId);
      recordSecurityEvent({
        eventType: "admin.crypto_key.activated",
        severity: "INFO",
        outcome: "success",
        actorId: sesi.user.id,
        resource: parsed.data.keyId,
      });
    } else {
      await revokeCryptoKey(parsed.data.keyId);
      recordSecurityEvent({
        eventType: "admin.crypto_key.revoked",
        severity: "WARN",
        outcome: "success",
        actorId: sesi.user.id,
        resource: parsed.data.keyId,
      });
    }
  } catch (error) {
    if (error instanceof CryptoKeyError) {
      recordSecurityEvent({
        eventType: "admin.crypto_key.action_failed",
        severity: "WARN",
        outcome: "failure",
        actorId: sesi.user.id,
        resource: parsed.data.keyId,
      });
      const statusByCode: Record<CryptoKeyError["code"], string> = {
        KEY_ID_INVALID: "invalid",
        KEY_NOT_FOUND: "not-found",
        KEY_MATERIAL_UNAVAILABLE: "keyfile-unavailable",
        KEY_MATERIAL_INVALID: "keyfile-invalid",
        KEY_PUBLIC_MISMATCH: "key-mismatch",
        KEY_REVOKED: "revoked",
        ACTIVE_KEY_CANNOT_BE_REVOKED: "active-key",
        NO_ACTIVE_KEY: "no-active-key",
        CIPHERTEXT_INVALID: "invalid",
      };
      redirectWithStatus(statusByCode[error.code]);
    }
    console.error("Operasi pengelolaan kunci gagal.");
    recordSecurityEvent({
      eventType: "admin.crypto_key.action_failed",
      severity: "ERROR",
      outcome: "failure",
      actorId: sesi.user.id,
      resource: parsed.data.keyId,
    });
    redirectWithStatus("error");
  }

  revalidatePath("/admin/kriptografi");
  redirectWithStatus("success");
}
