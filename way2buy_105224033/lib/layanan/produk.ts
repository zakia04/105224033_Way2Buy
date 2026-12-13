import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function daftarProdukPublik() {
  "use cache";

  cacheLife("hours");
  cacheTag("produk");

  const items = await prisma.product.findMany({
    orderBy: { id: "asc" },
  });

  return { items, diambilPada: new Date().toISOString() };
}
