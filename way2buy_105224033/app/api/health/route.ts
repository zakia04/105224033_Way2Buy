import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      {
        status: "ok",
        waktu: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    const namaGalat = error instanceof Error ? error.name : "UnknownError";
    console.error(
      JSON.stringify({
        eventType: "health.database_unavailable",
        severity: "ERROR",
        component: "database",
        errorName: namaGalat,
        timestamp: new Date().toISOString(),
      }),
    );

    return Response.json(
      {
        status: "gagal",
        komponen: "database",
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
