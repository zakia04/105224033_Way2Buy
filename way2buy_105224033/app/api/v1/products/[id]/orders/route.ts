import { prisma } from "@/lib/prisma";
import { bacaId, problem } from "@/lib/api/problem";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/v1/products/{id}/orders
export async function GET(_request: Request, { params }: Ctx) {
  const id = await bacaId(params);
  if (id === null) {
    return problem(400, "Bad Request", {
      detail: "Format ID produk tidak valid (contoh yang benar: P001).",
    });
  }

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      orders: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) {
    return problem(404, "Not Found", {
      detail: `Produk ${id} tidak ditemukan.`,
    });
  }

  return Response.json({ data: product.orders });
}