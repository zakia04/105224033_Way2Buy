import { prisma } from "@/lib/prisma";
import type { Pengguna } from "@/lib/otorisasi";

type PenggunaUji = Pengguna & {
  name: string;
  email: string;
};

export const A: PenggunaUji = {
  id: "vitest-checkpoint5-a",
  name: "Pengguna A Uji",
  email: "checkpoint5-a@contoh.test",
  peran: "PENGGUNA",
};

export const B: PenggunaUji = {
  id: "vitest-checkpoint5-b",
  name: "Pengguna B Uji",
  email: "checkpoint5-b@contoh.test",
  peran: "PENGGUNA",
};

export const ADMIN: PenggunaUji = {
  id: "vitest-checkpoint5-admin",
  name: "Admin Uji",
  email: "checkpoint5-admin@contoh.test",
  peran: "ADMIN",
};

export const ITEM_UJI_ID = "P955501";

const penggunaUji = [A, B, ADMIN];

function assertTestDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL wajib tersedia untuk pengujian akses.");
  }

  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.includes("_uji")) {
    throw new Error("Pengujian akses hanya boleh memakai database yang namanya memuat _uji.");
  }
}

export async function bersihkanDataUji() {
  assertTestDatabase();
  await prisma.order.deleteMany({ where: { productId: ITEM_UJI_ID } });
  await prisma.product.deleteMany({ where: { id: ITEM_UJI_ID } });
  await prisma.user.deleteMany({
    where: {
      OR: [
        { id: { in: penggunaUji.map((user) => user.id) } },
        { email: { in: penggunaUji.map((user) => user.email) } },
      ],
    },
  });
}

export async function buatDataUji() {
  await bersihkanDataUji();

  await prisma.user.createMany({
    data: penggunaUji.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.peran,
      emailVerified: true,
    })),
  });

  await prisma.product.create({
    data: {
      id: ITEM_UJI_ID,
      name: "Item Milik A - Checkpoint 5",
      category: "Makanan",
      origin: "Bandung",
      price: 15000,
      rating: 4.5,
      illustration: "🍊",
      description: "Item sintetis untuk pengujian isolasi kepemilikan.",
      pemilikId: A.id,
    },
  });
}
