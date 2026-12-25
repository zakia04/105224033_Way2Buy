import type { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  bacaJson,
  galatInternal,
  galatValidasi,
  problem,
} from "@/lib/api/problem";
import { dtoProduk, productApiSelect } from "@/lib/api/product-dto";
import { skemaKueriProduk, skemaProdukBaru } from "@/lib/schema/product.schema";
import { ambilSesi } from "@/lib/dal";
import { boleh, type Pengguna } from "@/lib/otorisasi";
import { buatItemMilik } from "@/lib/layanan/item";

// GET /api/v1/products?halaman=1&batas=10&category=Makanan
export async function GET(request: NextRequest) {
  const kueri = skemaKueriProduk.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );

  if (!kueri.success) {
    return problem(400, "Bad Request", {
      detail: "Parameter kueri tidak valid.",
      errors: z.flattenError(kueri.error).fieldErrors,
    });
  }

  const { halaman, batas, category } = kueri.data;
  const where = category ? { category } : {};
  try {
    const [data, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        orderBy: { id: "asc" },
        skip: (halaman - 1) * batas,
        take: batas,
        select: productApiSelect,
      }),
      prisma.product.count({ where }),
    ]);

    return Response.json({
      data: data.map(dtoProduk),
      meta: { halaman, batas, total },
    });
  } catch (error) {
    return galatInternal("GET /api/v1/products", error);
  }
}

// POST /api/v1/products
export async function POST(request: Request) {
  try {
    const sesi = await ambilSesi();
    if (!sesi) {
      return problem(401, "Unauthorized", {
        detail: "Sesi masuk diperlukan.",
      });
    }

    const p: Pengguna = {
      id: sesi.user.id,
      peran: sesi.user.role,
    };
    if (!boleh(p, "item:buat")) {
      return problem(403, "Forbidden", {
        detail: "Kamu tidak memiliki izin untuk membuat item.",
      });
    }

    const body = await bacaJson(request);
    if (!body.ok) return body.res;

    const hasil = skemaProdukBaru.safeParse(body.data);
    if (!hasil.success) return galatValidasi(hasil.error);

    const product = await buatItemMilik(p, hasil.data);
    revalidateTag("produk", "max");
    return Response.json(dtoProduk(product), {
      status: 201,
      headers: { Location: `/api/v1/products/${product.id}` },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return problem(409, "Conflict", {
        detail: "Produk dengan ID tersebut sudah ada.",
      });
    }
    return galatInternal("POST /api/v1/products", error);
  }
}