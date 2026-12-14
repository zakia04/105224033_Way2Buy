"use server";

import { isAPIError } from "better-auth/api";
import { z } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

const SkemaDaftar = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  email: z.string().trim().email("Masukkan alamat email yang valid."),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

const SkemaMasuk = SkemaDaftar.pick({ email: true, password: true });

type HasilAksiAuth = {
  error?: string;
};

export async function daftar(
  _previousState: HasilAksiAuth,
  formData: FormData,
): Promise<HasilAksiAuth> {
  const parsed = SkemaDaftar.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.",
    };
  }

  try {
    await auth.api.signUpEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return {
        error: "Pendaftaran gagal. Periksa data atau gunakan alamat email lain.",
      };
    }

    throw error;
  }

  redirect("/dasbor");
}

export async function masuk(
  _previousState: HasilAksiAuth,
  formData: FormData,
): Promise<HasilAksiAuth> {
  const parsed = SkemaMasuk.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: "Email atau kata sandi salah." };
  }

  try {
    await auth.api.signInEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return { error: "Email atau kata sandi salah." };
    }

    throw error;
  }

  redirect("/dasbor");
}

export async function keluar(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/masuk");
}
