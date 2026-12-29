import { afterAll, vi } from "vitest";

vi.mock("server-only", () => ({}));

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL wajib tersedia untuk pengujian integrasi.");
}

try {
  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1));
  if (!databaseName.includes("_uji")) {
    throw new Error("Pengujian integrasi hanya boleh memakai basis data yang namanya memuat _uji.");
  }
} catch (error) {
  if (error instanceof Error && error.message.includes("_uji")) throw error;
  throw new Error("DATABASE_URL pengujian integrasi tidak valid.");
}

import { prisma } from "@/lib/prisma";

afterAll(async () => {
  await prisma.$disconnect();
});
