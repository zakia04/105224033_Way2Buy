import { ambilSesi } from "@/lib/dal";
import { galatInternal, problem } from "@/lib/api/problem";
import { prisma } from "@/lib/prisma";
import { boleh, type Pengguna, type Peran } from "@/lib/otorisasi";
import { recordSecurityEvent } from "@/lib/security/logger";

export async function GET() {
  try {
    const sesi = await ambilSesi();
    if (!sesi) {
      recordSecurityEvent({
        eventType: "access.unauthenticated",
        severity: "WARN",
        outcome: "denied",
        resource: "GET /api/v1/pengguna",
      });
      return problem(401, "Unauthorized", {
        detail: "Sesi masuk diperlukan.",
      });
    }

    const p: Pengguna = {
      id: sesi.user.id,
      peran: sesi.user.role,
    };

    if (!boleh(p, "pengguna:lihat")) {
      recordSecurityEvent({
        eventType: "access.unauthorized",
        severity: "WARN",
        outcome: "denied",
        actorId: p.id,
        resource: "GET /api/v1/pengguna",
      });
      return problem(403, "Forbidden", {
        detail: "Kamu tidak memiliki izin untuk melihat daftar pengguna.",
      });
    }

    const pengguna = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const dto = pengguna.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: (user.role === "ADMIN" ? "ADMIN" : "PENGGUNA") satisfies Peran,
    }));

    return Response.json(dto);
  } catch (error) {
    return galatInternal("GET /api/v1/pengguna", error);
  }
}
