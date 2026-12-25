import "server-only";

import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { boleh, cakupanItem, type Pengguna } from "@/lib/otorisasi";

export type DataBuatItem = Omit<
  Prisma.ProductUncheckedCreateInput,
  "pemilikId" | "orders"
>;

export async function daftarItemMilik(p: Pengguna) {
  return prisma.product.findMany({
    where: cakupanItem(p),
    orderBy: { createdAt: "desc" },
  });
}

export async function hapusItemMilik(p: Pengguna, id: string) {
  return prisma.product.deleteMany({
    where: { id, ...cakupanItem(p) },
  });
}

export async function buatItemMilik(p: Pengguna, data: DataBuatItem) {
  if (!boleh(p, "item:buat")) {
    throw new Error("Pengguna tidak diizinkan membuat item.");
  }

  return prisma.product.create({
    data: { ...data, pemilikId: p.id },
  });
}

export async function cariItem(q: string) {
  return prisma.product.findMany({
    where: { name: { contains: q, mode: "insensitive" } },
    orderBy: { id: "asc" },
    take: 50,
    select: {
      id: true,
      name: true,
      description: true,
      tersedia: true,
    },
  });
}
