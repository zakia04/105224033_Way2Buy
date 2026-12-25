import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { bacaId, bacaJson, galatValidasi, problem } from "@/lib/api/problem";
import { skemaProdukUbah } from "@/lib/schema/product.schema";
import { catatKejadian } from "@/lib/audit";
import { ambilSesi } from "@/lib/dal";
import { cakupanItem, type Pengguna } from "@/lib/otorisasi";
import { hapusItemMilik } from "@/lib/layanan/item";

type Ctx = { params: Promise<{ id: string }> };

const idTidakSah = () =>
  problem(400, "Bad Request", {
    detail: "Format ID produk tidak valid (contoh yang benar: P001).",
  });

const tidakAda = (id: string) =>
  problem(404, "Not Found", {
    detail: `Produk ${id} tidak ditemukan.`,
  });

// GET /api/v1/products/{id}
export async function GET(_request: Request, { params }: Ctx) {
  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      category: true,
      origin: true,
      price: true,
      rating: true,
      illustration: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return product ? Response.json(product) : tidakAda(id);
}

// PATCH /api/v1/products/{id}
export async function PATCH(request: Request, { params }: Ctx) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problem(401, "Unauthorized", {
      detail: "Sesi masuk diperlukan.",
    });
  }

  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  const body = await bacaJson(request);
  if (!body.ok) return body.res;

  const hasil = skemaProdukUbah.safeParse(body.data);
  if (!hasil.success) return galatValidasi(hasil.error);

  const p: Pengguna = {
    id: sesi.user.id,
    peran: sesi.user.role,
  };
  const cakupan = cakupanItem(p);
  let product: Awaited<ReturnType<typeof prisma.product.findFirst>>;
  try {
    const perubahan = await prisma.product.updateMany({
      where: { id, ...cakupan },
      data: hasil.data,
    });
    if (perubahan.count === 0) {
      catatKejadian("akses_ditolak", {
        userId: p.id,
        itemId: id,
        rute: "PATCH /api/v1/products/[id]",
      });
      return tidakAda(id);
    }

    product = await prisma.product.findFirst({
      where: { id, ...cakupan },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return problem(409, "Conflict", {
        detail: "Produk dengan nama tersebut sudah ada.",
      });
    }
    throw e;
  }

  if (!product) return tidakAda(id);
  revalidateTag("produk", "max");
  return Response.json(product);
}

// DELETE /api/v1/products/{id}
export async function DELETE(_request: Request, { params }: Ctx) {
  const sesi = await ambilSesi();
  if (!sesi) {
    return problem(401, "Unauthorized", {
      detail: "Sesi masuk diperlukan.",
    });
  }

  const id = await bacaId(params);
  if (id === null) return idTidakSah();

  const p: Pengguna = {
    id: sesi.user.id,
    peran: sesi.user.role,
  };
  const cakupan = cakupanItem(p);
  const item = await prisma.product.findFirst({
    where: { id, ...cakupan },
    select: { id: true },
  });
  if (!item) return tidakAda(id);

  // Tolak penghapusan dengan 409 jika produk masih direferensikan oleh Order
  const jumlahOrder = await prisma.order.count({ where: { productId: id } });
  if (jumlahOrder > 0) {
    return problem(409, "Conflict", {
      detail: `Produk ${id} masih memiliki ${jumlahOrder} pesanan terkait.`,
    });
  }

  const hasil = await hapusItemMilik(p, id);
  if (hasil.count === 0) return tidakAda(id);

  revalidateTag("produk", "max");
  return new Response(null, { status: 204 });
}