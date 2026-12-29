import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  bacaId,
  bacaJson,
  galatInternal,
  galatValidasi,
  problem,
} from "@/lib/api/problem";
import { dtoProduk, productApiSelect } from "@/lib/api/product-dto";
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
  try {
    const id = await bacaId(params);
    if (id === null) return idTidakSah();

    const sesi = await ambilSesi();
    const product = await prisma.product.findUnique({
      where: { id },
      select: productApiSelect,
    });
    if (!product) return tidakAda(id);
    if (sesi && sesi.user.role !== "ADMIN") {
      const owned = await prisma.product.findFirst({
        where: { id, pemilikId: sesi.user.id },
        select: { id: true },
      });
      if (!owned) return tidakAda(id);
    }
    return Response.json(dtoProduk(product));
  } catch (error) {
    return galatInternal("GET /api/v1/products/[id]", error);
  }
}

// PATCH /api/v1/products/{id}
export async function PATCH(request: Request, { params }: Ctx) {
  try {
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

    const product = await prisma.product.findFirst({
      where: { id, ...cakupan },
      select: productApiSelect,
    });
    if (!product) return tidakAda(id);

    revalidateTag("produk", "max");
    return Response.json(dtoProduk(product));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return problem(409, "Conflict", {
        detail: "Produk dengan nama tersebut sudah ada.",
      });
    }
    return galatInternal("PATCH /api/v1/products/[id]", error);
  }
}

// DELETE /api/v1/products/{id}
export async function DELETE(_request: Request, { params }: Ctx) {
  try {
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

    const jumlahOrder = await prisma.order.count({ where: { productId: id } });
    if (jumlahOrder > 0) {
      return problem(409, "Conflict", {
        detail: "Produk tidak dapat dihapus karena masih memiliki pesanan.",
      });
    }

    const hasil = await hapusItemMilik(p, id);
    if (hasil.count === 0) return tidakAda(id);

    revalidateTag("produk", "max");
    return new Response(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return problem(409, "Conflict", {
        detail: "Produk tidak dapat dihapus karena masih memiliki pesanan.",
      });
    }
    return galatInternal("DELETE /api/v1/products/[id]", error);
  }
}