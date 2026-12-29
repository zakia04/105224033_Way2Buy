import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

const connectionString = process.env.DATABASE_URL;
const sandi = process.env.SANDI_UJI;
if (!connectionString) throw new Error("DATABASE_URL wajib tersedia.");
if (!sandi) throw new Error("SANDI_UJI wajib tersedia.");
const sandiUji = sandi;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
});

async function buatAkunn(name: string, email: string, role: "PENGGUNA" | "ADMIN") {
  await auth.api.signUpEmail({
    body: { name, email, password: sandiUji },
  });
  await prisma.user.update({ where: { email }, data: { role } });
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("Akun uji gagal dibuat.");
  return user;
}

async function main() {
  const pengguna1 = await buatAkunn("Pengguna 1", "pengguna1@uji.local", "PENGGUNA");
  const pengguna2 = await buatAkunn("Pengguna 2", "pengguna2@uji.local", "PENGGUNA");
  await buatAkunn("Administrator", "admin@uji.local", "ADMIN");

  await prisma.product.create({
    data: {
      id: "P9001",
      name: "Item Uji Pengguna 1",
      category: "Makanan",
      origin: "Bandung",
      price: 15000,
      rating: 4.5,
      illustration: "🍊",
      description: "Item milik pengguna1 untuk pengujian",
      pemilikId: pengguna1.id,
    },
  });
  await prisma.product.create({
    data: {
      id: "P9002",
      name: "Rahasia Item Pengguna 2",
      category: "Minuman",
      origin: "Aceh",
      price: 25000,
      rating: 4.8,
      illustration: "☕",
      description: "Item milik pengguna2 untuk pengujian",
      pemilikId: pengguna2.id,
    },
  });
}

main()
  .catch((error: unknown) => {
    console.error("Seed uji gagal.");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
