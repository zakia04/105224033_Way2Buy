import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { productPublicSelect } from "@/lib/api/product-dto";

export async function daftarProdukPublik() {
  "use cache";

  cacheLife("hours");
  cacheTag("produk");

  const items = await prisma.product.findMany({
    orderBy: { id: "asc" },
    select: productPublicSelect,
  });

  return { items, diambilPada: new Date().toISOString() };
}
