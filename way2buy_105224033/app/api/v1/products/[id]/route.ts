import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { bacaId, bacaJson, galatValidasi, problem } from "@/lib/api/problem";
import { skemaProdukUbah } from "@/lib/schema/product.schema";

type Ctx = { params: Promise<{ id: string }> };

const idTidakSah = () =>
  problem(400, "Bad Request", {
    detail: "Format ID produk tidak valid (contoh yang benar: P001).",
  });

const tidakAda = (id: string) =>
  problem(404, "Not Found", {
    detail: `Produk ${id} tidak ditemukan.`,
  });

const rekamanTidakAda = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025";

// GET /api/v1/products/{id}
export async function GET(_request: Request, { params }: Ctx) {
  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  const product = await prisma.product.findUnique({ where: { id } });
  return product ? Response.json(product) : tidakAda(id);
}

// PATCH /api/v1/products/{id}
export async function PATCH(request: Request, { params }: Ctx) {
  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  const body = await bacaJson(request);
  if (!body.ok) return body.res;

  const hasil = skemaProdukUbah.safeParse(body.data);
  if (!hasil.success) return galatValidasi(hasil.error);

  let product: Awaited<ReturnType<typeof prisma.product.update>>;
  try {
    product = await prisma.product.update({
      where: { id },
      data: hasil.data,
    });
  } catch (e) {
    if (rekamanTidakAda(e)) return tidakAda(id);
    throw e;
  }

  revalidateTag("produk", "max");
  return Response.json(product);
}

// DELETE /api/v1/products/{id}
export async function DELETE(_request: Request, { params }: Ctx) {
  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  // Tolak penghapusan dengan 409 jika produk masih direferensikan oleh Order
  const jumlahOrder = await prisma.order.count({ where: { productId: id } });
  if (jumlahOrder > 0) {
    return problem(409, "Conflict", {
      detail: `Produk ${id} masih memiliki ${jumlahOrder} pesanan terkait.`,
    });
  }

  try {
    await prisma.product.delete({ where: { id } });
  } catch (e) {
    if (rekamanTidakAda(e)) return tidakAda(id);
    throw e;
  }

  revalidateTag("produk", "max");
  return new Response(null, { status: 204 });
}