import { prisma } from "@/lib/prisma";
import { bacaId, galatInternal, problem } from "@/lib/api/problem";
import { ambilSesi } from "@/lib/dal";
import { boleh, type Pengguna } from "@/lib/otorisasi";
import { recordSecurityEvent } from "@/lib/security/logger";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/v1/products/{id}/orders
export async function GET(_request: Request, { params }: Ctx) {
  try {
    const sesi = await ambilSesi();
    if (!sesi) {
      recordSecurityEvent({
        eventType: "access.unauthenticated",
        severity: "WARN",
        outcome: "denied",
        resource: "GET /api/v1/products/[id]/orders",
      });
      return problem(401, "Unauthorized", {
        detail: "Sesi masuk diperlukan.",
      });
    }

    const id = await bacaId(params);
    if (id === null) {
      return problem(400, "Bad Request", {
        detail: "Format ID produk tidak valid (contoh yang benar: P001).",
      });
    }

    const p: Pengguna = {
      id: sesi.user.id,
      peran: sesi.user.role,
    };

    const product = await prisma.product.findUnique({
      where: { id },
      select: { id: true, pemilikId: true },
    });
    if (!product) {
      return problem(404, "Not Found", {
        detail: `Produk ${id} tidak ditemukan.`,
      });
    }

    if (!boleh(p, "item:kelola-semua") && product.pemilikId !== p.id) {
      recordSecurityEvent({
        eventType: "access.ownership_denied",
        severity: "WARN",
        outcome: "denied",
        actorId: p.id,
        resource: `GET /api/v1/products/${id}/orders`,
      });
      return problem(403, "Forbidden", {
        detail: "Kamu tidak memiliki izin untuk melihat pesanan produk ini.",
      });
    }

    const orders = await prisma.order.findMany({
      where: { productId: id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        productName: true,
        quantity: true,
        status: true,
        createdAt: true,
      },
    });

    return Response.json({
      data: orders.map((order) => ({
        id: order.id,
        productName: order.productName,
        quantity: order.quantity,
        status: order.status,
        createdAt: order.createdAt,
      })),
    });
  } catch (error) {
    return galatInternal("GET /api/v1/products/[id]/orders", error);
  }
}