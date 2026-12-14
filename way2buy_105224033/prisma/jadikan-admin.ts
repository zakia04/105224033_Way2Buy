import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

async function main() {
  const email = process.argv[2]?.trim();
  if (!email) {
    throw new Error("Gunakan: npx tsx prisma/jadikan-admin.ts <email>");
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL harus diatur untuk mengubah peran.");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    await prisma.user.update({
      where: { email },
      data: { role: "ADMIN" },
    });
    console.log(`Peran ADMIN diberikan kepada ${email}.`);
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
