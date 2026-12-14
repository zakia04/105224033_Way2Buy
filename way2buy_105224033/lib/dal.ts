import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { Pengguna, Peran } from "@/lib/otorisasi";

export type SesiAuth = {
  user: {
    id: string;
    name: string;
    email: string;
    role: Peran;
  };
};

export const ambilSesi = cache(async (): Promise<SesiAuth | null> => {
  const sesi = await auth.api.getSession({ headers: await headers() });

  if (!sesi) {
    return null;
  }

  const peran: Peran = sesi.user.role === "ADMIN" ? "ADMIN" : "PENGGUNA";

  return {
    user: {
      id: sesi.user.id,
      name: sesi.user.name,
      email: sesi.user.email,
      role: peran,
    },
  };
});

export async function sesiWajib(): Promise<Pengguna> {
  const sesi = await ambilSesi();

  if (!sesi) {
    redirect("/masuk");
  }

  return {
    id: sesi.user.id,
    peran: sesi.user.role,
  };
}
