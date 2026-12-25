import { revalidateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { catatKejadian } from "@/lib/audit";
import { ambilSesi } from "@/lib/dal";
import {
  bacaId,
  bacaJson,
  galatInternal,
  galatValidasi,
  problem,
} from "@/lib/api/problem";
import { dtoItem, itemApiSelect } from "@/lib/api/product-dto";
import { hapusItemMilik } from "@/lib/layanan/item";
import { skemaProdukUbah } from "@/lib/schema/product.schema";
import type { Pengguna } from "@/lib/otorisasi";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const skemaItemUbah = z
  .strictObject(skemaProdukUbah.shape)
  .refine((data) => Object.keys(data).length > 0, {
    error: "Kirim minimal satu field yang diubah.",
  });

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const sesi = await ambilSesi();
    if (!sesi) {
      return problem(401, "Unauthorized", {
        detail: "Sesi masuk diperlukan.",
      });
    }

    const id = await bacaId(params);
    if (id === null) {
      return problem(400, "Bad Request", {
        detail: "ID item tidak valid.",
      });
    }

    const body = await bacaJson(request);
    if (!body.ok) return body.res;

    const data = skemaItemUbah.safeParse(body.data);
    if (!data.success) return galatValidasi(data.error);

    const p: Pengguna = {
      id: sesi.user.id,
      peran: sesi.user.role,
    };
    const cakupan = p.peran === "ADMIN" ? {} : { pemilikId: p.id };

    const perubahan = await prisma.product.updateMany({
      where: { id, ...cakupan },
      data: data.data,
    });
    if (perubahan.count === 0) {
      catatKejadian("akses_ditolak", {
        userId: p.id,
        itemId: id,
        rute: "PATCH /api/v1/items/[id]",
      });
      return problem(404, "Not Found", {
        detail: "Item tidak ditemukan.",
      });
    }

    const product = await prisma.product.findFirst({
      where: { id, ...cakupan },
      select: itemApiSelect,
    });
    if (!product) {
      return problem(404, "Not Found", {
        detail: "Item tidak ditemukan.",
      });
    }

    revalidateTag("produk", "max");
    return Response.json(dtoItem(product));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return problem(409, "Conflict", {
        detail: "Produk dengan nama tersebut sudah ada.",
      });
    }
    return galatInternal("PATCH /api/v1/items/[id]", error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const sesi = await ambilSesi();
    if (!sesi) {
      return problem(401, "Unauthorized", {
        detail: "Sesi masuk diperlukan.",
      });
    }

    const id = await bacaId(params);
    if (id === null) {
      return problem(400, "Bad Request", {
        detail: "ID item tidak valid.",
      });
    }

    const p: Pengguna = {
      id: sesi.user.id,
      peran: sesi.user.role,
    };
    const hasil = await hapusItemMilik(p, id);

    if (hasil.count === 0) {
      return problem(404, "Not Found", {
        detail: "Item tidak ditemukan.",
      });
    }

    revalidateTag("produk", "max");
    return new Response(null, { status: 204 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return problem(409, "Conflict", {
        detail: "Item tidak dapat dihapus karena masih memiliki pesanan.",
      });
    }
    return galatInternal("DELETE /api/v1/items/[id]", error);
  }
}
