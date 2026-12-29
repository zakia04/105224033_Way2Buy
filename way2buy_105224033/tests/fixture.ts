import { prisma } from "@/lib/prisma";

export const DOMAIN_UJI = "uji.local";
export const SANDI_UJI = process.env.SANDI_UJI ?? "SandiUji123!";

export async function bersihkanDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL wajib tersedia.");
  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.includes("_uji")) {
    throw new Error("bersihkanDb hanya boleh dijalankan pada basis data _uji.");
  }
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.account.deleteMany();
  await prisma.session.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.user.deleteMany();
}

export async function buatAkunUji(id: string, name: string, role: "PENGGUNA" | "ADMIN" = "PENGGUNA") {
  return prisma.user.create({
    data: {
      id,
      name,
      email: `${id}@${DOMAIN_UJI}`,
      emailVerified: true,
      role,
    },
  });
}

export async function buatItemUji(id: string, pemilikId: string, name: string) {
  return prisma.product.create({
    data: {
      id,
      name,
      category: "Makanan",
      origin: "Bandung",
      price: 15000,
      rating: 4.5,
      illustration: "🍊",
      description: "Data item sintetis untuk pengujian",
      pemilikId,
    },
  });
}
